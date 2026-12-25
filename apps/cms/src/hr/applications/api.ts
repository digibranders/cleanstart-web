import { BULK_IDS_CAP } from '../../payload/lib/careers/screening/limits';
import type { ScreeningDetail } from '../../payload/lib/careers/screening/shape';
import type { RoleCount } from '../../payload/lib/careers/screening/store';
import type { ApplicationStage } from '../../payload/lib/careers/stages';

import { type ListData, chunk } from './moves';
import type { UrlState } from './url-state';

const ROOT = '/api/career-applications';

/** `access`: signed out, or the account lost the role. `missing`: no such application any more. */
export type ApiFailure = 'access' | 'missing' | 'network' | 'server';

export class HrApiError extends Error {
  constructor(readonly failure: ApiFailure) {
    super(`Hiring portal request failed: ${failure}`);
    this.name = 'HrApiError';
  }
}

export const failureOf = (error: unknown): ApiFailure => (error instanceof HrApiError ? error.failure : 'server');

export const FAILURE_TEXT: Record<ApiFailure, string> = {
  access: 'You have been signed out. Sign in, then try again.',
  missing: 'This application no longer exists.',
  network: 'The portal could not be reached. Check your internet connection.',
  server: 'The server had a problem.',
};

const request = async (path: string, init: RequestInit): Promise<Response> => {
  let res: Response;
  try {
    res = await fetch(`${ROOT}${path}`, { credentials: 'same-origin', ...init });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new HrApiError('network');
  }
  if (res.ok) return res;
  if (res.status === 401 || res.status === 403) throw new HrApiError('access');
  throw new HrApiError(res.status === 404 ? 'missing' : 'server');
};

const post = async <T>(path: string, body: unknown, init: RequestInit = {}): Promise<T> => {
  const res = await request(path, { ...init, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return (await res.json()) as T;
};

export type View = Pick<UrlState, 'role' | 'stage' | 'applied'> & { q: string };

const filterOf = (view: View): Record<string, unknown> => ({
  ...(view.role === null ? {} : { jobId: view.role }),
  stage: view.stage,
  applied: view.applied,
  ...(view.q ? { q: view.q } : {}),
});

export const fetchList = (view: View, order: UrlState['order'], page: number, signal: AbortSignal): Promise<ListData> =>
  post<ListData>('/screening/query', { ...filterOf(view), sort: order, page }, { signal });

export const fetchRoles = async (signal: AbortSignal): Promise<{ roles: RoleCount[]; activeNew: number }> =>
  (await (await request('/screening/roles', { signal })).json()) as { roles: RoleCount[]; activeNew: number };

export const fetchDetail = async (id: number, signal: AbortSignal): Promise<ScreeningDetail> =>
  ((await (await request(`/screening/detail/${id}`, { signal })).json()) as { application: ScreeningDetail }).application;

export type Previous = { id: number; stage: ApplicationStage };

/** Moves ids in parts the server accepts. If a part fails, `previous` still holds what did move, so it can be undone. */
export const moveTo = async (ids: readonly number[], stage: ApplicationStage): Promise<{ previous: Previous[]; failure: ApiFailure | null }> => {
  const previous: Previous[] = [];
  try {
    for (const part of chunk(ids, BULK_IDS_CAP)) {
      previous.push(...(await post<{ previous: Previous[] }>('/screening/update', { target: { ids: part }, change: { stage } })).previous);
    }
    return { previous, failure: null };
  } catch (error) {
    return { previous, failure: failureOf(error) };
  }
};

/** Moves everything the view matches. The server takes a few thousand at a time and says when more are left. */
export const moveView = async (view: View, stage: ApplicationStage): Promise<{ moved: number; failure: ApiFailure | null }> => {
  let moved = 0;
  try {
    for (;;) {
      const part = await post<{ updated: number; more: boolean }>('/screening/update', { target: { filter: filterOf(view) }, change: { stage } });
      moved += part.updated;
      if (!part.more || part.updated === 0) return { moved, failure: null };
    }
  } catch (error) {
    return { moved, failure: failureOf(error) };
  }
};

/** `keepalive` lets the save finish when the page is being closed. */
export const saveNotes = async (id: number, hrNotes: string): Promise<void> => {
  await post('/screening/update', { target: { ids: [id] }, change: { hrNotes } }, { keepalive: true });
};

export const fileHref = (id: number, download = false): string => `${ROOT}/screening/file/${id}${download ? '?download=1' : ''}`;

/** Returns the row count the file was cut at, or null when it is complete. */
export const downloadCsv = async (view: Pick<View, 'role' | 'stage' | 'applied'>): Promise<number | null> => {
  const params = new URLSearchParams({ stage: view.stage, applied: view.applied });
  if (view.role !== null) params.set('job', String(view.role));
  const res = await request(`/export-csv?${params}`, {});
  const blob = await res.blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `applications-${new Date().toLocaleDateString('en-CA')}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  const cutAt = res.headers.get('x-applications-truncated-at');
  return cutAt ? Number(cutAt) : null;
};
