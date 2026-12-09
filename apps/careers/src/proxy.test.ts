import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/redirects-cache", () => ({
  lookupRedirect: vi.fn().mockResolvedValue(null),
  recordRedirectHit: vi.fn().mockResolvedValue(undefined),
  shouldSkipRedirectLookup: vi.fn().mockReturnValue(false),
}));

vi.mock("@/lib/detail-route-not-found-guard", () => ({
  detailRouteExists: vi.fn().mockResolvedValue(true),
}));

import { detailRouteExists } from "@/lib/detail-route-not-found-guard";
import { proxy } from "./proxy";

const run = (path: string): ReturnType<typeof proxy> =>
  proxy(new NextRequest(`http://localhost:3002${path}`), {} as never);

describe("careers proxy", () => {
  it("lowercases job paths with a 308", async () => {
    const res = await run("/Job/Foo");
    expect(res.status).toBe(308);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/job/foo");
  });

  it("redirects /careers to / with a 308", async () => {
    const res = await run("/careers");
    expect(res.status).toBe(308);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/");
  });

  it("redirects /careers/ to / with a 308", async () => {
    const res = await run("/careers/");
    expect(res.status).toBe(308);
    expect(new URL(res.headers.get("location") ?? "").pathname).toBe("/");
  });

  it("sets a CSP header on /", async () => {
    const res = await run("/");
    expect(
      res.headers.get("Content-Security-Policy") ??
        res.headers.get("Content-Security-Policy-Report-Only"),
    ).toBeTruthy();
  });

  it("rewrites an unknown job slug to a 404", async () => {
    vi.mocked(detailRouteExists).mockResolvedValueOnce(false);
    const res = await run("/job/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.headers.get("x-middleware-rewrite")).toContain("/__missing-page");
  });

  it("passes a known job slug through", async () => {
    const res = await run("/job/real-job");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
