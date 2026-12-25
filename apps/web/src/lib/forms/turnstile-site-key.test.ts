import * as Sentry from "@sentry/nextjs";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { reportBadSiteKey, reportWidgetError } from "./turnstile-site-key";

vi.mock("@sentry/nextjs", () => ({ captureMessage: vi.fn() }));

describe("reportBadSiteKey", () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureMessage).mockClear();
  });

  it("reports a production site that was built without the key, named after the site", () => {
    reportBadSiteKey("", "production", "careers.cleanstart.com");

    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      "Turnstile site key is missing or not a real key on careers.cleanstart.com: every form submission will be refused",
      { level: "fatal", fingerprint: ["turnstile-site-key", "careers.cleanstart.com"] },
    );
  });

  it("reports a placeholder pasted in place of the key (the 2026-12-24 careers fault)", () => {
    reportBadSiteKey("[SENSITIVE]", "production", "careers.cleanstart.com");

    expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
  });

  it("stays quiet for a real key and for Cloudflare's test keys", () => {
    reportBadSiteKey("0x4AAAAAAABkMYinukE8nzYS", "production", "www.cleanstart.com");
    reportBadSiteKey("1x00000000000000000000AA", "production", "www.cleanstart.com");

    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });

  it("stays quiet in local development, where the key is left empty on purpose", () => {
    reportBadSiteKey("", "development", "localhost");

    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});

describe("reportWidgetError", () => {
  beforeEach(() => {
    vi.mocked(Sentry.captureMessage).mockClear();
  });

  it("reports a setup fault such as a host missing from the widget's allowed domains", () => {
    reportWidgetError("110200", "careers.cleanstart.com");

    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      "Turnstile refused to load on careers.cleanstart.com (error 110200): check the site key and its allowed domains",
      { level: "fatal", fingerprint: ["turnstile-widget", "careers.cleanstart.com", "110200"] },
    );
  });

  it("reports a key Cloudflare does not accept or has switched off", () => {
    for (const code of ["110100", "110110", "400020", "400021", "400070"]) {
      reportWidgetError(code, "careers.cleanstart.com");
    }

    expect(Sentry.captureMessage).toHaveBeenCalledTimes(5);
  });

  it("stays quiet for challenge failures, which bots and flaky browsers cause all day", () => {
    reportWidgetError("300030", "www.cleanstart.com");
    reportWidgetError("600010", "www.cleanstart.com");
    reportWidgetError(undefined, "www.cleanstart.com");
    // Timeouts: the visitor's phone was too slow or nobody answered the check.
    reportWidgetError("110600", "careers.cleanstart.com");
    reportWidgetError("110620", "careers.cleanstart.com");

    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});
