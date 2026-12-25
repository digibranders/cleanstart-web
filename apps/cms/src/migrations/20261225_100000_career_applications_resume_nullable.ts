import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Lets a resume file be deleted.
 *
 * `career_applications.resume_id` was NOT NULL with ON DELETE SET NULL. Deleting
 * a resume that an application points to made Postgres try to clear the link,
 * which the NOT NULL then refused. The retention purge and the erasure-by-email
 * path both delete the resume while the application still points to it, so
 * neither could remove a file.
 *
 * DROP NOT NULL is a no-op on a column that is already nullable.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "career_applications" ALTER COLUMN "resume_id" DROP NOT NULL;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Once a resume has been deleted its application has no link, and SET NOT
  // NULL would fail the whole run. Restore the constraint only while it holds.
  await db.execute(sql`
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM "career_applications" WHERE "resume_id" IS NULL) THEN
      ALTER TABLE "career_applications" ALTER COLUMN "resume_id" SET NOT NULL;
    ELSE
      RAISE NOTICE 'career_applications.resume_id stays nullable: some applications have no resume';
    END IF;
  END $$;`)
}
