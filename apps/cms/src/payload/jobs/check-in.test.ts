import * as Sentry from '@sentry/nextjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { withCheckIn } from './check-in';

vi.mock('@sentry/nextjs', () => ({
  withMonitor: vi.fn((_slug: string, run: () => unknown) => run()),
  captureException: vi.fn(),
}));

const schedule = [{ cron: '*/5 * * * *', queue: 'leadQueueDrain' }];

describe('withCheckIn', () => {
  beforeEach(() => {
    vi.mocked(Sentry.withMonitor).mockClear();
  });

  it('reports a scheduled run under the task slug and passes the result through', async () => {
    const handler = vi.fn().mockResolvedValue({ output: { drained: 2 } });
    const task = withCheckIn({ slug: 'drainLeadQueue', schedule, handler });

    await expect(task.handler({ input: 1 })).resolves.toEqual({ output: { drained: 2 } });
    expect(Sentry.withMonitor).toHaveBeenCalledWith('drainLeadQueue', expect.any(Function));
    expect(handler).toHaveBeenCalledWith({ input: 1 });
  });

  it('lets a failing run reject, so the run is recorded as failed', async () => {
    const task = withCheckIn({
      slug: 'reindexMeili',
      schedule,
      handler: vi.fn().mockRejectedValue(new Error('meili down')),
    });

    await expect(task.handler()).rejects.toThrow('meili down');
    expect(Sentry.withMonitor).toHaveBeenCalledTimes(1);
  });

  it('reports why a run failed, tagged with the job', async () => {
    const error = new Error('meili down');
    const task = withCheckIn({ slug: 'reindexMeili', schedule, handler: vi.fn().mockRejectedValue(error) });

    await expect(task.handler()).rejects.toThrow('meili down');
    expect(Sentry.captureException).toHaveBeenCalledWith(error, { tags: { job: 'reindexMeili' } });
  });

  it('leaves a task that has no schedule alone', () => {
    const task = { slug: 'onDemand', handler: vi.fn() };

    expect(withCheckIn(task)).toBe(task);
  });
});
