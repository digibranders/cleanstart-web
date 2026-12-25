import type { ReactElement, ReactNode } from 'react';

import { BrandMark } from '../shell/BrandMark';

/** The frame of the signed-out screens: the portal's green bar, then the form on one white panel. */
export function AuthFrame({
  title,
  description,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-14 shrink-0 items-center bg-bar px-6">
        <BrandMark onBar />
      </header>
      <main className="flex flex-1 flex-col items-center px-4 pb-16 pt-[12vh]">
        <div className="w-full max-w-[420px] rounded-lg border border-line-subtle bg-surface p-8 shadow-sheet">
          <h1 className="text-display text-fg">{title}</h1>
          <p className="mt-1 text-body text-fg-muted">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-5 text-small text-fg-muted">Need access? Ask a CleanStart CMS admin.</p>
      </main>
    </div>
  );
}
