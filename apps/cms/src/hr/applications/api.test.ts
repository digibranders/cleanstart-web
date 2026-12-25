import { afterEach, describe, expect, it, vi } from 'vitest';

import { failureOf, moveTo, moveView } from './api';

const answers = (...list: (Response | Error)[]) => {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit): Promise<Response> => {
    const next = list.shift();
    if (!next) throw new Error('unexpected request');
    if (next instanceof Error) throw next;
    return next;
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};
const ok = (body: unknown): Response => new Response(JSON.stringify(body), { status: 200 });
const ids = (from: number, count: number): number[] => Array.from({ length: count }, (_, at) => from + at);
const was = (list: number[]) => list.map((id) => ({ id, stage: 'new' }));

afterEach(() => vi.unstubAllGlobals());

describe('moveTo', () => {
  it('sends at most 200 at a time and joins the answers', async () => {
    const fetchMock = answers(ok({ previous: was(ids(1, 200)) }), ok({ previous: was(ids(201, 50)) }));
    const result = await moveTo(ids(1, 250), 'rejected');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.previous).toHaveLength(250);
    expect(result.failure).toBeNull();
  });

  it('reports the part that did move when a later part fails, so it can be undone', async () => {
    answers(ok({ previous: was(ids(1, 200)) }), new TypeError('offline'));
    const result = await moveTo(ids(1, 250), 'rejected');
    expect(result.previous).toHaveLength(200);
    expect(result.failure).toBe('network');
  });

  it('tells a lost session from a server problem', async () => {
    answers(new Response('{}', { status: 403 }));
    expect((await moveTo([1], 'rejected')).failure).toBe('access');
    answers(new Response('{}', { status: 500 }));
    expect((await moveTo([1], 'rejected')).failure).toBe('server');
  });
});

describe('moveView', () => {
  const view = { role: 7, stage: 'new', applied: 'any', q: 'asha' } as const;

  it('repeats until the server says nothing is left', async () => {
    const fetchMock = answers(ok({ updated: 5000, more: true }), ok({ updated: 12, more: false }));
    expect(await moveView(view, 'on_hold')).toEqual({ moved: 5012, failure: null });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1].body))).toEqual({
      target: { filter: { jobId: 7, stage: 'new', applied: 'any', q: 'asha' } },
      change: { stage: 'on_hold' },
    });
  });

  it('stops when a round moves nothing, and keeps the count when a round fails', async () => {
    answers(ok({ updated: 0, more: true }));
    expect(await moveView(view, 'on_hold')).toEqual({ moved: 0, failure: null });
    answers(ok({ updated: 5000, more: true }), new Response('{}', { status: 502 }));
    expect(await moveView(view, 'on_hold')).toEqual({ moved: 5000, failure: 'server' });
  });
});

it('treats an unknown error as a server problem', () => {
  expect(failureOf(new Error('x'))).toBe('server');
});
