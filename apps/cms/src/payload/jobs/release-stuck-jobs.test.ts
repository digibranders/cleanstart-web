import { describe, expect, it, vi } from 'vitest';

import { releaseStuckJobs, withStuckJobRelease } from './release-stuck-jobs';

type Args = Parameters<typeof releaseStuckJobs>[0];

const makeArgs = (updateJobs: ReturnType<typeof vi.fn>): Args =>
  ({
    queueable: { scheduleConfig: { cron: '*/5 * * * *', queue: 'leadQueueDrain' } },
    req: { payload: { db: { updateJobs }, logger: { warn: vi.fn(), error: vi.fn() } } },
    defaultBeforeSchedule: vi.fn().mockResolvedValue({ shouldSchedule: false }),
  }) as unknown as Args;

describe('releaseStuckJobs', () => {
  it('releases only old processing jobs in its own queue, then defers to the default', async () => {
    vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00Z') });
    const updateJobs = vi.fn().mockResolvedValue([{ id: 1 }]);
    const args = makeArgs(updateJobs);

    await expect(releaseStuckJobs(args)).resolves.toEqual({ shouldSchedule: false });
    expect(updateJobs).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { processing: false },
        where: {
          and: [
            { queue: { equals: 'leadQueueDrain' } },
            { processing: { equals: true } },
            { updatedAt: { less_than: '2026-12-16T10:00:00.000Z' } },
          ],
        },
      }),
    );
    expect(args.req.payload.logger.warn).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('still schedules when the release fails', async () => {
    const args = makeArgs(vi.fn().mockRejectedValue(new Error('db down')));

    await expect(releaseStuckJobs(args)).resolves.toEqual({ shouldSchedule: false });
    expect(args.req.payload.logger.error).toHaveBeenCalled();
  });
});

describe('withStuckJobRelease', () => {
  it('adds the hook to every schedule and leaves unscheduled tasks alone', () => {
    const task = { slug: 'a', schedule: [{ cron: '* * * * *', queue: 'a' }] };
    const unscheduled: { slug: string; schedule?: typeof task.schedule } = { slug: 'b' };
    expect(withStuckJobRelease(task).schedule?.[0]).toEqual({
      cron: '* * * * *',
      queue: 'a',
      hooks: { beforeSchedule: releaseStuckJobs },
    });
    expect(withStuckJobRelease(unscheduled)).toEqual({ slug: 'b' });
  });
});
