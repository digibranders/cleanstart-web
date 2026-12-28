import { describe, expect, it } from 'vitest';

import { submissionFacts } from './submission-facts';

const base = { id: 12, createdAt: '2026-12-25T07:34:00.000Z', turnstilePassed: true };
const valueFor = (doc: Record<string, unknown>, label: string) =>
  submissionFacts({ ...base, ...doc }).find((fact) => fact.label === label)?.value;

describe('submissionFacts', () => {
  it('lists what was stored with the application, with times in IST', () => {
    const facts = { consentGivenAt: '2026-12-25T07:33:00.000Z', ip: '203.0.113.9', attribution: { channel: 'paid_search', firstTouch: { referrer: 'https://example.com' } } };
    expect(valueFor(facts, 'Consent given')).toBe('25 Dec 2026, 1:03 PM IST');
    expect(valueFor(facts, 'IP address')).toBe('203.0.113.9');
    expect(valueFor(facts, 'First seen from')).toBe('https://example.com');
  });

  it('leaves out what is empty', () => {
    expect(submissionFacts({ ...base, source: '', ip: null }).map((fact) => fact.label)).toEqual(['Application number', 'Human check']);
  });

  it('explains a failed human check', () => {
    expect(valueFor({ turnstilePassed: false }, 'Human check')).toMatch(/^Not verified/);
    expect(valueFor({}, 'Human check')).toBe('Passed');
  });
});
