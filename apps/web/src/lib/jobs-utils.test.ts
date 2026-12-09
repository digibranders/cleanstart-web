import { afterEach, describe, expect, it, vi } from "vitest";

import { jobValidThrough } from "./jobs-utils";

describe("jobValidThrough", () => {
  it("uses the application deadline first", () => {
    expect(
      jobValidThrough({
        applicationDeadline: "2026-11-30T00:00:00.000Z",
        expiresAt: "2026-12-31T00:00:00.000Z",
      }),
    ).toBe("2026-11-30T00:00:00.000Z");
  });

  it("falls back to the expiry date", () => {
    expect(jobValidThrough({ expiresAt: "2026-12-31T00:00:00.000Z" })).toBe(
      "2026-12-31T00:00:00.000Z",
    );
  });

  it("is undefined for an open-ended role, so no expiry is invented", () => {
    expect(jobValidThrough({})).toBeUndefined();
    expect(jobValidThrough({ applicationDeadline: null, expiresAt: null })).toBeUndefined();
  });
});

describe("careersListingHref", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const load = async (path?: string): Promise<typeof import("./jobs-utils")> => {
    vi.resetModules();
    if (path === undefined) vi.stubEnv("NEXT_PUBLIC_CAREERS_LISTING_PATH", undefined as unknown as string);
    else vi.stubEnv("NEXT_PUBLIC_CAREERS_LISTING_PATH", path);
    return import("./jobs-utils");
  };

  it("defaults to /careers", async () => {
    const m = await load();
    expect(m.careersListingHref()).toBe("/careers");
    expect(m.careersListingHref("department=eng")).toBe("/careers?department=eng");
  });

  it("uses / when the env points at the root", async () => {
    const m = await load("/");
    expect(m.careersListingHref()).toBe("/");
    expect(m.careersListingHref("department=eng")).toBe("/?department=eng");
  });
});
