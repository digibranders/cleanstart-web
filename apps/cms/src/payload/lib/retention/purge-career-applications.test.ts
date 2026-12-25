import { NotFound } from 'payload';
import { describe, expect, it, vi } from 'vitest';

import { purgeCareerApplications } from './purge-career-applications';

type Doc = { id: number; resume: number | { id?: number } | null; coverLetterFile?: number | { id?: number } | null };
type Call = { op: 'update' | 'delete'; collection: string; id: number; data?: Record<string, unknown> };

const makePayload = (docs: Doc[], failDeleteOf: number[] = [], goneAlready: number[] = []) => {
  const calls: Call[] = [];
  return {
    calls,
    find: vi.fn(async () => ({ docs })),
    delete: vi.fn(async ({ collection, id }: { collection: string; id: number }) => {
      calls.push({ op: 'delete', collection, id });
      if (goneAlready.includes(id)) throw new NotFound();
      if (failDeleteOf.includes(id)) throw new Error('storage unavailable');
      return { id };
    }),
    update: vi.fn(
      async ({ collection, id, data }: { collection: string; id: number; data: Record<string, unknown> }) => {
        calls.push({ op: 'update', collection, id, data });
        return { id };
      },
    ),
    logger: { error: vi.fn() },
  };
};

const options = { retentionDays: 365, now: new Date('2027-01-01T00:00:00Z') };

describe('purgeCareerApplications', () => {
  it('deletes the resume and the cover letter file, then redacts the row', async () => {
    const payload = makePayload([{ id: 1, resume: 11, coverLetterFile: { id: 12 } }]);
    const result = await purgeCareerApplications(payload as never, options);

    expect(result).toEqual({ redacted: 1, failed: 0 });
    expect(payload.calls.map((c) => `${c.op}:${c.collection}:${c.id}`)).toEqual([
      'delete:resumes:11',
      'delete:resumes:12',
      'update:career-applications:1',
    ]);
  });

  it('clears every personal field and the HR notes, and stamps the row', async () => {
    const payload = makePayload([{ id: 1, resume: 11 }]);
    await purgeCareerApplications(payload as never, options);

    expect(payload.calls.at(-1)?.data).toEqual({
      firstName: null,
      lastName: null,
      email: null,
      phone: null,
      location: null,
      howDidYouHear: null,
      coverLetter: null,
      linkedinUrl: null,
      hrNotes: null,
      ip: null,
      userAgent: null,
      piiRedactedAt: '2027-01-01T00:00:00.000Z',
    });
  });

  it('redacts a row that has no files', async () => {
    const payload = makePayload([{ id: 2, resume: null }]);
    const result = await purgeCareerApplications(payload as never, options);

    expect(result).toEqual({ redacted: 1, failed: 0 });
    expect(payload.calls.map((c) => c.op)).toEqual(['update']);
  });

  it('leaves a row untouched when a file delete fails, so the next run retries it and erasure can still find it', async () => {
    const payload = makePayload(
      [
        { id: 1, resume: 11 },
        { id: 2, resume: 21 },
      ],
      [11],
    );
    const result = await purgeCareerApplications(payload as never, options);

    expect(result).toEqual({ redacted: 1, failed: 1 });
    expect(payload.calls.filter((c) => c.op === 'update').map((c) => c.id)).toEqual([2]);
    expect(payload.logger.error).toHaveBeenCalledTimes(1);
  });

  it('treats a file that is already gone as deleted', async () => {
    const payload = makePayload([{ id: 1, resume: 11, coverLetterFile: 12 }], [], [11]);
    const result = await purgeCareerApplications(payload as never, options);

    expect(result).toEqual({ redacted: 1, failed: 0 });
    expect(payload.logger.error).not.toHaveBeenCalled();
  });

  it('deletes a file once when both links point at it', async () => {
    const payload = makePayload([{ id: 1, resume: 11, coverLetterFile: 11 }]);
    await purgeCareerApplications(payload as never, options);

    expect(payload.calls.filter((c) => c.op === 'delete')).toHaveLength(1);
  });

  it('asks only for rows past the cutoff that are not yet stamped', async () => {
    const payload = makePayload([]);
    await purgeCareerApplications(payload as never, options);

    expect(payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { and: [{ createdAt: { less_than: '2026-01-01T00:00:00.000Z' } }, { piiRedactedAt: { exists: false } }] },
      }),
    );
  });

  it('is a no-op when nothing is expired', async () => {
    const payload = makePayload([]);
    const result = await purgeCareerApplications(payload as never, options);
    expect(result).toEqual({ redacted: 0, failed: 0 });
  });
});
