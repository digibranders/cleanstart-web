import { describe, expect, it, vi } from 'vitest';

import { AnalyticsView } from './Analytics/AnalyticsView';
import { CacheView } from './cache/CacheView';
import { ContentInsightsView } from './ContentInsights/ContentInsightsView';
import { EventRegistrationsView } from './EventRegistrations/EventRegistrationsView';
import { LeadAttributionView } from './LeadAttribution/LeadAttributionView';

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock('@payloadcms/next/templates', () => ({ DefaultTemplate: () => null }));
vi.mock('./Analytics/AnalyticsClient', () => ({ AnalyticsClient: () => null }));
vi.mock('./cache/CacheClient', () => ({ CacheClient: () => null }));
vi.mock('./ContentInsights/ContentInsightsClient', () => ({ ContentInsightsClient: () => null }));
vi.mock('./EventRegistrations/EventRegistrationsClient', () => ({ EventRegistrationsClient: () => null }));
vi.mock('./LeadAttribution/LeadAttributionClient', () => ({ LeadAttributionClient: () => null }));

const signedOut = {
  initPageResult: { req: { user: null, payload: { config: { routes: { admin: '/admin' } } } } },
} as never;

// Payload skips its own sign-in redirect for custom views, so each one has to do it.
describe('custom admin views without a session', () => {
  it.each([
    ['analytics', AnalyticsView],
    ['cache', CacheView],
    ['content-insights', ContentInsightsView],
    ['event-registrations', EventRegistrationsView],
    ['lead-attribution', LeadAttributionView],
  ])('/admin/%s sends the visitor to login and back', (path, View) => {
    expect(() => View(signedOut)).toThrow(`REDIRECT /admin/login?redirect=%2Fadmin%2F${path}`);
  });
});
