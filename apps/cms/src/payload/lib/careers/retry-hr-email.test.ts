import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sendBrevoEmail = vi.fn();
vi.mock('../email/brevo', () => ({
  sendBrevoEmail: (...a: unknown[]) => sendBrevoEmail(...a),
}));

const readStoredResume = vi.fn();
vi.mock('./resume-store', () => ({
  readStoredResume: (...a: unknown[]) => readStoredResume(...a),
}));

import { retryHrEmails } from './retry-hr-email';

const row = (id: number, error: string) => ({
  id,
  jobTitleSnapshot: 'Platform Engineer',
  jobLocationSnapshot: 'Remote',
  firstName: 'Priya',
  lastName: 'Nair',
  email: 'priya.nair@example.com',
  resume: { id: 40 + id, filename: `cv-${id}.pdf` },
  coverLetterFile: null,
  emailDelivery: { status: 'failed', error },
});

const makePayload = (docs: unknown[]) => ({
  find: vi.fn().mockResolvedValue({ docs }),
  update: vi.fn().mockResolvedValue({}),
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
});

const cfg = { hrEmail: 'hr@example.com', maxAgeHours: 24, maxPerRun: 10 };

beforeEach(() => {
  sendBrevoEmail.mockResolvedValue({ status: 'synced', messageId: 'm-1' });
  readStoredResume.mockResolvedValue(Buffer.from('pdf-bytes'));
});
afterEach(() => {
  vi.clearAllMocks();
});

describe('retryHrEmails', () => {
  it('resends a timed-out HR email with the stored resume attached and marks the row sent', async () => {
    const payload = makePayload([row(7, 'timeout')]);

    const result = await retryHrEmails(payload as never, cfg);

    expect(result).toEqual({ scanned: 1, retried: 1, synced: 1, failed: 0 });
    const sent = sendBrevoEmail.mock.calls[0]?.[0];
    expect(sent.to).toEqual([{ email: 'hr@example.com' }]);
    expect(sent.replyTo).toEqual({ email: 'priya.nair@example.com', name: 'Priya Nair' });
    expect(sent.subject).toContain('Platform Engineer');
    expect(sent.attachments).toEqual([
      { name: 'cv-7.pdf', content: Buffer.from('pdf-bytes').toString('base64') },
    ]);
    expect(payload.update).toHaveBeenCalledWith({
      collection: 'career-applications',
      id: 7,
      data: { emailDelivery: { status: 'synced', messageId: 'm-1', error: null } },
      overrideAccess: true,
    });
  });

  it('only looks at failed, human-submitted, unredacted applications inside the age window', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-24T12:00:00.000Z') });
    const payload = makePayload([]);

    await retryHrEmails(payload as never, cfg);

    expect(payload.find.mock.calls[0]?.[0].where).toEqual({
      and: [
        { 'emailDelivery.status': { equals: 'failed' } },
        { turnstilePassed: { equals: true } },
        { piiRedactedAt: { exists: false } },
        { createdAt: { greater_than: '2026-12-23T12:00:00.000Z' } },
      ],
    });
    vi.useRealTimers();
  });

  it('does not resend an email Brevo read and refused', async () => {
    const payload = makePayload([row(8, 'Brevo 400: {"message":"invalid attachment"}')]);

    const result = await retryHrEmails(payload as never, cfg);

    expect(result.retried).toBe(0);
    expect(sendBrevoEmail).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });

  it('stops the run when Brevo times out again, leaving later rows for the next run', async () => {
    sendBrevoEmail.mockResolvedValue({ status: 'failed', error: 'timeout' });
    const payload = makePayload([row(1, 'timeout'), row(2, 'timeout')]);

    const result = await retryHrEmails(payload as never, cfg);

    expect(result).toEqual({ scanned: 2, retried: 1, synced: 0, failed: 1 });
    expect(sendBrevoEmail).toHaveBeenCalledTimes(1);
    expect(payload.update.mock.calls[0]?.[0].data.emailDelivery).toEqual({
      status: 'failed',
      messageId: null,
      error: 'timeout',
    });
  });

  it('sends at most maxPerRun emails in one run', async () => {
    const payload = makePayload([row(1, 'timeout'), row(2, 'network: reset'), row(3, 'Brevo 503: busy')]);

    const result = await retryHrEmails(payload as never, { ...cfg, maxPerRun: 2 });

    expect(result.retried).toBe(2);
    expect(sendBrevoEmail).toHaveBeenCalledTimes(2);
  });

  it('never emails HR about an application whose resume was deleted', async () => {
    const payload = makePayload([{ ...row(9, 'timeout'), resume: null }]);

    const result = await retryHrEmails(payload as never, cfg);

    expect(result.retried).toBe(0);
    expect(sendBrevoEmail).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });

  it('leaves the row untouched when the resume cannot be read, so a later run tries again', async () => {
    readStoredResume.mockResolvedValue(null);
    const payload = makePayload([row(9, 'timeout')]);

    const result = await retryHrEmails(payload as never, cfg);

    expect(result.retried).toBe(0);
    expect(sendBrevoEmail).not.toHaveBeenCalled();
    expect(payload.update).not.toHaveBeenCalled();
  });

  it('reads each file under the storage prefix saved on its own document', async () => {
    const stored = { ...row(6, 'timeout'), resume: { id: 46, filename: 'cv-6.pdf', prefix: 'web/careers' } };
    const payload = makePayload([stored]);

    await retryHrEmails(payload as never, cfg);

    expect(readStoredResume).toHaveBeenCalledWith('cv-6.pdf', 'web/careers');
  });

  it('attaches the cover-letter file when the application has one', async () => {
    const withCover = { ...row(5, 'timeout'), coverLetterFile: { id: 77, filename: 'cover-5.pdf' } };
    const payload = makePayload([withCover]);

    await retryHrEmails(payload as never, cfg);

    const sent = sendBrevoEmail.mock.calls[0]?.[0];
    expect(sent.attachments.map((a: { name: string }) => a.name)).toEqual(['cv-5.pdf', 'cover-5.pdf']);
  });
});
