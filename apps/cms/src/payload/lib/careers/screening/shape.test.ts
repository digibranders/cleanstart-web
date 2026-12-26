import { describe, expect, it } from 'vitest';

import { toScreeningFile, toScreeningRow } from './shape';

const doc = {
  id: 12,
  job: 7,
  jobTitleSnapshot: 'DevOps Engineer',
  jobLocationSnapshot: 'Remote',
  firstName: 'Asha',
  lastName: 'Verma',
  email: 'asha@example.com',
  phone: '+919800000000',
  location: 'Pune',
  howDidYouHear: 'LinkedIn',
  linkedinUrl: 'https://linkedin.com/in/asha',
  coverLetter: 'Hello',
  resume: 40,
  coverLetterFile: null,
  stage: 'new' as const,
  hrNotes: '  ',
  ip: '203.0.113.9',
  userAgent: 'Mozilla',
  honeypot: '',
  consentSnapshot: 'I consent',
  utm: { source: 'x' },
  createdAt: '2026-12-25T07:34:00.000Z',
  updatedAt: '2026-12-25T07:34:00.000Z',
};

const files = new Map([[40, { id: 40, filename: 'Asha_Verma.pdf', mimeType: 'application/pdf', filesize: 284_000 }]]);

describe('toScreeningRow', () => {
  it('returns the trimmed shape the list needs', () => {
    expect(toScreeningRow(doc, files, new Map([['asha@example.com', 2]]))).toEqual({
      id: 12,
      jobId: 7,
      roleTitle: 'DevOps Engineer',
      roleLocation: 'Remote',
      firstName: 'Asha',
      lastName: 'Verma',
      email: 'asha@example.com',
      phone: '+919800000000',
      location: 'Pune',
      howDidYouHear: 'LinkedIn',
      linkedinUrl: 'https://linkedin.com/in/asha',
      appliedAt: '2026-12-25T07:34:00.000Z',
      stage: 'new',
      hasNotes: false,
      removed: false,
      unverified: false,
      resume: { id: 40, filename: 'Asha_Verma.pdf', mimeType: 'application/pdf', filesize: 284_000 },
      coverLetterFile: null,
      otherApplications: 1,
    });
  });

  it('marks an application whose human check did not pass, and not one from before the check was stored', () => {
    expect(toScreeningRow({ ...doc, turnstilePassed: false }, files, new Map()).unverified).toBe(true);
    expect(toScreeningRow({ ...doc, turnstilePassed: null }, files, new Map()).unverified).toBe(false);
  });

  it('never carries the request fingerprint, the spam trap, consent text or attribution', () => {
    const row = toScreeningRow(doc, files, new Map());
    for (const key of ['ip', 'userAgent', 'honeypot', 'consentSnapshot', 'utm', 'coverLetter', 'hrNotes']) {
      expect(row).not.toHaveProperty(key);
    }
  });

  it('copes with an application whose personal data and resume were removed', () => {
    const purged = {
      ...doc,
      firstName: null,
      lastName: null,
      email: null,
      phone: null,
      location: null,
      resume: null,
      piiRedactedAt: '2027-12-26T00:00:00.000Z',
    };
    const row = toScreeningRow(purged, files, new Map());
    expect(row).toMatchObject({ removed: true, resume: null, email: null, otherApplications: 0 });
  });

  it('reads a populated job and file as well as a bare id', () => {
    const row = toScreeningRow({ ...doc, job: { id: 7 }, resume: { id: 40 } }, files, new Map());
    expect(row).toMatchObject({ jobId: 7, resume: { id: 40 } });
  });

  it('flags notes only when there is something written', () => {
    expect(toScreeningRow({ ...doc, hrNotes: 'Call Monday' }, files, new Map()).hasNotes).toBe(true);
  });
});

describe('toScreeningFile', () => {
  it('drops the storage url and prefix', () => {
    const stored = {
      id: 40,
      filename: 'cv.pdf',
      mimeType: 'application/pdf',
      filesize: 10,
      url: '/api/resumes/file/cv.pdf',
      prefix: 'web/resumes',
    };
    const file = toScreeningFile(stored);
    expect(file).toEqual({ id: 40, filename: 'cv.pdf', mimeType: 'application/pdf', filesize: 10 });
  });

  it('is null for a file row with no stored file', () => {
    expect(toScreeningFile({ id: 41, filename: null })).toBeNull();
    expect(toScreeningFile(null)).toBeNull();
  });
});
