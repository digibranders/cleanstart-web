import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadDraftCounts } from './NavBadges';

const respond = (drafts: Record<string, number>): Response =>
  new Response(JSON.stringify({ ok: true, drafts }), { status: 200 });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('loadDraftCounts', () => {
  it('shares one request between callers that overlap', async () => {
    const fetchMock = vi.fn(async () => respond({ blogs: 9 }));
    vi.stubGlobal('fetch', fetchMock);

    const [a, b] = await Promise.all([loadDraftCounts(), loadDraftCounts()]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toEqual({ blogs: 9 });
    expect(b).toEqual({ blogs: 9 });
  });

  it('asks again once the previous request has settled', async () => {
    const fetchMock = vi.fn(async () => respond({ blogs: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await loadDraftCounts();
    await loadDraftCounts();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns null when the request fails, so cached badges are kept', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    expect(await loadDraftCounts()).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    expect(await loadDraftCounts()).toBeNull();
  });
});
