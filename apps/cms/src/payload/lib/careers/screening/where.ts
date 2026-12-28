import type { Where } from 'payload';

import { escapeLike } from '../escape-like';
import type { ScreeningFilter } from './schema';

// HR works in India, so "today" starts at midnight IST (UTC+5:30, no daylight saving).
const HIRING_UTC_OFFSET_MS = 330 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
export const SEARCH_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'location'] as const;
const MAX_SEARCH_WORDS = 6;

export type ScreeningWhereOptions = { activeJobIds: number[]; now: Date };

export const appliedSince = (applied: ScreeningFilter['applied'], now: Date): string | null => {
  if (applied === 'any') return null;
  if (applied === 'today') {
    const local = new Date(now.getTime() + HIRING_UTC_OFFSET_MS);
    const localMidnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
    return new Date(localMidnight - HIRING_UTC_OFFSET_MS).toISOString();
  }
  return new Date(now.getTime() - (applied === '7d' ? 7 : 30) * DAY_MS).toISOString();
};

export const searchWords = (q: string | undefined): string[] =>
  (q ?? '').split(/\s+/).filter(Boolean).slice(0, MAX_SEARCH_WORDS);

/** Every word has to be found in one of the search fields, so "Asha Verma" matches a first and a last name. */
export const matchEveryWord = (q: string | undefined): Where[] =>
  searchWords(q).map((word) => ({ or: SEARCH_FIELDS.map((field) => ({ [field]: { contains: escapeLike(word) } })) }));

/**
 * The one definition of "which applications does this filter cover". The list,
 * the stage counts, the bulk move and the CSV export all go through it, so they
 * cannot disagree. With no role picked it covers the active roles (every job
 * that is not closed); a picked role is honoured even when it is closed.
 */
export const buildScreeningWhere = (filter: ScreeningFilter, options: ScreeningWhereOptions): Where => {
  const and: Where[] = [
    filter.jobId !== undefined
      ? { job: { equals: filter.jobId } }
      : // An empty `in` would drop the condition; id 0 never exists, so this matches nothing.
        { job: { in: options.activeJobIds.length > 0 ? options.activeJobIds : [0] } },
  ];
  if (filter.stage !== 'all') and.push({ stage: { equals: filter.stage } });
  const since = appliedSince(filter.applied, options.now);
  if (since) and.push({ createdAt: { greater_than_equal: since } });
  and.push(...matchEveryWord(filter.q));
  return { and };
};
