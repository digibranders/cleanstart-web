/**
 * Where the hiring portal lives. It is served by the CMS app: at `/hr` on the
 * CMS host until `HR_PORTAL_HOST` names a host of its own, and from the root of
 * that host afterwards. Everything here reads the environment when called, so
 * the value set at deploy time is the one used (a build-time rewrite would not
 * see it).
 */

const BARE_HOST = /^[a-z0-9.-]+(:\d+)?$/;
const FALLBACK_ORIGIN = 'https://portal.invalid';

export const cmsOrigin = (): string => new URL(process.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000').origin;

/** Lower-cased, without a default port or a trailing dot: all of them name the same host. */
const plainHost = (host: string): string =>
  host
    .trim()
    .toLowerCase()
    .replace(/:(80|443)$/, '')
    .replace(/\.(?=:|$)/, '');

/** The portal's own host, or null while it has none. The CMS host does not count: it cannot redirect to itself. */
export const hrHost = (): string | null => {
  const raw = process.env.HR_PORTAL_HOST;
  if (!raw || !BARE_HOST.test(plainHost(raw))) return null;
  return plainHost(raw) === new URL(cmsOrigin()).host ? null : plainHost(raw);
};

/** The portal's origin, with the scheme the CMS itself is served on. Null while it has no host. */
export const hrOrigin = (): string | null => {
  const host = hrHost();
  return host === null ? null : `${new URL(cmsOrigin()).protocol}//${host}`;
};

export const isHrHost = (host: string | null | undefined): boolean => {
  const own = hrHost();
  return own !== null && !!host && plainHost(host) === own;
};

export type HrBase = '' | '/hr';

/** The path prefix of portal pages as the browser sees them on this host. */
export const hrBase = (host: string | null | undefined): HrBase => (isHrHost(host) ? '' : '/hr');

/** A portal page's address on this host. `path` is the page's path inside the portal, starting with a slash. */
export const hrPath = (base: HrBase, path: string): string => (path === '/' ? base || '/' : `${base}${path}`);

const isInsidePortal = (pathname: string, base: HrBase): boolean =>
  base === '/hr'
    ? pathname === '/hr' || pathname.startsWith('/hr/')
    : !/^\/(api|admin|_next)(\/|$)/.test(pathname);

/**
 * Where to go after sign-in. Only a path inside the portal on this host is
 * kept; anything else, another site included, becomes the applications list.
 */
export const safeNextPath = (value: string | null | undefined, base: HrBase): string => {
  const fallback = hrPath(base, '/applications');
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  const url = new URL(value, FALLBACK_ORIGIN);
  // Dot segments are gone by now, which can leave `//other.site` at the front: another site to a browser.
  if (url.origin !== FALLBACK_ORIGIN || url.pathname.startsWith('//') || !isInsidePortal(url.pathname, base)) return fallback;
  if (url.pathname === hrPath(base, '/sign-in')) return fallback;
  return `${url.pathname}${url.search}`;
};

const USER_API_PATHS = new Set(
  ['login', 'logout', 'me', 'refresh-token', 'forgot-password'].map((name) => `/api/users/${name}`),
);
const SCREENING_API_PATH = /^\/api\/career-applications\/(export-csv|screening\/(query|update|roles|(detail|file)\/\d+))$/;

/**
 * The only API paths served on the portal's host: sign-in and session upkeep,
 * the screening routes and the CSV export. Everything else answers 404 there,
 * so the CMS's whole API is not reachable on a second hostname.
 */
export const isAllowedHrApiPath = (pathname: string): boolean =>
  USER_API_PATHS.has(pathname) || SCREENING_API_PATH.test(pathname);
