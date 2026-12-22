import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope, Sora } from "next/font/google";
import type { ReactNode } from "react";

import "./globals.css";

import { composeGraph, type GraphNode } from "@cleanstart/schema";

import { AttributionProvider } from "@/components/attribution/AttributionProvider";
import { GtmHeadScript } from "@/components/analytics/GtmHeadScript";
import {
  ConsentProvider,
  ConsentModeScript,
  GatedAnalytics,
  CookieBanner,
} from "@/components/consent";
import { JsonLdGraph } from "@/components/JsonLdGraph";
import { PreviewBanner } from "@/components/PreviewBanner";
import { organizationSchema, webSiteSchema } from "@/lib/seo/jsonld";
import { SITE_URL } from "@/lib/seo/canonical";
import { isIndexingAllowed } from "@/lib/seo/indexing";
import {
  getSeoDefaults,
  orgConfigFromDefaults,
  webSiteConfigFromDefaults,
} from "@/lib/seo/seo-defaults";
import { cn } from "@/lib/utils";
import { CareersFooter } from "~/components/CareersFooter";
import { CareersHeader } from "~/components/CareersHeader";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sora",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
  preload: false,
});

const allowIndexing = isIndexingAllowed();

const TITLE = "Careers at CleanStart | Security and Engineering Jobs";
const DESCRIPTION =
  "Open roles at CleanStart. Help secure the software supply chain in security, engineering and go-to-market.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: "%s | CleanStart Careers" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  robots: allowIndexing
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      }
    : { index: false, follow: false, googleBot: { index: false, follow: false } },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    type: "website",
    siteName: "CleanStart",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#151021",
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): Promise<ReactNode> {
  const seoDefaults = await getSeoDefaults();
  const siteGraph = composeGraph({
    auto: [
      organizationSchema(orgConfigFromDefaults(seoDefaults)),
      webSiteSchema(webSiteConfigFromDefaults(seoDefaults)),
    ] as GraphNode[],
    override: seoDefaults?.additionalSchema ?? undefined,
  });

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans", manrope.variable, sora.variable, jetbrainsMono.variable)}
      style={{
        ["--font-sans" as string]: "var(--font-sora)",
        ["--font-display" as string]: "var(--font-manrope)",
      }}
    >
      <head>
        <link rel="preconnect" href="https://www.google-analytics.com" crossOrigin="" />
        {/* Order is load-bearing: the Consent Mode default must be queued before the container boots. */}
        <ConsentModeScript />
        <GtmHeadScript />
      </head>
      <body suppressHydrationWarning>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#471EC0] focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#471EC0]"
        >
          Skip to main content
        </a>
        <ConsentProvider>
          <AttributionProvider>
            <JsonLdGraph id="site-jsonld" graph={siteGraph} />
            <PreviewBanner />
            <CareersHeader />
            {/* Each page renders its own <main id="main-content">: the shared listing component already does. */}
            {children}
            <CareersFooter />
            <GatedAnalytics />
            <CookieBanner />
          </AttributionProvider>
        </ConsentProvider>
        {process.env.VERCEL_ENV === "production" ? <SpeedInsights sampleRate={0.3} /> : null}
      </body>
    </html>
  );
}
