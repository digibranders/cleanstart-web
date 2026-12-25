import { describe, expect, it } from 'vitest';

import { CsvQuerySchema, ScreeningQuerySchema, ScreeningUpdateSchema } from './schema';

describe('ScreeningQuerySchema', () => {
  it('opens on New, any time, newest first, page 1', () => {
    expect(ScreeningQuerySchema.parse({})).toEqual({ stage: 'new', applied: 'any', page: 1, sort: 'newest' });
  });

  it('trims the search text and treats blank as no search', () => {
    expect(ScreeningQuerySchema.parse({ q: '  asha  ' }).q).toBe('asha');
    expect(ScreeningQuerySchema.parse({ q: '   ' }).q).toBeUndefined();
  });

  it('rejects search text over 100 characters', () => {
    expect(ScreeningQuerySchema.safeParse({ q: 'a'.repeat(101) }).success).toBe(false);
  });

  it('rejects unknown keys, so an email in the body fails instead of being ignored', () => {
    expect(ScreeningQuerySchema.safeParse({ email: 'x@example.com' }).success).toBe(false);
  });

  it.each([{ stage: 'archived' }, { applied: '90d' }, { page: 0 }, { page: 1.5 }, { jobId: 'abc' }, { sort: 'name' }])(
    'rejects %j',
    (body) => {
      expect(ScreeningQuerySchema.safeParse(body).success).toBe(false);
    },
  );
});

describe('ScreeningUpdateSchema', () => {
  it('accepts a stage change for a list of ids', () => {
    const parsed = ScreeningUpdateSchema.parse({ target: { ids: [3, 4] }, change: { stage: 'shortlisted' } });
    expect(parsed).toEqual({ target: { ids: [3, 4] }, change: { stage: 'shortlisted' } });
  });

  it('accepts a stage change for everything matching a filter with one stage', () => {
    const body = { target: { filter: { jobId: 7, stage: 'new', applied: '30d' } }, change: { stage: 'on_hold' } };
    expect(ScreeningUpdateSchema.safeParse(body).success).toBe(true);
  });

  it('refuses a filter move to the stage it already names, which could never finish', () => {
    const body = { target: { filter: { stage: 'new' } }, change: { stage: 'new' } };
    expect(ScreeningUpdateSchema.safeParse(body).success).toBe(false);
  });

  it('refuses an id no database row can have', () => {
    const body = { target: { ids: [2147483648] }, change: { stage: 'rejected' } };
    expect(ScreeningUpdateSchema.safeParse(body).success).toBe(false);
    expect(ScreeningUpdateSchema.safeParse({ ...body, target: { ids: [2147483647] } }).success).toBe(true);
  });

  it('refuses a filter target across all stages or with no stage', () => {
    for (const filter of [{ stage: 'all' }, {}]) {
      expect(ScreeningUpdateSchema.safeParse({ target: { filter }, change: { stage: 'on_hold' } }).success).toBe(false);
    }
  });

  it('caps a list at 200 ids and refuses an empty one', () => {
    const ids = Array.from({ length: 201 }, (_, i) => i + 1);
    expect(ScreeningUpdateSchema.safeParse({ target: { ids }, change: { stage: 'rejected' } }).success).toBe(false);
    expect(ScreeningUpdateSchema.safeParse({ target: { ids: [] }, change: { stage: 'rejected' } }).success).toBe(false);
  });

  it('takes notes for exactly one application', () => {
    expect(ScreeningUpdateSchema.safeParse({ target: { ids: [3] }, change: { hrNotes: 'Call Monday' } }).success).toBe(true);
    expect(ScreeningUpdateSchema.safeParse({ target: { ids: [3, 4] }, change: { hrNotes: 'x' } }).success).toBe(false);
    expect(
      ScreeningUpdateSchema.safeParse({ target: { filter: { stage: 'new' } }, change: { hrNotes: 'x' } }).success,
    ).toBe(false);
  });

  it('caps notes at 5,000 characters', () => {
    const body = { target: { ids: [3] }, change: { hrNotes: 'a'.repeat(5001) } };
    expect(ScreeningUpdateSchema.safeParse(body).success).toBe(false);
  });

  it('refuses a change that changes nothing', () => {
    expect(ScreeningUpdateSchema.safeParse({ target: { ids: [3] }, change: {} }).success).toBe(false);
  });

  it.each([
    { target: { ids: [3] }, change: { stage: 'rejected', email: 'x@example.com' } },
    { target: { ids: [3] }, change: { stage: 'rejected' }, firstName: 'X' },
    { target: { ids: [3], filter: { stage: 'new' } }, change: { stage: 'rejected' } },
  ])('refuses a body that carries anything else: %j', (body) => {
    expect(ScreeningUpdateSchema.safeParse(body).success).toBe(false);
  });
});

describe('CsvQuerySchema', () => {
  it('reads ids and enum values from the query string', () => {
    expect(CsvQuerySchema.parse({ job: '7', stage: 'shortlisted', applied: '7d' })).toEqual({
      jobId: 7,
      stage: 'shortlisted',
      applied: '7d',
    });
  });

  it('defaults to every stage and any time across active roles', () => {
    expect(CsvQuerySchema.parse({})).toEqual({ stage: 'all', applied: 'any' });
  });

  it('refuses anything else', () => {
    expect(CsvQuerySchema.safeParse({ job: 'abc' }).success).toBe(false);
    expect(CsvQuerySchema.safeParse({ q: 'asha' }).success).toBe(false);
  });
});
