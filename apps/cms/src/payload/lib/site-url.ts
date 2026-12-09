/**
 * Resolves the public web frontend origin (no trailing slash).
 *
 * The frontend host is **environment-driven**: `NEXT_PUBLIC_SITE_URL` is the
 * single lever — `https://www.cleanstart.com` in production. It falls back to the `siteSettings.baseUrl`
 * CMS field, then to the production domain as a last resort.
 *
 * Used everywhere the CMS emits a public web URL (sitemap, robots, JSON-LD,
 * IndexNow ping, outbound webhooks, search-index doc URLs) so the whole CMS
 * follows one env var instead of a hardcoded host.
 */
export const resolveSiteUrl = (settingsBaseUrl?: string | null): string =>
  (process.env.NEXT_PUBLIC_SITE_URL || settingsBaseUrl || 'https://www.cleanstart.com').replace(
    /\/+$/,
    '',
  );

/** careers.cleanstart.com origin, or null while jobs still live on www. */
export const resolveCareersSiteUrl = (): string | null => {
  const raw = process.env.CAREERS_SITE_URL?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
};

/** Public origin for a collection's pages. Only jobs can move host. */
export const siteUrlForCollection = (collection: string, defaultBaseUrl: string): string =>
  collection === 'jobs' ? (resolveCareersSiteUrl() ?? defaultBaseUrl) : defaultBaseUrl;
