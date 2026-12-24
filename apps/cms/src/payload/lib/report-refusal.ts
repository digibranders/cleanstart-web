import * as Sentry from '@sentry/nextjs';

/**
 * A refused submission is an ordinary 403, not an exception, so nothing else
 * records it. On 2026-12-24 the careers form refused applications for hours
 * and no error appeared anywhere.
 *
 * The tracker alerts when an issue is new, so each report below is shaped to be
 * new exactly when something of ours breaks, and not on everyday bot traffic.
 */

const ownSiteHost = (origin: string | null): string | null => {
  if (!origin) return null;
  try {
    const { hostname } = new URL(origin);
    return hostname === 'cleanstart.com' || hostname.endsWith('.cleanstart.com') ? hostname : null;
  } catch {
    return null;
  }
};

/**
 * One of our own sites is being refused: the allow-list
 * (LEAD_SUBMIT_ALLOWED_ORIGINS) is missing it. Other origins are scanners and
 * are not reported, or the first one would use up the alert.
 */
export const reportOriginRefused = (form: string, origin: string | null): void => {
  const host = ownSiteHost(origin);
  if (!host) return;
  Sentry.captureMessage(`${form} form refuses submissions from ${host} (origin not in the allow-list)`, {
    level: 'error',
    tags: { form, refusal: 'origin_forbidden' },
    fingerprint: ['form-refusal', form, 'origin_forbidden', host],
  });
};

/**
 * Bots fail Turnstile all day (no token, or a made-up one), so those issues are
 * long-lived and only matter when their rate jumps. Cloudflare's error codes go
 * into the grouping so a fault of ours, such as a wrong secret key, opens its
 * own issue.
 */
export const reportTurnstileRefused = (
  form: string,
  failure: { reason: string; codes?: string[] | undefined },
): void => {
  const codes = [...(failure.codes ?? [])].sort();
  const detail = codes.length > 0 ? `${failure.reason}: ${codes.join(', ')}` : failure.reason;
  Sentry.captureMessage(`${form} form refused a submission: turnstile_failed (${detail})`, {
    level: 'warning',
    tags: { form, refusal: 'turnstile_failed' },
    fingerprint: ['form-refusal', form, 'turnstile_failed', failure.reason, ...codes],
  });
};
