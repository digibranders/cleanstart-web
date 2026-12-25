import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const css = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');

const themeBlock = (theme: 'dark' | 'light'): Record<string, string> => {
  const match = css.match(new RegExp(`\\n:root\\[data-theme='${theme}'\\]\\s*\\{([^}]*)\\}`));
  if (!match?.[1]) throw new Error(`No ${theme} block in tokens.css`);
  const entries = [...match[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(
    (m): [string, string] => [m[1] ?? '', (m[2] ?? '').trim()],
  );
  return Object.fromEntries(entries);
};

const hexToRgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};

const luminance = (hex: string): number => {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const SURFACES = ['bg-canvas', 'bg-surface', 'bg-raised', 'bg-overlay'] as const;
const TEXT_AA = ['text-primary', 'text-secondary', 'text-tertiary', 'accent-text', 'success', 'warning', 'danger'] as const;
const NON_TEXT_3 = ['border-control', 'focus-ring'] as const;
const FILLS = [
  ['on-primary', 'primary'],
  ['on-accent', 'accent'],
  ['on-danger', 'danger'],
  ['on-danger', 'danger-hover'],
  ['bar-text', 'bar'],
  ['bar-text-muted', 'bar'],
  ['bar-text', 'bar-active'],
  ['tip-text', 'tip'],
  ['tip-action', 'tip'],
  ['avatar-1-text', 'avatar-1'],
  ['avatar-2-text', 'avatar-2'],
  ['avatar-3-text', 'avatar-3'],
  ['avatar-4-text', 'avatar-4'],
  ['avatar-5-text', 'avatar-5'],
  ['accent-text', 'accent-soft'],
  ['success', 'success-soft'],
  ['warning', 'warning-soft'],
  ['danger', 'danger-soft'],
  ['text-secondary', 'neutral-soft'],
] as const;

describe.each(['dark', 'light'] as const)('%s theme contrast', (theme) => {
  const t = themeBlock(theme);
  const get = (name: string): string => {
    const value = t[name];
    if (!value) throw new Error(`Missing --${name} in the ${theme} block`);
    return value;
  };

  for (const surface of SURFACES) {
    for (const text of TEXT_AA) {
      it(`${text} on ${surface} is at least 4.5:1`, () => {
        expect(contrast(get(text), get(surface))).toBeGreaterThanOrEqual(4.5);
      });
    }
    for (const token of NON_TEXT_3) {
      it(`${token} on ${surface} is at least 3:1`, () => {
        expect(contrast(get(token), get(surface))).toBeGreaterThanOrEqual(3);
      });
    }
  }

  for (const [text, fill] of FILLS) {
    it(`${text} on ${fill} is at least 4.5:1`, () => {
      expect(contrast(get(text), get(fill))).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('motion tokens', () => {
  it('turns every duration off under reduced motion', () => {
    const names = (block: string): string[] => [...block.matchAll(/--(duration-[\w-]+):/g)].map((m) => m[1] ?? '');
    const [normal = '', reduced = ''] = css.split('@media (prefers-reduced-motion: reduce)');
    expect(names(normal).length).toBeGreaterThan(0);
    expect(names(reduced).sort()).toEqual(names(normal).sort());
    expect(reduced).not.toMatch(/--duration-[\w-]+:\s*[1-9]/);
  });
});
