import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  revalidateWebAfterDeleteHook,
  revalidateWebPublishAfterChangeHook,
} from './revalidate-web-publish';

const revalidateWeb = vi.hoisted(() => vi.fn(async () => ({ ok: true })));
vi.mock('../lib/web-revalidate', () => ({
  revalidateWeb,
  // The hooks purge through the post-commit wrapper; the third argument is the
  // transaction the write runs in.
  revalidateWebAfterCommit: revalidateWeb,
}));

const req = { payload: { logger: { warn: vi.fn() } }, transactionID: 'tx-test' } as never;

/** Paths passed to revalidateWeb by the most recent hook invocation. */
const purgedPaths = (): string[] => {
  const call = revalidateWeb.mock.calls.at(-1) as unknown as [unknown, { paths?: string[] }];
  return call?.[1]?.paths ?? [];
};

/** Cache tags passed to revalidateWeb by the most recent hook invocation. */
const purgedTags = (): string[] => {
  const call = revalidateWeb.mock.calls.at(-1) as unknown as [unknown, { tags?: string[] }];
  return call?.[1]?.tags ?? [];
};

const publish = async (collection: string, slug: string): Promise<void> => {
  await revalidateWebPublishAfterChangeHook(collection)({
    doc: { _status: 'published', slug },
    previousDoc: { _status: 'draft', slug },
    req,
  } as never);
};

beforeEach(() => revalidateWeb.mockClear());
afterEach(() => vi.clearAllMocks());

describe('sitemap purge on publish', () => {
  it('purges the sitemap cache TAG, not the /sitemap.xml path', async () => {
    // The path form is useless here: sitemap.ts is a Route Handler, and on
    // Vercel revalidatePath silently no-ops on those. Only the data-cache tag
    // the route reads actually clears it.
    await publish('guides', 'go-dependency-verification');

    expect(purgedTags()).toEqual(['sitemap:guides']);
    expect(purgedPaths()).toEqual(
      expect.arrayContaining(['/guide', '/guide/go-dependency-verification']),
    );
    expect(purgedPaths()).not.toContain('/sitemap.xml');
  });

  it.each([
    ['blogs', '/blogs'],
    ['case-studies', '/case-studies'],
    ['news', '/news'],
    ['resources', '/resource-center'],
    ['events', '/events'],
    ['jobs', '/careers'],
    ['authors', '/author'],
    ['knowledgeBase', '/knowledge-hub'],
    ['legalDocuments', '/legal'],
  ])('purges the sitemap tag for %s, which contributes <loc> entries', async (collection) => {
    await publish(collection, 'a-slug');

    expect(purgedTags()).toEqual([`sitemap:${collection}`]);
  });

  it.each([
    // Listing-only on the web: the sitemap entry is a hard-coded static route,
    // so publishing cannot change the URL set. These still purge their own
    // listing, so the assertion below is about the sitemap specifically and
    // not about the hook having done nothing.
    //
    // case-studies used to be in this list. It gained a `/case-studies/[slug]`
    // detail route in 2026-09, so publishing one now does change the URL set
    // and it belongs in the sitemap-tag case above.
    ['webinars', '/webinars'],
  ])('purges %s own listing but not the sitemap', async (collection, listing) => {
    await publish(collection, 'a-slug');

    expect(revalidateWeb).toHaveBeenCalled();
    expect(purgedPaths()).toContain(listing);
    expect(purgedTags()).toEqual([]);
  });

  it('never fires for emailSignatures, which has no public URL at all', async () => {
    // Not merely absent from the sitemap: the collection has no ROUTE_PREFIX
    // and no listing override, so the hook finds no paths and returns early.
    // Asserted explicitly so this case cannot silently become a vacuous
    // "does not contain /sitemap.xml" pass.
    await publish('emailSignatures', 'a-slug');

    expect(revalidateWeb).not.toHaveBeenCalled();
  });

  it('purges the sitemap on delete, since the URL must stop being advertised', async () => {
    await revalidateWebAfterDeleteHook('blogs')({
      doc: { _status: 'published', slug: 'gone' },
      req,
    } as never);

    expect(purgedPaths()).toEqual(expect.arrayContaining(['/blogs', '/blogs/gone']));
    expect(purgedTags()).toEqual(['sitemap:blogs']);
  });

  it('stays silent for a draft → draft edit, which changes no live URL', async () => {
    await revalidateWebPublishAfterChangeHook('blogs')({
      doc: { _status: 'draft', slug: 'wip' },
      previousDoc: { _status: 'draft', slug: 'wip' },
      req,
    } as never);

    expect(revalidateWeb).not.toHaveBeenCalled();
  });
});

describe('transaction safety', () => {
  it('passes the write transaction through so the purge waits for the commit', async () => {
    await publish('resources', 'the-kubernetes-policy-trust-gap');

    const call = revalidateWeb.mock.calls.at(-1) as unknown as unknown[];
    expect(call?.[2]).toBe('tx-test');
  });
});

type PurgeCall = [unknown, { paths?: string[]; tags?: string[]; target?: string }, unknown];
const purgeCalls = (): PurgeCall[] => revalidateWeb.mock.calls as unknown as PurgeCall[];

describe('jobs purge by CAREERS_SITE_URL', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('sends one request to www while unset (unchanged)', async () => {
    vi.stubEnv('CAREERS_SITE_URL', '');
    await publish('jobs', 'sre');

    expect(purgeCalls()).toHaveLength(1);
    const [, request] = purgeCalls()[0] as PurgeCall;
    expect(request.target).toBeUndefined();
    expect(request.paths).toEqual(['/careers', '/job/sre']);
    expect(request.tags).toEqual(['sitemap:jobs']);
  });

  it('splits the purge between the careers app and the www nav tag when set', async () => {
    vi.stubEnv('CAREERS_SITE_URL', 'https://careers.cleanstart.com');
    await publish('jobs', 'sre');

    expect(purgeCalls()).toHaveLength(2);
    const [, careers] = purgeCalls()[0] as PurgeCall;
    expect(careers.target).toBe('careers');
    expect(careers.paths).toEqual(['/', '/job/sre']);
    expect(careers.tags).toEqual(['sitemap:jobs']);
    const [, www, tx] = purgeCalls()[1] as PurgeCall;
    expect(www).toEqual({ tags: ['careers-open-count'] });
    expect(tx).toBe('tx-test');
  });

  it('does the same split on delete', async () => {
    vi.stubEnv('CAREERS_SITE_URL', 'https://careers.cleanstart.com');
    await revalidateWebAfterDeleteHook('jobs')({ doc: { slug: 'sre' }, req } as never);

    expect(purgeCalls().map(([, r]) => r.target)).toEqual(['careers', undefined]);
    expect((purgeCalls()[1] as PurgeCall)[1]).toEqual({ tags: ['careers-open-count'] });
  });

  it('leaves other collections on a single www request when set', async () => {
    vi.stubEnv('CAREERS_SITE_URL', 'https://careers.cleanstart.com');
    await publish('blogs', 'hello');

    expect(purgeCalls()).toHaveLength(1);
    expect((purgeCalls()[0] as PurgeCall)[1].target).toBeUndefined();
  });
});
