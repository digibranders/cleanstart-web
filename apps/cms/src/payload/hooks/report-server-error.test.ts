import * as Sentry from '@sentry/nextjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { reportServerError } from './report-server-error';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

type Args = Parameters<typeof reportServerError>[0];

const args = (error: Error, collection?: string): Args =>
  ({
    error,
    collection: collection ? { slug: collection } : undefined,
    req: { method: 'POST', pathname: '/api/blogs' },
    context: {},
  }) as unknown as Args;

const withStatus = (status: number): Error => Object.assign(new Error('nope'), { status });

describe('reportServerError', () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureException).mockClear();
  });

  it('reports an error that has no status (an unexpected crash)', () => {
    const error = new Error('column "x" does not exist');

    reportServerError(args(error, 'blogs'));

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { source: 'payload', collection: 'blogs', method: 'POST' },
      extra: { path: '/api/blogs' },
    });
  });

  it('reports a 5xx error', () => {
    reportServerError(args(withStatus(503)));

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
  });

  it('skips 4xx errors: a failed sign-in or a validation error is the caller, not a fault', () => {
    reportServerError(args(withStatus(400)));
    reportServerError(args(withStatus(401)));
    reportServerError(args(withStatus(404)));

    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});
