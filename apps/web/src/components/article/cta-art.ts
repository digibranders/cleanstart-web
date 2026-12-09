/**
 * Artwork for the inline CTA cards that is computed, not drawn by hand. All of
 * it is seeded, so the server and the browser produce the same markup.
 */

export const CTA_VARIANTS = [
  "soft",
  "solid",
  "grain",
  "bits",
  "report",
  "pull",
  "compact",
  "layers",
  "scan",
  "blueprint",
  "guilloche",
  "graph",
  "ticket",
] as const;

export type CtaVariant = (typeof CTA_VARIANTS)[number];

/**
 * The style to draw. The CMS and the site deploy separately, so a style this
 * build does not know, or one whose looked-up data is missing, is drawn as the
 * Soft card: the heading and button still work.
 */
export function ctaVariant(value: unknown, has: { resource: boolean; images: boolean }): CtaVariant {
  const variant = CTA_VARIANTS.find((v) => v === value) ?? "soft";
  if (variant === "report" && !has.resource) return "soft";
  if (variant === "pull" && !has.images) return "soft";
  return variant;
}

const HEX = "0123456789abcdef";

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Nine rows of three image digests for the Grain strip's drifting wall. */
export function digestRows(): string[][] {
  const rnd = seeded(20261209);
  return Array.from({ length: 9 }, () =>
    Array.from(
      { length: 3 },
      () => `sha256:${Array.from({ length: 64 }, () => HEX[Math.floor(rnd() * 16)]).join("")}`,
    ),
  );
}

interface Point {
  x: number;
  y: number;
}

export interface CtaGraph {
  edges: Array<[Point, Point]>;
  nodes: Array<Point & { onChain: boolean }>;
  chain: string;
}

/** A dependency graph in a 480 by 124 box, with one highlighted chain running left to right. */
export function dependencyGraph(): CtaGraph {
  const rnd = seeded(20261209);
  const round = (n: number): number => Math.round(n * 10) / 10;
  const points: Point[] = [];
  while (points.length < 34) {
    const p = { x: round(14 + rnd() * 452), y: round(10 + rnd() * 104) };
    if (points.every((m) => Math.hypot(m.x - p.x, m.y - p.y) > 26)) points.push(p);
  }
  const edges: Array<[Point, Point]> = points.flatMap((p) =>
    points
      .filter((m) => m !== p)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
      .slice(0, 2)
      .map((m): [Point, Point] => [p, m]),
  );
  const chain: Point[] = [];
  let cur: Point | undefined = points.reduce((a, b) => (a.x < b.x ? a : b));
  while (cur) {
    chain.push(cur);
    const here: Point = cur;
    const reach = (m: Point): number => Math.hypot(m.x - here.x, (m.y - here.y) * 1.6);
    cur = points.filter((m) => m.x > here.x + 30).sort((a, b) => reach(a) - reach(b))[0];
  }
  return {
    edges,
    nodes: points.map((p) => ({ ...p, onChain: chain.includes(p) })),
    chain: chain.map((p) => `${p.x},${p.y}`).join(" "),
  };
}
