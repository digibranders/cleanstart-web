import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

import { cn } from '../lib/cn';

export const controlClass = (invalid: boolean, extra?: string): string =>
  cn(
    'w-full rounded-sm border bg-surface text-body text-fg placeholder:text-fg-subtle',
    'transition-[border-color] duration-(--duration-fast)',
    'focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus focus-visible:border-transparent',
    'read-only:text-fg-muted disabled:cursor-not-allowed disabled:opacity-50',
    invalid ? 'border-danger' : 'border-line-control hover:border-fg-subtle',
    extra,
  );

export type TextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'size'> & {
  readonly size?: 'md' | 'lg';
  readonly invalid?: boolean;
  readonly describedBy?: string | undefined;
  readonly prefix?: ReactNode;
  readonly suffix?: ReactNode;
};

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { size = 'md', invalid = false, describedBy, prefix, suffix, className, type = 'text', ...rest },
  ref,
) {
  return (
    <div className="relative flex w-full items-center">
      {prefix ? <span className="pointer-events-none absolute left-3 text-fg-subtle">{prefix}</span> : null}
      <input
        ref={ref}
        type={type}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={controlClass(invalid, cn(size === 'lg' ? 'h-11 px-3.5' : 'h-9 px-3', prefix ? 'pl-9' : undefined, suffix ? 'pr-10' : undefined, className))}
        {...rest}
      />
      {suffix ? <span className="absolute right-1.5 text-fg-subtle">{suffix}</span> : null}
    </div>
  );
});
