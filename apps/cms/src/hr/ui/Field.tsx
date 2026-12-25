import { WarningCircle } from '@phosphor-icons/react/dist/ssr';
import type { ReactElement, ReactNode } from 'react';

export function Field({
  id,
  label,
  description,
  error,
  optional = false,
  hideLabel = false,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly error?: string | undefined;
  readonly optional?: boolean;
  readonly hideLabel?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  // The label id lets controls that are not labelable (a radio group) use aria-labelledby.
  return (
    <div className="flex flex-col gap-1.5">
      <label id={`${id}-label`} htmlFor={id} className={hideLabel ? 'sr-only' : 'flex items-baseline gap-2 text-body-strong text-fg'}>
        {label}
        {optional ? <span className="text-small text-fg-subtle">Optional</span> : null}
      </label>
      {description ? (
        <p id={`${id}-description`} className="text-small text-fg-muted">
          {description}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-small text-danger">
          <WarningCircle size={14} aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const describedBy = (
  id: string,
  opts: { readonly description?: string | undefined; readonly error?: string | undefined },
): string | undefined =>
  [opts.description ? `${id}-description` : null, opts.error ? `${id}-error` : null].filter(Boolean).join(' ') ||
  undefined;
