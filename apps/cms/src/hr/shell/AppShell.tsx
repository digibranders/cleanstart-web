import { ArrowsOutLineHorizontal } from '@phosphor-icons/react/dist/ssr';
import type { ReactElement, ReactNode } from 'react';

import { KeepSignedIn } from './KeepSignedIn';
import { StatusScreen } from './StatusScreen';
import { TopBar } from './TopBar';
import type { ShellUser } from './UserMenu';

/** The app frame: a green bar across the top and the page below it at full width. Below 1024px the portal asks for a wider window instead. */
export function AppShell({
  applicationsHref,
  jobsHref,
  signInHref,
  user,
  children,
}: {
  readonly applicationsHref: string;
  readonly jobsHref: string;
  readonly signInHref: string;
  readonly user: ShellUser;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <>
      <KeepSignedIn />
      <div className="hidden h-dvh flex-col bg-canvas lg:flex">
        <a
          href="#hr-main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-(--z-header) focus:rounded-sm focus:bg-surface focus:px-3 focus:py-1.5 focus:text-body-strong focus:shadow-popover"
        >
          Skip to content
        </a>
        <TopBar applicationsHref={applicationsHref} jobsHref={jobsHref} signInHref={signInHref} user={user} />
        <main id="hr-main" tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
          {children}
        </main>
      </div>
      <div className="grid min-h-dvh place-items-center bg-canvas lg:hidden">
        <StatusScreen icon={<ArrowsOutLineHorizontal size={26} aria-hidden="true" />} title="The hiring portal needs a wider window">
          Make this window at least 1024 pixels wide, or open the portal on a laptop or desktop.
        </StatusScreen>
      </div>
    </>
  );
}
