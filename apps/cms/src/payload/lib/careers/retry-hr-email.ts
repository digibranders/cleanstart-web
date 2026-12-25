import type { BasePayload } from 'payload';

import { type BrevoAttachment, sendBrevoEmail } from '../email/brevo';
import { buildHrApplicationEmail } from './hr-email';
import { readStoredResume } from './resume-store';

type StoredFile = { filename?: string | null; prefix?: string | null } | number | null | undefined;

type ApplicationRow = {
  id: number;
  jobTitleSnapshot: string;
  jobLocationSnapshot?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  howDidYouHear?: string | null;
  coverLetter?: string | null;
  linkedinUrl?: string | null;
  resume?: StoredFile;
  coverLetterFile?: StoredFile;
  emailDelivery?: { error?: string | null } | null;
};

// Failures that say nothing about the message itself: Brevo did not answer, was
// overloaded, or refused the caller (401 is the "unrecognised IP" block, which
// clears once the IP is allowed). Any other 4xx means Brevo read the message
// and refused it, so sending it again would be refused again.
const RETRYABLE = /^(timeout$|network:|Brevo (401|429|5\d\d):)/;

const SCAN_LIMIT = 100;

const toAttachment = async (file: StoredFile): Promise<BrevoAttachment | null> => {
  if (!file || typeof file === 'number' || !file.filename) return null;
  const bytes = await readStoredResume(file.filename, file.prefix);
  return bytes ? { name: file.filename, content: bytes.toString('base64') } : null;
};

/**
 * Re-sends the HR notification for applications whose first send failed.
 *
 * The apply endpoint makes one attempt and stores the outcome on the row. When
 * Brevo stops answering it does so for minutes at a time (on 2026-12-24 every
 * send between 03:12 and 04:01 UTC timed out), so a second attempt inside the
 * same request fails too. This runs later, from the stored row and the stored
 * files.
 *
 * A timeout does not prove Brevo dropped the message, so HR can receive the
 * same notification twice. That is the accepted cost of never losing one.
 */
export const retryHrEmails = async (
  payload: BasePayload,
  cfg: { hrEmail: string; maxAgeHours: number; maxPerRun: number },
): Promise<{ scanned: number; retried: number; synced: number; failed: number }> => {
  const cutoff = new Date(Date.now() - cfg.maxAgeHours * 3_600_000).toISOString();
  const found = await payload.find({
    collection: 'career-applications',
    // The age window is the attempt cap: a row that keeps failing stops being
    // picked up once it is older than maxAgeHours.
    where: {
      and: [
        { 'emailDelivery.status': { equals: 'failed' } },
        { turnstilePassed: { equals: true } },
        { piiRedactedAt: { exists: false } },
        { createdAt: { greater_than: cutoff } },
      ],
    },
    sort: 'createdAt',
    limit: SCAN_LIMIT,
    depth: 1,
    overrideAccess: true,
  });
  const rows = found.docs as unknown as ApplicationRow[];
  let retried = 0;
  let synced = 0;
  let failed = 0;

  for (const row of rows) {
    if (retried >= cfg.maxPerRun) break;
    if (!RETRYABLE.test(row.emailDelivery?.error ?? '')) continue;

    // No resume means it was deleted by an erasure or the purge: say nothing more about this applicant.
    if (row.resume == null) continue;
    const files = [row.resume, row.coverLetterFile].filter((file) => file != null);
    const loaded = await Promise.all(files.map(toAttachment));
    const attachments = loaded.filter((attachment) => attachment !== null);
    if (attachments.length !== files.length) {
      payload.logger.warn({ applicationId: row.id }, 'HR email retry skipped: stored resume could not be read');
      continue;
    }

    const fullName = `${row.firstName ?? ''} ${row.lastName ?? ''}`.trim();
    const { subject, htmlContent } = buildHrApplicationEmail({
      jobTitle: row.jobTitleSnapshot,
      jobLocation: row.jobLocationSnapshot ?? undefined,
      firstName: row.firstName ?? '',
      lastName: row.lastName ?? '',
      email: row.email ?? '',
      phone: row.phone ?? undefined,
      location: row.location ?? undefined,
      howDidYouHear: row.howDidYouHear ?? undefined,
      coverLetter: row.coverLetter ?? undefined,
      coverLetterAttached: row.coverLetterFile != null,
      linkedinUrl: row.linkedinUrl ?? undefined,
    });

    retried += 1;
    const result = await sendBrevoEmail({
      ...(process.env.CAREERS_SENDER_EMAIL ? { senderEmail: process.env.CAREERS_SENDER_EMAIL } : {}),
      ...(process.env.CAREERS_SENDER_NAME ? { senderName: process.env.CAREERS_SENDER_NAME } : {}),
      to: [{ email: cfg.hrEmail }],
      ...(row.email ? { replyTo: { email: row.email, name: fullName } } : {}),
      subject,
      htmlContent,
      attachments,
    });
    if (result.status === 'synced') synced += 1;
    else failed += 1;

    await payload.update({
      collection: 'career-applications',
      id: row.id,
      data: {
        emailDelivery: {
          status: result.status,
          messageId: result.status === 'synced' ? (result.messageId ?? null) : null,
          error: result.status === 'failed' ? result.error : null,
        },
      },
      overrideAccess: true,
    });

    // Brevo is still not answering. Every further send would wait out the same
    // timeout, so leave the rest for the next run.
    if (result.status === 'failed' && result.error === 'timeout') break;
  }

  return { scanned: rows.length, retried, synced, failed };
};
