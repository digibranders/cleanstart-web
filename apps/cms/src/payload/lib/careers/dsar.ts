import type { BasePayload } from 'payload';

import { type ApplicationFileRefs, deleteApplicationFiles } from './application-files';

export type DeleteCareerApplicationsResult = { deleted: number; failed: number };

/**
 * GDPR Art. 17 erasure for career applications: for every application matching
 * the email, deletes its resume and cover-letter files, then the application.
 * An application whose file could not be deleted is kept and counted in
 * `failed`, so running the erasure again finds it.
 */
export const deleteCareerApplicationsByEmail = async (
  payload: BasePayload,
  email: string,
): Promise<DeleteCareerApplicationsResult> => {
  const res = await payload.find({
    collection: 'career-applications',
    where: { email: { equals: email } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  });
  const docs = res.docs as unknown as ApplicationFileRefs[];

  let deleted = 0;
  let failed = 0;
  for (const doc of docs) {
    if (!(await deleteApplicationFiles(payload, doc, 'DSAR erasure'))) {
      failed += 1;
      continue;
    }
    await payload.delete({ collection: 'career-applications', id: doc.id, overrideAccess: true });
    deleted += 1;
  }

  return { deleted, failed };
};
