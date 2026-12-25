/**
 * Cloudflare Turnstile verification — server-side guard that the user
 * actually solved the challenge before we accept a submission.
 *
 * https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
 *
 * Behaviour:
 * - When TURNSTILE_SECRET_KEY is unset (local dev), `verifyTurnstileToken`
 *   returns `{ ok: true, mode: 'disabled' }` so dev iteration isn't blocked.
 * - When the secret is present, the token is required and validated
 *   against Cloudflare's siteverify endpoint.
 */
const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type TurnstileResult =
  | { ok: true; mode: 'disabled' | 'verified'; hostname?: string | undefined }
  | { ok: false; reason: 'missing-token' | 'invalid' | 'network'; codes?: string[] | undefined };

type SiteverifyResponse = {
  success: boolean;
  hostname?: string;
  'error-codes'?: string[];
};

/** Cloudflare's answer, or null when it could not be reached or gave none. */
const askCloudflare = async (body: URLSearchParams): Promise<SiteverifyResponse | null> => {
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
      // 5s cap: anything slower means Turnstile is degraded, and the public
      // submit endpoint must not hang on an upstream stall.
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok ? ((await response.json()) as SiteverifyResponse) : null;
  } catch {
    return null;
  }
};

export const verifyTurnstileToken = async (
  token: string | null | undefined,
  remoteIp?: string,
): Promise<TurnstileResult> => {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true, mode: 'disabled' };
  }

  if (!token || token.trim().length === 0) {
    return { ok: false, reason: 'missing-token' };
  }

  const body = new URLSearchParams({
    secret,
    response: token,
    // Lets the second try below ask about the same token without it counting as a duplicate.
    idempotency_key: crypto.randomUUID(),
  });
  if (remoteIp) body.set('remoteip', remoteIp);

  // One dropped connection to Cloudflare must not cost a visitor their submission.
  const data = (await askCloudflare(body)) ?? (await askCloudflare(body));
  if (!data) return { ok: false, reason: 'network' };

  if (data.success) {
    return { ok: true, mode: 'verified', hostname: data.hostname };
  }
  return { ok: false, reason: 'invalid', codes: data['error-codes'] };
};
