import type { BasePayload } from 'payload';

import { type ApplicationFileRefs, deleteApplicationFiles } from '../careers/application-files';

export type PurgeCareerApplicationsOptions = {
  retentionDays: number;
  now?: Date;
};

export type PurgeCareerApplicationsResult = { redacted: number; failed: number };

/**
 * Deletes the resume and cover-letter files and redacts applicant PII (HR's
 * notes about the applicant included) on every
 * career-application older than `retentionDays`. Idempotent: redacted rows
 * (piiRedactedAt set) are excluded by the query, so re-runs skip them.
 *
 * A row whose file could not be deleted still has its personal fields cleared,
 * but is not stamped and is counted in `failed`, so the next run retries it.
 */
export const purgeCareerApplications = async (
  payload: BasePayload,
  options: PurgeCareerApplicationsOptions,
): Promise<PurgeCareerApplicationsResult> => {
  const now = options.now ?? new Date();
  const cutoff = new Date(now.getTime() - options.retentionDays * 24 * 60 * 60 * 1000).toISOString();

  // shortcut: a row whose file delete keeps failing is retried every run and
  // takes a slot in this batch; add a failure counter if `failed` stays above zero.
  const res = await payload.find({
    collection: 'career-applications',
    where: { and: [{ createdAt: { less_than: cutoff } }, { piiRedactedAt: { exists: false } }] },
    limit: 500,
    depth: 0,
    overrideAccess: true,
  });
  const docs = res.docs as unknown as ApplicationFileRefs[];

  let redacted = 0;
  let failed = 0;
  for (const doc of docs) {
    const filesDeleted = await deleteApplicationFiles(payload, doc, 'retention purge');
    await payload.update({
      collection: 'career-applications',
      id: doc.id,
      data: {
        firstName: null,
        lastName: null,
        email: null,
        phone: null,
        location: null,
        howDidYouHear: null,
        coverLetter: null,
        linkedinUrl: null,
        hrNotes: null,
        ip: null,
        userAgent: null,
        ...(filesDeleted ? { piiRedactedAt: now.toISOString() } : {}),
      },
      overrideAccess: true,
    });
    if (filesDeleted) redacted += 1;
    else failed += 1;
  }

  return { redacted, failed };
};
