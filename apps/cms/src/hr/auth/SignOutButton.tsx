'use client';

import { useState } from 'react';
import type { ReactElement } from 'react';

import { Button } from '../ui';

export const signOut = async (signInHref: string): Promise<void> => {
  // Leave either way: if the request fails the cookie may remain, and the sign-in page then sends them back in.
  await fetch('/api/users/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined);
  window.location.assign(signInHref);
};

export function SignOutButton({ signInHref }: { readonly signInHref: string }): ReactElement {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="secondary"
      size="lg"
      loading={busy}
      onClick={() => {
        setBusy(true);
        void signOut(signInHref);
      }}
    >
      Sign out
    </Button>
  );
}
