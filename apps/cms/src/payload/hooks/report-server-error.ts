import * as Sentry from '@sentry/nextjs';
import type { AfterErrorHook } from 'payload';

/**
 * Payload catches every error raised inside its REST API and turns it into a
 * JSON response, so nothing reaches Next's own error hook. This sends the
 * server faults (5xx, or an error with no status at all) to the error tracker.
 * 4xx responses are the caller's doing (bad input, no access, not found) and
 * are left out.
 */
export const reportServerError: AfterErrorHook = ({ error, collection, req }) => {
  const status = (error as { status?: unknown }).status;
  if (typeof status === 'number' && status < 500) return;
  Sentry.captureException(error, {
    tags: { source: 'payload', collection: collection?.slug ?? 'none', method: req.method ?? 'unknown' },
    extra: { path: req.pathname },
  });
};
