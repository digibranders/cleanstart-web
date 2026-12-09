import { absoluteUrl } from '../jsonld/url';
import { listingPathForCollection, ROUTE_PREFIX } from '../route-prefixes';
import { siteUrlForCollection } from '../site-url';
import type { ChangeFreq, NewsSitemapEntry, SitemapEntry } from './xml';

/**
 * Collections + listing-page paths that participate in /sitemap.xml.
 *
 * The defaults below are picked per arch doc §sitemap.xml: blogs/news
 * weekly 0.7, guides monthly 0.8, jobs daily 0.5, pages monthly 0.6.
 * For collections without an explicit guidance line we pick a
 * conservative monthly cadence and a priority that reflects relative
 * editorial importance.
 *
 * Excluded by design: aboutGalleries (data, not pages), media (covered
 * by the future image sitemap), users / forms / leads / redirects /
 * audit-log (system collections — never indexed).
 */
export const SITEMAP_COLLECTIONS: ReadonlyArray<{
  collection: string;
  defaultPriority: number;
  defaultChangeFreq: ChangeFreq;
  /** Listing-page path emitted alongside detail pages. */
  listingPath: string | null;
  /**
   * When true, per-document detail URLs are not emitted — only the
   * `listingPath` entry is included. Use for collections that have a
   * listing page but no detail route yet (e.g. webinars).
   */
  skipDetailDocs?: boolean;
}> = [
  { collection: 'blogs', defaultPriority: 0.7, defaultChangeFreq: 'weekly', listingPath: '/blogs' },
  { collection: 'advisories', defaultPriority: 0.7, defaultChangeFreq: 'weekly', listingPath: '/advisories' },
  { collection: 'news', defaultPriority: 0.7, defaultChangeFreq: 'weekly', listingPath: '/news' },
  // No /guide listing page — detail pages use /guide/[slug]; set listingPath: null.
  { collection: 'guides', defaultPriority: 0.8, defaultChangeFreq: 'monthly', listingPath: null },
  { collection: 'knowledgeBase', defaultPriority: 0.7, defaultChangeFreq: 'weekly', listingPath: '/knowledge-hub' },
  // Resource detail pages use /resources/[slug]; listing page is /resource-center.
  { collection: 'resources', defaultPriority: 0.5, defaultChangeFreq: 'monthly', listingPath: '/resource-center' },
  { collection: 'events', defaultPriority: 0.5, defaultChangeFreq: 'monthly', listingPath: '/events' },
  // No /webinar/[slug] detail route yet; emit listing only.
  { collection: 'webinars', defaultPriority: 0.5, defaultChangeFreq: 'monthly', listingPath: '/webinars', skipDetailDocs: true },
  // Job detail pages use /job/[slug]; listing page is /careers.
  { collection: 'jobs', defaultPriority: 0.5, defaultChangeFreq: 'daily', listingPath: '/careers' },
  { collection: 'authors', defaultPriority: 0.3, defaultChangeFreq: 'monthly', listingPath: '/author' },
  // Taxonomy collections (categories / newsCategories / knowledgeCategories) have
  // no web detail routes — removed to prevent 404-able sitemap entries.
  { collection: 'pages', defaultPriority: 0.6, defaultChangeFreq: 'monthly', listingPath: null },
  // Legal documents change rarely; low priority, yearly cadence. Detail route
  // is /legal/[slug]; the bare /legal redirects to the first doc (no own entry).
  { collection: 'legalDocuments', defaultPriority: 0.4, defaultChangeFreq: 'yearly', listingPath: null },
];

const PER_PAGE = 200;
const MAX_PAGES = 250; // hard cap: 50k urls — well above the 45k split-threshold.

interface DocLite {
  slug?: string | null;
  path?: string | null;
  updatedAt?: string | null;
  _status?: string | null;
  seo?: {
    indexable?: string | null;
    alternates?:
      | ReadonlyArray<{ hreflang?: string | null; href?: string | null }>
      | null;
  } | null;
}

const isIndexable = (doc: DocLite): boolean => {
  const indexable = doc.seo?.indexable;
  if (indexable == null) return true;
  return indexable !== 'noindex' && indexable !== 'noindex,nofollow';
};

const buildLoc = (
  baseUrl: string,
  collection: string,
  doc: DocLite,
): string | null => {
  if (collection === 'pages') {
    if (typeof doc.path === 'string' && doc.path.length > 0) {
      return absoluteUrl(baseUrl, doc.path);
    }
    if (typeof doc.slug === 'string' && doc.slug.length > 0) {
      return absoluteUrl(baseUrl, `/${doc.slug}`);
    }
    return null;
  }
  if (typeof doc.slug !== 'string' || doc.slug.length === 0) return null;
  const prefix = (ROUTE_PREFIX as Record<string, string>)[collection];
  if (!prefix) return null;
  return absoluteUrl(siteUrlForCollection(collection, baseUrl), `${prefix}/${doc.slug}`);
};

/**
 * Loose subset of `payload` we actually use. Keeps the collector
 * easy to mock in tests without pulling the full Payload types.
 */
export interface SitemapPayload {
  find: (args: {
    collection: string;
    where?: unknown;
    limit?: number;
    page?: number;
    sort?: string;
    depth?: number;
    overrideAccess?: boolean;
    draft?: boolean;
  }) => Promise<{ docs: DocLite[]; hasNextPage?: boolean }>;
}

/**
 * Walk every routable collection, return the URL entries to render
 * in /sitemap.xml. Filters drafts and noindex docs.
 *
 * Listing-page entries (one per collection that has a listing path)
 * are included with `lastmod` set to the most recent child's
 * `updatedAt` — gives Googlebot a freshness signal for the listing
 * without waiting for it to publish a new doc itself.
 */
export const collectSitemapEntries = async (
  payload: SitemapPayload,
  baseUrl: string,
): Promise<SitemapEntry[]> => {
  const entries: SitemapEntry[] = [];
  // Site root entry — always present.
  entries.push({
    loc: absoluteUrl(baseUrl, '/'),
    changefreq: 'weekly',
    priority: 1.0,
  });

  for (const config of SITEMAP_COLLECTIONS) {
    let listingLastmod: string | null = null;

    // Skip per-document detail URL generation for collections that have a
    // listing page but no detail route (e.g. webinars until /webinar/[slug]
    // lands). The listing entry is still emitted below.
    if (!config.skipDetailDocs) {
      let page = 1;

      while (page <= MAX_PAGES) {
        const result = await payload.find({
          collection: config.collection,
          // Explicit status filter — `draft: false` is a hint Payload uses
          // to pick the latest draft over the latest published when both
          // exist, but it doesn't exclude documents that are draft-only.
          // Belt-and-braces with the post-filter below.
          where: { _status: { equals: 'published' } },
          limit: PER_PAGE,
          page,
          sort: '-updatedAt',
          depth: 0,
          overrideAccess: false,
          draft: false,
        });
        for (const doc of result.docs) {
          if (!isIndexable(doc)) continue;
          if (doc._status !== 'published') continue;
          const loc = buildLoc(baseUrl, config.collection, doc);
          if (!loc) continue;
          if (!listingLastmod && doc.updatedAt) {
            listingLastmod = doc.updatedAt;
          }
          // Mirror per-page hreflang exactly: whatever the editor pasted
          // on the doc surfaces here as `<xhtml:link>` rows. Cluster
          // symmetry / self-ref / x-default are the editor's call —
          // page-level emission and sitemap stay in lock-step.
          const rawAlternates = doc.seo?.alternates;
          const alternates =
            Array.isArray(rawAlternates) && rawAlternates.length > 0
              ? rawAlternates
                  .map((alt) => ({
                    hreflang:
                      typeof alt.hreflang === 'string' ? alt.hreflang.trim() : '',
                    href: typeof alt.href === 'string' ? alt.href.trim() : '',
                  }))
                  .filter((alt) => alt.hreflang.length > 0 && alt.href.length > 0)
              : undefined;
          entries.push({
            loc,
            lastmod: doc.updatedAt ?? null,
            changefreq: config.defaultChangeFreq,
            priority: config.defaultPriority,
            ...(alternates && alternates.length > 0 ? { alternates } : {}),
          });
        }
        if (!result.hasNextPage) break;
        page += 1;
      }
    }

    if (config.listingPath) {
      entries.push({
        loc: absoluteUrl(
          siteUrlForCollection(config.collection, baseUrl),
          config.collection === 'jobs' ? (listingPathForCollection('jobs') ?? config.listingPath) : config.listingPath,
        ),
        lastmod: listingLastmod,
        changefreq: config.defaultChangeFreq,
        priority: Math.min(1, config.defaultPriority + 0.1),
      });
    }
  }

  return entries;
};

/** Hard caps from Google's news-sitemap spec. */
export const NEWS_SITEMAP_MAX_URLS = 1000;
export const NEWS_WINDOW_HOURS = 48;

interface NewsDoc {
  slug?: string | null;
  title?: string | null;
  publicationDate?: string | null;
  updatedAt?: string | null;
  _status?: string | null;
  seo?: { indexable?: string | null } | null;
}

/**
 * Collect news-sitemap entries from the `news` collection. Per
 * Google's spec: only articles published in the last 2 days,
 * max 1000 URLs.
 */
export const collectNewsSitemapEntries = async (
  payload: SitemapPayload,
  args: {
    baseUrl: string;
    publicationName: string;
    publicationLanguage: string;
    /** Override `now` for deterministic tests. */
    now?: Date;
  },
): Promise<NewsSitemapEntry[]> => {
  const now = args.now ?? new Date();
  const cutoff = new Date(now.getTime() - NEWS_WINDOW_HOURS * 60 * 60 * 1000).toISOString();

  const result = await payload.find({
    collection: 'news',
    where: {
      and: [
        { _status: { equals: 'published' } },
        { publicationDate: { greater_than_equal: cutoff } },
      ],
    },
    limit: NEWS_SITEMAP_MAX_URLS,
    page: 1,
    sort: '-publicationDate',
    depth: 0,
    overrideAccess: false,
    draft: false,
  });

  const entries: NewsSitemapEntry[] = [];
  for (const raw of result.docs as NewsDoc[]) {
    if (!isIndexable(raw as DocLite)) continue;
    if (!raw.slug || !raw.title || !raw.publicationDate) continue;
    const loc = buildLoc(args.baseUrl, 'news', raw as DocLite);
    if (!loc) continue;
    entries.push({
      loc,
      publicationName: args.publicationName,
      publicationLanguage: args.publicationLanguage,
      publicationDate: raw.publicationDate,
      title: raw.title,
    });
  }
  return entries;
};
