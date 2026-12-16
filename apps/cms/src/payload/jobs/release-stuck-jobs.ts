import type { TaskConfig } from 'payload';

// Payload does not export the hook's type.
type BeforeScheduleFn = NonNullable<
  NonNullable<NonNullable<TaskConfig['schedule']>[number]['hooks']>['beforeSchedule']
>;

/** Far longer than any task here runs; a job still `processing` after this was interrupted. */
const STUCK_AFTER_MS = 2 * 60 * 60 * 1000;

/**
 * Payload never schedules a queue that holds a `processing` job, so one killed
 * mid-run (deploy, restart) silently stops its task. Release it before the
 * scheduling check so it runs again.
 */
export const releaseStuckJobs: BeforeScheduleFn = async ({ queueable, req, defaultBeforeSchedule, jobStats }) => {
  const { queue } = queueable.scheduleConfig;
  try {
    const released = await req.payload.db.updateJobs({
      data: { processing: false },
      req,
      where: {
        and: [
          { queue: { equals: queue } },
          { processing: { equals: true } },
          { updatedAt: { less_than: new Date(Date.now() - STUCK_AFTER_MS).toISOString() } },
        ],
      },
    });
    if (released?.length) {
      req.payload.logger.warn({ queue, released: released.length }, 'jobs.released_stuck');
    }
  } catch (err) {
    // A throwing hook skips scheduling, which would block the queue this guards.
    req.payload.logger.error({ err, queue }, 'jobs.release_stuck failed');
  }
  return defaultBeforeSchedule({ queueable, req, defaultBeforeSchedule, jobStats });
};

export const withStuckJobRelease = <T extends Pick<TaskConfig, 'schedule'>>(task: T): T =>
  task.schedule
    ? {
        ...task,
        schedule: task.schedule.map((entry) => ({
          ...entry,
          hooks: { ...entry.hooks, beforeSchedule: releaseStuckJobs },
        })),
      }
    : task;
