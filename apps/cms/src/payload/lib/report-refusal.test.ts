import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { reportOriginRefused, reportTurnstileRefused, reportingRejections } from './report-refusal';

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

  it('says so, in an issue of its own, when the submission was accepted anyway', () => {
    reportTurnstileRefused('careers', { reason: 'missing-token' });
    reportTurnstileRefused('careers', { reason: 'missing-token' }, { accepted: true });

    const [refused, accepted] = calls();
    expect(accepted?.[0]).toBe('careers form accepted a submission without the human check (missing-token)');
    expect(accepted?.[1].fingerprint).not.toEqual(refused?.[1].fingerprint);
  });
});

describe('reportingRejections', () => {
  let hours = 0;
  beforeEach(() => {
    vi.useFakeTimers();
    // An hour on from the last test, past the one-a-minute limit, so each
    // test starts with nothing held back.
    hours += 1;
    vi.setSystemTime(Date.now() + hours * 3_600_000);
    vi.mocked(Sentry.captureMessage).mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const CAREERS = 'https://careers.cleanstart.com';
  const answer = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const post = (origin: string | null, response: Response): Promise<Response> => {
    const headers = new Headers(origin ? { origin } : {});
    return Promise.resolve(reportingRejections('careers', async () => response)({ headers } as never));
  };
  const blankEmail = {
    ok: false,
    error: 'invalid_body',
    issues: [{ path: ['email'], message: 'Email is required.' }],
  };

  it('reports a submission from one of our own sites that the server turned down, naming the fields', async () => {
    await post(CAREERS, answer(400, blankEmail));

    const [first] = calls();
    expect(first?.[0]).toBe('careers form rejected a submission from careers.cleanstart.com: invalid_body (email)');
    expect(first?.[1].level).toBe('warning');
    expect(first?.[1].tags).toEqual({ form: 'careers', rejection: 'invalid_body' });
  });

  it('hands the response on unchanged, so the form still gets its field messages', async () => {
    const response = await post(CAREERS, answer(400, blankEmail));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual(blankEmail);
  });

  it('opens a separate issue for each set of fields, so a second mismatch is new too', async () => {
    await post(CAREERS, answer(400, blankEmail));
    await post(
      CAREERS,
      answer(400, {
        error: 'invalid_body',
        issues: [
          { path: ['lastName'], message: 'x' },
          { path: ['firstName'], message: 'x' },
        ],
      }),
    );
    await post(CAREERS, answer(400, { error: 'resume_type_unsupported' }));

    const prints = calls().map(([, context]) => context.fingerprint.join('|'));
    expect(prints).toEqual([
      'form-rejection|careers|invalid_body|email',
      'form-rejection|careers|invalid_body|firstName|lastName',
      'form-rejection|careers|resume_type_unsupported',
    ]);
  });

  it('reads the lead endpoint shape too, where an issue names its field as fieldName', async () => {
    await post(CAREERS, answer(400, { error: 'invalid_fields', issues: [{ fieldName: 'company', message: 'x' }] }));

    expect(calls()[0]?.[0]).toContain('invalid_fields (company)');
  });

  it('names the form itself when the lead endpoint says which one turned the visitor down', async () => {
    const headers = new Headers({ origin: 'https://www.cleanstart.com' });
    const response = answer(400, {
      error: 'invalid_fields',
      form: 'book-a-demo',
      issues: [{ fieldName: 'company', message: 'x' }],
    });
    await reportingRejections('lead', async () => response)({ headers } as never);

    const [message, context] = calls()[0] ?? [];
    expect(message).toBe('book-a-demo form rejected a submission from www.cleanstart.com: invalid_fields (company)');
    expect(context?.tags.form).toBe('book-a-demo');
    expect(context?.fingerprint).toEqual(['form-rejection', 'book-a-demo', 'invalid_fields', 'company']);
  });

  it('never sends what the visitor typed: no message text, no nested key, nothing that is not a field name', async () => {
    await post(
      CAREERS,
      answer(400, {
        error: 'invalid_body',
        issues: [
          { path: ['email'], message: 'dana@example.com is not allowed' },
          { path: ['utm', 'typed by a visitor'], message: 'x' },
          { path: ['typed by a visitor'], message: 'x' },
          { fieldName: 'x'.repeat(41), message: 'x' },
        ],
      }),
    );

    const [message, context] = calls()[0] ?? [];
    expect(message).toBe('careers form rejected a submission from careers.cleanstart.com: invalid_body (email, utm)');
    expect(JSON.stringify(context)).not.toContain('dana@example.com');
    expect(JSON.stringify(context)).not.toContain('typed by a visitor');
  });

  it('reports a body that is too large and a rate limit, which are also a visitor being turned away', async () => {
    await post(CAREERS, answer(413, { error: 'payload_too_large' }));
    await post(CAREERS, answer(429, { error: 'rate_limited' }));

    expect(calls().map(([, context]) => context.tags.rejection)).toEqual(['payload_too_large', 'rate_limited']);
  });

  it('says nothing when the submission was saved, or was refused in a way that is already reported', async () => {
    await post(CAREERS, answer(200, { ok: true }));
    await post(CAREERS, answer(403, { error: 'turnstile_failed' }));
    await post(CAREERS, answer(502, { error: 'capture_failed' }));

    expect(calls()).toHaveLength(0);
  });

  it('sends one report a minute for the same rejection, so a flood of posts cannot swamp the board', async () => {
    await post(CAREERS, answer(429, { error: 'rate_limited' }));
    await post(CAREERS, answer(429, { error: 'rate_limited' }));
    await post(CAREERS, answer(429, { error: 'rate_limited' }));
    expect(calls()).toHaveLength(1);

    vi.advanceTimersByTime(60_001);
    await post(CAREERS, answer(429, { error: 'rate_limited' }));
    expect(calls()).toHaveLength(2);
  });

  it('still answers the visitor when the report itself cannot be built', async () => {
    const response = await post(CAREERS, new Response('not json', { status: 400 }));

    expect(response.status).toBe(400);
    expect(calls()[0]?.[0]).toBe('careers form rejected a submission from careers.cleanstart.com: http_400');
  });

  it('says nothing about posts that did not come from one of our sites: scripts post junk all day', async () => {
    await post(null, answer(400, blankEmail));
    await post('https://evil.example', answer(400, blankEmail));

    expect(calls()).toHaveLength(0);
  });
});
