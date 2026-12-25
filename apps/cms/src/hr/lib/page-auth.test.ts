import { describe, expect, it } from 'vitest';

import { pageAuthHeaders } from './page-auth';

const site = (init: Record<string, string>): string | null => pageAuthHeaders(new Headers(init)).get('sec-fetch-site');

describe('pageAuthHeaders', () => {
  it('treats a link followed from another site as a direct visit, so a signed-in person stays signed in', () => {
    expect(site({ 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' })).toBe('none');
  });

  it('leaves everything else for Payload to refuse', () => {
    const cross = { 'sec-fetch-site': 'cross-site' };
    expect(site({ ...cross, 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' })).toBe('cross-site');
    expect(site({ ...cross, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'iframe' })).toBe('cross-site');
    expect(site({ ...cross, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', origin: 'https://evil.example' })).toBe('cross-site');
    expect(site({})).toBeNull();
  });

  it('keeps the cookie and does not change the original', () => {
    const original = new Headers({ cookie: 'payload-token=x', 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' });
    expect(pageAuthHeaders(original).get('cookie')).toBe('payload-token=x');
    expect(original.get('sec-fetch-site')).toBe('cross-site');
  });
});
