import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const loadActiveJobIds = vi.fn();
vi.mock('../lib/careers/screening/store', () => ({
  loadActiveJobIds: (...a: unknown[]) => loadActiveJobIds(...a),
}));

import {
  APPLICATIONS_CSV_HARD_CAP_PAGES,
  APPLICATIONS_CSV_HARD_CAP_ROWS,
  APPLICATIONS_CSV_PAGE_SIZE,
  exportApplicationsCsvEndpoint,
  exportListedApplicationsCsvEndpoint,
} from './export-applications-csv';

const hr = { id: 5, roles: ['hr'] };
const doc = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  job: 7,
  jobTitleSnapshot: 'DevOps Engineer',
  firstName: 'Asha',
  lastName: 'Verma',
  email: 'asha@example.com',
  phone: '+919800000000',
  location: 'Pune',
  linkedinUrl: 'https://linkedin.com/in/asha',
  howDidYouHear: 'LinkedIn',
  stage: 'shortlisted',
  hrNotes: 'Call Monday, 10am',
  ip: '203.0.113.9',
  createdAt: '2026-12-25T07:34:00.000Z',
  ...over,
});

const makeReq = (over: { user?: unknown; query?: string; pages?: unknown[][] } = {}) => {
  const pages = over.pages ?? [[doc(1)]];
  return {
    user: 'user' in over ? over.user : hr,
    url: `http://localhost/api/career-applications/export-csv${over.query ?? ''}`,
    headers: new Headers({ 'user-agent': 'vitest' }),
    payload: {
      find: vi.fn(async ({ page }: { page: number; where?: unknown }) => ({
        docs: pages[page - 1] ?? [],
        hasNextPage: page < pages.length,
      })),
      create: vi.fn(async (_args: unknown): Promise<unknown> => ({})),
      logger: { error: vi.fn() },
    },
  };
};

const run = (req: unknown): Promise<Response> =>
  (exportApplicationsCsvEndpoint.handler as (r: unknown) => Promise<Response>)(req);

beforeEach(() => {
  loadActiveJobIds.mockResolvedValue([7, 8]);
});
afterEach(() => {
  vi.clearAllMocks();
});

describe('applications CSV export', () => {
  it.each([
    ['a signed-out request', null],
    ['an seo account', { id: 9, roles: ['seo'] }],
  ])('refuses %s, reads nothing and writes no audit row', async (_label, user) => {
    const req = makeReq({ user });
    const res = await run(req);

    expect(res.status).toBe(403);
    expect(req.payload.find).not.toHaveBeenCalled();
    expect(req.payload.create).not.toHaveBeenCalled();
  });

  it('exports the screening columns and nothing else', async () => {
    const res = await run(makeReq());
    const [header, row] = (await res.text()).replace(/^\uFEFF/, '').trim().split(/\r?\n/);

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('content-disposition')).toMatch(/^attachment; filename="applications-\d{4}-\d{2}-\d{2}\.csv"$/);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(header).toBe(
      'Applied at (IST),Role,First name,Last name,Email,Phone,Based in,LinkedIn,Heard from,Stage,Notes,Human check',
    );
    expect(row).toContain('2026-12-25 13:04,DevOps Engineer,Asha,Verma,asha@example.com');
    expect(row).toContain('Shortlisted,"Call Monday, 10am",Passed');
    expect(row).not.toContain('203.0.113.9');
  });

  it('says which applications did not pass the human check', async () => {
    const req = makeReq({ pages: [[doc(1, { turnstilePassed: false })]] });

    expect(await (await run(req)).text()).toContain('"Call Monday, 10am",Not verified');
  });

  it('applies the role, stage and applied range from the query string', async () => {
    const req = makeReq({ query: '?job=7&stage=shortlisted&applied=7d' });
    await run(req);

    const where = JSON.stringify(req.payload.find.mock.calls[0]?.[0].where);
    expect(where).toContain('{"job":{"equals":7}}');
    expect(where).toContain('{"stage":{"equals":"shortlisted"}}');
    expect(where).toContain('greater_than_equal');
    expect(loadActiveJobIds).not.toHaveBeenCalled();
  });

  it('refuses a query string it does not understand, search text included', async () => {
    expect((await run(makeReq({ query: '?job=abc' }))).status).toBe(400);
    expect((await run(makeReq({ query: '?q=asha' }))).status).toBe(400);
  });

  it('reads every page as the signed-in user', async () => {
    const req = makeReq({ pages: [[doc(1)], [doc(2)]] });
    const lines = (await (await run(req)).text()).trim().split(/\r?\n/);

    expect(lines).toHaveLength(3);
    expect(req.payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ limit: APPLICATIONS_CSV_PAGE_SIZE, overrideAccess: false, req }),
    );
  });

  it('stops at the row cap and says so in a header and in the audit row', async () => {
    const req = makeReq();
    req.payload.find.mockImplementation(async () => ({ docs: [doc(1)], hasNextPage: true }));
    const res = await run(req);

    expect(req.payload.find).toHaveBeenCalledTimes(APPLICATIONS_CSV_HARD_CAP_PAGES);
    expect(res.headers.get('x-applications-truncated-at')).toBe(String(APPLICATIONS_CSV_HARD_CAP_ROWS));
    expect(req.payload.create.mock.calls[0]?.[0]).toMatchObject({ data: { metadata: { truncated: true } } });
  });

  it('records who exported, which filter and how many rows', async () => {
    const req = makeReq({ query: '?job=7&stage=shortlisted' });
    await run(req);

    expect(req.payload.create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'audit-log',
        overrideAccess: true,
        data: expect.objectContaining({
          action: 'career_applications_exported',
          targetCollection: 'career-applications',
          targetId: 'bulk',
          actorUserId: 5,
          metadata: { rowCount: 1, truncated: false, filter: { jobId: 7, stage: 'shortlisted', applied: 'any' } },
        }),
      }),
    );
  });

  it('does not hand over the file when the audit row cannot be written', async () => {
    const req = makeReq();
    req.payload.create.mockRejectedValue(new Error('db down'));
    const res = await run(req);

    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain('asha@example.com');
  });
});

describe('exporting what the CMS list shows', () => {
  const runList = (req: ReturnType<typeof makeReq>, body: unknown): Promise<Response> =>
    (exportListedApplicationsCsvEndpoint.handler as (r: unknown) => Promise<Response>)({ ...req, json: async () => body });

  it('uses the filters and the search of the list', async () => {
    const req = makeReq();
    const res = await runList(req, { where: { stage: { in: ['shortlisted'] } }, search: 'Asha Verma' });
    expect(res.status).toBe(200);
    const where = req.payload.find.mock.calls[0]?.[0].where as { and: unknown[] };
    expect(where.and[0]).toEqual({ stage: { in: ['shortlisted'] } });
    expect(where.and).toHaveLength(3);
    expect(req.payload.find.mock.calls[0]?.[0]).toMatchObject({ overrideAccess: false });
  });

  it('exports everything when nothing is filtered', async () => {
    const req = makeReq();
    await runList(req, {});
    expect(req.payload.find.mock.calls[0]?.[0].where).toEqual({ and: [] });
  });

  it('records the export without the text that was searched', async () => {
    const req = makeReq();
    await runList(req, { where: { stage: { in: ['new'] } }, search: 'Asha' });
    const audit = JSON.stringify(req.payload.create.mock.calls[0]?.[0]);
    expect(audit).toContain('"searched":true');
    expect(audit).not.toContain('Asha');
  });

  it('refuses other roles and malformed requests', async () => {
    expect((await runList(makeReq({ user: { id: 1, roles: ['author'] } }), {})).status).toBe(403);
    expect((await runList(makeReq(), { where: 'x' })).status).toBe(400);
    expect((await runList(makeReq(), { rows: 1 })).status).toBe(400);
  });
});
