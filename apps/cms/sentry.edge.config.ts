import * as Sentry from '@sentry/nextjs';

import { scrubErrorReport } from './src/payload/lib/scrub-error-report';

const dsn = process.env.SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV,
    // Statusboard stores errors only, so no traces are sent.
    tracesSampleRate: 0,
    sendDefaultPii: false,
    beforeSend: scrubErrorReport,
  });
}
