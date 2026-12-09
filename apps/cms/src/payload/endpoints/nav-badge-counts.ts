import type { CollectionSlug, Endpoint } from 'payload';

/** The versioned content collections that carry a draft badge in the sidebar. */
export const NAV_BADGE_SLUGS = [
  'blogs',
  'advisories',
  'videos',
  'news',
  'guides',
  'resources',
  'knowledgeBase',
  'events',
  'webinars',
  'jobs',
  'pages',
] as const satisfies readonly CollectionSlug[];

export type NavBadgeSlug = (typeof NAV_BADGE_SLUGS)[number];

const json = (data: unknown, init?: ResponseInit): Response =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });

export type NavBadgeCountsResult =
  | { status: 200; body: { ok: true; drafts: Record<NavBadgeSlug, number> } }
  | { status: 401; body: { ok: false; error: string } };

export interface NavBadgeCountsDeps {
  /** Draft count for one collection, as the signed-in user may see it. May throw. */
  countDrafts: (slug: NavBadgeSlug) => Promise<number>;
}

/**
 * Every sidebar draft count in one response. The sidebar used to ask for each
 * collection separately, eleven authenticated requests on every page load,
 * which a single-core server answers one after another.
 */
export const resolveNavBadgeCounts = async (
  user: unknown,
  deps: NavBadgeCountsDeps,
): Promise<NavBadgeCountsResult> => {
  if (!user) return { status: 401, body: { ok: false, error: 'unauthorized' } };
  const entries = await Promise.all(
    NAV_BADGE_SLUGS.map(async (slug) => {
      try {
        return [slug, await deps.countDrafts(slug)] as const;
      } catch {
        // A collection this user cannot read has no badge; it must not fail the rest.
        return [slug, 0] as const;
      }
    }),
  );
  return {
    status: 200,
    body: { ok: true, drafts: Object.fromEntries(entries) as Record<NavBadgeSlug, number> },
  };
};

/** GET /api/nav-badge-counts, config-level and cookie-authed like `catalog-images`. */
export const navBadgeCountsEndpoint: Endpoint = {
  path: '/nav-badge-counts',
  method: 'get',
  handler: async (req) => {
    const result = await resolveNavBadgeCounts(req.user, {
      countDrafts: async (slug) => {
        // `find` with `draft: true`, not `count`: a published document with a
        // newer unpublished draft has to be counted, and only the versions
        // table knows about it. The select keeps the one returned row small.
        const found = await req.payload.find({
          collection: slug,
          where: { _status: { equals: 'draft' } },
          limit: 1,
          depth: 0,
          draft: true,
          select: { updatedAt: true },
          overrideAccess: false,
          req,
        });
        return found.totalDocs;
      },
    });
    return json(result.body, { status: result.status });
  },
};
