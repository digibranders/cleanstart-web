import type { ReactElement, ReactNode } from 'react';

export function Field({ id, label, children }: { readonly id: string; readonly label: string; readonly children: ReactNode }): ReactElement {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body-strong text-fg">
        {label}
      </label>
      {children}
    </div>
  );
}
