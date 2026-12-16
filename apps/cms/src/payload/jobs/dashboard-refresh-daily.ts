import type { TaskConfig } from 'payload';

import { refreshAllGa4 } from '../lib/integrations/kinds/ga4-data-api';
import { refreshAllClarity } from '../lib/integrations/kinds/ms-clarity';
import { refreshAllGsc } from '../lib/integrations/kinds/gsc-search-analytics';

/**
 * Daily dashboard cache refresh: GSC Search Analytics, GA4 and MS Clarity.
 *
 * Schedule: 18:30 UTC (midnight IST) via the `dashboardRefreshDaily` queue.
 *
 * Why daily:
 *  - GSC and GA4 reports are bucketed in days, so intra-day polling adds
 *    little and burns quota. The realtime widget has its own endpoint.
 *  - Clarity Data Export caps at 10 requests/project/day.
 */
export const dashboardRefreshDailyTask: TaskConfig<'dashboardRefreshDaily'> = {
  slug: 'dashboardRefreshDaily',
  retries: 0,
  schedule: [{ cron: '30 18 * * *', queue: 'dashboardRefreshDaily' }],
  handler: async ({ req }) => {
    const [gsc, ga4, clarity] = await Promise.all([
      refreshAllGsc(req.payload),
      refreshAllGa4(req.payload),
      refreshAllClarity(req.payload),
    ]);
    req.payload.logger.info(
      { gsc, ga4, clarity },
      'Dashboard daily refresh complete',
    );
    return {
      output: {
        gscCached: gsc.cached,
        ga4Cached: ga4.cached,
        clarityCached: clarity.cached,
        ok: gsc.ok && ga4.ok && clarity.ok,
      },
    };
  },
};
