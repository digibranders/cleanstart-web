'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import {
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
  parsePreference,
  resolveTheme,
} from './theme-script';

type ThemeContextValue = {
  readonly preference: ThemePreference;
  readonly resolved: ResolvedTheme;
  readonly setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const readStored = (): ThemePreference => {
  try {
    return parsePreference(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light';
  }
};

export function ThemeProvider({ children }: { readonly children: ReactNode }): ReactElement {
  const [preference, setPreferenceState] = useState<ThemePreference>('light');
  const [systemLight, setSystemLight] = useState(false);
  // The bootstrap script already set data-theme; writing before the stored choice is read would flash.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreferenceState(readStored());
    const query = window.matchMedia('(prefers-color-scheme: light)');
    setSystemLight(query.matches);
    setReady(true);
    const onChange = (event: MediaQueryListEvent): void => setSystemLight(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const resolved = resolveTheme(preference, systemLight);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = resolved;
  }, [ready, resolved]);

  const setPreference = useCallback((next: ThemePreference): void => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private mode or blocked storage: the choice lasts for this page only.
    }
  }, []);

  const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): ThemeContextValue => {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
};
