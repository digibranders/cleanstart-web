import type { Access } from 'payload';
import { afterEach, describe, expect, it, vi } from 'vitest';

const deleteStoredResume = vi.fn();
vi.mock('../lib/careers/resume-store', () => ({
  deleteStoredResume: (...a: unknown[]) => deleteStoredResume(...a),
}));

import { Resumes } from './Resumes';

afterEach(() => {
  vi.clearAllMocks();
});

const run = (access: Access | undefined, roles: string[]): unknown =>
  access?.({ req: { user: { id: 1, roles } } } as never);

describe('Resumes access', () => {
  it.each(['hr', 'editor'])('does not let %s replace or delete a resume file', (role) => {
    expect(run(Resumes.access?.update, [role])).toBe(false);
    expect(run(Resumes.access?.delete, [role])).toBe(false);
  });

  it('lets an admin replace or delete a resume file', () => {
    expect(run(Resumes.access?.update, ['admin'])).toBe(true);
    expect(run(Resumes.access?.delete, ['admin'])).toBe(true);
  });

  it.each(['admin', 'editor', 'hr'])('still lets %s read resume files', (role) => {
    expect(run(Resumes.access?.read, [role])).toBe(true);
  });
});

describe('Resumes beforeDelete', () => {
  const hook = Resumes.hooks?.beforeDelete?.[0] as (args: unknown) => Promise<void>;
  const makeReq = (doc: unknown) => ({ payload: { findByID: vi.fn(async () => doc) } });

  it('deletes the stored object before the row goes', async () => {
    const req = makeReq({ id: 11, filename: 'cv.pdf', prefix: 'web/resumes' });
    await hook({ id: 11, req });

    expect(deleteStoredResume).toHaveBeenCalledWith('cv.pdf', 'web/resumes');
  });

  it('stops the delete when storage refuses, so the row still points at the file', async () => {
    deleteStoredResume.mockRejectedValueOnce(new Error('503 from storage'));
    const req = makeReq({ id: 11, filename: 'cv.pdf', prefix: null });

    await expect(hook({ id: 11, req })).rejects.toThrow('503 from storage');
  });

  it('has nothing to delete for a row with no stored file', async () => {
    await hook({ id: 12, req: makeReq({ id: 12, filename: null }) });
    await hook({ id: 13, req: makeReq(null) });

    expect(deleteStoredResume).not.toHaveBeenCalled();
  });
});
