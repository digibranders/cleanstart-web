import * as Sentry from '@sentry/nextjs';

/**
 * Reports each run of a scheduled task to the error tracker as a check-in,
 * named after the task slug. The tracker holds one "scheduled job" monitor per
 * slug: a run that throws shows as failed, and a job that stops running shows
 * as silent. Without this a stuck or dead cron job leaves no trace anywhere.
 *
 * A failed run also sends its error, because Payload catches it to retry the
 * job and nothing else would report why it failed.
 *
 * A check-in whose slug has no monitor is ignored by the tracker, so adding a
 * task here never raises an alert on its own.
 */
export const withCheckIn = <T extends { slug: string; schedule?: unknown; handler?: unknown }>(
  task: T,
): T => {
  const { handler } = task;
  if (!task.schedule || typeof handler !== 'function') return task;
  return {
    ...task,
    handler: (...args: unknown[]) =>
      Sentry.withMonitor(task.slug, async () => {
        try {
          return await handler(...args);
        } catch (error) {
          Sentry.captureException(error, { tags: { job: task.slug } });
          throw error;
        }
      }),
  };
};
