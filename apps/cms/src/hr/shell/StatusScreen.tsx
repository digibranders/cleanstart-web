import type { ReactElement, ReactNode } from 'react';

/** One message with at most one action: not found, no access, something went wrong, window too narrow. The caller centres it. */
export function StatusScreen({
  icon,
  title,
  children,
  action,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly children: ReactNode;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      <div className="mb-2 grid size-14 place-items-center rounded-full bg-accent-soft text-accent-fg">{icon}</div>
      <h1 className="text-title text-fg">{title}</h1>
      <p className="max-w-md text-body text-fg-muted">{children}</p>
      {action ? <div className="mt-3 flex items-center gap-2">{action}</div> : null}
    </div>
  );
}
