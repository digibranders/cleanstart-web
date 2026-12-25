import type { ErrorEvent } from '@sentry/nextjs';
import { describe, expect, it } from 'vitest';

import { scrubErrorReport } from './scrub-error-report';

const eventWith = (request: ErrorEvent['request'], extra?: ErrorEvent['extra']): ErrorEvent => ({
  type: undefined,
  message: 'careers form refused a submission: turnstile_failed (missing-token)',
  ...(request ? { request } : {}),
  ...(extra ? { extra } : {}),
});

const MULTIPART_BODY = [
  '------WebKitFormBoundary',
  'Content-Disposition: form-data; name="email"',
  '',
  'applicant@example.com',
  '------WebKitFormBoundary',
  'Content-Disposition: form-data; name="resume"; filename="resume.pdf"',
  '',
  '%PDF-1.7',
].join('\r\n');

describe('scrubErrorReport', () => {
  it('removes a multipart form body, which arrives as one raw string', () => {
    const event = scrubErrorReport(eventWith({ method: 'POST', data: MULTIPART_BODY }));

    expect(event.request).not.toHaveProperty('data');
    expect(JSON.stringify(event)).not.toContain('applicant@example.com');
  });

  it('removes a JSON body sent as a string', () => {
    const event = scrubErrorReport(
      eventWith({ data: '{"email":"lead@example.com","password":"hunter2"}' }),
    );

    expect(JSON.stringify(event)).not.toContain('lead@example.com');
    expect(JSON.stringify(event)).not.toContain('hunter2');
  });

  it('removes a parsed body too, whatever its field names are', () => {
    const event = scrubErrorReport(
      eventWith({ data: { firstName: 'Asha', phone: '+911234567890' } }),
    );

    expect(event.request).not.toHaveProperty('data');
  });

  it('removes the visitor IP, browser and cookies, in any header casing', () => {
    const event = scrubErrorReport(
      eventWith({
        cookies: { 'payload-token': 'secret' },
        headers: {
          'x-forwarded-for': '203.0.113.7',
          'X-Real-IP': '203.0.113.7',
          'user-agent': 'Mozilla/5.0',
          cookie: 'payload-token=secret',
          authorization: 'Bearer secret',
          origin: 'https://careers.cleanstart.com',
        },
      }),
    );

    expect(event.request?.headers).toEqual({ origin: 'https://careers.cleanstart.com' });
    expect(event.request).not.toHaveProperty('cookies');
  });

  it('keeps what locates the fault: the method, the address and the message', () => {
    const event = scrubErrorReport(
      eventWith({
        method: 'POST',
        url: 'https://cms.cleanstart.com/api/career-applications/apply',
        data: MULTIPART_BODY,
      }),
    );

    expect(event.request).toEqual({
      method: 'POST',
      url: 'https://cms.cleanstart.com/api/career-applications/apply',
    });
    expect(event.message).toBe(
      'careers form refused a submission: turnstile_failed (missing-token)',
    );
  });

  it('redacts known personal fields from the extra data attached to a report', () => {
    const event = scrubErrorReport(
      eventWith(undefined, { path: '/api/leads/submit', email: 'lead@example.com' }),
    );

    expect(event.extra).toEqual({ path: '/api/leads/submit', email: '[redacted]' });
  });

  it('leaves a report with no request untouched', () => {
    const event = eventWith(undefined);

    expect(scrubErrorReport(event)).toEqual(event);
  });
});
