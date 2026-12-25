import * as Sentry from '@sentry/nextjs';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN ?? process.env.SENTRY_DSN;

const REDACT_KEYS = new Set([
  'fields',
  'ip',
  'userAgent',
  'email',
  'password',
  'turnstileToken',
  'consent',
]);

const redact = <T>(value: T): T => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(redact) as unknown as T;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = REDACT_KEYS.has(k) ? '[redacted]' : redact(v);
  }
  return out as T;
};

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    // Statusboard stores errors only, so no traces are sent.
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    sendDefaultPii: false,
    beforeSend: (event) => {
      if (event.request?.data) {
        event.request.data = redact(event.request.data);
      }
      if (event.extra) {
        event.extra = redact(event.extra);
      }
      return event;
    },
    beforeBreadcrumb: (breadcrumb) => {
      // A click records the button's label, and in the hiring portal those carry applicants' names and emails.
      if (breadcrumb.category?.startsWith('ui.') && document.documentElement.dataset.app === 'hiring') return null;
      if (breadcrumb.data) {
        breadcrumb.data = redact(breadcrumb.data);
      }
      return breadcrumb;
    },
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
