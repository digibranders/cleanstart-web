import { afterEach, describe, expect, it, vi } from 'vitest';

import { resolveCareersSiteUrl, siteUrlForCollection } from './site-url';

afterEach(() => vi.unstubAllEnvs());

describe('resolveCareersSiteUrl', () => {
  it('is null when CAREERS_SITE_URL is unset or blank', () => {
    vi.stubEnv('CAREERS_SITE_URL', '');
    expect(resolveCareersSiteUrl()).toBeNull();
    vi.stubEnv('CAREERS_SITE_URL', '   ');
    expect(resolveCareersSiteUrl()).toBeNull();
  });

  it('returns the origin without trailing slashes', () => {
    vi.stubEnv('CAREERS_SITE_URL', 'https://careers.cleanstart.com//');
    expect(resolveCareersSiteUrl()).toBe('https://careers.cleanstart.com');
  });
});

describe('siteUrlForCollection', () => {
  it('keeps the default base for every collection while unset', () => {
    vi.stubEnv('CAREERS_SITE_URL', '');
    expect(siteUrlForCollection('jobs', 'https://www.cleanstart.com')).toBe('https://www.cleanstart.com');
    expect(siteUrlForCollection('blogs', 'https://www.cleanstart.com')).toBe('https://www.cleanstart.com');
  });

  it('moves only jobs to the careers host when set', () => {
    vi.stubEnv('CAREERS_SITE_URL', 'https://careers.cleanstart.com');
    expect(siteUrlForCollection('jobs', 'https://www.cleanstart.com')).toBe('https://careers.cleanstart.com');
    expect(siteUrlForCollection('blogs', 'https://www.cleanstart.com')).toBe('https://www.cleanstart.com');
  });
});
