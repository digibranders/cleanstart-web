import { type ApplicationStage, isApplicationStage } from '../stages';

type Ref = number | { id?: number | null } | null | undefined;

const refId = (ref: Ref): number | null => (typeof ref === 'number' ? ref : (ref?.id ?? null));

export type ScreeningFile = { id: number; filename: string; mimeType: string; filesize: number };

export type ScreeningRow = {
  id: number;
  jobId: number | null;
  roleTitle: string;
  roleLocation: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  howDidYouHear: string | null;
  linkedinUrl: string | null;
  appliedAt: string;
  stage: ApplicationStage;
  hasNotes: boolean;
  /** True once the retention purge has cleared the personal data and files. */
  removed: boolean;
  /** The human check did not pass in the applicant's browser. */
  unverified: boolean;
  resume: ScreeningFile | null;
  coverLetterFile: ScreeningFile | null;
  /** Other applications from the same email, any role. */
  otherApplications: number;
};

export type OtherApplication = { id: number; roleTitle: string; appliedAt: string; stage: ApplicationStage };

export type ScreeningDetail = ScreeningRow & {
  coverLetter: string | null;
  notes: string;
  stageChangedAt: string | null;
  stageChangedBy: string | null;
  others: OtherApplication[];
};

/** The stored fields the screening routes read. Everything else on the document is ignored. */
export type ApplicationDoc = {
  id: number;
  job?: Ref;
  jobTitleSnapshot?: string | null;
  jobLocationSnapshot?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  howDidYouHear?: string | null;
  linkedinUrl?: string | null;
  coverLetter?: string | null;
  resume?: Ref;
  coverLetterFile?: Ref;
  stage?: string | null;
  hrNotes?: string | null;
  stageChangedAt?: string | null;
  stageChangedBy?: Ref;
  piiRedactedAt?: string | null;
  turnstilePassed?: boolean | null;
  createdAt: string;
};

export type FileDoc = {
  id: number;
  filename?: string | null;
  mimeType?: string | null;
  filesize?: number | null;
};

/** Never includes the storage url: Payload's file url carries the applicant's own filename. */
export const toScreeningFile = (doc: FileDoc | null | undefined): ScreeningFile | null =>
  doc?.filename
    ? {
        id: doc.id,
        filename: doc.filename,
        mimeType: doc.mimeType ?? 'application/octet-stream',
        filesize: doc.filesize ?? 0,
      }
    : null;

const stageOf = (doc: ApplicationDoc): ApplicationStage => (isApplicationStage(doc.stage) ? doc.stage : 'new');

const fileFor = (ref: Ref, files: ReadonlyMap<number, FileDoc>): ScreeningFile | null => {
  const id = refId(ref);
  return id === null ? null : toScreeningFile(files.get(id));
};

/**
 * Builds the row explicitly, field by field. A spread of the stored document
 * would leak ip, userAgent, the honeypot, consent text and attribution.
 */
export const toScreeningRow = (
  doc: ApplicationDoc,
  files: ReadonlyMap<number, FileDoc>,
  applicationsByEmail: ReadonlyMap<string, number>,
): ScreeningRow => ({
  id: doc.id,
  jobId: refId(doc.job),
  roleTitle: doc.jobTitleSnapshot ?? '',
  roleLocation: doc.jobLocationSnapshot ?? null,
  firstName: doc.firstName ?? null,
  lastName: doc.lastName ?? null,
  email: doc.email ?? null,
  phone: doc.phone ?? null,
  location: doc.location ?? null,
  howDidYouHear: doc.howDidYouHear ?? null,
  linkedinUrl: doc.linkedinUrl ?? null,
  appliedAt: doc.createdAt,
  stage: stageOf(doc),
  hasNotes: Boolean(doc.hrNotes?.trim()),
  removed: Boolean(doc.piiRedactedAt),
  unverified: doc.turnstilePassed === false,
  resume: fileFor(doc.resume, files),
  coverLetterFile: fileFor(doc.coverLetterFile, files),
  otherApplications: Math.max(0, (doc.email ? (applicationsByEmail.get(doc.email) ?? 1) : 1) - 1),
});

export const toOtherApplication = (doc: ApplicationDoc): OtherApplication => ({
  id: doc.id,
  roleTitle: doc.jobTitleSnapshot ?? '',
  appliedAt: doc.createdAt,
  stage: stageOf(doc),
});

export const fileIdsOf = (docs: readonly ApplicationDoc[]): number[] => [
  ...new Set(docs.flatMap((doc) => [refId(doc.resume), refId(doc.coverLetterFile)]).filter((id) => id !== null)),
];
