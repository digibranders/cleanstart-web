import { describe, expect, it, vi } from 'vitest';

import { NAV_BADGE_SLUGS, resolveNavBadgeCounts } from './nav-badge-counts';

describe('resolveNavBadgeCounts', () => {
  it('rejects anonymous users without counting anything', async () => {
    const countDrafts = vi.fn(async () => 1);
    expect(await resolveNavBadgeCounts(null, { countDrafts })).toEqual({
      status: 401,
      body: { ok: false, error: 'unauthorized' },
    });
    expect(countDrafts).not.toHaveBeenCalled();
  });

  it('returns one draft count per versioned collection', async () => {
    const countDrafts = vi.fn(async (slug: string) => (slug === 'blogs' ? 9 : 0));
    const result = await resolveNavBadgeCounts({ id: 1 }, { countDrafts });
    expect(result.status).toBe(200);
    if (result.status !== 200) return;
    expect(Object.keys(result.body.drafts).sort()).toEqual([...NAV_BADGE_SLUGS].sort());
    expect(result.body.drafts.blogs).toBe(9);
    expect(countDrafts).toHaveBeenCalledTimes(NAV_BADGE_SLUGS.length);
  });

  it('counts a collection the user cannot read as zero instead of failing the batch', async () => {
    const countDrafts = vi.fn(async (slug: string) => {
      if (slug === 'jobs') throw new Error('Forbidden');
      return 3;
    });
    const result = await resolveNavBadgeCounts({ id: 1 }, { countDrafts });
    expect(result.status).toBe(200);
    if (result.status !== 200) return;
    expect(result.body.drafts.jobs).toBe(0);
    expect(result.body.drafts.guides).toBe(3);
  });
});
