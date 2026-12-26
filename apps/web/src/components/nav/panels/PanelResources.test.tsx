// @vitest-environment happy-dom
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { PanelResources } from "./PanelResources";

const panel = (
  <PanelResources
    item={{ kind: "mega", label: "Resources", tagline: "Read more.", accent: "cyan", groups: [] }}
    latestUpdates={[
      { type: "BLOG", slug: "a-post", title: "A post", publishedAt: "2026-12-22T17:00:00.000Z" },
      {
        type: "WEBINAR",
        slug: "a-webinar",
        title: "A webinar",
        publishedAt: "2026-12-01T00:00:00.000Z",
        startsAt: "2027-01-10T02:00:00.000Z",
      },
    ]}
    spotlight={{
      kind: "event",
      title: "An event",
      slug: "an-event",
      startsAt: "2027-02-10T02:00:00.000Z",
    }}
  />
);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("hydrates a cached page opened the next day in another time zone", async () => {
  vi.stubEnv("TZ", "UTC");
  vi.setSystemTime(new Date("2026-12-26T01:00:00.000Z"));
  const container = document.createElement("div");
  container.innerHTML = renderToString(panel);
  expect(container.textContent).toContain("3d ago");
  expect(container.textContent).toContain("Feb 10");

  vi.stubEnv("TZ", "America/Los_Angeles");
  vi.setSystemTime(new Date("2026-12-26T10:00:00.000Z"));
  const mismatches: unknown[] = [];
  await act(async () => {
    hydrateRoot(container, panel, { onRecoverableError: (error) => mismatches.push(error) });
  });

  expect(mismatches).toEqual([]);
  expect(container.textContent).toContain("Feb 10");
});
