import { VIDEOS_PAGE_PUBLIC } from "@/lib/videos-launch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  draftMode: async () => ({ isEnabled: false }),
}));

const fetchMock = vi.fn();

const ok = (docs: unknown[]): Response =>
  ({ ok: true, status: 200, json: async () => ({ docs }) }) as Response;
const failed = (status: number): Response =>
  ({ ok: false, status, json: async () => ({}) }) as Response;

const collectionOf = (url: string): string => new URL(url).pathname.replace("/api/", "");

const load = async () => {
  vi.resetModules();
  return (await import("./sitemap")).default;
};

beforeEach(() => {
  globalThis.fetch = fetchMock as never;
  process.env.ALLOW_INDEXING = "1";
  process.env.NEXT_PUBLIC_CMS_URL = "https://cms.test";
});

afterEach(() => {
  fetchMock.mockReset();
  process.env.ALLOW_INDEXING = "";
});

describe("sitemap", () => {
  it("lists static routes and indexable CMS documents, and drops noindex ones", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      collectionOf(url) === "blogs"
        ? ok([
            { slug: "kept", publishedAt: "2025-02-20T00:00:00.000Z" },
            { slug: "hidden", seo: { indexable: "noindex" } },
          ])
        : ok([]),
    );
    const urls = (await (await load())()).map((e) => e.url);
    expect(urls).toContain("https://www.cleanstart.com/pricing");
    expect(urls).toContain("https://www.cleanstart.com/blogs/kept");
    expect(urls).not.toContain("https://www.cleanstart.com/blogs/hidden");
  });

  it("drops a published doc whose path has a CMS redirect", async () => {
    fetchMock.mockImplementation(async (url: string) => {
      const collection = collectionOf(url);
      if (collection === "redirects") return ok([{ from: "/knowledge-hub/retired" }]);
      if (collection === "knowledgeBase")
        return ok([
          { slug: "retired", publishedAt: "2025-02-20T00:00:00.000Z" },
          { slug: "live", publishedAt: "2025-02-20T00:00:00.000Z" },
        ]);
      return ok([]);
    });
    const urls = (await (await load())()).map((e) => e.url);
    expect(urls).toContain("https://www.cleanstart.com/knowledge-hub/live");
    expect(urls).not.toContain("https://www.cleanstart.com/knowledge-hub/retired");
  });

  it("lists /videos and every video page only once the page is public, without reading the videos collection", async () => {
    fetchMock.mockImplementation(async () => ok([]));
    const urls = (await (await load())()).map((e) => e.url);
    expect(urls.includes("https://www.cleanstart.com/videos")).toBe(VIDEOS_PAGE_PUBLIC);
    const videoPages = urls.filter((u) => u.includes("/videos/"));
    expect(videoPages.length > 0).toBe(VIDEOS_PAGE_PUBLIC);
    expect(urls.filter((u) => u.endsWith("/videos/")).length).toBe(0);
    expect(fetchMock.mock.calls.map(([url]) => collectionOf(url as string))).not.toContain("videos");
  });

  it("never reports the row-level updatedAt as lastmod", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      collectionOf(url) === "blogs"
        ? ok([
            {
              slug: "bulk-touched",
              publishedAt: "2025-02-20T00:00:00.000Z",
              updatedAt: "2026-08-12T12:05:04.446Z",
            },
            {
              slug: "really-edited",
              publishedAt: "2025-02-20T00:00:00.000Z",
              updatedAt: "2026-08-12T12:05:04.446Z",
              contentUpdatedAt: "2026-03-01T09:00:00.000Z",
            },
          ])
        : ok([]),
    );
    const entries = await (await load())();
    const lastmod = (slug: string): string | undefined => {
      const value = entries.find((e) => e.url.endsWith(`/blogs/${slug}`))?.lastModified;
      return value ? new Date(value).toISOString() : undefined;
    };
    expect(lastmod("bulk-touched")).toBe("2025-02-20T00:00:00.000Z");
    expect(lastmod("really-edited")).toBe("2026-03-01T09:00:00.000Z");
  });

  it("fails loudly when a CMS read errors, so crawlers keep their last good copy", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      collectionOf(url) === "guides" ? failed(502) : ok([]),
    );
    await expect((await load())()).rejects.toThrow(/502/);
  });

  it("fails when the CMS is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("connect ECONNREFUSED"));
    await expect((await load())()).rejects.toThrow(/ECONNREFUSED/);
  });

  it("is empty where indexing is not allowed", async () => {
    process.env.ALLOW_INDEXING = "";
    expect(await (await load())()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
