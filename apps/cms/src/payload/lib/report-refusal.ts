import * as Sentry from '@sentry/nextjs';
import type { PayloadHandler } from 'payload';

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
 * own issue. `accepted` is for the careers form, which stores the submission as
 * unverified instead of refusing it.
 */
export const reportTurnstileRefused = (
  form: string,
  failure: { reason: string; codes?: string[] | undefined },
  { accepted = false }: { accepted?: boolean } = {},
): void => {
  const codes = [...(failure.codes ?? [])].sort();
  const detail = codes.length > 0 ? `${failure.reason}: ${codes.join(', ')}` : failure.reason;
  const kind = accepted ? 'turnstile_unverified' : 'turnstile_failed';
  Sentry.captureMessage(
    accepted
      ? `${form} form accepted a submission without the human check (${detail})`
      : `${form} form refused a submission: turnstile_failed (${detail})`,
    { level: 'warning', tags: { form, refusal: kind }, fingerprint: ['form-refusal', form, kind, failure.reason, ...codes] },
  );
};

// 400 covers every validation refusal; 413 and 429 turn a real visitor away
// just the same. 403 is reported above, with its cause, by the two functions.
const REJECTED = new Set([400, 413, 429]);
const SAFE_NAME = /^[A-Za-z][\w.-]{0,39}$/;
const REPORT_EVERY_MS = 60_000;
const lastReportAt = new Map<string, number>();

/**
 * Only the name of the field: the first step of a Zod path, or the lead
 * endpoint's `fieldName`. Never the message and never a deeper key, because
 * both can carry what the visitor typed.
 */
const fieldNames = (issues: unknown): string[] => {
  if (!Array.isArray(issues)) return [];
  const names = issues.map((issue: { path?: unknown; fieldName?: unknown } | null) =>
    Array.isArray(issue?.path) ? issue.path[0] : issue?.fieldName,
  );
  return [...new Set(names.filter((name): name is string => typeof name === 'string' && SAFE_NAME.test(name)))].sort();
};

const reportRejected = async (form: string, origin: string | null, response: Response): Promise<void> => {
  const host = ownSiteHost(origin);
  if (!host) return;
  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as { error?: unknown; form?: unknown; issues?: unknown } | null;
  // The lead endpoint serves every marketing form: it names the one it rejected.
  const name = typeof body?.form === 'string' && SAFE_NAME.test(body.form) ? body.form : form;
  const error =
    typeof body?.error === 'string' && SAFE_NAME.test(body.error) ? body.error : `http_${response.status}`;
  const fields = fieldNames(body?.issues);
  const fingerprint = ['form-rejection', name, error, ...fields];

  // A script that fakes our Origin can post thousands of these a minute.
  const key = fingerprint.join('|');
  const now = Date.now();
  if (now - (lastReportAt.get(key) ?? 0) < REPORT_EVERY_MS) return;
  if (lastReportAt.size > 500) lastReportAt.clear();
  lastReportAt.set(key, now);

  Sentry.captureMessage(
    `${name} form rejected a submission from ${host}: ${error}${fields.length > 0 ? ` (${fields.join(', ')})` : ''}`,
    { level: 'warning', tags: { form: name, rejection: error }, fingerprint },
  );
};

/**
 * Wraps a form endpoint so every rejection it answers is reported, whichever
 * `return` produced it. A rejected submission is a 400 with a tidy JSON body,
 * so without this a visitor can be turned away all day and nothing shows it.
 * The response goes back untouched.
 */
export const reportingRejections =
  (form: string, handler: PayloadHandler): PayloadHandler =>
  async (req) => {
    const response = await handler(req);
    if (REJECTED.has(response.status)) {
      await reportRejected(form, req.headers.get('origin'), response).catch(() => undefined);
    }
    return response;
  };
