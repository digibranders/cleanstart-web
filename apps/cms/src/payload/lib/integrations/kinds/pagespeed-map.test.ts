import { describe, expect, it } from 'vitest';

import { mapLighthouse, resolvePageUrl } from './pagespeed';

const origin = 'https://www.cleanstart.com';

describe('resolvePageUrl', () => {
  it('accepts a path or a URL on our hosts and drops the query and hash', () => {
    expect(resolvePageUrl('/about-us', origin)).toBe('https://www.cleanstart.com/about-us');
    expect(resolvePageUrl('about-us?x=1#y', origin)).toBe('https://www.cleanstart.com/about-us');
    expect(resolvePageUrl('https://careers.cleanstart.com/job/a', origin)).toBe(
      'https://careers.cleanstart.com/job/a',
    );
  });
  it('reads a host typed without a scheme as a host, and maps the apex to www', () => {
    for (const input of ['www.cleanstart.com/about-us', 'cleanstart.com/about-us', 'https://cleanstart.com/about-us']) {
      expect(resolvePageUrl(input, origin), input).toBe('https://www.cleanstart.com/about-us');
    }
    expect(resolvePageUrl('careers.cleanstart.com', origin)).toBe('https://careers.cleanstart.com/');
  });
  it('rejects other hosts and non-https URLs', () => {
    for (const bad of [
      '',
      '  ',
      'https://example.com/',
      '//example.com/a',
      'https://www.cleanstart.com.example.com/',
      'http://www.cleanstart.com/',
      'https://www.cleanstart.com:8080/',
      'javascript:alert(1)',
    ]) {
      expect(resolvePageUrl(bad, origin), bad).toBeNull();
    }
  });
});

const audit = (score: number | null, extra: object = {}) => ({ score, title: 'T', ...extra });

describe('mapLighthouse', () => {
  it('returns null when Lighthouse could not load the page', () => {
    expect(mapLighthouse(undefined)).toBeNull();
    expect(mapLighthouse({ runtimeError: { code: 'ERRORED_DOCUMENT_REQUEST' } })).toBeNull();
  });
  it('maps score, lab metrics and the fixes worth making, biggest saving first', () => {
    const res = mapLighthouse({
      categories: {
        performance: {
          score: 0.92,
          auditRefs: [
            { id: 'speed-index', group: 'metrics' },
            { id: 'interactive', group: 'hidden' },
            { id: 'unused-css', group: 'diagnostics' },
            { id: 'render-blocking', group: 'insights' },
            { id: 'passed', group: 'insights' },
            { id: 'info', group: 'insights' },
          ],
        },
      },
      audits: {
        'largest-contentful-paint': audit(0.99, { numericValue: 1651 }),
        'total-blocking-time': audit(0.6, { numericValue: 420 }),
        'cumulative-layout-shift': audit(0.1, { numericValue: 0.4 }),
        'speed-index': audit(0.5),
        interactive: audit(0.5),
        'unused-css': audit(0, { title: 'CSS', displayValue: 'Est savings of 22 KiB', metricSavings: { LCP: 150 } }),
        'render-blocking': audit(0, { title: 'Blocking', metricSavings: { FCP: 300 } }),
        passed: audit(1),
        info: audit(null),
      },
    });
    expect(res).toEqual({
      score: 92,
      lcp: { p75: 1651, rating: 'good' },
      tbt: { p75: 420, rating: 'needs-improvement' },
      cls: { p75: 0.4, rating: 'poor' },
      fixes: [
        { title: 'Blocking', detail: null },
        { title: 'CSS', detail: 'Est savings of 22 KiB' },
      ],
    });
  });
});
