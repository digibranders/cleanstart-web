import { describe, expect, it } from 'vitest';

import { DEFAULT_URL_STATE, parseUrlState, toSearch } from './url-state';

const parse = (query: string) => parseUrlState(new URLSearchParams(query));

describe('parseUrlState', () => {
  it('opens on New, any time, newest first, page 1, every active role, nothing open', () => {
    expect(parse('')).toEqual({ role: null, stage: 'new', applied: 'any', order: 'newest', pg: 1, open: null });
    expect(parse('')).toEqual(DEFAULT_URL_STATE);
  });

  it('reads every parameter', () => {
    expect(parse('role=7&stage=on_hold&applied=7d&order=oldest&pg=3&open=412')).toEqual({
      role: 7,
      stage: 'on_hold',
      applied: '7d',
      order: 'oldest',
      pg: 3,
      open: 412,
    });
    expect(parse('stage=all').stage).toBe('all');
  });

  it.each([
    ['role=abc', 'role', null],
    ['role=-4', 'role', null],
    ['role=1.5', 'role', null],
    ['role=99999999999', 'role', null],
    ['stage=archived', 'stage', 'new'],
    ['applied=1y', 'applied', 'any'],
    ['order=random', 'order', 'newest'],
    ['pg=0', 'pg', 1],
    ['pg=two', 'pg', 1],
    ['open=x', 'open', null],
  ])('falls back to the default for %s', (query, key, expected) => {
    expect(parse(query)[key as keyof typeof DEFAULT_URL_STATE]).toBe(expected);
  });
});

describe('toSearch', () => {
  it('writes nothing for the default view, so the plain address is the default view', () => {
    expect(toSearch(DEFAULT_URL_STATE)).toBe('');
  });

  it('writes only what differs from the default, in a stable order', () => {
    expect(toSearch({ ...DEFAULT_URL_STATE, role: 7, stage: 'all', open: 412 })).toBe('?role=7&stage=all&open=412');
    expect(toSearch({ ...DEFAULT_URL_STATE, applied: 'today', order: 'oldest', pg: 2 })).toBe('?applied=today&order=oldest&pg=2');
  });

  it('round-trips', () => {
    const state = { role: 3, stage: 'rejected', applied: '30d', order: 'oldest', pg: 4, open: 9 } as const;
    expect(parse(toSearch(state).slice(1))).toEqual(state);
  });
});
