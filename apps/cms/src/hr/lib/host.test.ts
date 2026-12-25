import { afterEach, describe, expect, it, vi } from 'vitest';

import { cmsOrigin, hrBase, hrHost, hrOrigin, hrPath, isAllowedHrApiPath, isHrHost, safeNextPath } from './host';

afterEach(() => vi.unstubAllEnvs());

const withHost = (): void => {
  vi.stubEnv('HR_PORTAL_HOST', ' HR.cleanstart.com ');
  vi.stubEnv('PAYLOAD_PUBLIC_SERVER_URL', 'https://cms.cleanstart.com');
};

describe('hrHost', () => {
  it('is null until the env var is set, so the portal stays at /hr on the CMS host', () => {
    vi.stubEnv('HR_PORTAL_HOST', '');
    expect(hrHost()).toBeNull();
    expect(hrOrigin()).toBeNull();
    expect(isHrHost('hr.cleanstart.com')).toBe(false);
    expect(hrBase('hr.cleanstart.com')).toBe('/hr');
  });

  it('reads the host trimmed and lower-cased, and matches a request host the same way', () => {
    withHost();
    expect(hrHost()).toBe('hr.cleanstart.com');
    expect(isHrHost('hr.cleanstart.com')).toBe(true);
    expect(isHrHost('HR.CleanStart.com')).toBe(true);
    expect(isHrHost('cms.cleanstart.com')).toBe(false);
    expect(isHrHost(null)).toBe(false);
  });

  it('refuses a value that is not a bare host, so a typo cannot redirect people somewhere else', () => {
    vi.stubEnv('HR_PORTAL_HOST', 'https://hr.cleanstart.com/x');
    expect(hrHost()).toBeNull();
    vi.stubEnv('HR_PORTAL_HOST', 'hr.cleanstart.com evil.example');
    expect(hrHost()).toBeNull();
  });

  it('takes its scheme from the CMS address, so local http and production https both work', () => {
    withHost();
    expect(hrOrigin()).toBe('https://hr.cleanstart.com');
    expect(cmsOrigin()).toBe('https://cms.cleanstart.com');
    vi.stubEnv('HR_PORTAL_HOST', 'hr.localhost:3210');
    vi.stubEnv('PAYLOAD_PUBLIC_SERVER_URL', 'http://localhost:3210');
    expect(hrOrigin()).toBe('http://hr.localhost:3210');
  });
});

describe('hrPath', () => {
  it('prefixes /hr on the CMS host and nothing on the HR host', () => {
    expect(hrPath('/hr', '/applications')).toBe('/hr/applications');
    expect(hrPath('', '/applications')).toBe('/applications');
    expect(hrPath('/hr', '/')).toBe('/hr');
    expect(hrPath('', '/')).toBe('/');
  });
});

describe('safeNextPath', () => {
  it('keeps a path inside the portal, with its query', () => {
    expect(safeNextPath('/hr/applications?role=7&open=12', '/hr')).toBe('/hr/applications?role=7&open=12');
    expect(safeNextPath('/applications?stage=new', '')).toBe('/applications?stage=new');
  });

  it.each([
    ['nothing', undefined],
    ['another site', 'https://evil.example/hr/applications'],
    ['a scheme-relative address', '//evil.example/hr'],
    ['a backslash trick', '/\\evil.example'],
    ['a path outside the portal', '/admin'],
    ['the sign-in page itself', '/hr/sign-in?next=/hr/sign-in'],
    ['an API path', '/hr/../api/users'],
  ])('falls back to the applications list for %s', (_label, value) => {
    expect(safeNextPath(value, '/hr')).toBe('/hr/applications');
  });

  it('does not treat /hrx as inside /hr', () => {
    expect(safeNextPath('/hrx/steal', '/hr')).toBe('/hr/applications');
  });
});

describe('safeNextPath on the portal host', () => {
  it.each(['/.//evil.example/x', '/..//evil.example', '/%2e//evil.example', '/a/..//evil.example', '/\t/evil.example', '/api/users/logout', '/admin'])(
    'refuses %j, which a browser could read as another site or a path outside the portal',
    (value) => {
      expect(safeNextPath(value, '')).toBe('/applications');
    },
  );
});

describe('host edge cases', () => {
  it('recognises the host with its default port or a trailing dot, so the API allow-list cannot be skipped', () => {
    withHost();
    for (const host of ['hr.cleanstart.com:443', 'hr.cleanstart.com:80', 'hr.cleanstart.com.', 'HR.cleanstart.com.:443']) {
      expect(isHrHost(host)).toBe(true);
    }
    expect(isHrHost('hr.cleanstart.com:8443')).toBe(false);
  });

  it('ignores a portal host that is the CMS host, which would redirect to itself for ever', () => {
    withHost();
    vi.stubEnv('HR_PORTAL_HOST', 'cms.cleanstart.com');
    expect(hrHost()).toBeNull();
  });
});

describe('isAllowedHrApiPath', () => {
  it.each([
    '/api/users/login',
    '/api/users/logout',
    '/api/users/me',
    '/api/users/refresh-token',
    '/api/users/forgot-password',
    '/api/career-applications/screening/query',
    '/api/career-applications/screening/update',
    '/api/career-applications/screening/roles',
    '/api/career-applications/screening/detail/12',
    '/api/career-applications/screening/file/40',
    '/api/career-applications/export-csv',
  ])('allows %s', (path) => expect(isAllowedHrApiPath(path)).toBe(true));

  it.each([
    '/api/users',
    '/api/users/5',
    '/api/users/login/extra',
    '/api/users/reset-password',
    '/api/career-applications',
    '/api/career-applications/12',
    '/api/career-applications/apply',
    '/api/career-applications/screening',
    '/api/career-applications/screening/detail/12/extra',
    '/api/career-applications/screening/file/abc',
    '/api/resumes/file/Asha_Verma.pdf',
    '/api/leads',
    '/api/media',
    '/api/graphql',
    '/api/USERS/LOGIN',
  ])('refuses %s', (path) => expect(isAllowedHrApiPath(path)).toBe(false));
});
