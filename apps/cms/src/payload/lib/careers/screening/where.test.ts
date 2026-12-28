import { describe, expect, it } from 'vitest';

import { appliedSince, buildScreeningWhere, searchWords } from './where';

const now = new Date('2026-12-25T10:00:00.000Z'); // 15:30 IST
const opts = { activeJobIds: [1, 2], now };

describe('appliedSince', () => {
  it('has no lower bound for any time', () => {
    expect(appliedSince('any', now)).toBeNull();
  });

  it('starts today at midnight India time, not UTC', () => {
    expect(appliedSince('today', now)).toBe('2026-12-24T18:30:00.000Z');
    // 01:00 IST on the 26th is still the 25th in UTC.
    expect(appliedSince('today', new Date('2026-12-25T19:30:00.000Z'))).toBe('2026-12-25T18:30:00.000Z');
  });

  it('counts back whole days for the rolling ranges', () => {
    expect(appliedSince('7d', now)).toBe('2026-12-18T10:00:00.000Z');
    expect(appliedSince('30d', now)).toBe('2026-11-25T10:00:00.000Z');
  });
});

describe('searchWords', () => {
  it('splits on whitespace and drops blanks', () => {
    expect(searchWords('  asha   verma ')).toEqual(['asha', 'verma']);
    expect(searchWords(undefined)).toEqual([]);
  });

  it('keeps at most six words', () => {
    expect(searchWords('a b c d e f g h')).toHaveLength(6);
  });
});

describe('buildScreeningWhere', () => {
  it('covers every active role when no role is picked', () => {
    expect(buildScreeningWhere({ stage: 'new', applied: 'any' }, opts)).toEqual({
      and: [{ job: { in: [1, 2] } }, { stage: { equals: 'new' } }],
    });
  });

  it('matches nothing when there is no active role, instead of matching everything', () => {
    const where = buildScreeningWhere({ stage: 'all', applied: 'any' }, { activeJobIds: [], now });
    expect(where).toEqual({ and: [{ job: { in: [0] } }] });
  });

  it('narrows to one role, including a closed one', () => {
    const where = buildScreeningWhere({ jobId: 9, stage: 'all', applied: 'any' }, opts);
    expect(where).toEqual({ and: [{ job: { equals: 9 } }] });
  });

  it('adds the applied range', () => {
    const where = buildScreeningWhere({ stage: 'all', applied: '7d' }, opts);
    expect(where.and).toContainEqual({ createdAt: { greater_than_equal: '2026-12-18T10:00:00.000Z' } });
  });

  it('needs every search word to match the name, email, phone or city', () => {
    const where = buildScreeningWhere({ stage: 'all', applied: 'any', q: 'asha verma' }, opts);
    expect(where.and?.slice(1)).toEqual([
      {
        or: [
          { firstName: { contains: 'asha' } },
          { lastName: { contains: 'asha' } },
          { email: { contains: 'asha' } },
          { phone: { contains: 'asha' } },
          { location: { contains: 'asha' } },
        ],
      },
      {
        or: [
          { firstName: { contains: 'verma' } },
          { lastName: { contains: 'verma' } },
          { email: { contains: 'verma' } },
          { phone: { contains: 'verma' } },
          { location: { contains: 'verma' } },
        ],
      },
    ]);
  });

  it('treats % and _ in the search as plain characters', () => {
    const where = buildScreeningWhere({ stage: 'all', applied: 'any', q: '100%_a\\b' }, opts);
    expect(JSON.stringify(where)).toContain(JSON.stringify({ email: { contains: '100\\%\\_a\\\\b' } }));
  });
});
