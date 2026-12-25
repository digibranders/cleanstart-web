import { describe, expect, it, vi } from 'vitest';

import { deleteCareerApplicationsByEmail } from './dsar';

type Doc = {
  id: number;
  email?: string;
  resume: number | { id?: number } | null;
  coverLetterFile?: number | { id?: number } | null;
};

const makePayload = (docs: Doc[], failDeleteOf: number[] = []) => {
  const calls: string[] = [];
  return {
    calls,
    find: vi.fn(async () => ({ docs })),
    delete: vi.fn(async ({ collection, id }: { collection: string; id: number }) => {
      calls.push(`${collection}:${id}`);
      if (collection === 'resumes' && failDeleteOf.includes(id)) throw new Error('storage unavailable');
      return { id };
    }),
    logger: { error: vi.fn() },
  };
};

describe('deleteCareerApplicationsByEmail', () => {
  it('deletes the resume and cover letter files, then the application', async () => {
    const payload = makePayload([{ id: 1, email: 'ada@example.com', resume: 11, coverLetterFile: { id: 12 } }]);
    const result = await deleteCareerApplicationsByEmail(payload as never, 'ada@example.com');

    expect(result).toEqual({ deleted: 1, failed: 0 });
    expect(payload.calls).toEqual(['resumes:11', 'resumes:12', 'career-applications:1']);
  });

  it('deletes an application that has no files', async () => {
    const payload = makePayload([{ id: 3, email: 'ada@example.com', resume: null }]);
    const result = await deleteCareerApplicationsByEmail(payload as never, 'ada@example.com');

    expect(result).toEqual({ deleted: 1, failed: 0 });
    expect(payload.calls).toEqual(['career-applications:3']);
  });

  it('keeps an application whose file could not be deleted, so the erasure can be run again', async () => {
    const payload = makePayload(
      [
        { id: 1, email: 'ada@example.com', resume: 11 },
        { id: 2, email: 'ada@example.com', resume: 22 },
      ],
      [11],
    );
    const result = await deleteCareerApplicationsByEmail(payload as never, 'ada@example.com');

    expect(result).toEqual({ deleted: 1, failed: 1 });
    expect(payload.calls).not.toContain('career-applications:1');
    expect(payload.calls).toContain('career-applications:2');
    expect(payload.logger.error).toHaveBeenCalledTimes(1);
  });

  it('finds an application whatever the letter case of the stored email', async () => {
    const payload = makePayload([{ id: 4, email: 'Ada@Example.com', resume: null }]);
    const result = await deleteCareerApplicationsByEmail(payload as never, 'ada@example.com');

    expect(result).toEqual({ deleted: 1, failed: 0 });
    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: { contains: 'ada@example.com' } } }),
    );
  });

  it('never deletes an application whose email only contains the one asked for', async () => {
    const payload = makePayload([
      { id: 5, email: 'nada@example.com', resume: 51 },
      { id: 6, email: 'ada@example.com.au', resume: 61 },
    ]);
    const result = await deleteCareerApplicationsByEmail(payload as never, 'ada@example.com');

    expect(result).toEqual({ deleted: 0, failed: 0 });
    expect(payload.delete).not.toHaveBeenCalled();
  });

  it('treats _ and % in the address as plain characters', async () => {
    const payload = makePayload([]);
    await deleteCareerApplicationsByEmail(payload as never, 'a_b%c@example.com');

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: { contains: 'a\\_b\\%c@example.com' } } }),
    );
  });
});
