import { describe, expect, it } from 'vitest';

import { PERMISSIONS_POLICY, REPORTING_ENDPOINTS, buildCsp } from './csp';

const parse = (csp: string): Record<string, string> =>
  Object.fromEntries(
    csp
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...rest] = d.split(' ');
        return [name, rest.join(' ')];
      }),
  );

const base = {
  isProduction: true,
  isDraftMode: false,
};

describe('buildCsp', () => {
  it('allows inline script and style (static-prerender-compatible policy)', () => {
    const d = parse(buildCsp(base));
    expect(d['script-src']).toContain("'unsafe-inline'");
    expect(d['style-src']).toContain("'unsafe-inline'");
    expect(d['style-src']).toContain("'self'");
  });

  it('does not allow arbitrary https: origins to serve script', () => {
    const d = parse(buildCsp(base));
    expect((d['script-src'] ?? '').split(' ')).not.toContain('https:');
    expect(d['script-src']).toContain('https://challenges.cloudflare.com');
    expect(d['script-src']).toContain('https://va.vercel-scripts.com');
  });

  it('does not use a per-request nonce or strict-dynamic (would force dynamic rendering)', () => {
    const csp = buildCsp(base);
    expect(csp).not.toContain('nonce-');
    expect(csp).not.toContain('strict-dynamic');
  });

  it('allows the GCS bucket in media-src for lesson videos', () => {
    const d = parse(buildCsp(base));
    expect(d['media-src']).toContain('https://storage.googleapis.com');
    expect(d['media-src']).toContain("'self'");
  });

  it('allows the youtube-nocookie player in frame-src', () => {
    const d = parse(buildCsp(base));
    // Without an explicit frame-src these iframes inherit default-src 'self'
    // and are blocked outright once the policy is enforced.
    expect(d['frame-src']).toContain('https://www.youtube-nocookie.com');
    expect(d['frame-src']).toContain("'self'");
  });

  it('allows YouTube poster images in img-src', () => {
    const d = parse(buildCsp(base));
    // frame-src allows the player origin; the thumbnails come from ytimg.com.
    // Without this, every podcast/lesson poster frame is blocked outright.
    expect(d['img-src']).toContain('https://*.ytimg.com');
  });

  it('allows the Turnstile challenge iframe in frame-src', () => {
    const d = parse(buildCsp(base));
    // Turnstile's loader is allowed in script-src, but its challenge
    // renders in an iframe from this origin. Omitting it strips bot protection
    // from every lead form the moment CSP_ENFORCE is set.
    expect(d['frame-src']).toContain('https://challenges.cloudflare.com');
  });

  it('allows the browser to send errors to Statusboard', () => {
    const d = parse(buildCsp(base));
    // The SDK posts straight to the error tracker (no tunnel route), so a
    // missing entry silently drops every browser error once CSP_ENFORCE is set.
    expect(d['connect-src']).toContain('https://statusboard.fynix.digital');
  });

  it('allows GA4 gtag.js and its collect endpoints (incl. regional)', () => {
    const d = parse(buildCsp(base));
    expect(d['connect-src']).toContain('https://www.googletagmanager.com');
    expect(d['connect-src']).toContain('https://www.google-analytics.com');
    expect(d['connect-src']).toContain('https://*.google-analytics.com');
    expect(d['connect-src']).toContain('https://*.analytics.google.com');
    // gtag.js and gtm.js load from the GTM host.
    expect(d['script-src']).toContain('https://www.googletagmanager.com');
  });

  it('allows the Leadfeeder tracker host in connect-src and img-src', () => {
    const d = parse(buildCsp(base));
    expect(d['connect-src']).toContain('https://*.lfeeder.com');
    expect(d['img-src']).toContain('https://*.lfeeder.com');
    // The sc.lfeeder.com loader is covered by the wildcard.
    expect(d['script-src']).toContain('https://*.lfeeder.com');
  });

  it('allows the Apollo.io tracker host in connect-src and img-src', () => {
    const d = parse(buildCsp(base));
    expect(d['connect-src']).toContain('https://*.apollo.io');
    expect(d['img-src']).toContain('https://*.apollo.io');
    // The assets.apollo.io loader is named explicitly.
    expect(d['script-src']).toContain('https://assets.apollo.io');
  });

  it('allows the Apollo intent-pixel domain in connect-src', () => {
    // The tracker calls aplo-evnt.com, not apollo.io; without it the
    // intent_pixel requests are blocked and Apollo sees no visitor data.
    const d = parse(buildCsp(base));
    expect(d['connect-src']).toContain('https://aplo-evnt.com');
  });

  it('allows the HubSpot loader, analytics library and tracking pixel', () => {
    const d = parse(buildCsp(base));
    expect(d['script-src']).toContain('https://*.hs-scripts.com');
    expect(d['script-src']).toContain('https://*.hs-analytics.net');
    expect(d['img-src']).toContain('https://*.hubspot.com');
    expect(d['connect-src']).toContain('https://*.hubspot.com');
  });

  it('allows the HubSpot consent module but not the form collector', () => {
    // Without the consent module HubSpot never sets its visitor cookie. The
    // collector would scrape our own forms and double-create contacts.
    const d = parse(buildCsp(base));
    expect(d['script-src']).toContain('https://*.hs-banner.com');
    expect(d['connect-src']).toContain('https://*.hs-banner.com');
    expect(d['script-src']).not.toContain('hscollectedforms.net');
  });

  it('allows the Microsoft Clarity hosts in connect-src and img-src', () => {
    const d = parse(buildCsp(base));
    expect(d['connect-src']).toContain('https://*.clarity.ms');
    expect(d['img-src']).toContain('https://*.clarity.ms');
    // Clarity syncs identity through c.bing.com over both fetch and pixel.
    expect(d['connect-src']).toContain('https://c.bing.com');
    expect(d['img-src']).toContain('https://c.bing.com');
    // The www.clarity.ms loader is covered by the wildcard.
    expect(d['script-src']).toContain('https://*.clarity.ms');
  });

  it('locks object-src, base-uri and form-action', () => {
    const d = parse(buildCsp(base));
    expect(d['object-src']).toBe("'none'");
    expect(d['base-uri']).toBe("'self'");
    expect(d['form-action']).toBe("'self'");
  });

  it('denies framing by default', () => {
    expect(parse(buildCsp(base))['frame-ancestors']).toBe("'none'");
  });

  it('allows the preview/admin frame ancestors in draft mode', () => {
    const d = parse(buildCsp({ ...base, isDraftMode: true }));
    expect(d['frame-ancestors']).toContain('https://cms.cleanstart.com');
    expect(d['frame-ancestors']).not.toContain("'none'");
  });

  it('allows preview frame ancestors on a preview path', () => {
    const d = parse(buildCsp({ ...base, isPreviewPath: true }));
    expect(d['frame-ancestors']).toContain('http://localhost:3000');
  });

  it('adds localhost CMS to connect-src only outside production', () => {
    expect(parse(buildCsp({ ...base, isProduction: false }))['connect-src']).toContain(
      'http://localhost:3000',
    );
    expect(parse(buildCsp(base))['connect-src']).not.toContain('http://localhost:3000');
  });

  it('does not emit Trusted Types (incompatible with the Turbopack chunk loader)', () => {
    // require-trusted-types-for 'script' blocks Turbopack's `script.src` chunk
    // loads, crashing hydration on every route. Must stay absent in both modes.
    expect(buildCsp(base)).not.toContain('require-trusted-types-for');
    expect(buildCsp(base)).not.toContain('trusted-types');
    expect(buildCsp({ ...base, isProduction: false })).not.toContain('trusted-types');
  });

  it('emits upgrade-insecure-requests as a bare directive', () => {
    const csp = buildCsp(base);
    expect(csp).toContain('upgrade-insecure-requests');
    expect(csp).not.toContain('upgrade-insecure-requests ;');
  });
});

describe('policy constants', () => {
  it('PERMISSIONS_POLICY disables high-risk features and ad-tech APIs', () => {
    expect(PERMISSIONS_POLICY).toContain('camera=()');
    expect(PERMISSIONS_POLICY).toContain('geolocation=()');
    expect(PERMISSIONS_POLICY).toContain('browsing-topics=()');
  });

  it('REPORTING_ENDPOINTS points at the CSP report route', () => {
    expect(REPORTING_ENDPOINTS).toContain('/api/csp-report');
  });
});
