'use client';

import { WarningOctagon } from '@phosphor-icons/react';
import { useEffect } from 'react';
import type { ReactElement } from 'react';

import { StatusScreen } from '@/hr/shell/StatusScreen';
import { Button } from '@/hr/ui';

export default function HrError({ error, reset }: { readonly error: Error & { digest?: string }; readonly reset: () => void }): ReactElement {
  useEffect(() => {
    // The digest in the console lets a support request quote it; Sentry's global handler captures the throw itself.
    console.error('[hr] render error', error);
  }, [error]);
  return (
    <div className="grid h-full place-items-center">
      <StatusScreen
        icon={<WarningOctagon size={26} aria-hidden="true" />}
        title="Something went wrong"
        action={
          <Button variant="secondary" size="lg" onClick={reset}>
            Try again
          </Button>
        }
      >
        This page could not be loaded. Nothing you changed was lost. If it keeps happening, tell the web team
        {error.digest ? ` and quote ${error.digest}` : ''}.
      </StatusScreen>
    </div>
  );
}
