import { readFile } from 'node:fs/promises';
import path from 'node:path';

import type { Endpoint, PayloadRequest } from 'payload';

import { readStoredResume } from '../lib/careers/resume-store';
import { idParam, notFound, refuseUnlessScreener } from '../lib/careers/screening/http';
import { RESUME_MIME_TYPES } from '../lib/upload-limits';

const PDF = 'application/pdf';

type StoredFile = { filename?: string | null; mimeType?: string | null; prefix?: string | null };

/**
 * `filename` for old clients (ASCII only, nothing that can break out of the
 * quoted string) plus `filename*` for the real name. Applicants choose these
 * names, so both forms are built to stay a single valid header line.
 */
export const contentDisposition = (kind: 'inline' | 'attachment', filename: string): string => {
  const fallback = filename.replace(/[^\x20-\x7E]|["\\/]/g, '_');
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${kind}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
};

/** Local development has no R2: Payload keeps uploads in the collection's folder on disk. */
const readLocalUpload = async (req: PayloadRequest, filename: string): Promise<Buffer | null> => {
  const staticDir = req.payload.collections.resumes?.config.upload?.staticDir;
  if (!staticDir || path.basename(filename) !== filename) return null;
  try {
    return await readFile(path.resolve(staticDir, filename));
  } catch {
    return null;
  }
};

/**
 * Serves a resume or cover letter by the id of its row. Payload's own file
 * route is keyed by filename, and applicants put their names in filenames;
 * this one keeps them out of URLs, browser history and access logs.
 */
export const screeningFileEndpoint: Endpoint = {
  path: '/screening/file/:id',
  method: 'get',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const id = idParam(req.routeParams?.id);
    if (id === null) return notFound();

    const doc = (await req.payload.findByID({
      collection: 'resumes',
      id,
      depth: 0,
      disableErrors: true,
      overrideAccess: false,
      req,
    })) as StoredFile | null;
    if (!doc?.filename) return notFound();

    const bytes = (await readStoredResume(doc.filename, doc.prefix)) ?? (await readLocalUpload(req, doc.filename));
    if (!bytes) return notFound();

    // Only the types the apply form accepts are served as themselves. Anything
    // else goes out as an opaque download, so it can never run in the browser.
    const known = (RESUME_MIME_TYPES as readonly string[]).includes(doc.mimeType ?? '');
    const contentType = known && doc.mimeType ? doc.mimeType : 'application/octet-stream';
    const download = new URL(req.url ?? '', 'http://internal').searchParams.get('download') === '1';

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'content-type': contentType,
        'content-length': String(bytes.length),
        'content-disposition': contentDisposition(contentType === PDF && !download ? 'inline' : 'attachment', doc.filename),
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, no-store',
      },
    });
  },
};
