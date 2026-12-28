'use client';

import type { ReactElement } from 'react';

import { showToast } from '../ToastBus';

export const CopyButton = ({ what, value }: { readonly what: string; readonly value: string }): ReactElement => {
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      showToast({ message: `${what} copied.`, type: 'success' });
    } catch {
      showToast({ message: `The browser blocked copying. Select the ${what.toLowerCase()} and copy it by hand.`, type: 'error' });
    }
  };
  return (
    <button type="button" className="cs-application__copy" aria-label={`Copy ${what.toLowerCase()}`} onClick={() => void copy()}>
      Copy
    </button>
  );
};
