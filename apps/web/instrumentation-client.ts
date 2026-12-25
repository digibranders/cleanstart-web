import * as Sentry from "@sentry/nextjs";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN ?? process.env.SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    // Statusboard stores errors only, so no traces are sent.
    tracesSampleRate: 0,
    // Session replays off — no visitor recordings.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    sendDefaultPii: false,
    // Errors thrown by the visitor's own browser extensions are not ours.
    denyUrls: [/^(chrome|moz|safari|safari-web)-extension:/],
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
