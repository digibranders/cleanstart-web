import { resolveCareersSiteUrl } from './site-url';

/**
 * Public URL prefix per collection. Single source of truth — consumed by
 * the slug-change redirect hook, the SEO sidebar (URL history / inbound /
 * outbound redirects cards), and any other CMS-side URL composition.
 *
 * Values match the actual `apps/web` route segments under
 * `apps/web/src/app/<prefix>/[slug]/`. They are NOT the legacy Webflow
 * URLs — the marketing site was rebuilt with redesigned routes
 * (`/blogs/[slug]`, `/event/[slug]`, `/resources/[slug]` etc.), and any
 * Webflow-era URLs are handled by seeded rows in the `redirects`
 * collection, not by this map.
 *
 * Pages are absent from this map because their URL is the computed `path`
 * field (handles parent nesting), not a fixed prefix.
 */
export const ROUTE_PREFIX = {
  blogs: '/blogs',
  advisories: '/advisories',
  'case-studies': '/case-studies',
  news: '/news',
  guides: '/guide',
  resources: '/resources',
  events: '/event',
  webinars: '/webinar',
  jobs: '/job',
  authors: '/author',
  categories: '/category',
  newsCategories: '/news-categories',
  knowledgeBase: '/knowledge-hub',
  knowledgeCategories: '/knowledge-hub/category',
  legalDocuments: '/legal',
} as const satisfies Record<string, string>;

export type RoutePrefixKey = keyof typeof ROUTE_PREFIX;

/**
 * Listing (index) route per collection, used only for cache revalidation of
 * the index page. For most collections the listing lives at its ROUTE_PREFIX,
 * but several were rebuilt with a listing route that differs from the
 * (singular / legacy) detail prefix — e.g. detail `/resources/<slug>` but
 * listing `/resource-center`, detail `/job/<slug>` but listing `/careers`.
 * Revalidating the detail prefix for those purges a 301 redirect, never the
 * real listing, so a newly published doc never appears until the ISR TTL
 * lapses. Collections absent here list at their ROUTE_PREFIX.
 */
const LISTING_PATH_OVERRIDE: Record<string, string> = {
  resources: '/resource-center',
  // The resource-type taxonomy has no detail route of its own; it renders as
  // the Resource Center's filter rail, so that listing is what a term change
  // must purge. `collectionUrlFromDoc` returns null for it (no ROUTE_PREFIX
  // entry), so the hook purges the listing alone.
  resourceTypes: '/resource-center',
  // Videos play inline on the listing (no page per video), so there is no ROUTE_PREFIX entry and
  // no detail URL: a publish purges the listing alone. Topics are its filter, so they purge it too.
  videos: '/videos',
  videoTopics: '/videos',
  events: '/events',
  webinars: '/webinars',
  // jobs is resolved in listingPathForCollection: '/careers' on www, '/' on the careers host.
  // case-studies needs no entry: its listing and its detail prefix are both
  // `/case-studies`, so the ROUTE_PREFIX fallback already resolves correctly.
};

/** Index-page path for a collection, preferring an explicit listing override. */
export const listingPathForCollection = (collection: string): string | null => {
  if (collection === 'jobs') return resolveCareersSiteUrl() ? '/' : '/careers';
  const override = LISTING_PATH_OVERRIDE[collection];
  if (override) return override;
  return (ROUTE_PREFIX as Record<string, string>)[collection] ?? null;
};

/**
 * Collections whose documents produce a `<loc>` entry in apps/web's
 * /sitemap.xml. Mirrors the `fetchDocs` calls in apps/web/src/app/sitemap.ts —
 * keep the two in sync when a collection starts or stops being listed.
 *
 * Collections that only affect a hard-coded static route (webinars list at
 * `/webinars`, a constant in the web sitemap) are excluded: publishing one
 * cannot change the URL set. emailSignatures is excluded because the whole
 * section is noindex.
 */
const SITEMAP_COLLECTIONS = new Set([
  'blogs',
  'advisories',
  'case-studies',
  'news',
  'guides',
  'resources',
  'events',
  'jobs',
  'authors',
  'knowledgeBase',
  'legalDocuments',
]);

/** Whether publishing in this collection can change the set of sitemap URLs. */
export const affectsSitemap = (collection: string): boolean =>
  SITEMAP_COLLECTIONS.has(collection);

/**
 * Cache tag for a collection's slice of apps/web's sitemap.
 *
 * Must stay in step with the `sitemap:${collection}` tag that
 * apps/web/src/app/sitemap.ts attaches to each CMS read.
 *
 * A tag, not the `/sitemap.xml` path: that route is a Route Handler, and on
 * Vercel `revalidatePath` silently no-ops on those (measured 2026-09-08 — the
 * same request purged `/blogs` and left the sitemap at a 4-day-old entry).
 * Purging the tag drops the underlying data cache, which the now-dynamic route
 * re-reads on the next request.
 */
export const sitemapTag = (collection: string): string => `sitemap:${collection}`;

export const collectionUrlFromSlug = (collection: string, slug: string): string | null => {
  const prefix = (ROUTE_PREFIX as Record<string, string>)[collection];
  if (!prefix) return null;
  return `${prefix}/${slug}`;
};

/**
 * URL resolver that prefers the doc-level `path` field for Pages and
 * pageRegistry rows (both encode the full site-relative route directly),
 * uses the nested `/podcast/episode/<slug>` path for podcast episodes, and
 * falls back to `prefix + slug` for everything else.
 */
export const collectionUrlFromDoc = (
  collection: string,
  doc: { slug?: string | null; path?: string | null },
): string | null => {
  if (collection === 'pages' || collection === 'pageRegistry') {
    if (typeof doc.path === 'string' && doc.path.length > 0) return doc.path;
    if (typeof doc.slug === 'string' && doc.slug.length > 0) return `/${doc.slug}`;
    return null;
  }
  if (collection === 'podcastEpisodes') {
    if (typeof doc.slug !== 'string' || doc.slug.length === 0) return null;
    return `/podcast/episode/${doc.slug}`;
  }
  if (typeof doc.slug !== 'string' || doc.slug.length === 0) return null;
  return collectionUrlFromSlug(collection, doc.slug);
};
