import { MAX_ID } from '../../payload/lib/careers/screening/limits';
import { APPLICATION_STAGES, type ApplicationStage } from '../../payload/lib/careers/stages';

export const APPLIED_RANGES = ['today', '7d', '30d', 'any'] as const;
export type AppliedRange = (typeof APPLIED_RANGES)[number];
export type SortOrder = 'newest' | 'oldest';
export type StageFilter = ApplicationStage | 'all';

/** What the Applications page keeps in its address. Search text is left out on purpose: it is personal data. */
export type UrlState = {
  role: number | null;
  stage: StageFilter;
  applied: AppliedRange;
  order: SortOrder;
  pg: number;
  open: number | null;
};

export const DEFAULT_URL_STATE: UrlState = { role: null, stage: 'new', applied: 'any', order: 'newest', pg: 1, open: null };

const positiveInt = (value: string | null): number | null => {
  if (!value || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const parsed = Number(value);
  return parsed <= MAX_ID ? parsed : null;
};

const oneOf = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

export const parseUrlState = (params: URLSearchParams): UrlState => ({
  role: positiveInt(params.get('role')),
  stage: oneOf<StageFilter>(params.get('stage'), [...APPLICATION_STAGES, 'all'], DEFAULT_URL_STATE.stage),
  applied: oneOf(params.get('applied'), APPLIED_RANGES, DEFAULT_URL_STATE.applied),
  order: oneOf<SortOrder>(params.get('order'), ['newest', 'oldest'], DEFAULT_URL_STATE.order),
  pg: positiveInt(params.get('pg')) ?? 1,
  open: positiveInt(params.get('open')),
});

/** The query string for a state, with a leading "?" or empty for the default view. */
export const toSearch = (state: UrlState): string => {
  const params = new URLSearchParams();
  if (state.role !== null) params.set('role', String(state.role));
  if (state.stage !== DEFAULT_URL_STATE.stage) params.set('stage', state.stage);
  if (state.applied !== DEFAULT_URL_STATE.applied) params.set('applied', state.applied);
  if (state.order !== DEFAULT_URL_STATE.order) params.set('order', state.order);
  if (state.pg > 1) params.set('pg', String(state.pg));
  if (state.open !== null) params.set('open', String(state.open));
  const text = params.toString();
  return text ? `?${text}` : '';
};
