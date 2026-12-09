import type { Field } from 'payload';
import { describe, expect, it } from 'vitest';

import { InlineCtaBlock } from './InlineCtaBlock';

const field = (name: string): Field => {
  const found = InlineCtaBlock.fields.find((f) => 'name' in f && f.name === name);
  if (!found) throw new Error(`no field ${name}`);
  return found;
};

type Validate = (value: unknown, ctx: { siblingData: unknown }) => true | string;
type Condition = (data: unknown, siblingData: unknown) => boolean;

const validate = (name: string): Validate => (field(name) as unknown as { validate: Validate }).validate;
const condition = (name: string): Condition =>
  (field(name) as unknown as { admin: { condition: Condition } }).admin.condition;

describe('InlineCtaBlock', () => {
  it('keeps the two original styles, with Soft as the default, so existing cards are unchanged', () => {
    const variant = field('variant') as unknown as { defaultValue: string; options: Array<{ value: string }> };
    expect(variant.defaultValue).toBe('soft');
    expect(variant.options.map((o) => o.value).slice(0, 2)).toEqual(['soft', 'solid']);
  });

  it('offers the eleven new styles', () => {
    const variant = field('variant') as unknown as { options: Array<{ value: string }> };
    expect(variant.options.map((o) => o.value).slice(2)).toEqual([
      'grain', 'bits', 'report', 'pull', 'compact', 'layers', 'scan', 'blueprint', 'guilloche', 'graph', 'ticket',
    ]);
  });

  it('shows each extra field only for the style that reads it', () => {
    expect(condition('colourway')({}, { variant: 'grain' })).toBe(true);
    expect(condition('colourway')({}, { variant: 'bits' })).toBe(true);
    expect(condition('colourway')({}, { variant: 'soft' })).toBe(false);
    expect(condition('kicker')({}, { variant: 'ticket' })).toBe(true);
    expect(condition('resource')({}, { variant: 'report' })).toBe(true);
    expect(condition('images')({}, { variant: 'pull' })).toBe(true);
    expect(condition('images')({}, { variant: 'report' })).toBe(false);
  });

  it('requires a published resource for Report shelf only', () => {
    expect(field('resource')).toMatchObject({
      relationTo: 'resources',
      maxDepth: 0,
      filterOptions: { _status: { equals: 'published' } },
    });
    expect(validate('resource')(null, { siblingData: { variant: 'report' } })).toEqual(expect.any(String));
    expect(validate('resource')(12, { siblingData: { variant: 'report' } })).toBe(true);
    expect(validate('resource')(null, { siblingData: { variant: 'soft' } })).toBe(true);
  });

  it('requires one to four well-formed image names for Pull command only', () => {
    expect(field('images')).toMatchObject({ hasMany: true, maxRows: 4 });
    const pull = { siblingData: { variant: 'pull' } };
    expect(validate('images')([], pull)).toEqual(expect.any(String));
    expect(validate('images')(['nginx', 'cert-manager-controller'], pull)).toBe(true);
    expect(validate('images')(['nginx; rm -rf /'], pull)).toEqual(expect.any(String));
    expect(validate('images')(['Nginx'], pull)).toEqual(expect.any(String));
    expect(validate('images')(['a', 'b', 'c', 'd', 'e'], pull)).toEqual(expect.any(String));
    expect(validate('images')(undefined, { siblingData: { variant: 'soft' } })).toBe(true);
  });
});
