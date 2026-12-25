import type { BasePayload } from 'payload';

import { type ApplicationFileRefs, deleteApplicationFiles } from './application-files';
import { escapeLike } from './escape-like';

export type DeleteCareerApplicationsResult = { deleted: number; failed: number };

/**
 * GDPR Art. 17 erasure for career applications: for every application matching
 * the email, deletes its resume and cover-letter files, then the application.
 * An application whose file could not be deleted is kept and counted in
 * `failed`, so running the erasure again finds it.
 *
 * Emails are stored as the applicant typed them, and Payload has no
 * case-insensitive `equals`. The query therefore over-fetches with a
 * case-insensitive `contains`, and the exact comparison happens here.
 */
export const deleteCareerApplicationsByEmail = async (
  payload: BasePayload,
  email: string,
): Promise<DeleteCareerApplicationsResult> => {
  const res = await payload.find({
    collection: 'career-applications',
    where: { email: { contains: escapeLike(email) } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  });
  const wanted = email.toLowerCase();
  const docs = (res.docs as unknown as (ApplicationFileRefs & { email?: string | null })[]).filter(
    (doc) => doc.email?.toLowerCase() === wanted,
  );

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
