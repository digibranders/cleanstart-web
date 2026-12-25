import type { ReactElement } from 'react';

import { type ButtonSize, buttonClass } from '../ui';

/** For a session that ended mid-work: signing in leads back to the view that was open. */
export function SignInLink({ href, size }: { readonly href: string; readonly size: ButtonSize }): ReactElement {
  return (
    <a
      href={href}
      onClick={(event) => {
        event.currentTarget.href = `${href}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      }}
      className={buttonClass('secondary', size)}
    >
      Sign in
    </a>
  );
}
