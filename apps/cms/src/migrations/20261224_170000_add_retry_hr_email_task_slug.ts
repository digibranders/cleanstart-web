import { type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Registers the `retryHrEmail` task slug on both job enums.
 *
 * Payload keeps two: one for `payload_jobs.task_slug` and one for
 * `payload_jobs_log.task_slug`. A slug missing from the first cannot be queued;
 * a slug missing from the second makes a task that succeeded get recorded as
 * failed and retried (see 20261026_120000_add_missing_job_log_task_slugs).
 *
 * `IF NOT EXISTS` keeps it idempotent. On Postgres 16 `ADD VALUE` is safe in a
 * transaction as long as the new label is not used in it, and this migration
 * only adds labels.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE IF NOT EXISTS 'retryHrEmail';
    ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE IF NOT EXISTS 'retryHrEmail';`)
}

export async function down(): Promise<void> {
  // Postgres cannot remove a value from an enum type. An unused label is
  // harmless, and dropping the task is a code-only change.
}
