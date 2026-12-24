import * as Sentry from '@sentry/nextjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { reportOriginRefused, reportTurnstileRefused } from './report-refusal';

vi.mock('@sentry/nextjs', () => ({ captureMessage: vi.fn() }));

type Context = { level: string; fingerprint: string[]; tags: Record<string, string> };

const calls = (): Array<[string, Context]> => vi.mocked(Sentry.captureMessage).mock.calls as never;

describe('reportOriginRefused', () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureMessage).mockClear();
  });

  it('reports one of our own sites being refused, as an error named after the site', () => {
    reportOriginRefused('careers', 'https://careers.cleanstart.com');

    const [first] = calls();
    expect(first?.[0]).toBe('careers form refuses submissions from careers.cleanstart.com (origin not in the allow-list)');
    expect(first?.[1].level).toBe('error');
    expect(first?.[1].tags).toEqual({ form: 'careers', refusal: 'origin_forbidden' });
  });

  it('opens a separate issue per site and per form, so each is new when it first breaks', () => {
    reportOriginRefused('careers', 'https://careers.cleanstart.com');
    reportOriginRefused('careers', 'https://www.cleanstart.com');
    reportOriginRefused('lead', 'https://www.cleanstart.com');
    reportOriginRefused('lead', 'https://cleanstart.com');

    const prints = calls().map(([, context]) => context.fingerprint.join('|'));
    expect(new Set(prints).size).toBe(4);
  });

  it('says nothing about other sites: scanners would use up the alert before a real fault', () => {
    reportOriginRefused('careers', 'https://evil.example');
    reportOriginRefused('careers', 'https://cleanstart.com.evil.example');
    reportOriginRefused('careers', 'https://notcleanstart.com');
    reportOriginRefused('careers', 'not a url');
    reportOriginRefused('careers', null);

    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});

describe('reportTurnstileRefused', () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureMessage).mockClear();
  });

  it('keeps a wrong secret apart from the bot traffic that fails every day', () => {
    reportTurnstileRefused('careers', { reason: 'invalid', codes: ['invalid-input-response'] });
    reportTurnstileRefused('careers', { reason: 'invalid', codes: ['invalid-input-secret'] });
    reportTurnstileRefused('careers', { reason: 'missing-token' });

    const [bot, secret, missing] = calls();
    expect(secret?.[0]).toBe('careers form refused a submission: turnstile_failed (invalid: invalid-input-secret)');
    expect(missing?.[0]).toBe('careers form refused a submission: turnstile_failed (missing-token)');
    const prints = [bot, secret, missing].map((call) => call?.[1].fingerprint.join('|'));
    expect(new Set(prints).size).toBe(3);
    expect(secret?.[1].level).toBe('warning');
  });
});
