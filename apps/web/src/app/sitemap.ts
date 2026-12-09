import { fetchCMS } from '@/lib/cms-fetch';
import { effectiveModifiedAt } from '@/lib/published-date';
import { SITE_URL } from '@/lib/seo/canonical';
import { legalHref } from '@/lib/legal';
import { getVideos } from '@/lib/videos';
import { VIDEOS_PAGE_PUBLIC } from '@/lib/videos-launch';
import { videoHref, type Video } from '@/lib/videos-utils';
import { isIndexingAllowed } from '@/lib/seo/indexing';
import type { MetadataRoute } from 'next';

/**
 * Single sitemap.xml — we're orders of magnitude below the 50k URL cap.
 *
 * Per Google Search Central (2023+), `<priority>` and `<changefreq>` are
 * ignored — Next.js's MetadataRoute.Sitemap type makes them optional and we
 * deliberately omit them. `<lastmod>` IS used, but only when accurate, so it
 * comes from `effectiveModifiedAt`: the CMS's `contentUpdatedAt`, else the
 * publish date. Never the row-level `updatedAt`, which bulk scripts move.
 * Static routes have no lastmod.
 *
 * When indexing is disallowed (any non-production deploy without the
 * ALLOW_INDEXING override) we return an empty sitemap — robots.ts blocks
 * indexing there too, so emitting the URLs would only invite scrapers.
 *
 * Docs flagged `seo.indexable = noindex` are excluded — the sitemap must never
 * advertise a URL the page itself tells Google not to index.
 */

/**
 * Render on every request.
 *
 * This route cannot use ISR. `sitemap.ts` compiles to a Route Handler
 * (`/sitemap.xml/route`), and on Vercel a prerendered route handler is not
 * reachable by `revalidatePath`: measured 2026-09-08, one `/api/revalidate`
 * call carrying both paths returned `REVALIDATED, age=0` for `/blogs` and
 * `HIT, age=353311` (4.1 days) for `/sitemap.xml`. Time-based revalidation had
 * not fired either, so the previous `export const revalidate = 3600` left the
 * sitemap frozen from one deploy to the next — the exact freeze it was added
 * to fix.
 *
 * Rendering per request is cheap here: the nine CMS reads below keep their own
 * `revalidate` + tags, so the data cache still absorbs the load and the publish
 * hook purges those tags to make an edit appear immediately.
 */
export const dynamic = 'force-dynamic';

type CmsDoc = {
  slug: string;
  contentUpdatedAt?: string | null;
  publishedAt?: string | null;
  displayPublishedAt?: string | null;
  publicationDate?: string | null;
  seo?: { indexable?: string | null } | null;
};

type CmsList<T> = { docs: T[] };

// Per-collection published filters mirror each collection's lifecycle field:
// blogs/resources/events/guides/knowledgeBase/legalDocuments use `publishedAt`,
// news uses `publicationDate`, jobs surface only open + published roles.
// Authors has no `publishedAt` field — status-only filter is correct.
const BLOG_FILTER = 'where[_status][equals]=published&where[publishedAt][exists]=true';
const AUTHORS_FILTER = 'where[_status][equals]=published';
const NEWS_FILTER = 'where[_status][equals]=published&where[publicationDate][exists]=true';
const JOBS_FILTER = 'where[_status][equals]=published&where[hiringStatus][equals]=open';

// Only the fields CmsDoc actually reads — keeps each response well under
// Next's 2 MB data-cache ceiling (knowledgeBase full-body was 19.8 MB).
const SITEMAP_SELECT =
  'select[slug]=true&select[contentUpdatedAt]=true&select[publishedAt]=true' +
  '&select[displayPublishedAt]=true&select[publicationDate]=true&select[seo]=true';

/**
 * A failed read must fail the whole sitemap. Returning `[]` here used to turn a
 * CMS 502 into a valid 200 sitemap with that collection missing (or only the
 * static routes, if the CMS was down), and a crawler would take that at face
 * value. A 5xx tells it to keep its last good copy and retry. `fetchCMS`
 * retries transient gateway errors first, then throws `CmsFetchError`.
 */
async function fetchDocs(collection: string, filter: string): Promise<CmsDoc[]> {
  const data = await fetchCMS<CmsList<CmsDoc>>(
    `/api/${collection}?${filter}&depth=0&limit=1000&${SITEMAP_SELECT}`,
    { revalidateSeconds: 3600, tags: [`sitemap:${collection}`] },
  );
  return (data.docs ?? []).filter(isIndexable);
}

// A doc is indexable unless the editor explicitly set seo.indexable to a
// noindex value. Missing/empty → default index.
function isIndexable(doc: CmsDoc): boolean {
  const value = doc.seo?.indexable;
  return !value || value === 'index';
}

// Every built non-dynamic route. Keep in sync with docs/web/WEB-PAGES.md.
// `/pricing` and `/webinars/[slug]` are intentionally omitted (not built).
// /thank-you/[type] is deliberately absent. Those pages are noindex and
// disallowed in robots.ts: indexing a confirmation page means strangers land on
// it from search and every load inflates the conversion count it exists to
// measure. Do not add them here for completeness.
const STATIC_ROUTES: ReadonlyArray<{ path: string }> = [
  { path: '/' },
  { path: '/about-us' },
  { path: '/advisories' },
  { path: '/attack-surface-reduction' },
  { path: '/blogs' },
  { path: '/book-a-demo' },
  { path: '/careers' },
  { path: '/case-studies' },
  { path: '/clean-libraries' },
  { path: '/cleansight' },
  { path: '/cleanstart-images' },
  // `/cleanstart-platform` was deleted 2026-09-02 — the page was never finished
  // and shipped noindex, unlinked and unlisted, so nothing was de-ranked. Recover
  // the route and its sections from git history when it is rebuilt.
  { path: '/community' },
  { path: '/compare' },
  { path: '/compare/chainguard-vs-cleanstart' },
  { path: '/compare/cleanstart-vs-docker-hardened-images' },
  { path: '/compare/red-hat-vs-cleanstart' },
  { path: '/contact-us' },
  { path: '/deal-registration' },
  { path: '/events' },
  { path: '/fips' },
  { path: '/for-ciso' },
  { path: '/for-developers' },
  { path: '/guide' },
  { path: '/impact-estimator' },
  { path: '/industries/financial-services' },
  { path: '/industries/software-applications' },
  { path: '/industries/telecom' },
  // `/industries` itself has no page, so there is no hub URL to list.
  // `/knowledge-hub` is a redirect to the first article (no standalone listing) —
  // excluded here. The individual /knowledge-hub/<slug> articles are emitted below.
  // `/legal` is a 308 redirect (not a page) — excluded here. The individual
  // /legal/<slug> docs are emitted dynamically from the legalDocuments CMS.
  { path: '/news' },
  { path: '/partners' },
  { path: '/podcast' },
  { path: '/post-quantum-cryptography' },
  { path: '/pricing' },
  // `/privacy-policy` is emitted from the legalDocuments block below (via
  // `legalHref`), which carries a real CMS lastmod. Listing it here too would
  // duplicate the URL.
  { path: '/resource-center' },
  { path: '/software-bill-materials' },
  { path: '/teams' },
  { path: '/tricorder' },
  { path: '/vulnerability-remediation' },
  { path: '/webinars' },
];

/**
 * Root is emitted as the bare origin (no trailing slash) so the `<loc>` matches
 * the homepage's own `rel=canonical` byte-for-byte.
 *
 * The two forms are equivalent — RFC 3986 §6.2.3 normalises an empty http(s)
 * path to `/` — so this changes nothing Google acts on. It exists because the
 * canonical is the side we cannot move: Next's metadata resolver collapses any
 * root-path canonical to the origin unless `trailingSlash` is enabled, and
 * enabling that would invert the trailing-slash policy `proxy.ts` applies to
 * every other route. Aligning the sitemap is the side that is safe to change.
 *
 * Every non-root path already lacks a trailing slash, so this only affects `/`.
 */
function entry(path: string, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
    ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
  };
}

/**
 * Paths with a CMS `redirects` row. The proxy serves a 301 for these before the
 * page renders, so a still-published doc at that path (e.g. a knowledge-hub
 * article retired into a guide) must not be listed: a redirecting URL in the
 * sitemap is a "non-indexable URL in sitemap" error. A failed read fails the
 * sitemap, as `fetchDocs` does. The Redirects collection purges no tag, so a new
 * row drops its path from here within the hour.
 */
async function redirectedPaths(): Promise<Set<string>> {
  const data = await fetchCMS<CmsList<{ from: string }>>(
    '/api/redirects?depth=0&limit=1000&select[from]=true',
    { revalidateSeconds: 3600, tags: ['sitemap:redirects'] },
  );
  return new Set((data.docs ?? []).map((r) => r.from));
}

/** Empty until the page is public; a YouTube or CMS outage leaves the rest of the sitemap intact. */
async function publicVideos(): Promise<Video[]> {
  if (!VIDEOS_PAGE_PUBLIC) return [];
  try {
    return await getVideos();
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexingAllowed()) return [];

  const [
    blogs,
    caseStudies,
    resources,
    authors,
    news,
    events,
    jobs,
    guides,
    legal,
    knowledgeBase,
    advisories,
    videos,
    redirected,
  ] = await Promise.all([
      fetchDocs('blogs', BLOG_FILTER),
      fetchDocs('case-studies', BLOG_FILTER),
      fetchDocs('resources', BLOG_FILTER),
      fetchDocs('authors', AUTHORS_FILTER),
      fetchDocs('news', NEWS_FILTER),
      fetchDocs('events', BLOG_FILTER),
      fetchDocs('jobs', JOBS_FILTER),
      fetchDocs('guides', BLOG_FILTER),
      fetchDocs('legalDocuments', BLOG_FILTER),
      fetchDocs('knowledgeBase', BLOG_FILTER),
      fetchDocs('advisories', BLOG_FILTER),
      publicVideos(),
      redirectedPaths(),
    ]);

  const entries: MetadataRoute.Sitemap = [
    ...STATIC_ROUTES.map((r) => entry(r.path)),
    // `getVideos` is newest first, so the first video dates the listing.
    ...(videos.length > 0 ? [entry('/videos', videos[0]?.publishedAt)] : []),
    ...videos.map((v) => entry(videoHref(v), v.publishedAt)),
    ...knowledgeBase.map((k) => entry(`/knowledge-hub/${k.slug}`, effectiveModifiedAt(k))),
    ...blogs.map((b) => entry(`/blogs/${b.slug}`, effectiveModifiedAt(b))),
    ...advisories.map((a) => entry(`/advisories/${a.slug}`, effectiveModifiedAt(a))),
    ...resources.map((r) => entry(`/resources/${r.slug}`, effectiveModifiedAt(r))),
    ...caseStudies.map((c) => entry(`/case-studies/${c.slug}`, effectiveModifiedAt(c))),
    ...authors.map((a) => entry(`/author/${a.slug}`, effectiveModifiedAt(a))),
    ...news.map((n) => entry(`/news/${n.slug}`, effectiveModifiedAt(n))),
    ...events.map((e) => entry(`/event/${e.slug}`, effectiveModifiedAt(e))),
    ...jobs.map((j) => entry(`/job/${j.slug}`, effectiveModifiedAt(j))),
    ...guides.map((g) => entry(`/guide/${g.slug}`, effectiveModifiedAt(g))),
    // `legalHref` — not `/legal/<slug>` — because the Privacy Policy's canonical
    // public URL is the standalone `/privacy-policy`; `/legal/privacy-policy`
    // permanently redirects to it. Emitting the raw path put a 308 in the
    // sitemap alongside its own destination.
    ...legal.map((d) => entry(legalHref(d.slug), effectiveModifiedAt(d))),
  ];
  return entries.filter((e) => !redirected.has(e.url.slice(SITE_URL.length)));
}
