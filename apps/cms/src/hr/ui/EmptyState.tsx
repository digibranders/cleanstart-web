import type { ReactElement, ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  readonly icon?: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
      {icon ? <div className="mb-1 grid size-12 place-items-center rounded-full bg-accent-soft text-accent-fg">{icon}</div> : null}
      <h2 className="text-heading text-fg">{title}</h2>
      <p className="max-w-sm text-body text-fg-muted">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
