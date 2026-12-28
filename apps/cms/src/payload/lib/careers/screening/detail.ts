import type { PayloadRequest } from 'payload';

import {
  type ApplicationDoc,
  type FileDoc,
  type ScreeningDetail,
  fileIdsOf,
  toOtherApplication,
  toScreeningRow,
} from './shape';

const COLLECTION = 'career-applications';
const OTHERS_LIMIT = 20;

/** Reads run as the signed-in user, so the collection's own access rule applies on top of the role check. */
export const asUser = (req: PayloadRequest): { overrideAccess: false; req: PayloadRequest } => ({ overrideAccess: false, req });

export const loadFiles = async (req: PayloadRequest, docs: readonly ApplicationDoc[]): Promise<Map<number, FileDoc>> => {
  const ids = fileIdsOf(docs);
  if (ids.length === 0) return new Map();
  const found = await req.payload.find({
    collection: 'resumes',
    where: { id: { in: ids } },
    limit: ids.length,
    depth: 0,
    pagination: false,
    ...asUser(req),
  });
  return new Map((found.docs as unknown as FileDoc[]).map((doc) => [doc.id, doc]));
};

/** One application with its files, notes and the person's other applications. */
export const loadDetail = async (req: PayloadRequest, doc: ApplicationDoc): Promise<ScreeningDetail> => {
  const changedById = typeof doc.stageChangedBy === 'number' ? doc.stageChangedBy : (doc.stageChangedBy?.id ?? null);
  const [files, othersFound, changedBy] = await Promise.all([
    loadFiles(req, [doc]),
    doc.email
      ? req.payload.find({
          collection: COLLECTION,
          where: { and: [{ email: { equals: doc.email } }, { id: { not_equals: doc.id } }] },
          limit: OTHERS_LIMIT,
          sort: '-createdAt',
          depth: 0,
          ...asUser(req),
        })
      : null,
    // HR cannot read the users collection; this lookup returns a display name only.
    changedById === null
      ? null
      : req.payload.findByID({
          collection: 'users',
          id: changedById,
          depth: 0,
          select: { name: true },
          disableErrors: true,
          overrideAccess: true,
        }),
  ]);
  const others = ((othersFound?.docs ?? []) as unknown as ApplicationDoc[]).map(toOtherApplication);
  const byEmail = new Map(doc.email ? [[doc.email, others.length + 1]] : []);

  return {
    ...toScreeningRow(doc, files, byEmail),
    coverLetter: doc.coverLetter ?? null,
    notes: doc.hrNotes ?? '',
    stageChangedAt: doc.stageChangedAt ?? null,
    stageChangedBy: (changedBy as { name?: string | null } | null)?.name ?? null,
    others,
  };
};
