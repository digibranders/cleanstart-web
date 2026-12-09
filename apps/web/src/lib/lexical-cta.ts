import type { LexicalRoot } from "@/lib/blog";
import { getPublicPullNames, getResourceRows, toResourceCta } from "./blog-cta/resolve";
import { relationId } from "./blog-cta/relevance";
import type { ResourceCta } from "./blog-cta/types";

/** What the Report shelf card draws from its resource. Written onto the block as `fields._resource`. */
export type CtaResourceData = Pick<ResourceCta, "typeLabel" | "summary" | "coverUrl">;

type Node = { type?: string; children?: Node[]; fields?: Record<string, unknown> };

const IMAGE_NAME = /^[a-z0-9][a-z0-9.-]*$/;

const isCta = (node: Node, variant?: string): boolean =>
  node.type === "block" &&
  node.fields?.blockType === "inlineCta" &&
  (variant === undefined || node.fields.variant === variant);

/** True when the body has a CTA card that needs a lookup, or still carries a resource pick to drop. */
export function hasDataCta(content: LexicalRoot): boolean {
  const visit = (node: Node): boolean =>
    isCta(node, "report") ||
    isCta(node, "pull") ||
    (isCta(node) && node.fields?.resource != null) ||
    Boolean(node.children?.some(visit));
  return visit(content.root as unknown as Node);
}

/**
 * A copy of the content with each Report shelf card carrying its resource and
 * each Pull command card carrying only images a reader can really pull. A card
 * whose data is missing keeps its heading and button: the renderer draws it as
 * the Soft card. The `resource` pick is dropped from every card, whatever its
 * style, so a gated file URL on a populated resource never reaches the client.
 */
export function applyCtas(
  content: LexicalRoot,
  resources: ReadonlyMap<string, CtaResourceData>,
  publicPulls: ReadonlySet<string>,
): LexicalRoot {
  const copy = JSON.parse(JSON.stringify(content)) as LexicalRoot;
  const visit = (node: Node): void => {
    const { fields } = node;
    if (fields && isCta(node)) {
      const id = relationId(fields.resource);
      const data = id === null ? undefined : resources.get(id);
      fields.resource = undefined;
      if (data && fields.variant === "report") fields._resource = data;
    }
    if (fields && isCta(node, "pull")) {
      const names = (Array.isArray(fields.images) ? fields.images : []).filter(
        (n): n is string => typeof n === "string" && IMAGE_NAME.test(n),
      );
      // An empty set means Docker Hub could not be read, not that nothing is public.
      fields.images = publicPulls.size === 0 ? names : names.filter((n) => publicPulls.has(n));
    }
    node.children?.forEach(visit);
  };
  visit(copy.root as unknown as Node);
  return copy;
}

/**
 * Fills in the Report shelf and Pull command cards of a rich-text body before
 * it reaches the renderer, which may be a client component and cannot fetch.
 * No lookup at all when the body has neither card.
 */
export async function resolveLexicalCtas<T extends LexicalRoot | null | undefined>(body: T): Promise<T> {
  if (!body?.root?.children?.length || !hasDataCta(body)) return body;
  const [rows, publicPulls] = await Promise.all([getResourceRows(), getPublicPullNames()]);
  const resources = new Map<string, CtaResourceData>(
    rows.map((row) => {
      const { typeLabel, summary, coverUrl } = toResourceCta(row);
      return [String(row.id), { typeLabel, summary, coverUrl }];
    }),
  );
  return applyCtas(body, resources, publicPulls) as T;
}
