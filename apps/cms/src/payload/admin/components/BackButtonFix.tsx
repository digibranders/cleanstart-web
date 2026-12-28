'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

/** The browser moved to `address`, but the entry holds no state, so Next.js keeps showing `shown`. */
export const backWasIgnored = (state: unknown, address: string, shown: string): boolean => !state && address !== shown;

/**
 * Makes the browser's Back button work after a list was opened by its address
 * or reloaded. Payload's list replaces the history entry with empty state
 * before Next.js has patched `replaceState`, and Next.js ignores Back to an
 * entry without state: the address changed while the old page stayed.
 */
export const BackButtonFix = (): null => {
  const shown = useRef('');
  shown.current = usePathname();

  useEffect(() => {
    const onPopState = (event: PopStateEvent): void => {
      if (backWasIgnored(event.state, window.location.pathname, shown.current)) window.location.reload();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return null;
};

export default BackButtonFix;
