import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { verifyTurnstileToken } from './turnstile';

const fetchMock = vi.fn();
const answer = (data: unknown, status = 200): Response => new Response(JSON.stringify(data), { status });
const sentBody = (call: number): URLSearchParams => fetchMock.mock.calls[call]?.[1].body as URLSearchParams;

beforeEach(() => {
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret');
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('verifyTurnstileToken', () => {
  it('asks Cloudflare once when it answers', async () => {
    fetchMock.mockResolvedValue(answer({ success: true, hostname: 'careers.cleanstart.com' }));

    expect(await verifyTurnstileToken('token')).toMatchObject({ ok: true, mode: 'verified' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('asks again when Cloudflare cannot be reached, with the same key so the token is not counted twice', async () => {
    fetchMock.mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce(answer({ success: true }));

    expect(await verifyTurnstileToken('token')).toMatchObject({ ok: true });
    expect(sentBody(0).get('idempotency_key')).toBeTruthy();
    expect(sentBody(1).get('idempotency_key')).toBe(sentBody(0).get('idempotency_key'));
  });

  it('asks again when Cloudflare answers with a server error', async () => {
    fetchMock.mockResolvedValueOnce(answer({}, 502)).mockResolvedValueOnce(answer({ success: true }));

    expect(await verifyTurnstileToken('token')).toMatchObject({ ok: true });
  });

  it('refuses after the second failure', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'));

    expect(await verifyTurnstileToken('token')).toEqual({ ok: false, reason: 'network' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not ask again about a token Cloudflare refused', async () => {
    fetchMock.mockResolvedValue(answer({ success: false, 'error-codes': ['timeout-or-duplicate'] }));

    expect(await verifyTurnstileToken('token')).toEqual({
      ok: false,
      reason: 'invalid',
      codes: ['timeout-or-duplicate'],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
