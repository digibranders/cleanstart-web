import type { Block } from 'payload';

/** Catalog image slug as the images portal writes it, e.g. `nginx` or `cert-manager-controller`. */
const IMAGE_NAME = /^[a-z0-9][a-z0-9.-]*$/;

const variantOf = (siblingData: unknown): unknown =>
  (siblingData as { variant?: unknown } | null | undefined)?.variant;

const showFor =
  (...variants: string[]) =>
  (_data: unknown, siblingData: unknown): boolean =>
    variants.includes(String(variantOf(siblingData)));

/**
 * Inline call-to-action card embedded in a body rich-text field.
 *
 * Webflow stored these as `<div class="artcileCtaBox"><h3>prompt <a>label</a></h3></div>`;
 * the import flattened them to a plain heading + link. This block restores
 * them as a structured, editor-controlled card. Registered inline via
 * `BlocksFeature` in `editor-config.ts` and rendered on the web by the
 * `inlineCta` branch of `renderLexical.tsx`.
 *
 * Every style draws from heading + button. Three styles read one more field:
 * Report shelf a resource (its cover, type and summary are looked up by the
 * web at render time, never populated into the body), Pull command a list of catalog images, Ticket a label.
 * The web falls back to the Soft card for a style it does not know, so a new
 * option here is safe to ship before the web does.
 */
export const InlineCtaBlock: Block = {
  slug: 'inlineCta',
  labels: { singular: 'CTA card', plural: 'CTA cards' },
  fields: [
    {
      name: 'heading',
      type: 'text',
      required: true,
      admin: {
        description: 'The prompt line, e.g. "Need to see how this looks in practice?"',
      },
    },
    {
      name: 'buttonLabel',
      type: 'text',
      required: true,
      admin: {
        description: 'Button text, e.g. "Book a quick walkthrough".',
      },
    },
    {
      name: 'buttonUrl',
      type: 'text',
      required: true,
      admin: {
        description: 'Destination: an internal path ("/book-a-demo") or full external URL.',
      },
    },
    {
      name: 'variant',
      label: 'Style',
      type: 'select',
      required: true,
      defaultValue: 'soft',
      options: [
        { label: 'Soft (tinted panel)', value: 'soft' },
        { label: 'Solid (bold panel)', value: 'solid' },
        { label: 'Grain strip (drifting image digests)', value: 'grain' },
        { label: 'Bit stream (0 1 > _ character grid)', value: 'bits' },
        { label: 'Report shelf (resource cover)', value: 'report' },
        { label: 'Pull command (docker pull + copy)', value: 'pull' },
        { label: 'Compact bar (one slim row)', value: 'compact' },
        { label: 'Layers (image layer stack)', value: 'layers' },
        { label: 'Scan (sonar pulse over dots)', value: 'scan' },
        { label: 'Blueprint (light, line drawing)', value: 'blueprint' },
        { label: 'Guilloche (engraved rosette)', value: 'guilloche' },
        { label: 'Graph (dependency graph)', value: 'graph' },
        { label: 'Ticket (stub with the button)', value: 'ticket' },
      ],
    },
    {
      name: 'colourway',
      label: 'Colour',
      type: 'select',
      defaultValue: 'blue',
      options: [
        { label: 'Blue', value: 'blue' },
        { label: 'Violet', value: 'violet' },
      ],
      admin: { condition: showFor('grain', 'bits') },
    },
    {
      name: 'kicker',
      label: 'Label',
      type: 'text',
      admin: {
        condition: showFor('ticket'),
        description: 'Optional. A short line above the heading, e.g. "Demo pass".',
      },
    },
    {
      name: 'resource',
      type: 'relationship',
      relationTo: 'resources',
      // Stored and served as an id only. The web looks up the few fields the card
      // shows, so a gated resource's file URL never travels inside an article body.
      maxDepth: 0,
      // Published only: the card shows the cover of a page readers can open.
      filterOptions: { _status: { equals: 'published' } },
      validate: (value: unknown, { siblingData }: { siblingData: unknown }) =>
        variantOf(siblingData) !== 'report' || value ? true : 'Pick the resource this card promotes.',
      admin: {
        condition: showFor('report'),
        description:
          'The card shows this resource\'s cover, type and summary. Heading, button text and link above are still yours to write.',
      },
    },
    {
      name: 'images',
      label: 'Catalog images',
      type: 'text',
      hasMany: true,
      maxRows: 4,
      validate: (value: unknown, { siblingData }: { siblingData: unknown }) => {
        if (variantOf(siblingData) !== 'pull') return true;
        const names = Array.isArray(value) ? value : [];
        if (names.length === 0) return 'Add at least one catalog image, e.g. nginx.';
        if (names.length > 4) return 'Use four images at most.';
        const bad = names.find((n) => typeof n !== 'string' || !IMAGE_NAME.test(n));
        return bad === undefined ? true : `"${String(bad)}" is not a catalog image name. Use the lowercase name, e.g. nginx.`;
      },
      admin: {
        condition: showFor('pull'),
        description:
          'Up to four image names as they appear on images.cleanstart.com, e.g. nginx, python. Readers switch between them and copy the docker pull command. Use images that are public on Docker Hub.',
      },
    },
  ],
};
