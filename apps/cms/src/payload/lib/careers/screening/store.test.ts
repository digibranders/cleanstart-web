import { PgDialect } from '@payloadcms/db-postgres/drizzle/pg-core';
import type { SQL } from '@payloadcms/db-postgres/drizzle';
import { describe, expect, it, vi } from 'vitest';

import { loadActiveJobIds, loadRoleCounts, moveStage, saveNotes } from './store';

const render = (query: SQL): { sql: string; params: unknown[] } => new PgDialect().sqlToQuery(query);

const makePayload = (rows: unknown[] = [], jobs: unknown[] = []) => {
  const execute = vi.fn(async (_query: SQL) => ({ rows }));
  return {
    execute,
    // Like the real adapter: a column that was not selected is not returned.
    find: vi.fn(async ({ select }: { select: Record<string, true> }) => ({
      docs: (jobs as Record<string, unknown>[]).map((job) =>
        Object.fromEntries(Object.entries(job).filter(([key]) => key === 'id' || select[key])),
      ),
    })),
    db: { drizzle: { execute } },
  };
};

describe('moveStage', () => {
  it('moves the given ids in one statement and returns what each stage was before', async () => {
    const payload = makePayload([
      { id: 3, previous: 'new' },
      { id: 4, previous: 'on_hold' },
    ]);
    const moved = await moveStage(payload as never, { ids: [3, 4], stage: 'shortlisted', actorId: 9 });

    expect(moved).toEqual([
      { id: 3, stage: 'new' },
      { id: 4, stage: 'on_hold' },
    ]);
    expect(payload.execute).toHaveBeenCalledTimes(1);
    const { sql, params } = render(payload.execute.mock.calls[0]?.[0] as SQL);
    expect(params).toEqual([3, 4, 'shortlisted', 'shortlisted', 9]);
    expect(sql).toContain('FOR UPDATE');
    expect(sql).toContain('"stage_changed_at" = now()');
    expect(sql).toContain('"updated_at" = now()');
  });

  it('writes only the stage and its stamps, never an applicant field', async () => {
    const payload = makePayload();
    await moveStage(payload as never, { ids: [3], stage: 'rejected', actorId: 9 });

    const { sql } = render(payload.execute.mock.calls[0]?.[0] as SQL);
    const assignments = sql.slice(sql.indexOf('SET'), sql.indexOf('FROM "before"'));
    expect(assignments.match(/"[a-z_]+" =/g)).toEqual([
      '"stage" =',
      '"stage_changed_at" =',
      '"stage_changed_by_id" =',
      '"updated_at" =',
    ]);
  });

  it('skips rows already in the target stage, so their stamps stay as they were', async () => {
    const payload = makePayload();
    await moveStage(payload as never, { ids: [3], stage: 'rejected', actorId: 9 });

    expect(render(payload.execute.mock.calls[0]?.[0] as SQL).sql).toContain('"stage" <> $2');
  });

  it('with onlyFrom, moves a row only if it is still in that stage when the write runs', async () => {
    const payload = makePayload();
    await moveStage(payload as never, { ids: [3], stage: 'on_hold', actorId: null, onlyFrom: 'new' });

    const { sql, params } = render(payload.execute.mock.calls[0]?.[0] as SQL);
    expect(params).toEqual([3, 'on_hold', 'new', 'on_hold', null]);
    expect(sql).toContain('AND "stage" = $3');
  });

  it('does not touch the database for an empty list', async () => {
    const payload = makePayload();
    expect(await moveStage(payload as never, { ids: [], stage: 'rejected', actorId: 9 })).toEqual([]);
    expect(payload.execute).not.toHaveBeenCalled();
  });
});

describe('moveStage locking', () => {
  it('locks rows in id order, so two overlapping bulk moves cannot deadlock', async () => {
    const payload = makePayload([]);
    await moveStage(payload as never, { ids: [9, 3], stage: 'rejected', actorId: 9 });

    expect(render(payload.execute.mock.calls[0]?.[0] as SQL).sql).toMatch(/ORDER BY "id"\s+FOR UPDATE/);
  });
});

describe('saveNotes', () => {
  it('writes the notes column of one row and nothing else, so it cannot undo a stage move made meanwhile', async () => {
    const payload = makePayload([{ id: 3 }]);

    expect(await saveNotes(payload as never, { id: 3, notes: 'Call Monday' })).toBe(true);
    const { sql, params } = render(payload.execute.mock.calls[0]?.[0] as SQL);
    const assigned = [...(sql.split(' WHERE ')[0] ?? '').matchAll(/"([a-z_]+)" = /g)].map((m) => m[1]);
    expect(assigned).toEqual(['hr_notes', 'updated_at']);
    expect(params).toEqual(['Call Monday', 3]);
  });

  it('refuses a row whose personal data the retention purge already removed', async () => {
    const payload = makePayload([]);

    expect(await saveNotes(payload as never, { id: 3, notes: 'x' })).toBe(false);
    expect(render(payload.execute.mock.calls[0]?.[0] as SQL).sql).toContain('"pii_redacted_at" IS NULL');
  });

  it('stores cleared notes as null', async () => {
    const payload = makePayload([{ id: 3 }]);
    await saveNotes(payload as never, { id: 3, notes: null });

    expect(render(payload.execute.mock.calls[0]?.[0] as SQL).params).toEqual([null, 3]);
  });
});

const jobs = [
  { id: 1, title: 'DevOps Engineer', hiringStatus: 'open', _status: 'published' },
  { id: 2, title: 'Account Executive', hiringStatus: 'paused', _status: 'published' },
  { id: 3, title: 'Old role', hiringStatus: 'closed', _status: 'published' },
  { id: 4, title: 'Closed, never applied to', hiringStatus: 'closed', _status: 'published' },
  { id: 5, title: 'Unset status', _status: 'published' },
  { id: 6, title: 'Draft posting', hiringStatus: 'open', _status: 'draft' },
];

describe('loadActiveJobIds', () => {
  it('treats paused and unset as active, and only closed as inactive', async () => {
    const payload = makePayload([], jobs);
    expect(await loadActiveJobIds(payload as never)).toEqual([1, 2, 5, 6]);
  });
});

describe('loadRoleCounts', () => {
  it('lists each role with its status, New count and total', async () => {
    const payload = makePayload(
      [
        { job_id: 1, total: 40, fresh: 31 },
        { job_id: 3, total: 12, fresh: 0 },
      ],
      jobs,
    );
    const roles = await loadRoleCounts(payload as never);

    expect(roles).toContainEqual({ id: 1, title: 'DevOps Engineer', status: 'open', newCount: 31, total: 40 });
    expect(roles).toContainEqual({ id: 2, title: 'Account Executive', status: 'paused', newCount: 0, total: 0 });
    expect(roles).toContainEqual({ id: 3, title: 'Old role', status: 'closed', newCount: 0, total: 12 });
    expect(roles).toContainEqual({ id: 5, title: 'Unset status', status: 'open', newCount: 0, total: 0 });
  });

  it('leaves out a closed role nobody applied to and a draft posting with no applications', async () => {
    const payload = makePayload([], jobs);
    const ids = (await loadRoleCounts(payload as never)).map((role) => role.id);

    expect(ids).not.toContain(4);
    expect(ids).not.toContain(6);
  });
});
