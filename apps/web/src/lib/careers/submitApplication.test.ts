import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { humanCheckUsed } from '@/lib/forms/human-check';

import { submitApplication } from './submitApplication';

vi.mock('@sentry/nextjs', () => ({ captureMessage: vi.fn() }));
vi.mock('@/lib/forms/human-check', () => ({ humanCheckUsed: vi.fn() }));

const input = {
  jobSlug: 'senior-engineer',
  firstName: 'Dana',
  lastName: 'Lee',
  email: 'dana@example.com',
  resume: new File(['x'], 'resume.pdf', { type: 'application/pdf' }),
};

const answerWith = (response: Response | Error): void => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (response instanceof Error) throw response;
      return response;
    }),
  );
};

describe('submitApplication', () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureMessage).mockClear();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hands back the server field messages by field name, so the form can put each under its input', async () => {
    answerWith(
      Response.json(
        { ok: false, error: 'invalid_body', issues: [{ path: ['email'], message: 'Email is required.' }] },
        { status: 400 },
      ),
    );

    expect(await submitApplication(input)).toEqual({
      ok: false,
      error: 'invalid_body',
      issues: [{ fieldName: 'email', message: 'Email is required.' }],
    });
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });

  it('cuts the page address to the length the CMS accepts: a long tracking link must not cost the application', async () => {
    const fetchMock = vi.fn(async (_url: string, _init: { body: FormData }) => Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);

    await submitApplication({ ...input, source: `https://careers.cleanstart.com/job/x?${'a'.repeat(3000)}` });

    expect(String(fetchMock.mock.calls[0]?.[1].body.get('source'))).toHaveLength(2048);
  });

  it('reports a post the CMS never answered: the CMS cannot report what it did not see', async () => {
    answerWith(new Response('', { status: 502 }));

    expect(await submitApplication(input)).toEqual({ ok: false, error: 'http_502' });
    expect(vi.mocked(Sentry.captureMessage).mock.calls[0]?.[0]).toBe(
      'careers form got no answer from the CMS (http_502): a submission was not saved',
    );
  });

  it('reports a post that could not be sent at all', async () => {
    answerWith(new TypeError('Failed to fetch'));

    expect(await submitApplication(input)).toEqual({ ok: false, error: 'network_error' });
    expect(vi.mocked(Sentry.captureMessage).mock.calls[0]?.[1]).toMatchObject({
      level: 'warning',
      fingerprint: ['form-unanswered', 'careers', 'network_error'],
    });
  });

  it.each([
    ['a refusal', Response.json({ ok: false, error: 'capture_failed' }, { status: 502 })],
    ['no answer at all', new TypeError('Failed to fetch')],
  ])('asks for a new human check after %s, because the token is spent', async (_name, answer) => {
    vi.mocked(humanCheckUsed).mockClear();
    answerWith(answer);

    await submitApplication(input);

    expect(humanCheckUsed).toHaveBeenCalledTimes(1);
  });
});
