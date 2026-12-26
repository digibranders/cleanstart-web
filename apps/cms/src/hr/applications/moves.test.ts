import { describe, expect, it } from 'vitest';

import type { ScreeningRow } from '../../payload/lib/careers/screening/shape';

import { type ListData, applyMove, chunk, groupByStage, neighbourOf } from './moves';

const row = (id: number, stage: ScreeningRow['stage'] = 'new'): ScreeningRow => ({
  id,
  jobId: 1,
  roleTitle: 'DevOps Engineer',
  roleLocation: null,
  firstName: 'Asha',
  lastName: 'Verma',
  email: null,
  phone: null,
  location: null,
  howDidYouHear: null,
  linkedinUrl: null,
  appliedAt: '2026-12-25T07:34:00.000Z',
  stage,
  hasNotes: false,
  removed: false,
  unverified: false,
  resume: null,
  coverLetterFile: null,
  otherApplications: 0,
});

const counts = { new: 10, shortlisted: 2, interview: 0, offer: 0, hired: 0, on_hold: 1, rejected: 4 };
const list = (over: Partial<ListData> = {}): ListData => ({ rows: [row(1), row(2), row(3)], total: 10, stageCounts: counts, ...over });

describe('applyMove', () => {
  it('takes the row out of a single-stage view and moves it between the counts', () => {
    const after = applyMove(list(), [2], 'shortlisted', 'new');
    expect(after.rows.map((r) => r.id)).toEqual([1, 3]);
    expect(after.total).toBe(9);
    expect(after.stageCounts).toEqual({ ...counts, new: 9, shortlisted: 3 });
  });

  it('keeps the row in the All view and shows its new stage', () => {
    const after = applyMove(list(), [2], 'rejected', 'all');
    expect(after.rows.map((r) => r.stage)).toEqual(['new', 'rejected', 'new']);
    expect(after.total).toBe(10);
    expect(after.stageCounts).toEqual({ ...counts, new: 9, rejected: 5 });
  });

  it('leaves rows already in that stage, and ids that are not on this page, alone', () => {
    const start = list({ rows: [row(1, 'rejected'), row(2)] });
    const after = applyMove(start, [1, 99], 'rejected', 'all');
    expect(after).toEqual(start);
  });
});

describe('neighbourOf', () => {
  const rows = [row(1), row(2), row(3), row(4)];

  it('picks the next row that stays', () => {
    expect(neighbourOf(rows, 2, [2])).toBe(3);
    expect(neighbourOf(rows, 2, [2, 3])).toBe(4);
  });

  it('falls back to the row before at the end of the list, and to nothing when the list empties', () => {
    expect(neighbourOf(rows, 4, [4])).toBe(3);
    expect(neighbourOf([row(1)], 1, [1])).toBeNull();
  });

  it('gives nothing for a candidate who is not in the list', () => {
    expect(neighbourOf(rows, 77, [77])).toBeNull();
  });
});

describe('groupByStage', () => {
  it('turns what the server says each row was before into one request per stage', () => {
    expect(
      groupByStage([
        { id: 1, stage: 'new' },
        { id: 2, stage: 'on_hold' },
        { id: 3, stage: 'new' },
      ]),
    ).toEqual([
      { stage: 'new', ids: [1, 3] },
      { stage: 'on_hold', ids: [2] },
    ]);
  });
});

describe('chunk', () => {
  it('splits a long list to fit the server limit', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
  });
});
