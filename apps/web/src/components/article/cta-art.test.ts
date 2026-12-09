import { describe, expect, it } from "vitest";

import { ctaVariant, dependencyGraph, digestRows } from "./cta-art";

const ALL = { resource: true, images: true };

describe("ctaVariant", () => {
  it("draws a style this build does not know as the Soft card", () => {
    expect(ctaVariant("hologram", ALL)).toBe("soft");
    expect(ctaVariant(null, ALL)).toBe("soft");
    expect(ctaVariant(undefined, ALL)).toBe("soft");
  });

  it("keeps the known styles", () => {
    expect(ctaVariant("solid", ALL)).toBe("solid");
    expect(ctaVariant("ticket", ALL)).toBe("ticket");
  });

  it("falls back to Soft when a report has no resource or a pull has no image", () => {
    expect(ctaVariant("report", { resource: false, images: true })).toBe("soft");
    expect(ctaVariant("pull", { resource: true, images: false })).toBe("soft");
    expect(ctaVariant("report", ALL)).toBe("report");
  });
});

describe("seeded artwork", () => {
  it("is the same on every call, so server and browser markup agree", () => {
    expect(digestRows()).toEqual(digestRows());
    expect(dependencyGraph()).toEqual(dependencyGraph());
  });

  it("has nine rows of three sha256 digests", () => {
    const rows = digestRows();
    expect(rows).toHaveLength(9);
    expect(rows.flat().every((d) => /^sha256:[0-9a-f]{64}$/.test(d))).toBe(true);
  });

  it("draws a chain that runs across the graph", () => {
    const graph = dependencyGraph();
    expect(graph.nodes).toHaveLength(34);
    expect(graph.nodes.filter((n) => n.onChain).length).toBeGreaterThan(4);
  });
});
