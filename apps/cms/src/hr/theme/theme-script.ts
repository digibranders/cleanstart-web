export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'hr-theme';

/** The portal opens in light until someone picks a theme. */
export const parsePreference = (value: string | null): ThemePreference =>
  value === 'dark' || value === 'system' ? value : 'light';

export const resolveTheme = (preference: ThemePreference, systemPrefersLight: boolean): ResolvedTheme => {
  if (preference === 'system') return systemPrefersLight ? 'light' : 'dark';
  return preference;
};

// Runs in <head> before first paint so the page never flashes the wrong theme.
// It mirrors parsePreference and resolveTheme; theme-script.test.ts checks that they agree.
export const THEME_BOOTSTRAP = `(function(){try{var v=localStorage.getItem('${THEME_STORAGE_KEY}');var p=v==='dark'||v==='system'?v:'light';var l=window.matchMedia('(prefers-color-scheme: light)').matches;document.documentElement.dataset.theme=p==='system'?(l?'light':'dark'):p;}catch(e){}})();`;
