import type { Endpoint, PayloadRequest, Where } from 'payload';

import { userId } from '../access/typed-user';
import { asUser, loadDetail, loadFiles } from '../lib/careers/screening/detail';
import { idParam, invalid, json, notFound, readJson, refuseUnlessScreener } from '../lib/careers/screening/http';
import {
  BULK_FILTER_CAP,
  SCREENING_PAGE_SIZE,
  type ScreeningFilter,
  ScreeningQuerySchema,
  ScreeningUpdateSchema,
} from '../lib/careers/screening/schema';
import { type ApplicationDoc, toScreeningRow } from '../lib/careers/screening/shape';
import { loadActiveJobIds, loadRoleCounts, moveStage, saveNotes } from '../lib/careers/screening/store';
import { type ScreeningWhereOptions, buildScreeningWhere } from '../lib/careers/screening/where';
import { APPLICATION_STAGES, type ApplicationStage } from '../lib/careers/stages';

const COLLECTION = 'career-applications';

const whereOptions = async (req: PayloadRequest, filter: ScreeningFilter): Promise<ScreeningWhereOptions> => ({
  // Only needed when no role is picked; skip the jobs read otherwise.
  activeJobIds: filter.jobId === undefined ? await loadActiveJobIds(req.payload) : [],
  now: new Date(),
});

/** How many applications each email on the page has, across every role. */
const countByEmail = async (req: PayloadRequest, docs: readonly ApplicationDoc[]): Promise<Map<string, number>> => {
  const emails = [...new Set(docs.map((doc) => doc.email).filter((email): email is string => Boolean(email)))];
  const counts = new Map<string, number>();
  if (emails.length === 0) return counts;
  const found = await req.payload.find({
    collection: COLLECTION,
    where: { email: { in: emails } },
    select: { email: true },
    limit: 2000,
    depth: 0,
    pagination: false,
    ...asUser(req),
  });
  for (const doc of found.docs as unknown as { email?: string | null }[]) {
    if (doc.email) counts.set(doc.email, (counts.get(doc.email) ?? 0) + 1);
  }
  return counts;
};

const countStages = async (
  req: PayloadRequest,
  filter: ScreeningFilter,
  options: ScreeningWhereOptions,
): Promise<Record<ApplicationStage, number>> => {
  const base = buildScreeningWhere({ ...filter, stage: 'all' }, options);
  // One at a time: seven at once, next to the list query, would take most of the connection pool for one request.
  const counts: [ApplicationStage, number][] = [];
  for (const stage of APPLICATION_STAGES) {
    const where: Where = { and: [base, { stage: { equals: stage } }] };
    const { totalDocs } = await req.payload.count({ collection: COLLECTION, where, ...asUser(req) });
    counts.push([stage, totalDocs]);
  }
  return Object.fromEntries(counts) as Record<ApplicationStage, number>;
};

/** POST, so the search text travels in the body and never reaches a URL or an access log. */
export const screeningQueryEndpoint: Endpoint = {
  path: '/screening/query',
  method: 'post',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const parsed = ScreeningQuerySchema.safeParse(await readJson(req));
    if (!parsed.success) return invalid(parsed.error.issues);
    const { page, sort, ...filter } = parsed.data;

    const options = await whereOptions(req, filter);
    const [found, stageCounts] = await Promise.all([
      req.payload.find({
        collection: COLLECTION,
        where: buildScreeningWhere(filter, options),
        limit: SCREENING_PAGE_SIZE,
        page,
        // The id breaks ties between rows created in the same instant. Pages are offsets, so after a move
        // takes rows out of the view the client reloads the page it is on before going to the next one.
        sort: sort === 'newest' ? ['-createdAt', '-id'] : ['createdAt', 'id'],
        depth: 0,
        ...asUser(req),
      }),
      countStages(req, filter, options),
    ]);
    const docs = found.docs as unknown as ApplicationDoc[];
    const [files, byEmail] = await Promise.all([loadFiles(req, docs), countByEmail(req, docs)]);

    return json({
      ok: true,
      rows: docs.map((doc) => toScreeningRow(doc, files, byEmail)),
      total: found.totalDocs,
      page,
      pageSize: SCREENING_PAGE_SIZE,
      stageCounts,
    });
  },
};

/**
 * The only way a stage or HR's notes change. The collection's generic update
 * stays closed; this route accepts those two keys and nothing else, so no
 * request can alter what the applicant sent.
 */
export const screeningUpdateEndpoint: Endpoint = {
  path: '/screening/update',
  method: 'post',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const parsed = ScreeningUpdateSchema.safeParse(await readJson(req));
    if (!parsed.success) return invalid(parsed.error.issues);
    const { target, change } = parsed.data;
    const actorId = userId(req.user);

    if ('filter' in target) {
      // Unreachable: the schema only lets a filter target through with a stage change.
      if (change.stage === undefined) return invalid([]);
      const found = await req.payload.find({
        collection: COLLECTION,
        where: buildScreeningWhere(target.filter, await whereOptions(req, target.filter)),
        select: {},
        limit: BULK_FILTER_CAP,
        sort: ['-createdAt', '-id'],
        depth: 0,
        ...asUser(req),
      });
      const moved = await moveStage(req.payload, {
        ids: (found.docs as { id: number }[]).map((doc) => doc.id),
        stage: change.stage,
        actorId,
        onlyFrom: target.filter.stage,
      });
      return json({ ok: true, updated: moved.length, more: Boolean(found.hasNextPage) });
    }

    const ids = [...new Set(target.ids)];
    if (change.hrNotes !== undefined) {
      const [id] = ids;
      if (id === undefined) return notFound();
      if (!(await saveNotes(req.payload, { id, notes: change.hrNotes.trim() || null }))) return notFound();
      if (change.stage === undefined) return json({ ok: true, updated: 1 });
    }
    if (change.stage === undefined) return json({ ok: true, updated: 0 });
    const previous = await moveStage(req.payload, { ids, stage: change.stage, actorId });
    return json({ ok: true, updated: previous.length, previous });
  },
};

export const screeningRolesEndpoint: Endpoint = {
  path: '/screening/roles',
  method: 'get',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const roles = await loadRoleCounts(req.payload);
    const activeNew = roles.reduce((sum, role) => (role.status === 'closed' ? sum : sum + role.newCount), 0);
    return json({ ok: true, roles, activeNew });
  },
};

export const screeningDetailEndpoint: Endpoint = {
  path: '/screening/detail/:id',
  method: 'get',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const id = idParam(req.routeParams?.id);
    if (id === null) return notFound();
    const doc = (await req.payload.findByID({
      collection: COLLECTION,
      id,
      depth: 0,
      disableErrors: true,
      ...asUser(req),
    })) as unknown as ApplicationDoc | null;
    if (!doc) return notFound();

    return json({ ok: true, application: await loadDetail(req, doc) });
  },
};
