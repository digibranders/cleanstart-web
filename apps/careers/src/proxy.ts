import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

import { PERMISSIONS_POLICY, REPORTING_ENDPOINTS, buildCsp } from "@/lib/security/csp";
import {
  lookupRedirect,
  recordRedirectHit,
  shouldSkipRedirectLookup,
} from "@/lib/redirects-cache";
import { detailRouteExists } from "@/lib/detail-route-not-found-guard";
import { isIndexingAllowed } from "@/lib/seo/indexing";
import {
  lowercasePreservingEscapes,
  shouldLowercase,
  shouldRedirectTrailingSlash,
} from "@/proxy";

const DRAFT_BYPASS_COOKIE = "__prerender_bypass";
const MISSING_PAGE_PATH = "/__missing-page";

// Stays report-only until the CSP burn-in is complete; set CSP_ENFORCE=1 to flip.
const CSP_MODE: "report-only" | "enforce" =
  process.env.CSP_ENFORCE === "1" ? "enforce" : "report-only";

function redirectTo(nextUrl: NextRequest["nextUrl"], pathname: string): NextResponse {
  const url = nextUrl.clone();
  url.pathname = pathname;
  return NextResponse.redirect(url, 308);
}

export async function proxy(request: NextRequest, event: NextFetchEvent): Promise<NextResponse> {
  const { nextUrl, headers } = request;
  const host = headers.get("host");
  const isProduction = process.env.VERCEL_ENV === "production";
  const isDraftMode = request.cookies.has(DRAFT_BYPASS_COOKIE);
  const isPreviewPath =
    nextUrl.pathname.startsWith("/preview/") || nextUrl.pathname.startsWith("/api/preview/");

  if (nextUrl.pathname === "/careers" || nextUrl.pathname === "/careers/") {
    return redirectTo(nextUrl, "/");
  }

  if (shouldRedirectTrailingSlash(nextUrl.pathname)) {
    return redirectTo(nextUrl, nextUrl.pathname.replace(/\/+$/, ""));
  }

  if (shouldLowercase(nextUrl.pathname)) {
    return redirectTo(nextUrl, lowercasePreservingEscapes(nextUrl.pathname));
  }

  // Job slug-change redirects only: the rest of the CMS redirect table belongs to www.
  if (nextUrl.pathname.startsWith("/job/") && !shouldSkipRedirectLookup(nextUrl.pathname)) {
    const row = await lookupRedirect(nextUrl.pathname);
    if (row) {
      const hit = recordRedirectHit(nextUrl.pathname);
      if (event?.waitUntil) {
        event.waitUntil(hit);
      } else {
        void hit;
      }
      if (row.status === "410") {
        return new NextResponse(null, { status: 410 });
      }
      if (row.to) {
        const destination = row.to.startsWith("http")
          ? row.to
          : new URL(row.to, nextUrl.origin).toString();
        return NextResponse.redirect(
          destination,
          Number.parseInt(row.status, 10) as 301 | 302 | 307 | 308,
        );
      }
    }
  }

  // ISR can cache a notFound() as a 200, so unknown job slugs are rejected here,
  // before routing. Rewriting to a path no route owns renders not-found.tsx with a 404.
  if (request.method === "GET" && !isDraftMode && !isPreviewPath) {
    const exists = await detailRouteExists(nextUrl.pathname);
    if (!exists) {
      return NextResponse.rewrite(new URL(MISSING_PAGE_PATH, nextUrl.origin), { status: 404 });
    }
  }

  const response = NextResponse.next({ request: { headers: new Headers(headers) } });

  const csp = buildCsp({ isProduction, isDraftMode, isPreviewPath });
  response.headers.set(
    CSP_MODE === "enforce" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only",
    csp,
  );
  response.headers.set("Reporting-Endpoints", REPORTING_ENDPOINTS);

  if (isProduction) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }
  response.headers.set("X-Content-Type-Options", "nosniff");
  if (!isPreviewPath) {
    response.headers.set("X-Frame-Options", isDraftMode ? "SAMEORIGIN" : "DENY");
  }
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", isPreviewPath ? "cross-origin" : "same-site");
  response.headers.set("Permissions-Policy", PERMISSIONS_POLICY);

  if (isDraftMode || isPreviewPath || !isIndexingAllowed(host)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  } else {
    response.headers.set("X-Robots-Tag", "max-image-preview:large, max-snippet:-1");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/csp-report|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|woff|woff2|ttf|otf|map|txt|xml|json)$).*)",
  ],
};
