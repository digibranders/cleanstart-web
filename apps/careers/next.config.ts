import path from "node:path";
import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(process.cwd(), "..", ".."),
  },
  transpilePackages: ["@cleanstart/schema"],
  experimental: {
    staticGenerationRetryCount: 3,
    staticGenerationMaxConcurrency: 4,
  },
  expireTime: 31_536_000,
  // The cookie banner is shared with www and links to this page, which only www has.
  async redirects() {
    return [
      { source: "/privacy-policy", destination: "https://www.cleanstart.com/privacy-policy", permanent: true },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Cache optimized image variants for 1 year at Vercel's edge. The default
    // is 60 seconds, which means every cold visitor re-triggers full
    // optimization (fetch source → resize → encode AVIF/WebP). Guide cover
    // images are 1200×630 OG-image-generator PNGs: expensive to re-optimize.
    // With a 1-year TTL, optimization runs once per source URL and the result
    // is served from the edge cache on every subsequent request.
    minimumCacheTTL: 31_536_000,
    // Add 384 px between the default 256 (imageSizes) and 640 (deviceSizes)
    // steps. Guide cards render at max 300 px wide; without this, the optimizer
    // serves the next-available 640 px variant: 2× the needed bytes.
    // 384 covers 300 px at 1.28× (fine for most screens) and 2× retina at 192
    // device-pixel-ratio, while 640 covers the 2× case for the next breakpoint.
    deviceSizes: [384, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    remotePatterns: [
      {
        // Payload CMS media: local dev
        protocol: "http",
        hostname: "localhost",
        port: "3000",
        pathname: "/api/media/**",
      },
      {
        // Payload CMS media: cms.cleanstart.com (the CMS droplet)
        protocol: "https",
        hostname: "cms.cleanstart.com",
        pathname: "/api/media/**",
      },
      {
        // Payload CMS media CDN: staging/production (cdn.cleanstart.com)
        protocol: "https",
        hostname: "cdn.cleanstart.com",
        pathname: "/**",
      },
      {
        // Public CleanStart community-images logos served from GCS
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: "/cdpimages/**",
      },
      {
        // YouTube poster frames for /videos. Only i.ytimg.com/vi/<id>/*.jpg is
        // ever requested: the URL is built from the video id, never from feed data.
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
      {
        // Brand-colored stack logos (devicons) served via jsDelivr CDN
        protocol: "https",
        hostname: "cdn.jsdelivr.net",
        pathname: "/gh/devicons/devicon/**",
      },
    ],
  },
};


// Error tracking uses the Sentry SDK and reports to Statusboard (see
// docs/operations/ERROR-TRACKING.md). The wrapper is a no-op when SENTRY_DSN is unset.
// No tunnelRoute: the SDK only tunnels sentry.io addresses.
// Source-map upload is gated on SENTRY_AUTH_TOKEN: skipped when unset.
export default withSentryConfig(nextConfig, {
  silent: !process.env.SENTRY_AUTH_TOKEN,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  sentryUrl: process.env.SENTRY_URL,
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
  disableLogger: true,
  automaticVercelMonitors: false,
});
