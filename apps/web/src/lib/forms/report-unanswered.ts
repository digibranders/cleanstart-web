import * as Sentry from "@sentry/nextjs";

/**
 * A post that got no answer from a form handler: the connection dropped, the
 * upload stalled until the server gave up (408), or the proxy answered for a
 * CMS that was restarting (502). No handler ran, so only the browser can say so.
 *
 * Expect `network_error` for nearly all of them. An answer made outside the
 * handler carries no CORS headers, so the browser hides its status and `fetch`
 * throws. The access log tells a 408 from a 502.
 *
 * Carries the form and the failure code, nothing the visitor typed.
 */
export const reportUnanswered = (form: string, code: string): void => {
  Sentry.captureMessage(`${form} form got no answer from the CMS (${code}): a submission was not saved`, {
    level: "warning",
    tags: { form, unanswered: code },
    fingerprint: ["form-unanswered", form, code],
  });
};
