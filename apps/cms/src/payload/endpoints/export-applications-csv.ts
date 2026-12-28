import type { Endpoint, PayloadRequest, Where } from 'payload';
import { z } from 'zod';

import { userId } from '../access/typed-user';
import { invalid, json, readJson, refuseUnlessScreener } from '../lib/careers/screening/http';
import { CsvQuerySchema } from '../lib/careers/screening/schema';
import type { ApplicationDoc } from '../lib/careers/screening/shape';
import { loadActiveJobIds } from '../lib/careers/screening/store';
import { buildScreeningWhere, matchEveryWord } from '../lib/careers/screening/where';
import { STAGE_LABELS, isApplicationStage } from '../lib/careers/stages';
import { toCsv } from '../lib/csv';
import { extractRequestMeta } from '../lib/request-meta';

export const APPLICATIONS_CSV_PAGE_SIZE = 200;
export const APPLICATIONS_CSV_HARD_CAP_PAGES = 100;
export const APPLICATIONS_CSV_HARD_CAP_ROWS = APPLICATIONS_CSV_PAGE_SIZE * APPLICATIONS_CSV_HARD_CAP_PAGES;

const COLUMNS = [
  ['appliedAt', 'Applied at (IST)'],
  ['role', 'Role'],
  ['firstName', 'First name'],
  ['lastName', 'Last name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['location', 'Based in'],
  ['linkedinUrl', 'LinkedIn'],
  ['howDidYouHear', 'Heard from'],
  ['stage', 'Stage'],
  ['notes', 'Notes'],
  ['humanCheck', 'Human check'],
] as const;

const IST_OFFSET_MS = 330 * 60_000;

/** `2026-12-25 13:04`, in India time: the people who open this file work in IST. */
const inIst = (iso: string): string => {
  const at = new Date(iso).getTime();
  return Number.isNaN(at) ? '' : new Date(at + IST_OFFSET_MS).toISOString().slice(0, 16).replace('T', ' ');
};

const flatten = (doc: ApplicationDoc): Record<string, unknown> => ({
  appliedAt: inIst(doc.createdAt),
  role: doc.jobTitleSnapshot ?? '',
  firstName: doc.firstName ?? '',
  lastName: doc.lastName ?? '',
  email: doc.email ?? '',
  phone: doc.phone ?? '',
  location: doc.location ?? '',
  linkedinUrl: doc.linkedinUrl ?? '',
  howDidYouHear: doc.howDidYouHear ?? '',
  stage: isApplicationStage(doc.stage) ? STAGE_LABELS[doc.stage] : '',
  notes: doc.hrNotes ?? '',
  humanCheck: doc.turnstilePassed === false ? 'Not verified' : 'Passed',
});

/**
 * Admin, editor and hr. Writes an audit-log row first and does not hand over
 * the file if that fails: this puts applicant data on someone's computer, so
 * it must leave a trace. `filter` is what the trace says was exported.
 */
const exportWhere = async (req: PayloadRequest, where: Where, filter: Record<string, unknown>): Promise<Response> => {
  const rows: Record<string, unknown>[] = [];
  let truncated = false;
  for (let page = 1; ; page += 1) {
    if (page > APPLICATIONS_CSV_HARD_CAP_PAGES) {
      truncated = true;
      break;
    }
    const found = await req.payload.find({
      collection: 'career-applications',
      where,
      limit: APPLICATIONS_CSV_PAGE_SIZE,
      page,
      sort: ['-createdAt', '-id'],
      depth: 0,
      overrideAccess: false,
      req,
    });
    for (const doc of found.docs as unknown as ApplicationDoc[]) rows.push(flatten(doc));
    if (!found.hasNextPage) break;
  }

  try {
    const meta = extractRequestMeta(req.headers);
    await req.payload.create({
      collection: 'audit-log',
      data: {
        timestamp: new Date().toISOString(),
        action: 'career_applications_exported',
        targetCollection: 'career-applications',
        targetId: 'bulk',
        actorUserId: userId(req.user),
        requestIp: meta.ip,
        userAgent: meta.userAgent ?? null,
        acceptLanguage: meta.acceptLanguage ?? null,
        proxyChainLength: meta.proxyChainLength,
        metadata: { rowCount: rows.length, truncated, filter },
      },
      overrideAccess: true,
    });
  } catch (error) {
    req.payload.logger.error(
      { err: error instanceof Error ? error.message : String(error) },
      'Applications CSV export refused: the audit-log row could not be written',
    );
    return json({ ok: false, error: 'audit_failed' }, 500);
  }

  const headers: Record<string, string> = {
    'content-type': 'text/csv; charset=utf-8',
    'content-disposition': `attachment; filename="applications-${new Date().toISOString().slice(0, 10)}.csv"`,
    'cache-control': 'private, no-store',
  };
  if (truncated) headers['x-applications-truncated-at'] = String(APPLICATIONS_CSV_HARD_CAP_ROWS);
  return new Response(
    toCsv(
      COLUMNS.map(([key]) => key),
      rows,
      COLUMNS.map(([, label]) => label),
    ),
    { status: 200, headers },
  );
};

/**
 * GET /api/career-applications/export-csv?job=&stage=&applied=
 *
 * Exports the screening columns for the role, stage and applied range in the
 * query string, which holds ids and enum values only.
 */
export const exportApplicationsCsvEndpoint: Endpoint = {
  path: '/export-csv',
  method: 'get',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const query = Object.fromEntries(new URL(req.url ?? '', 'http://internal').searchParams);
    const parsed = CsvQuerySchema.safeParse(query);
    if (!parsed.success) return invalid(parsed.error.issues);
    const filter = parsed.data;
    const where = buildScreeningWhere(filter, {
      activeJobIds: 'jobId' in filter ? [] : await loadActiveJobIds(req.payload),
      now: new Date(),
    });
    return exportWhere(req, where, filter);
  },
};

const ListedSchema = z
  .object({ where: z.record(z.string(), z.unknown()).optional(), search: z.string().max(100).optional() })
  .strict();

/**
 * POST /api/career-applications/export-csv
 *
 * Exports what the CMS list shows. The filters and search text travel in the
 * body, so a name never reaches a URL or an access log; the trace only says
 * that a search was used. Payload checks the filter as the signed-in user.
 */
export const exportListedApplicationsCsvEndpoint: Endpoint = {
  path: '/export-csv',
  method: 'post',
  handler: async (req) => {
    const refused = refuseUnlessScreener(req);
    if (refused) return refused;
    const parsed = ListedSchema.safeParse(await readJson(req));
    if (!parsed.success) return invalid(parsed.error.issues);
    const where = (parsed.data.where ?? {}) as Where;
    const words = matchEveryWord(parsed.data.search);
    return exportWhere(
      req,
      { and: [...(Object.keys(where).length > 0 ? [where] : []), ...words] },
      { where, searched: words.length > 0 },
    );
  },
};
