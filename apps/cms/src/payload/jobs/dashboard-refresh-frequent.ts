import type { TaskConfig } from 'payload';

import { refreshAllCloudflareWa } from '../lib/integrations/kinds/cloudflare-web-analytics';

/**
 * Frequent dashboard cache refresh: Cloudflare Web Analytics.
 *
 * Schedule: every 15 minutes via `dashboardRefreshFrequent` queue,
 * staggered with the daily refresh and existing crons so two jobs
 * never overlap on a 2-vCPU droplet.
 *
 * GA4 moved to the daily refresh.
 */
export const dashboardRefreshFrequentTask: TaskConfig<'dashboardRefreshFrequent'> = {
  slug: 'dashboardRefreshFrequent',
  retries: 0,
  schedule: [{ cron: '*/15 * * * *', queue: 'dashboardRefreshFrequent' }],
  handler: async ({ req }) => {
    const cfwa = await refreshAllCloudflareWa(req.payload);
    req.payload.logger.info({ cfwa }, 'Dashboard frequent refresh complete');
    return { output: { cfwaCached: cfwa.cached, ok: cfwa.ok } };
  },
};
