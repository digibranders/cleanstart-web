export type CspMode = 'report-only' | 'enforce';

export interface BuildCspOptions {
  isProduction: boolean;
  isDraftMode: boolean;
  /**
   * True when the request path is part of the preview surface
   * (`/preview/*` or `/api/preview/*`). These routes need to be
   * embeddable in the admin's Live Preview iframe.
   */
  isPreviewPath?: boolean;
}

// Error tracker intake (Statusboard, through the Sentry SDK). Browsers post here directly.
const ERROR_INTAKE = 'https://statusboard.fynix.digital';
const VERCEL_INSIGHTS = 'https://vitals.vercel-insights.com';
const VERCEL_SCRIPTS = 'https://va.vercel-scripts.com';
// gtag.js library host (also in script-src); also a beacon target.
const GTM = 'https://www.googletagmanager.com';
const GA4_COLLECT = 'https://www.google-analytics.com';
// Regional collect endpoints redirect to subdomains of google-analytics.com
// (e.g. region1.google-analytics.com) — the analytics.google.com wildcard does
// NOT cover those, so both families are listed.
const GA4_COLLECT_REGION = 'https://*.google-analytics.com';
const GA4_REGION = 'https://*.analytics.google.com';
// Leadfeeder / Dealfront tracker: loader is sc.lfeeder.com (covered by
// this wildcard in script-src); the tracker beacons + pixels back to *.lfeeder.com.
const LEADFEEDER = 'https://*.lfeeder.com';
// Apollo.io website visitor tracker: loader is assets.apollo.io (see
// APOLLO_SCRIPTS); the tracker beacons + pixels back to *.apollo.io.
const APOLLO = 'https://*.apollo.io';
const APOLLO_SCRIPTS = 'https://assets.apollo.io';
// The tracker's visitor-intent calls go to this separate domain, not to
// apollo.io, so without it every intent_pixel request is CSP-blocked.
const APOLLO_INTENT = 'https://aplo-evnt.com';
// Microsoft Clarity, fired from GTM: loader is www.clarity.ms (covered by
// this wildcard in script-src); the recorder uploads to *.clarity.ms and syncs identity
// through c.bing.com by both fetch and pixel.
const CLARITY = 'https://*.clarity.ms';
const CLARITY_SYNC = 'https://c.bing.com';
// HubSpot tracking code, fired from GTM on the Targeting consent category:
// the loader is js-na2.hs-scripts.com, which pulls the analytics library from
// js-na2.hs-analytics.net, and page views beacon to track-na2.hubspot.com.
// hs-banner.com carries HubSpot's consent module. The portal's cookie banner
// setting makes the tracker wait for that module before it sets any cookie, so
// without it HubSpot only ever tracks anonymously. The GTM loader tag tells it
// consent was granted (`setHubSpotConsent`) before HubSpot loads, which keeps
// HubSpot's own banner from showing; the module also posts to its own host.
// Deliberately not allowed: hscollectedforms.net (would scrape our own forms
// and double-create contacts), hsadspixel.net and usemessages.com (no ads or
// chat in use). Add a host here only together with the HubSpot feature that
// needs it.
const HUBSPOT_LOADER = 'https://*.hs-scripts.com';
const HUBSPOT_ANALYTICS = 'https://*.hs-analytics.net';
const HUBSPOT_CONSENT = 'https://*.hs-banner.com';
const HUBSPOT_TRACK = 'https://*.hubspot.com';
// Privacy-preserving YouTube player used by the podcast page, Knowledge Hub
// lessons, and the Clean Libraries hero video. Without an explicit `frame-src`
// these iframes fall back to `default-src 'self'` and are blocked outright the
// moment CSP_ENFORCE is set.
const YOUTUBE_EMBED = 'https://www.youtube-nocookie.com';
// Cloudflare Turnstile renders its challenge in an iframe from this origin.
// The loader script is allowed in script-src, but the iframe is
// not covered by it. Without it here, every form that renders <TurnstileWidget> (book-a-demo,
// contact, deal registration, job apply, the partner CTA and the gated resource
// download) loses bot protection the moment CSP_ENFORCE is set.
// Confirmed against the live report-only policy, which logs:
//   Framing 'https://challenges.cloudflare.com/' violates … "frame-src …"
const TURNSTILE_FRAME = 'https://challenges.cloudflare.com';
// YouTube video thumbnails/posters (podcast episode cards, Knowledge Hub
// lessons, the Clean Libraries hero). These come from ytimg.com, NOT from the
// youtube-nocookie origin allowed in frame-src — allowing the player does not
// allow its poster images. YouTube serves them from `i.` and numbered `i1.`–
// `i4.` hosts (`podcast-utils.ts` builds `i.ytimg.com`; feed items arrive with
// `i4.ytimg.com`), so the wildcard covers the rotation.
const YOUTUBE_THUMBS = 'https://*.ytimg.com';

// Frame-ancestors override applied to preview surfaces (cookie-based
// draft mode AND the new token-based `/preview/*` route). In every
// other case, embedding is denied.
const PREVIEW_FRAME_ANCESTORS = ["'self'", 'http://localhost:3000', 'https://cms.cleanstart.com'];

export function buildCsp({
  isProduction,
  isDraftMode,
  isPreviewPath = false,
}: BuildCspOptions): string {
  // Pragmatic, statically-prerender-compatible policy (WEB-PRODUCTION.md §4).
  // A per-request nonce / `strict-dynamic` is intentionally NOT used: the
  // marketing site is statically prerendered, and a nonce would force every
  // route into dynamic rendering (Next reads it from `headers()`), while inline
  // `style=` attributes — pervasive per the Figma-exact-values convention —
  // can never carry a nonce at all. `'unsafe-inline'` covers Next's inline
  // bootstrap, the JSON-LD, and the consent snippet; the named hosts in script-src. XSS defence-in-depth comes from the structural
  // directives below (object-src none, base-uri, form-action, frame-ancestors)
  // rather than from inline-source pinning.
  //
  // `require-trusted-types-for 'script'` is intentionally NOT emitted: the
  // marketing site is built with Turbopack, whose runtime chunk loader assigns
  // `script.src` directly without routing through a Trusted Types policy (Next
  // 16 + Turbopack registers no such policy, and the nonce that webpack's
  // integration keys off was removed above for static prerendering). Under that
  // directive the browser blocks every async chunk load, so hydration fails on
  // every route and the global-error boundary takes the whole site down; in
  // report-only mode it instead floods /api/csp-report with a false positive
  // per chunk load. Re-introduce only once the framework can satisfy it.
  //
  // script-src names each script host instead of the blanket `https:`, which
  // let any HTTPS origin serve script. Hosts come from what the production
  // page loads (verified 2026-09-29) plus the GTM Custom HTML tags in
  // docs/web/gtm/cleanstart-container.json. A new GTM vendor needs its script
  // host added here first (docs/web/TRACKING-TAGS.md, "Adding a tag").
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    GTM,
    TURNSTILE_FRAME,
    VERCEL_SCRIPTS,
    APOLLO_SCRIPTS,
    LEADFEEDER,
    CLARITY,
    HUBSPOT_LOADER,
    HUBSPOT_ANALYTICS,
    HUBSPOT_CONSENT,
  ];

  const styleSrc = ["'self'", "'unsafe-inline'"];

  const imgSrc = [
    "'self'",
    'data:',
    'blob:',
    'https://cdn.cleanstart.com',
    'https://cms.cleanstart.com',
    // Public CleanStart community-images logos served by GCS
    'https://storage.googleapis.com',
    // Brand-colored stack logos (devicons) served via jsDelivr CDN
    'https://cdn.jsdelivr.net',
    // GA4 no-cors pixel fallback when sendBeacon/fetch is unavailable.
    GA4_COLLECT,
    GTM,
    // Leadfeeder tracking pixel.
    LEADFEEDER,
    // Apollo.io tracker pixel.
    APOLLO,
    CLARITY,
    CLARITY_SYNC,
    // HubSpot page-view pixel.
    HUBSPOT_TRACK,
    // YouTube poster frames — see YOUTUBE_THUMBS.
    YOUTUBE_THUMBS,
  ];

  const fontSrc = ["'self'", 'https://fonts.gstatic.com', 'data:'];

  const mediaSrc = [
    "'self'",
    'data:',
    'blob:',
    // Academy lesson videos (Knowledge Hub) served from the public GCS bucket.
    'https://storage.googleapis.com',
  ];

  const connectSrc = [
    "'self'",
    'https://cms.cleanstart.com',
    ERROR_INTAKE,
    VERCEL_INSIGHTS,
    VERCEL_SCRIPTS,
    GTM,
    GA4_COLLECT,
    GA4_COLLECT_REGION,
    GA4_REGION,
    LEADFEEDER,
    APOLLO,
    APOLLO_INTENT,
    CLARITY,
    CLARITY_SYNC,
    HUBSPOT_ANALYTICS,
    HUBSPOT_CONSENT,
    HUBSPOT_TRACK,
  ];
  if (!isProduction) {
    // Local dev: web (3010/3001) calls the CMS at localhost:3000 for
    // /api/leads/submit and /api/resources/:slug/{token,download}.
    connectSrc.push('http://localhost:3000');
  }

  const frameAncestors = isDraftMode || isPreviewPath ? PREVIEW_FRAME_ANCESTORS : ["'none'"];

  const directives: Array<[string, string]> = [
    ['default-src', "'self'"],
    ['script-src', scriptSrc.join(' ')],
    ['style-src', styleSrc.join(' ')],
    ['img-src', imgSrc.join(' ')],
    ['font-src', fontSrc.join(' ')],
    ['media-src', mediaSrc.join(' ')],
    ['connect-src', connectSrc.join(' ')],
    ['frame-src', ["'self'", YOUTUBE_EMBED, TURNSTILE_FRAME].join(' ')],
    ['frame-ancestors', frameAncestors.join(' ')],
    ['base-uri', "'self'"],
    ['form-action', "'self'"],
    ['object-src', "'none'"],
    ['upgrade-insecure-requests', ''],
    ['report-uri', '/api/csp-report'],
    ['report-to', 'csp-endpoint'],
  ];

  return directives.map(([name, value]) => (value ? `${name} ${value}` : name)).join('; ');
}

export const PERMISSIONS_POLICY = [
  'camera=()',
  'microphone=()',
  'geolocation=()',
  'payment=()',
  'usb=()',
  'magnetometer=()',
  'accelerometer=()',
  'gyroscope=()',
  'interest-cohort=()',
  'browsing-topics=()',
  'attribution-reporting=()',
  'shared-storage=()',
  'join-ad-interest-group=()',
  'run-ad-auction=()',
  'private-state-token-issuance=()',
  'private-state-token-redemption=()',
].join(', ');

export const REPORTING_ENDPOINTS = 'csp-endpoint="/api/csp-report"';
