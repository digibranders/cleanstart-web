import type { TaskConfig } from 'payload';

import { retryHrEmails } from '../lib/careers/retry-hr-email';
import { getR2Client } from '../lib/r2';

const MAX_AGE_HOURS = 24;
const MAX_PER_RUN = 10;

export const retryHrEmailTask: TaskConfig<'retryHrEmail'> = {
  slug: 'retryHrEmail',
  retries: 0,
  schedule: [{ cron: '*/10 * * * *', queue: 'hrEmailRetry' }],
  handler: async ({ req }) => {
    const hrEmail = process.env.CAREERS_HR_EMAIL;
    // "hr" and "true" both send the HR notification (see careers-apply.ts).
    const emailsOn = ['hr', 'true'].includes(process.env.CAREERS_EMAILS_ENABLED ?? '');
    // No recipient means nobody to send to; no R2 means the resume cannot be re-attached.
    if (!emailsOn || !hrEmail || !getR2Client()) {
      return { output: { scanned: 0, retried: 0, synced: 0, failed: 0 } };
    }
    const result = await retryHrEmails(req.payload, {
      hrEmail,
      maxAgeHours: MAX_AGE_HOURS,
      maxPerRun: MAX_PER_RUN,
    });
    if (result.retried > 0) {
      req.payload.logger?.info?.(result, 'careers HR email retry pass');
    }
    return { output: result };
  },
};
