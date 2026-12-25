import { type PostgresAdapter, sql } from '@payloadcms/db-postgres';
import type { SQL } from '@payloadcms/db-postgres/drizzle';
import type { BasePayload } from 'payload';

import type { ApplicationStage } from '../stages';

export type RoleStatus = 'open' | 'paused' | 'closed';
export type RoleCount = { id: number; title: string; status: RoleStatus; newCount: number; total: number };

type JobDoc = { id: number; title?: string | null; hiringStatus?: string | null; _status?: string | null };

const run = async <Row>(payload: BasePayload, query: SQL): Promise<Row[]> => {
  const result = await (payload.db as unknown as PostgresAdapter).drizzle.execute(query);
  return result.rows as Row[];
};

const loadJobs = async (payload: BasePayload): Promise<JobDoc[]> => {
  const found = await payload.find({
    collection: 'jobs',
    depth: 0,
    pagination: false,
    sort: 'title',
    select: { title: true, hiringStatus: true, _status: true },
    overrideAccess: true,
  });
  return found.docs as unknown as JobDoc[];
};

// A job with no hiring status predates the field and is treated as open.
const statusOf = (job: JobDoc): RoleStatus =>
  job.hiringStatus === 'closed' || job.hiringStatus === 'paused' ? job.hiringStatus : 'open';

/** Every job that is not closed. Applications to a paused role stay in the default queue. */
export const loadActiveJobIds = async (payload: BasePayload): Promise<number[]> =>
  (await loadJobs(payload)).filter((job) => statusOf(job) !== 'closed').map((job) => job.id);

/**
 * Roles for the role picker, with how many applications each has and how many
 * are still New. Leaves out a role with no applications unless it is a live,
 * published posting: a closed role nobody applied to and an unpublished draft
 * are noise in the picker.
 */
export const loadRoleCounts = async (payload: BasePayload): Promise<RoleCount[]> => {
  const [jobs, counts] = await Promise.all([
    loadJobs(payload),
    run<{ job_id: number; total: number; fresh: number }>(
      payload,
      sql`SELECT "job_id", count(*)::int AS "total", (count(*) FILTER (WHERE "stage" = 'new'))::int AS "fresh"
          FROM "career_applications" GROUP BY "job_id"`,
    ),
  ]);
  const byJob = new Map(counts.map((row) => [row.job_id, row]));
  return jobs
    .map((job) => {
      const count = byJob.get(job.id);
      return {
        id: job.id,
        title: job.title ?? `Job ${job.id}`,
        status: statusOf(job),
        newCount: count?.fresh ?? 0,
        total: count?.total ?? 0,
        published: job._status !== 'draft',
      };
    })
    .filter((role) => role.total > 0 || (role.published && role.status !== 'closed'))
    .map(({ published: _published, ...role }) => role);
};

export type MoveStageArgs = {
  ids: number[];
  stage: ApplicationStage;
  actorId: number | null;
  /** When set, a row moves only if it is still in this stage when the write runs. */
  onlyFrom?: ApplicationStage;
};

/**
 * Moves applications to a stage in one statement and returns, for each row that
 * moved, the stage it was in before (what Undo sends back). Rows already in the
 * target stage are skipped, so their stamps stay untouched.
 *
 * Raw SQL on purpose: Payload's bulk update loads and saves each document in
 * turn, which takes minutes for the few thousand rows of a backlog clear. The
 * statement assigns the stage and its stamps and nothing else.
 */
export const moveStage = async (
  payload: BasePayload,
  { ids, stage, actorId, onlyFrom }: MoveStageArgs,
): Promise<{ id: number; stage: ApplicationStage }[]> => {
  if (ids.length === 0) return [];
  const idList = sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );
  const stillIn = onlyFrom ? sql` AND "stage" = ${onlyFrom}::"public"."enum_career_applications_stage"` : sql``;
  const moved = await run<{ id: number; previous: ApplicationStage }>(
    payload,
    sql`WITH "before" AS (
          SELECT "id", "stage" FROM "career_applications"
          WHERE "id" IN (${idList}) AND "stage" <> ${stage}::"public"."enum_career_applications_stage"${stillIn}
          ORDER BY "id"
          FOR UPDATE
        )
        UPDATE "career_applications" AS "c"
        SET "stage" = ${stage}::"public"."enum_career_applications_stage",
            "stage_changed_at" = now(),
            "stage_changed_by_id" = ${actorId},
            "updated_at" = now()
        FROM "before"
        WHERE "c"."id" = "before"."id"
        RETURNING "c"."id" AS "id", "before"."stage" AS "previous"`,
  );
  return moved.map((row) => ({ id: row.id, stage: row.previous }));
};

/**
 * Saves HR's notes on one application: one column, one statement. Returns
 * false when the row does not exist or its personal data was already removed
 * by the retention purge (notes written after that would never be cleared).
 *
 * Not `payload.update`: that reads the document and writes every column back,
 * so a notes save that overlaps a stage move would put the old stage back.
 */
export const saveNotes = async (payload: BasePayload, { id, notes }: { id: number; notes: string | null }): Promise<boolean> => {
  const saved = await run<{ id: number }>(
    payload,
    sql`UPDATE "career_applications" SET "hr_notes" = ${notes}, "updated_at" = now()
        WHERE "id" = ${id} AND "pii_redacted_at" IS NULL RETURNING "id"`,
  );
  return saved.length > 0;
};
