import { afterEach, describe, expect, it, vi } from 'vitest';

import { NextRequest } from 'next/server';

import { collectionFromApiPath, isAnonymousPublicRead, proxy } from './proxy';

const req = (over: Partial<Parameters<typeof isAnonymousPublicRead>[0]> = {}) => ({
  method: 'GET',
  pathname: '/api/blogs',
  hasAuthCookie: false,
  hasAuthHeader: false,
  ...over,
});

afterEach(() => vi.unstubAllEnvs());

describe('collectionFromApiPath', () => {
  it('reads the collection segment, including on nested paths', () => {
    expect(collectionFromApiPath('/api/blogs')).toBe('blogs');
    expect(collectionFromApiPath('/api/blogs/123/versions')).toBe('blogs');
  });

  it('returns null for anything that is not an /api path', () => {
    expect(collectionFromApiPath('/admin/collections/blogs')).toBeNull();
    expect(collectionFromApiPath('/api/')).toBeNull();
    expect(collectionFromApiPath('/api')).toBeNull();
  });
});

describe('isAnonymousPublicRead', () => {
  it('allows an anonymous GET of a public collection', () => {
    expect(isAnonymousPublicRead(req())).toBe(true);
  });

  it.each(['authors', 'guides', 'knowledgeBase', 'legalDocuments', 'case-studies'])(
    'allows %s',
    (c) => expect(isAnonymousPublicRead(req({ pathname: `/api/${c}` }))).toBe(true),
  );

  it.each([
    // Personal data. Caching any of these at a shared edge would be a leak.
    'leads',
    'career-applications',
    'partner-applications',
    'consentLog',
    'resumes',
    'users',
    // Not content reads.
    'preview',
    'revalidate',
  ])('refuses %s', (c) =>
    expect(isAnonymousPublicRead(req({ pathname: `/api/${c}` }))).toBe(false),
  );

  it('refuses anything but GET, since writes must reach the origin', () => {
    for (const method of ['POST', 'PATCH', 'DELETE', 'HEAD']) {
      expect(isAnonymousPublicRead(req({ method }))).toBe(false);
    }
  });

  it('refuses a request carrying the Payload session cookie', () => {
    // The signed-in editor sees drafts and access-controlled fields. Marking
    // that response cacheable is how a shared cache leaks it to the public.
    expect(isAnonymousPublicRead(req({ hasAuthCookie: true }))).toBe(false);
  });

  it('refuses a request carrying an Authorization header (API-key clients)', () => {
    expect(isAnonymousPublicRead(req({ hasAuthHeader: true }))).toBe(false);
  });

  it('refuses admin routes outright', () => {
    expect(isAnonymousPublicRead(req({ pathname: '/admin/collections/blogs' }))).toBe(false);
  });
});

describe('proxy response headers', () => {
  const get = (url: string, headers: Record<string, string> = {}) =>
    proxy(new NextRequest(new Request(url, { method: 'GET', headers })));

  it('is completely inert when CMS_EDGE_CACHE_SMAXAGE is unset', () => {
    // The load-bearing safety property. Until the Cloudflare bypass rule for
    // authenticated editors exists, this module must change no response.
    vi.stubEnv('CMS_EDGE_CACHE_SMAXAGE', '');
    const res = get('https://cms.cleanstart.com/api/blogs');

    expect(res.headers.get('cache-control')).toBeNull();
    expect(res.headers.get('vary')).toBeNull();
  });

  it.each(['0', '-5', 'yes', '3.5'])('stays inert for a non-positive value %s', (v) => {
    vi.stubEnv('CMS_EDGE_CACHE_SMAXAGE', v);

    expect(get('https://cms.cleanstart.com/api/blogs').headers.get('cache-control')).toBeNull();
  });

  it('marks an anonymous public read cacheable once enabled', () => {
    vi.stubEnv('CMS_EDGE_CACHE_SMAXAGE', '300');
    const res = get('https://cms.cleanstart.com/api/blogs?limit=10');

    expect(res.headers.get('cache-control')).toBe(
      'public, s-maxage=300, stale-while-revalidate=1200',
    );
    expect(res.headers.get('vary')).toBe('Cookie, Authorization');
  });

  it('leaves a signed-in editor request uncacheable even when enabled', () => {
    vi.stubEnv('CMS_EDGE_CACHE_SMAXAGE', '300');
    const res = get('https://cms.cleanstart.com/api/blogs', { cookie: 'payload-token=abc123' });

    expect(res.headers.get('cache-control')).toBeNull();
  });

  it('leaves a personal-data collection uncacheable even when enabled', () => {
    vi.stubEnv('CMS_EDGE_CACHE_SMAXAGE', '300');

    expect(get('https://cms.cleanstart.com/api/leads').headers.get('cache-control')).toBeNull();
  });
});

describe('hiring portal host', () => {
  const HR = 'hr.cleanstart.com';
  const CMS = 'cms.cleanstart.com';
  const on = (host: string, path: string, init: { method?: string } = {}): NextRequest =>
    new NextRequest(`http://${host}${path}`, { method: init.method ?? 'GET', headers: { host } });
  const enable = (): void => {
    vi.stubEnv('HR_PORTAL_HOST', HR);
    vi.stubEnv('PAYLOAD_PUBLIC_SERVER_URL', `https://${CMS}`);
  };

  it('changes nothing on any host while HR_PORTAL_HOST is unset', () => {
    vi.stubEnv('HR_PORTAL_HOST', '');
    for (const path of ['/', '/hr/applications', '/admin', '/api/users', '/applications']) {
      const res = proxy(on(HR, path));
      expect(res.headers.get('x-middleware-next')).toBe('1');
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
      expect(res.headers.get('location')).toBeNull();
    }
  });

  it('serves portal pages from /hr on the HR host, uncached and unindexed', () => {
    enable();
    const res = proxy(on(HR, '/applications?role=7'));
    expect(res.headers.get('x-middleware-rewrite')).toBe(`http://${HR}/hr/applications?role=7`);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(proxy(on(HR, '/')).headers.get('x-middleware-rewrite')).toBe(`http://${HR}/hr`);
  });

  it('keeps one address per page: /hr/... on the HR host moves to the short path', () => {
    enable();
    const res = proxy(on(HR, '/hr/applications?stage=new'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(`https://${HR}/applications?stage=new`);
    expect(proxy(on(HR, '/hr')).headers.get('location')).toBe(`https://${HR}/`);
  });

  it('lets static files and framework assets through untouched on the HR host', () => {
    enable();
    for (const path of ['/_next/static/chunks/app.js', '/icon.svg', '/favicon.ico']) {
      const res = proxy(on(HR, path));
      expect(res.headers.get('x-middleware-next')).toBe('1');
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    }
  });

  it('answers 404 for every API path the portal does not need, on the HR host only', async () => {
    enable();
    for (const path of ['/api/users', '/api/leads', '/api/resumes/file/Asha_Verma.pdf', '/api/career-applications/12']) {
      const res = proxy(on(HR, path));
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ errors: [{ message: 'Not Found' }] });
    }
    expect(proxy(on(CMS, '/api/users')).headers.get('x-middleware-next')).toBe('1');
  });

  it('passes the portal\'s own API paths through on the HR host', () => {
    enable();
    for (const path of ['/api/users/login', '/api/career-applications/screening/query', '/api/career-applications/export-csv']) {
      const res = proxy(on(HR, path, { method: 'POST' }));
      expect(res.status).toBe(200);
      expect(res.headers.get('x-middleware-next')).toBe('1');
    }
  });

  it('sends /admin on the HR host to the CMS, so there is one admin address', () => {
    enable();
    const res = proxy(on(HR, '/admin/collections/jobs?limit=10'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(`https://${CMS}/admin/collections/jobs?limit=10`);
  });

  it('sends /hr on the CMS host to the portal address once it has one', () => {
    enable();
    const res = proxy(on(CMS, '/hr/applications?open=12'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(`https://${HR}/applications?open=12`);
    expect(proxy(on(CMS, '/hr')).headers.get('location')).toBe(`https://${HR}/`);
  });

  it('leaves every other CMS path alone, including ones that only start with the letters hr', () => {
    enable();
    for (const path of ['/admin', '/api/blogs', '/', '/hrx']) {
      const res = proxy(on(CMS, path));
      expect(res.headers.get('x-middleware-next')).toBe('1');
      expect(res.headers.get('location')).toBeNull();
    }
  });

  it('still adds the edge cache header to an anonymous public read on the CMS host', () => {
    enable();
    vi.stubEnv('CMS_EDGE_CACHE_SMAXAGE', '300');
    expect(proxy(on(CMS, '/api/blogs')).headers.get('cache-control')).toContain('s-maxage=300');
  });
});
