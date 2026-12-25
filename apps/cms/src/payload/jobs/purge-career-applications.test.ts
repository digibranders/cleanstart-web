import { afterEach, describe, expect, it, vi } from 'vitest';

const captureMessage = vi.fn();
vi.mock('@sentry/nextjs', () => ({ captureMessage: (...a: unknown[]) => captureMessage(...a) }));

import * as lib from '../lib/retention/purge-career-applications';
import { purgeCareerApplicationsTask } from './purge-career-applications';

const handler = purgeCareerApplicationsTask.handler as (args: unknown) => Promise<unknown>;

afterEach(() => {
  vi.restoreAllMocks();
  captureMessage.mockClear();
});

describe('purgeCareerApplicationsTask', () => {
  it('is scheduled daily on its own queue', () => {
    expect(purgeCareerApplicationsTask.slug).toBe('purgeCareerApplications');
    expect(purgeCareerApplicationsTask.schedule?.[0]).toEqual(
      expect.objectContaining({ cron: '45 3 * * *', queue: 'careerApplicationsPurge' }),
    );
  });

  it('returns the purge result as the job output', async () => {
    vi.spyOn(lib, 'purgeCareerApplications').mockResolvedValueOnce({ redacted: 3, failed: 0 });

    expect(await handler({ req: { payload: {} } })).toEqual({ output: { redacted: 3, failed: 0 } });
    expect(captureMessage).not.toHaveBeenCalled();
  });

  it('raises an alert when files could not be deleted, because the run itself still succeeds', async () => {
    vi.spyOn(lib, 'purgeCareerApplications').mockResolvedValueOnce({ redacted: 1, failed: 2 });
    await handler({ req: { payload: {} } });

    expect(captureMessage).toHaveBeenCalledWith(
      expect.stringContaining('could not delete'),
      expect.objectContaining({ level: 'error', extra: { failed: 2, redacted: 1 } }),
    );
  });
});
