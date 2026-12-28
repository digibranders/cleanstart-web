import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as lib from '../lib/careers/retry-hr-email';
import { retryHrEmailTask } from './retry-hr-email';

vi.mock('../lib/r2', () => ({ getR2Client: () => ({}) }));

const handler = retryHrEmailTask.handler as (args: unknown) => Promise<unknown>;
const NOTHING = { scanned: 0, retried: 0, synced: 0, failed: 0 };

describe('retryHrEmailTask', () => {
  beforeEach(() => {
    vi.stubEnv('CAREERS_HR_EMAIL', 'hr@cleanstart.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('runs every 10 minutes on its own queue', () => {
    expect(retryHrEmailTask.slug).toBe('retryHrEmail');
    expect(retryHrEmailTask.schedule?.[0]).toEqual(
      expect.objectContaining({ cron: '*/10 * * * *', queue: 'hrEmailRetry' }),
    );
  });

  it('sends nothing while careers emails are off', async () => {
    const spy = vi.spyOn(lib, 'retryHrEmails');
    const result = await handler({ req: { payload: {} } });
    expect(spy).not.toHaveBeenCalled();
    expect(result).toEqual({ output: NOTHING });
  });

  it.each(['true', 'hr'])('retries once careers emails are switched on (%s)', async (setting) => {
    vi.stubEnv('CAREERS_EMAILS_ENABLED', setting);
    const pass = { scanned: 2, retried: 1, synced: 1, failed: 0 };
    const spy = vi.spyOn(lib, 'retryHrEmails').mockResolvedValueOnce(pass);
    const payload = { logger: { info: vi.fn() } };
    const result = await handler({ req: { payload } });
    expect(spy).toHaveBeenCalledWith(payload, {
      hrEmail: 'hr@cleanstart.com',
      maxAgeHours: 24,
      maxPerRun: 10,
    });
    expect(result).toEqual({ output: pass });
  });
});
