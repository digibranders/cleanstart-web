import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ROUTE_PREFIX,
  collectionUrlFromDoc,
  collectionUrlFromSlug,
  listingPathForCollection,
} from './route-prefixes';

describe('collectionUrlFromSlug / collectionUrlFromDoc (detail URLs)', () => {
  it('composes the detail URL from the (singular) detail prefix', () => {
    expect(collectionUrlFromSlug('resources', 'x')).toBe('/resources/x');
    expect(collectionUrlFromSlug('jobs', 'x')).toBe('/job/x');
    expect(collectionUrlFromDoc('events', { slug: 'x' })).toBe('/event/x');
  });

  it('returns null for unknown collections / missing slugs', () => {
    expect(collectionUrlFromSlug('nope', 'x')).toBeNull();
    expect(collectionUrlFromDoc('resources', { slug: '' })).toBeNull();
  });

  it('uses doc.path for pageRegistry rows, same as pages', () => {
    expect(collectionUrlFromDoc('pageRegistry', { path: '/clean-libraries' })).toBe(
      '/clean-libraries',
    );
    expect(collectionUrlFromDoc('pageRegistry', { path: null })).toBeNull();
  });
});

describe('videos have a listing but no detail URL', () => {
  it('composes no detail URL, because videos play inline', () => {
    expect(collectionUrlFromSlug('videos', 'x')).toBeNull();
    expect(collectionUrlFromDoc('videos', { slug: 'x' })).toBeNull();
  });
});

describe('listingPathForCollection (index URLs for revalidation)', () => {
  it('overrides collections whose listing route differs from the detail prefix', () => {
    // These differ from ROUTE_PREFIX; revalidating the prefix would purge a
    // 301 redirect, never the real listing.
    expect(listingPathForCollection('resources')).toBe('/resource-center');
    expect(listingPathForCollection('events')).toBe('/events');
    expect(listingPathForCollection('webinars')).toBe('/webinars');
    expect(listingPathForCollection('jobs')).toBe('/careers');
    expect(listingPathForCollection('videos')).toBe('/videos');
  });

  it('falls back to ROUTE_PREFIX when the listing matches the detail prefix', () => {
    expect(listingPathForCollection('blogs')).toBe(ROUTE_PREFIX.blogs);
    expect(listingPathForCollection('news')).toBe(ROUTE_PREFIX.news);
  });

  it('resolves a collection whose listing and detail share a prefix', () => {
    // case-studies lists at `/case-studies` and details at
    // `/case-studies/<slug>`, so it needs no LISTING_PATH_OVERRIDE entry — the
    // ROUTE_PREFIX fallback already gives the right index path, and the slug
    // composes a real detail URL for the redirect hook to protect.
    expect(listingPathForCollection('case-studies')).toBe('/case-studies');
    expect(collectionUrlFromDoc('case-studies', { slug: 'x' })).toBe('/case-studies/x');
  });

  it('returns null for unknown collections', () => {
    expect(listingPathForCollection('nope')).toBeNull();
  });
});

describe('listingPathForCollection jobs host switch', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('lists jobs at /careers while CAREERS_SITE_URL is unset', () => {
    vi.stubEnv('CAREERS_SITE_URL', '');
    expect(listingPathForCollection('jobs')).toBe('/careers');
  });

  it('lists jobs at the careers host root when set', () => {
    vi.stubEnv('CAREERS_SITE_URL', 'https://careers.cleanstart.com');
    expect(listingPathForCollection('jobs')).toBe('/');
  });
});
