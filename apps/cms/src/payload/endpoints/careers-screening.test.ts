import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const loadActiveJobIds = vi.fn();
const loadRoleCounts = vi.fn();
const moveStage = vi.fn();
const saveNotes = vi.fn();
vi.mock('../lib/careers/screening/store', () => ({
  loadActiveJobIds: (...a: unknown[]) => loadActiveJobIds(...a),
  loadRoleCounts: (...a: unknown[]) => loadRoleCounts(...a),
  moveStage: (...a: unknown[]) => moveStage(...a),
  saveNotes: (...a: unknown[]) => saveNotes(...a),
}));

import {
  screeningDetailEndpoint,
  screeningQueryEndpoint,
  screeningRolesEndpoint,
  screeningUpdateEndpoint,
} from './careers-screening';

type FindArgs = { collection: string; where?: unknown; limit?: number; page?: number; sort?: unknown };
type Found = { docs: unknown[]; totalDocs?: number; hasNextPage?: boolean };

const hr = { id: 5, roles: ['hr'] };
const application = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  job: 7,
  jobTitleSnapshot: 'DevOps Engineer',
  firstName: 'Asha',
  lastName: 'Verma',
  email: 'asha@example.com',
  phone: '+919800000000',
  resume: 40,
  stage: 'new',
  ip: '203.0.113.9',
  userAgent: 'Mozilla',
  honeypot: '',
  createdAt: '2026-12-25T07:34:00.000Z',
  ...over,
});
const file = { id: 40, filename: 'Asha_Verma.pdf', mimeType: 'application/pdf', filesize: 284_000 };

const makeReq = (over: { user?: unknown; body?: unknown; params?: Record<string, string>; docs?: unknown[] } = {}) => {
  const docs = over.docs ?? [application(12)];
  const payload = {
    find: vi.fn(async ({ collection }: FindArgs): Promise<Found> => {
      if (collection === 'resumes') return { docs: [file] };
      return { docs, totalDocs: docs.length, hasNextPage: false };
    }),
    count: vi.fn(async (_args: { where: unknown }) => ({ totalDocs: 4 })),
    findByID: vi.fn(async ({ collection }: { collection: string }) =>
      collection === 'users' ? { id: 5, name: 'HR Team' } : (docs[0] ?? null),
    ),
    update: vi.fn(async (_args: { data: unknown }): Promise<unknown> => ({})),
  };
  return {
    user: 'user' in over ? over.user : hr,
    payload,
    json: async () => over.body,
    routeParams: over.params ?? {},
    headers: new Headers(),
  };
};

const run = (endpoint: { handler: unknown }, req: unknown): Promise<Response> =>
  (endpoint.handler as (r: unknown) => Promise<Response>)(req);

beforeEach(() => {
  loadActiveJobIds.mockResolvedValue([7, 8]);
  loadRoleCounts.mockResolvedValue([]);
  moveStage.mockResolvedValue([]);
  saveNotes.mockResolvedValue(true);
});
afterEach(() => {
  vi.clearAllMocks();
});

describe.each([
  ['query', screeningQueryEndpoint, {}],
  ['update', screeningUpdateEndpoint, { target: { ids: [1] }, change: { stage: 'rejected' } }],
  ['roles', screeningRolesEndpoint, undefined],
  ['detail', screeningDetailEndpoint, undefined],
])('%s: who may call it', (_name, endpoint, body) => {
  it.each([
    ['a signed-out request', null],
    ['an seo account', { id: 9, roles: ['seo'] }],
    ['an author account', { id: 9, roles: ['author'] }],
  ])('refuses %s with 403 and reads nothing', async (_label, user) => {
    const req = makeReq({ user, body, params: { id: '12' } });
    const res = await run(endpoint, req);

    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, error: 'forbidden' });
    expect(req.payload.find).not.toHaveBeenCalled();
    expect(req.payload.findByID).not.toHaveBeenCalled();
    expect(moveStage).not.toHaveBeenCalled();
  });
});

describe('screening query', () => {
  it('returns a page of trimmed rows with the total and a count per stage', async () => {
    const req = makeReq({ body: { stage: 'new' } });
    const res = await run(screeningQueryEndpoint, req);
    const out = await res.json();

    expect(res.status).toBe(200);
    expect(out).toMatchObject({ ok: true, total: 1, page: 1, pageSize: 50 });
    expect(out.rows[0]).toMatchObject({ id: 12, email: 'asha@example.com', resume: { id: 40 } });
    expect(Object.keys(out.stageCounts)).toEqual([
      'new',
      'shortlisted',
      'interview',
      'offer',
      'hired',
      'on_hold',
      'rejected',
    ]);
    expect(out.stageCounts.new).toBe(4);
  });

  it('never returns the request fingerprint or the spam trap', async () => {
    const res = await run(screeningQueryEndpoint, makeReq({ body: {} }));
    const text = await res.text();

    expect(text).not.toContain('203.0.113.9');
    expect(text).not.toContain('userAgent');
    expect(text).not.toContain('honeypot');
  });

  it('reads as the signed-in user, 50 a page, newest first', async () => {
    const req = makeReq({ body: { page: 3 } });
    await run(screeningQueryEndpoint, req);

    expect(req.payload.find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'career-applications',
        limit: 50,
        page: 3,
        sort: ['-createdAt', '-id'],
        depth: 0,
        overrideAccess: false,
        req,
      }),
    );
  });

  it('covers the active roles unless one role is picked', async () => {
    const req = makeReq({ body: {} });
    await run(screeningQueryEndpoint, req);
    expect(req.payload.find.mock.calls[0]?.[0].where).toEqual({
      and: [{ job: { in: [7, 8] } }, { stage: { equals: 'new' } }],
    });

    const picked = makeReq({ body: { jobId: 3, stage: 'all' } });
    await run(screeningQueryEndpoint, picked);
    expect(picked.payload.find.mock.calls[0]?.[0].where).toEqual({ and: [{ job: { equals: 3 } }] });
  });

  it('counts each stage with the same role, range and search as the list, whatever stage is shown', async () => {
    const req = makeReq({ body: { jobId: 3, stage: 'rejected', q: 'asha' } });
    await run(screeningQueryEndpoint, req);

    const wheres = req.payload.count.mock.calls.map((call) => JSON.stringify(call[0].where));
    expect(wheres).toHaveLength(7);
    for (const where of wheres) {
      expect(where).toContain('{"job":{"equals":3}}');
      expect(where).toContain('{"email":{"contains":"asha"}}');
    }
    expect(wheres[0]).toContain('{"stage":{"equals":"new"}}');
    expect(wheres[0]).not.toContain('"rejected"');
  });

  it('counts other applications from the same email', async () => {
    const docs = [application(12), application(13, { email: 'meera@example.com' })];
    const req = makeReq({ body: {}, docs });
    req.payload.find.mockImplementation(async ({ collection, where }: FindArgs) => {
      if (collection === 'resumes') return { docs: [file] };
      if (JSON.stringify(where).includes('"email":{"in"')) {
        return { docs: [{ email: 'asha@example.com' }, { email: 'asha@example.com' }, { email: 'meera@example.com' }] };
      }
      return { docs, totalDocs: 2, hasNextPage: false };
    });
    const out = await (await run(screeningQueryEndpoint, req)).json();

    expect(out.rows.map((row: { otherApplications: number }) => row.otherApplications)).toEqual([1, 0]);
  });

  it('answers 400 with the field at fault for a bad body, and for a body that is not JSON', async () => {
    const res = await run(screeningQueryEndpoint, makeReq({ body: { stage: 'archived' } }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, error: 'invalid', issues: [{ path: 'stage' }] });

    const req = makeReq();
    req.json = async () => {
      throw new SyntaxError('bad json');
    };
    expect((await run(screeningQueryEndpoint, req)).status).toBe(400);
  });
});

describe('screening update', () => {
  it('moves a list of ids and returns what each was before, for Undo', async () => {
    moveStage.mockResolvedValue([{ id: 3, stage: 'new' }]);
    const req = makeReq({ body: { target: { ids: [3, 4, 3] }, change: { stage: 'shortlisted' } } });
    const res = await run(screeningUpdateEndpoint, req);

    expect(await res.json()).toEqual({ ok: true, updated: 1, previous: [{ id: 3, stage: 'new' }] });
    expect(moveStage).toHaveBeenCalledWith(req.payload, { ids: [3, 4], stage: 'shortlisted', actorId: 5 });
  });

  it('moves everything matching a filter, only from the stage the filter names', async () => {
    const docs = [{ id: 21 }, { id: 22 }];
    const req = makeReq({
      body: { target: { filter: { jobId: 7, stage: 'new', applied: '30d' } }, change: { stage: 'on_hold' } },
      docs,
    });
    moveStage.mockResolvedValue([
      { id: 21, stage: 'new' },
      { id: 22, stage: 'new' },
    ]);
    const res = await run(screeningUpdateEndpoint, req);

    expect(await res.json()).toEqual({ ok: true, updated: 2, more: false });
    expect(req.payload.find).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'career-applications', limit: 5000, overrideAccess: false, req }),
    );
    expect(JSON.stringify(req.payload.find.mock.calls[0]?.[0].where)).toContain('{"stage":{"equals":"new"}}');
    expect(moveStage).toHaveBeenCalledWith(req.payload, {
      ids: [21, 22],
      stage: 'on_hold',
      actorId: 5,
      onlyFrom: 'new',
    });
  });

  it('says so when a filter matched more than one call can move', async () => {
    const req = makeReq({
      body: { target: { filter: { stage: 'new' } }, change: { stage: 'on_hold' } },
      docs: [{ id: 21 }],
    });
    req.payload.find.mockResolvedValue({ docs: [{ id: 21 }], totalDocs: 9000, hasNextPage: true });
    moveStage.mockResolvedValue([{ id: 21, stage: 'new' }]);

    expect(await (await run(screeningUpdateEndpoint, req)).json()).toEqual({ ok: true, updated: 1, more: true });
  });

  it('saves notes through the one-column writer, never through a whole-document update', async () => {
    const req = makeReq({ body: { target: { ids: [3] }, change: { hrNotes: '  Call Monday  ' } } });
    const res = await run(screeningUpdateEndpoint, req);

    expect(await res.json()).toEqual({ ok: true, updated: 1 });
    expect(saveNotes).toHaveBeenCalledWith(req.payload, { id: 3, notes: 'Call Monday' });
    expect(req.payload.update).not.toHaveBeenCalled();
    expect(moveStage).not.toHaveBeenCalled();
  });

  it('stores cleared notes as empty, not as a string of spaces', async () => {
    const req = makeReq({ body: { target: { ids: [3] }, change: { hrNotes: '   ' } } });
    await run(screeningUpdateEndpoint, req);

    expect(saveNotes).toHaveBeenCalledWith(req.payload, { id: 3, notes: null });
  });

  it('answers 404 when the application to annotate is missing or already purged', async () => {
    const req = makeReq({ body: { target: { ids: [999] }, change: { hrNotes: 'x' } } });
    saveNotes.mockResolvedValue(false);

    expect((await run(screeningUpdateEndpoint, req)).status).toBe(404);
  });

  it.each([
    [{ target: { ids: [3] }, change: { stage: 'rejected', email: 'x@example.com' } }],
    [{ target: { ids: [3, 4] }, change: { hrNotes: 'x' } }],
    [{ target: { filter: { stage: 'all' } }, change: { stage: 'on_hold' } }],
    [{ target: { ids: [] }, change: { stage: 'rejected' } }],
    [undefined],
  ])('answers 400 and writes nothing for %j', async (body) => {
    const req = makeReq({ body });
    const res = await run(screeningUpdateEndpoint, req);

    expect(res.status).toBe(400);
    expect(moveStage).not.toHaveBeenCalled();
    expect(req.payload.update).not.toHaveBeenCalled();
  });
});

describe('screening roles', () => {
  it('returns the roles and the New count across the active ones', async () => {
    loadRoleCounts.mockResolvedValue([
      { id: 1, title: 'DevOps Engineer', status: 'open', newCount: 31, total: 40 },
      { id: 2, title: 'Account Executive', status: 'paused', newCount: 4, total: 9 },
      { id: 3, title: 'Old role', status: 'closed', newCount: 6, total: 12 },
    ]);
    const out = await (await run(screeningRolesEndpoint, makeReq())).json();

    expect(out.ok).toBe(true);
    expect(out.roles).toHaveLength(3);
    expect(out.activeNew).toBe(35);
  });
});

describe('screening detail', () => {
  it('returns one application with the cover letter, notes, who moved it and the other applications', async () => {
    const docs = [
      application(12, {
        coverLetter: 'Hello',
        hrNotes: 'Strong',
        stageChangedAt: '2026-12-25T08:00:00.000Z',
        stageChangedBy: 5,
      }),
    ];
    const req = makeReq({ params: { id: '12' }, docs });
    req.payload.find.mockImplementation(async ({ collection, where }: FindArgs) => {
      if (collection === 'resumes') return { docs: [file] };
      if (JSON.stringify(where).includes('not_equals')) {
        return { docs: [application(8, { jobTitleSnapshot: 'Senior DevOps Engineer', stage: 'rejected' })] };
      }
      return { docs: [], totalDocs: 0 };
    });
    const out = await (await run(screeningDetailEndpoint, req)).json();

    expect(out.application).toMatchObject({
      id: 12,
      coverLetter: 'Hello',
      notes: 'Strong',
      stageChangedAt: '2026-12-25T08:00:00.000Z',
      stageChangedBy: 'HR Team',
      otherApplications: 1,
      others: [{ id: 8, roleTitle: 'Senior DevOps Engineer', stage: 'rejected' }],
    });
    expect(JSON.stringify(out)).not.toContain('203.0.113.9');
  });

  it('copes with an application whose personal data was removed', async () => {
    const docs = [application(12, { email: null, firstName: null, resume: null, piiRedactedAt: '2027-12-26T00:00:00.000Z' })];
    const out = await (await run(screeningDetailEndpoint, makeReq({ params: { id: '12' }, docs }))).json();

    expect(out.application).toMatchObject({ removed: true, resume: null, others: [], notes: '' });
  });

  it('answers 404 for an id that is not a number or does not exist', async () => {
    expect((await run(screeningDetailEndpoint, makeReq({ params: { id: 'abc' } }))).status).toBe(404);
    expect((await run(screeningDetailEndpoint, makeReq({ params: { id: '12' }, docs: [] }))).status).toBe(404);
  });
});
