import type { ReactElement } from 'react';

import { buttonClass } from '../ui';

/** For a session that ended mid-work. It opens a new tab, so nothing typed on this page is lost. */
export function SignInLink({ href }: { readonly href: string }): ReactElement {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={buttonClass('secondary', 'sm')}>
      Sign in <span className="sr-only">(opens a new tab)</span>
    </a>
  );
}
