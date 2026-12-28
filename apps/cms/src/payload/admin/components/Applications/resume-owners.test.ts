import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchOwners, ownersByFile } from './resume-owners';

const asha = { id: 12, firstName: 'Asha', lastName: 'Verma', jobTitleSnapshot: 'DevOps Engineer', resume: 40, coverLetterFile: 41 };

afterEach(() => vi.unstubAllGlobals());

describe('ownersByFile', () => {
  it('ties the resume and the cover letter to the application they came with', () => {
    const owners = ownersByFile([asha]);
    expect(owners.get(40)).toEqual({ applicationId: 12, name: 'Asha Verma', role: 'DevOps Engineer', kind: 'Resume' });
    expect(owners.get(41)?.kind).toBe('Cover letter');
    expect(owners.get(42)).toBeUndefined();
  });

  it('says so when the application has no name', () => {
    expect(ownersByFile([{ ...asha, firstName: null, lastName: null }]).get(40)?.name).toBe('Name not given');
  });
});

describe('fetchOwners', () => {
  it('asks once for a whole page of files', async () => {
    const fetchMock = vi.fn(async (_url: string) => ({ ok: true, json: async () => ({ docs: [asha] }) }));
    vi.stubGlobal('fetch', fetchMock);
    const [first, second] = await Promise.all([fetchOwners([40, 41]), fetchOwners([40, 41])]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.get(40)?.applicationId).toBe(12);
    expect(second).toBe(first);
  });

  it('asks again after a failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ docs: [asha] }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchOwners([50])).rejects.toThrow();
    await expect(fetchOwners([50])).resolves.toBeInstanceOf(Map);
  });
});
