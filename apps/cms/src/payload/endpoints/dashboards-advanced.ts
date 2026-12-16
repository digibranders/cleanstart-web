import type { Endpoint, PayloadRequest } from 'payload';
import { z } from 'zod';

import { hasAnyRole } from '../access/typed-user';
import type { CruxPayload } from '../lib/dashboards/overview-types';
import { isStale, readCache, writeCache } from '../lib/integrations/cache';
import { resolveCruxCredentials, resolveGa4Credentials } from '../lib/integrations/credentials';
import { fetchCrux, resolveCruxOrigin } from '../lib/integrations/kinds/crux';
import { fetchRealtime } from '../lib/integrations/kinds/ga4-realtime';
import { fetchLab, resolvePageUrl } from '../lib/integrations/kinds/pagespeed';
import { findRowsOfKind } from '../lib/integrations/kinds/types';

const CRUX_KEY = 'crux:default';
const CRUX_TTL_MS = 8 * 24 * 60 * 60 * 1000; // weekly cron + slack

const json = (data: unknown, init?: ResponseInit): Response =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });

export const cruxEndpoint: Endpoint = {
  path: '/dashboards/crux',
  method: 'get',
  handler: async (req: PayloadRequest) => {
    if (!hasAnyRole(req.user, ['admin', 'editor'])) {
      return json({ ok: false, error: 'forbidden' }, { status: 403 });
    }
    const force = req.searchParams?.get?.('refresh') === '1';
    const creds = resolveCruxCredentials();
    const cached = await readCache<CruxPayload>(req.payload, 'ga4DataApi', 'global', CRUX_KEY);
    if (cached && !force && !isStale(cached, CRUX_TTL_MS)) {
      return json({ ok: true, configured: true, fromCache: true, capturedAt: cached.capturedAt, payload: cached.payload });
    }
    if (!creds) return json({ ok: true, configured: false, payload: null });
    try {
      const payload = await fetchCrux(creds, resolveCruxOrigin(), []);
      await writeCache(req.payload, 'ga4DataApi', 'global', CRUX_KEY, payload);
      return json({ ok: true, configured: true, fromCache: false, capturedAt: new Date().toISOString(), payload });
    } catch (err) {
      req.payload.logger.warn({ error: err instanceof Error ? err.message : String(err) }, 'crux fetch failed');
      if (cached) {
        return json({ ok: true, configured: true, fromCache: true, stale: true, capturedAt: cached.capturedAt, payload: cached.payload });
      }
      return json({ ok: false, configured: true, error: 'fetch_failed' }, { status: 502 });
    }
  },
};

const pageSpeedQuery = z.object({
  url: z.string().max(2048),
  part: z.enum(['field', 'lab']),
  strategy: z.enum(['mobile', 'desktop']).default('mobile'),
});

/** On-demand check of one page. Not cached: field reads are instant and lab runs are click-driven. */
export const pageSpeedEndpoint: Endpoint = {
  path: '/dashboards/pagespeed',
  method: 'get',
  handler: async (req: PayloadRequest) => {
    if (!hasAnyRole(req.user, ['admin', 'editor'])) {
      return json({ ok: false, error: 'forbidden' }, { status: 403 });
    }
    const query = pageSpeedQuery.safeParse(Object.fromEntries(req.searchParams ?? []));
    const url = query.success ? resolvePageUrl(query.data.url, resolveCruxOrigin()) : null;
    if (!query.success || !url) return json({ ok: false, error: 'bad_url' }, { status: 400 });
    const creds = resolveCruxCredentials();
    if (!creds) return json({ ok: true, configured: false });
    try {
      if (query.data.part === 'field') {
        const { records } = await fetchCrux(creds, new URL(url).origin, [url]);
        return json({ ok: true, configured: true, url, records });
      }
      const lab = await fetchLab(creds, url, query.data.strategy);
      if (!lab) return json({ ok: false, error: 'run_failed' }, { status: 502 });
      return json({ ok: true, configured: true, url, lab });
    } catch (err) {
      req.payload.logger.warn({ error: err instanceof Error ? err.message : String(err) }, 'pagespeed check failed');
      return json({ ok: false, error: 'run_failed' }, { status: 502 });
    }
  },
};

export const ga4RealtimeEndpoint: Endpoint = {
  path: '/dashboards/ga4-realtime',
  method: 'get',
  handler: async (req: PayloadRequest) => {
    if (!hasAnyRole(req.user, ['admin', 'editor'])) {
      return json({ ok: false, error: 'forbidden' }, { status: 403 });
    }
    // Realtime is fetched fresh on every poll — deliberately NOT cached. A 60s
    // cache would write a new analyticsCache row per poll per viewer (the client
    // polls every 60s), bloating the table; GA4 Realtime quota easily covers
    // one call per minute per active viewer.
    const rows = await findRowsOfKind(req.payload, 'ga4DataApi');
    const creds = rows
      .map((r) => resolveGa4Credentials(r as unknown as { ga4Config?: { propertyId?: string } }))
      .find((c) => c !== null);
    if (!creds) return json({ ok: true, configured: false, payload: null });
    try {
      const payload = await fetchRealtime(creds);
      return json({ ok: true, configured: true, payload });
    } catch (err) {
      req.payload.logger.warn({ error: err instanceof Error ? err.message : String(err) }, 'realtime fetch failed');
      return json({ ok: false, configured: true, error: 'fetch_failed' }, { status: 502 });
    }
  },
};
