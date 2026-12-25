import * as Sentry from "@sentry/nextjs";

// Real keys look like 0x4AAAA...; Cloudflare's test keys start 1x, 2x or 3x.
const SITE_KEY_SHAPE = /^[0-9]x[0-9A-Za-z_-]{10,}$/;

/**
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is baked in at build time. A site built without
 * a real one shows no working challenge, so every form posts without a token and
 * the CMS refuses it. From the server that looks like bot traffic, so the browser
 * says so itself. On 2026-12-24 careers.cleanstart.com shipped with the
 * placeholder text "[SENSITIVE]" as its key.
 */
export const reportBadSiteKey = (siteKey: string, env: string | undefined, host: string): void => {
  if (env !== "production" || SITE_KEY_SHAPE.test(siteKey)) return;
  Sentry.captureMessage(
    `Turnstile site key is missing or not a real key on ${host}: every form submission will be refused`,
    { level: "fatal", fingerprint: ["turnstile-site-key", host] },
  );
};

// Unknown key, host not in the widget's allowed domains, key switched off.
const SETUP_FAULTS = new Set(["110100", "110110", "110200", "400020", "400021", "400070"]);

/**
 * Every other code is a check that failed or timed out for one visitor, 110600
 * and 110620 included, and is not ours.
 */
export const reportWidgetError = (code: string | undefined, host: string): void => {
  if (!code || !SETUP_FAULTS.has(code)) return;
  Sentry.captureMessage(
    `Turnstile refused to load on ${host} (error ${code}): check the site key and its allowed domains`,
    { level: "fatal", fingerprint: ["turnstile-widget", host, code] },
  );
};

/**
 * A visitor pressed Submit and Cloudflare's script was not on the page. One visitor with a content blocker is normal. Many at once means we are blocking
 * the script ourselves, and the browser is the only place that can see it:
 * the form no longer sends a request the CMS could refuse and report.
 */
export const reportWidgetMissing = (host: string): void => {
  Sentry.captureMessage(`Turnstile did not load on ${host}: a visitor could not submit a form`, {
    level: "warning",
    fingerprint: ["turnstile-not-loaded", host],
  });
};

/** A visitor pressed Submit after Cloudflare had failed them. The check runs again. */
export const reportCheckFailed = (host: string, code: string): void => {
  Sentry.captureMessage(`Turnstile check failed on ${host}: a visitor had to run it again to submit a form`, {
    level: "warning",
    tags: { turnstile: code },
    fingerprint: ["turnstile-check-failed", host],
  });
};
