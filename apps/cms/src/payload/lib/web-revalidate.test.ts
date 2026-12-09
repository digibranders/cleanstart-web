import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { revalidateWeb, revalidateWebAfterCommit } from './web-revalidate';

type PayloadArg = Parameters<typeof revalidateWeb>[0];

const fakePayload = (): PayloadArg =>
  ({ logger: { info: vi.fn(), warn: vi.fn() } }) as unknown as PayloadArg;

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })));
  vi.stubEnv('WEB_REVALIDATE_URL', 'https://web.example.com/api/revalidate');
  vi.stubEnv('WEB_REVALIDATE_SECRET', 'shh');
  vi.stubEnv('WEB_REVALIDATE_SUPPRESS', '');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('revalidateWeb', () => {
  it('posts to apps/web when URL + secret are set', async () => {
    const payload = fakePayload();
    await revalidateWeb(payload, { paths: ['/blogs'] });

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] ?? [];
    expect(url).toBe('https://web.example.com/api/revalidate');
    expect((init as { headers: Record<string, string> }).headers.authorization).toBe(
      'Bearer shh',
    );
  });

  it('no-ops when WEB_REVALIDATE_SUPPRESS=true even with URL + secret set', async () => {
    vi.stubEnv('WEB_REVALIDATE_SUPPRESS', 'true');
    const payload = fakePayload();

    await revalidateWeb(payload, { paths: ['/blogs', '/blogs/my-post'] });

    expect(fetch).not.toHaveBeenCalled();
  });

  it('no-ops when the URL/secret are unset', async () => {
    vi.stubEnv('WEB_REVALIDATE_URL', '');
    vi.stubEnv('WEB_REVALIDATE_SECRET', '');
    const payload = fakePayload();

    await revalidateWeb(payload, { paths: ['/blogs'] });

    expect(fetch).not.toHaveBeenCalled();
  });

  it('no-ops when there are no paths or tags to revalidate', async () => {
    const payload = fakePayload();
    await revalidateWeb(payload, {});

    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('revalidateWeb careers target', () => {
  beforeEach(() => {
    vi.stubEnv('CAREERS_REVALIDATE_URL', 'https://careers.example.com/api/revalidate');
    vi.stubEnv('CAREERS_REVALIDATE_SECRET', 'careers-shh');
  });

  it('posts to the CAREERS_* pair, not the WEB_* pair', async () => {
    await revalidateWeb(fakePayload(), { target: 'careers', paths: ['/', '/job/x'] });

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] ?? [];
    expect(url).toBe('https://careers.example.com/api/revalidate');
    const req = init as { headers: Record<string, string>; body: string };
    expect(req.headers.authorization).toBe('Bearer careers-shh');
    expect(JSON.parse(req.body)).toEqual({ tags: [], paths: ['/', '/job/x'], layoutPaths: [] });
  });

  it('no-ops when the CAREERS_* pair is unset, even with WEB_* set', async () => {
    vi.stubEnv('CAREERS_REVALIDATE_URL', '');
    vi.stubEnv('CAREERS_REVALIDATE_SECRET', '');
    const res = await revalidateWeb(fakePayload(), { target: 'careers', paths: ['/'] });

    expect(res).toEqual({ ok: false, disabled: true });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('honours WEB_REVALIDATE_SUPPRESS for the careers target too', async () => {
    vi.stubEnv('WEB_REVALIDATE_SUPPRESS', 'true');
    const res = await revalidateWeb(fakePayload(), { target: 'careers', paths: ['/'] });

    expect(res).toEqual({ ok: false, disabled: true });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('still defaults to the WEB_* pair when no target is given', async () => {
    await revalidateWeb(fakePayload(), { paths: ['/blogs'] });

    const [url] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] ?? [];
    expect(url).toBe('https://web.example.com/api/revalidate');
  });
});

describe('revalidateWeb result + layoutPaths', () => {
  it('reports disabled when env vars are unset', async () => {
    vi.stubEnv('WEB_REVALIDATE_URL', '');
    vi.stubEnv('WEB_REVALIDATE_SECRET', '');
    const res = await revalidateWeb(fakePayload(), { paths: ['/news'] });

    expect(res).toEqual({ ok: false, disabled: true });
  });

  it('posts layoutPaths and returns ok on 2xx', async () => {
    const res = await revalidateWeb(fakePayload(), { layoutPaths: ['/'] });

    expect(res).toEqual({ ok: true, disabled: false, status: 200 });
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] ?? [];
    const body = JSON.parse((init as { body: string }).body) as { layoutPaths: string[] };
    expect(body.layoutPaths).toEqual(['/']);
  });

  it('returns ok:false on non-2xx', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    const res = await revalidateWeb(fakePayload(), { paths: ['/news'] });

    expect(res.ok).toBe(false);
    expect(res.disabled).toBe(false);
    expect(res.status).toBe(500);
  });
});

describe('revalidateWebAfterCommit', () => {
  it('sends inline when no transaction is open', async () => {
    const payload = fakePayload();

    const result = await revalidateWebAfterCommit(payload, { paths: ['/blogs'] }, undefined);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result.deferred).toBeUndefined();
  });

  it('holds the purge until the write transaction has had time to commit', async () => {
    // Payload runs every afterChange hook inside the transaction, so a purge
    // sent inline re-renders apps/web against a database that cannot see the
    // write yet — which is how a freshly published page cached its own 404.
    vi.useFakeTimers();
    const payload = fakePayload();

    const result = await revalidateWebAfterCommit(payload, { paths: ['/resource-center'] }, 'tx-1');

    expect(result.deferred).toBe(true);
    expect(fetch).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2_000);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] ?? [];
    expect(JSON.parse((init as { body: string }).body).paths).toEqual(['/resource-center']);
    vi.useRealTimers();
  });

  it('never rejects into the surrounding save when the purge fails', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('web down'); }));
    const payload = fakePayload();

    await revalidateWebAfterCommit(payload, { paths: ['/blogs'] }, 42);
    await expect(vi.advanceTimersByTimeAsync(2_000)).resolves.not.toThrow();

    vi.useRealTimers();
  });
});
