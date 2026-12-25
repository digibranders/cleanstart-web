import { type BasePayload, NotFound } from 'payload';

type FileRef = number | { id?: number } | null | undefined;

export type ApplicationFileRefs = { id: number; resume?: FileRef; coverLetterFile?: FileRef };

const fileId = (ref: FileRef): number | undefined => (typeof ref === 'object' && ref !== null ? ref.id : (ref ?? undefined));

/**
 * Deletes the resume and cover-letter files of one application. Postgres
 * clears the application's links itself (ON DELETE SET NULL). Returns false
 * when a file could not be deleted: the caller then leaves the application
 * as it is, so the next run tries again instead of orphaning the file. A file
 * that is already gone counts as deleted.
 */
export const deleteApplicationFiles = async (
  payload: BasePayload,
  row: ApplicationFileRefs,
  during: string,
): Promise<boolean> => {
  let allDeleted = true;
  for (const id of new Set([fileId(row.resume), fileId(row.coverLetterFile)])) {
    if (typeof id !== 'number') continue;
    try {
      await payload.delete({ collection: 'resumes', id, overrideAccess: true });
    } catch (err) {
      if (err instanceof NotFound) continue;
      allDeleted = false;
      payload.logger.error(
        { err: err instanceof Error ? err.message : String(err), fileId: id, applicationId: row.id },
        `Application file delete failed during ${during}`,
      );
    }
  }
  return allDeleted;
};
