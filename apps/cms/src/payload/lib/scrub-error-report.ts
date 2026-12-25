import type { ErrorEvent } from '@sentry/nextjs';

const REDACT_KEYS = new Set([
  'fields',
  'ip',
  'userAgent',
  'email',
  'password',
  'turnstileToken',
  'consent',
]);

const NEVER_SEND_HEADERS = new Set([
  'cookie',
  'authorization',
  'x-forwarded-for',
  'x-real-ip',
  'user-agent',
]);

export const redactFields = <T>(value: T): T => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(redactFields) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    out[key] = REDACT_KEYS.has(key) ? '[redacted]' : redactFields(child);
  }
  return out as T;
};

/**
 * Visitor answers, uploaded files, IP and User-Agent must never leave the droplet.
 * The request body is dropped whole: a form post arrives as one raw string
 * (multipart or JSON), which redaction by field name cannot read.
 */
export const scrubErrorReport = (event: ErrorEvent): ErrorEvent => {
  if (event.request) {
    const { data: _body, cookies: _cookies, headers, ...request } = event.request;
    event.request = headers
      ? {
          ...request,
          headers: Object.fromEntries(
            Object.entries(headers).filter(([name]) => !NEVER_SEND_HEADERS.has(name.toLowerCase())),
          ),
        }
      : request;
  }
  if (event.extra) {
    event.extra = redactFields(event.extra);
  }
  return event;
};
