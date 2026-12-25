import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Screening fields for the hiring portal: where an application stands, HR's
 * notes, and who last moved it. Every existing application starts as `new`.
 *
 * The (job, stage, newest first) index serves the portal's main list: one
 * role, one stage, newest applications at the top.
 *
 * Also registers the audit-log action written when applications are exported.
 * On Postgres 16 `ADD VALUE` is safe in a transaction as long as the new label
 * is not used in it.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_career_applications_stage" AS ENUM('new', 'shortlisted', 'interview', 'offer', 'hired', 'on_hold', 'rejected');
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  ALTER TABLE "career_applications" ADD COLUMN IF NOT EXISTS "stage" "public"."enum_career_applications_stage" DEFAULT 'new' NOT NULL;
  ALTER TABLE "career_applications" ADD COLUMN IF NOT EXISTS "hr_notes" varchar;
  ALTER TABLE "career_applications" ADD COLUMN IF NOT EXISTS "stage_changed_at" timestamp(3) with time zone;
  ALTER TABLE "career_applications" ADD COLUMN IF NOT EXISTS "stage_changed_by_id" integer;
  DO $$ BEGIN
    ALTER TABLE "career_applications" ADD CONSTRAINT "career_applications_stage_changed_by_id_users_id_fk" FOREIGN KEY ("stage_changed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "career_applications_stage_idx" ON "career_applications" USING btree ("stage");
  CREATE INDEX IF NOT EXISTS "career_applications_stage_changed_by_idx" ON "career_applications" USING btree ("stage_changed_by_id");
  CREATE INDEX IF NOT EXISTS "career_applications_job_stage_created_idx" ON "career_applications" USING btree ("job_id", "stage", "created_at" DESC);
  ALTER TYPE "public"."enum_audit_log_action" ADD VALUE IF NOT EXISTS 'career_applications_exported';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // The audit-log label stays: Postgres cannot remove an enum value, and an
  // unused one is harmless.
  await db.execute(sql`
  DROP INDEX IF EXISTS "career_applications_job_stage_created_idx";
  DROP INDEX IF EXISTS "career_applications_stage_changed_by_idx";
  DROP INDEX IF EXISTS "career_applications_stage_idx";
  ALTER TABLE "career_applications" DROP CONSTRAINT IF EXISTS "career_applications_stage_changed_by_id_users_id_fk";
  ALTER TABLE "career_applications" DROP COLUMN IF EXISTS "stage_changed_by_id";
  ALTER TABLE "career_applications" DROP COLUMN IF EXISTS "stage_changed_at";
  ALTER TABLE "career_applications" DROP COLUMN IF EXISTS "hr_notes";
  ALTER TABLE "career_applications" DROP COLUMN IF EXISTS "stage";
  DROP TYPE IF EXISTS "public"."enum_career_applications_stage";`)
}
