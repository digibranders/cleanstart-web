import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LexicalRoot } from "@/lib/blog";

const getResourceRows = vi.fn();
const getPublicPullNames = vi.fn();
vi.mock("./blog-cta/resolve", () => ({
  getResourceRows: () => getResourceRows(),
  getPublicPullNames: () => getPublicPullNames(),
  toResourceCta: (row: { title: string }) => ({
    typeLabel: "Report",
    summary: `${row.title} summary`,
    coverUrl: "/cover.webp",
    coverIsPoster: false,
    href: "/resources/secret",
  }),
}));

import { applyCtas, hasDataCta, resolveLexicalCtas } from "./lexical-cta";

const cta = (fields: Record<string, unknown>): unknown => ({
  type: "block",
  fields: { blockType: "inlineCta", heading: "h", buttonLabel: "b", buttonUrl: "/x", ...fields },
});
const doc = (...children: unknown[]): LexicalRoot => ({ root: { children } }) as unknown as LexicalRoot;
const fieldsOf = (out: LexicalRoot, i = 0): Record<string, unknown> =>
  (out.root.children[i] as unknown as { fields: Record<string, unknown> }).fields;

const RES = { typeLabel: "Report", summary: "s", coverUrl: "/c.webp" };

beforeEach(() => {
  getResourceRows.mockReset();
  getPublicPullNames.mockReset();
});

describe("hasDataCta", () => {
  it("is true only for report and pull cards", () => {
    expect(hasDataCta(doc(cta({ variant: "soft" }), cta({ variant: "scan" })))).toBe(false);
    expect(hasDataCta(doc(cta({ variant: "report", resource: 3 })))).toBe(true);
    expect(hasDataCta(doc({ type: "list", children: [cta({ variant: "pull" })] }))).toBe(true);
  });
});

describe("applyCtas", () => {
  it("writes the resource onto a report card and drops the populated document", () => {
    const populated = { id: 3, asset: { url: "/gated.pdf" } };
    const out = applyCtas(doc(cta({ variant: "report", resource: populated })), new Map([["3", RES]]), new Set());
    expect(fieldsOf(out)._resource).toEqual(RES);
    expect(JSON.stringify(out)).not.toContain("gated.pdf");
  });

  it("drops a resource pick left on a card of another style", () => {
    const body = doc(cta({ variant: "grain", resource: { id: 3, asset: { url: "/gated.pdf" } } }));
    expect(hasDataCta(body)).toBe(true);
    const out = applyCtas(body, new Map([["3", RES]]), new Set());
    expect(JSON.stringify(out)).not.toContain("gated.pdf");
    expect(fieldsOf(out)._resource).toBeUndefined();
  });

  it("leaves a report card without data when its resource is gone", () => {
    const out = applyCtas(doc(cta({ variant: "report", resource: 9 })), new Map(), new Set());
    expect(fieldsOf(out)._resource).toBeUndefined();
    expect(fieldsOf(out).resource).toBeUndefined();
  });

  it("keeps only well-formed, publicly pullable image names", () => {
    const card = cta({ variant: "pull", images: ["nginx", "private-thing", "bad name;", 7] });
    expect(fieldsOf(applyCtas(doc(card), new Map(), new Set(["nginx"]))).images).toEqual(["nginx"]);
  });

  it("keeps every well-formed name when Docker Hub could not be read", () => {
    const card = cta({ variant: "pull", images: ["nginx", "redis", "bad name;"] });
    expect(fieldsOf(applyCtas(doc(card), new Map(), new Set())).images).toEqual(["nginx", "redis"]);
  });

  it("does not change the input", () => {
    const input = doc(cta({ variant: "report", resource: 3 }));
    applyCtas(input, new Map([["3", RES]]), new Set());
    expect(fieldsOf(input)._resource).toBeUndefined();
  });
});

describe("resolveLexicalCtas", () => {
  it("makes no lookup for a body without a report or pull card", async () => {
    const body = doc(cta({ variant: "grain" }));
    expect(await resolveLexicalCtas(body)).toBe(body);
    expect(await resolveLexicalCtas(null)).toBeNull();
    expect(getResourceRows).not.toHaveBeenCalled();
  });

  it("passes only the card fields of the resource to the page", async () => {
    getResourceRows.mockResolvedValue([{ id: 3, title: "Trust" }]);
    getPublicPullNames.mockResolvedValue(new Set());
    const out = await resolveLexicalCtas(doc(cta({ variant: "report", resource: 3 })));
    expect(fieldsOf(out)._resource).toEqual({
      typeLabel: "Report",
      summary: "Trust summary",
      coverUrl: "/cover.webp",
    });
  });
});
