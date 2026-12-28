import { fullName } from '../../../lib/careers/format';

export type ResumeOwner = { applicationId: number; name: string; role: string; kind: 'Resume' | 'Cover letter' };

type OwnerDoc = {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  jobTitleSnapshot?: string | null;
  resume?: number | null;
  coverLetterFile?: number | null;
};

/** The stored files do not know whose they are; the applications point at them. */
export const ownersByFile = (docs: readonly OwnerDoc[]): Map<number, ResumeOwner> => {
  const owners = new Map<number, ResumeOwner>();
  for (const doc of docs) {
    const owner = {
      applicationId: doc.id,
      name: fullName({ firstName: doc.firstName ?? null, lastName: doc.lastName ?? null, removed: false }),
      role: doc.jobTitleSnapshot ?? '',
    };
    if (doc.resume) owners.set(doc.resume, { ...owner, kind: 'Resume' });
    if (doc.coverLetterFile) owners.set(doc.coverLetterFile, { ...owner, kind: 'Cover letter' });
  }
  return owners;
};

const FIELDS = ['firstName', 'lastName', 'jobTitleSnapshot', 'resume', 'coverLetterFile'] as const;
const asked = new Map<string, Promise<Map<number, ResumeOwner>>>();

const load = async (ids: string, count: number): Promise<Map<number, ResumeOwner>> => {
  const params = new URLSearchParams({ depth: '0', limit: String(count) });
  params.set('where[or][0][resume][in]', ids);
  params.set('where[or][1][coverLetterFile][in]', ids);
  for (const field of FIELDS) params.set(`select[${field}]`, 'true');
  const res = await fetch(`/api/career-applications?${params}`, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`Could not read who sent these files (${res.status}).`);
  return ownersByFile(((await res.json()) as { docs: OwnerDoc[] }).docs);
};

/** Every row of the Resumes list asks for the same page of files, so they share one request. */
export const fetchOwners = (fileIds: readonly number[]): Promise<Map<number, ResumeOwner>> => {
  const key = fileIds.join(',');
  const pending = asked.get(key) ?? load(key, fileIds.length);
  asked.set(key, pending);
  pending.catch(() => asked.delete(key));
  return pending;
};
