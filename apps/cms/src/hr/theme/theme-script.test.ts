import { describe, expect, it } from 'vitest';

import { THEME_BOOTSTRAP, THEME_STORAGE_KEY, parsePreference, resolveTheme } from './theme-script';

describe('parsePreference', () => {
  it('accepts the three stored values', () => {
    expect(parsePreference('light')).toBe('light');
    expect(parsePreference('dark')).toBe('dark');
    expect(parsePreference('system')).toBe('system');
  });

  it('opens in light until someone chooses otherwise', () => {
    expect(parsePreference(null)).toBe('light');
    expect(parsePreference('blue')).toBe('light');
  });
});

describe('resolveTheme', () => {
  it('follows the system when the preference is system', () => {
    expect(resolveTheme('system', true)).toBe('light');
    expect(resolveTheme('system', false)).toBe('dark');
  });

  it('uses an explicit preference over the system', () => {
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('light', false)).toBe('light');
  });
});

describe('THEME_BOOTSTRAP', () => {
  const run = (stored: string | null, prefersLight: boolean): string | undefined => {
    const root: { dataset: { theme?: string } } = { dataset: {} };
    new Function('localStorage', 'window', 'document', THEME_BOOTSTRAP)(
      { getItem: () => stored },
      { matchMedia: () => ({ matches: prefersLight }) },
      { documentElement: root },
    );
    return root.dataset.theme;
  };

  it.each([null, 'light', 'dark', 'system', 'blue'])('agrees with the React theme for a stored value of %s', (stored) => {
    for (const prefersLight of [true, false]) {
      expect(run(stored, prefersLight)).toBe(resolveTheme(parsePreference(stored), prefersLight));
    }
  });
});

it('uses a namespaced storage key', () => {
  expect(THEME_STORAGE_KEY).toBe('hr-theme');
});
