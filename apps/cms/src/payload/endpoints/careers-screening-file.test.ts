import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const readStoredResume = vi.fn();
vi.mock('../lib/careers/resume-store', () => ({
  readStoredResume: (...a: unknown[]) => readStoredResume(...a),
}));

import { contentDisposition, screeningFileEndpoint } from './careers-screening-file';

let dir = '';
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'hr-files-'));
  await writeFile(path.join(dir, 'local.pdf'), 'local-bytes');
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});
afterEach(() => {
  vi.clearAllMocks();
});

const hr = { id: 5, roles: ['hr'] };
const pdf = { id: 40, filename: 'Asha_Verma.pdf', mimeType: 'application/pdf', filesize: 9, prefix: 'web/resumes' };

const makeReq = (over: { user?: unknown; id?: string; doc?: unknown; download?: boolean } = {}) => ({
  user: 'user' in over ? over.user : hr,
  routeParams: { id: over.id ?? '40' },
  url: `http://localhost/api/career-applications/screening/file/${over.id ?? '40'}${over.download ? '?download=1' : ''}`,
  payload: {
    findByID: vi.fn(async () => ('doc' in over ? over.doc : pdf)),
    collections: { resumes: { config: { upload: { staticDir: dir } } } },
  },
});

const run = (req: unknown): Promise<Response> =>
  (screeningFileEndpoint.handler as (r: unknown) => Promise<Response>)(req);

describe('screening file route', () => {
  it.each([
    ['a signed-out request', null],
    ['an seo account', { id: 9, roles: ['seo'] }],
  ])('refuses %s and reads nothing', async (_label, user) => {
    const req = makeReq({ user });
    const res = await run(req);

    expect(res.status).toBe(403);
    expect(req.payload.findByID).not.toHaveBeenCalled();
    expect(readStoredResume).not.toHaveBeenCalled();
  });

  it('is addressed by id, so no filename is in the path', () => {
    expect(screeningFileEndpoint.path).toBe('/screening/file/:id');
  });

  it('shows a PDF inline with the stored type and safe headers', async () => {
    readStoredResume.mockResolvedValue(Buffer.from('pdf-bytes'));
    const res = await run(makeReq());

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe(
      `inline; filename="Asha_Verma.pdf"; filename*=UTF-8''Asha_Verma.pdf`,
    );
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('pdf-bytes');
    expect(readStoredResume).toHaveBeenCalledWith('Asha_Verma.pdf', 'web/resumes');
  });

  it('downloads a PDF when asked to', async () => {
    readStoredResume.mockResolvedValue(Buffer.from('pdf-bytes'));
    const res = await run(makeReq({ download: true }));

    expect(res.headers.get('content-disposition')).toMatch(/^attachment; /);
  });

  it('always downloads a Word file, which a browser cannot show', async () => {
    readStoredResume.mockResolvedValue(Buffer.from('docx-bytes'));
    const docx = {
      id: 41,
      filename: 'cv.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
    const res = await run(makeReq({ doc: docx }));

    expect(res.headers.get('content-disposition')).toMatch(/^attachment; /);
    expect(res.headers.get('content-type')).toBe(docx.mimeType);
  });

  it('never serves a type it does not know as something a browser would run', async () => {
    readStoredResume.mockResolvedValue(Buffer.from('<script>'));
    const res = await run(makeReq({ doc: { id: 42, filename: 'x.html', mimeType: 'text/html' } }));

    expect(res.headers.get('content-type')).toBe('application/octet-stream');
    expect(res.headers.get('content-disposition')).toMatch(/^attachment; /);
  });

  it('reads the local upload folder when R2 has no copy (local development)', async () => {
    readStoredResume.mockResolvedValue(null);
    const res = await run(makeReq({ doc: { id: 43, filename: 'local.pdf', mimeType: 'application/pdf' } }));

    expect(res.status).toBe(200);
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('local-bytes');
  });

  it('cannot be walked out of the upload folder by a stored filename', async () => {
    readStoredResume.mockResolvedValue(null);
    const res = await run(makeReq({ doc: { id: 44, filename: '../../etc/passwd', mimeType: 'application/pdf' } }));

    expect(res.status).toBe(404);
  });

  it('answers 404 for a bad id, a missing row and a missing file', async () => {
    readStoredResume.mockResolvedValue(null);
    expect((await run(makeReq({ id: 'abc' }))).status).toBe(404);
    expect((await run(makeReq({ doc: null }))).status).toBe(404);
    expect((await run(makeReq({ doc: { id: 45, filename: 'gone.pdf', mimeType: 'application/pdf' } }))).status).toBe(404);
  });
});

describe('contentDisposition', () => {
  it('keeps the header valid for quotes, line breaks and path separators', () => {
    const header = contentDisposition('inline', 'a"b\r\nc/d\\e.pdf');

    expect(header).not.toMatch(/[\r\n]/);
    expect(header.startsWith('inline; filename="a_b__c_d_e.pdf"')).toBe(true);
  });

  it('carries a non-ASCII name in the encoded form and a plain fallback', () => {
    expect(contentDisposition('attachment', 'Résumé आशा.pdf')).toBe(
      `attachment; filename="R_sum_ ___.pdf"; filename*=UTF-8''R%C3%A9sum%C3%A9%20%E0%A4%86%E0%A4%B6%E0%A4%BE.pdf`,
    );
  });
});
