import { Spinner } from '@cleanstart/ui';
import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly icon?: ReactNode;
  readonly loading?: boolean;
  readonly children: ReactNode;
};

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line-strong bg-surface text-fg shadow-raised hover:bg-hover',
  ghost: 'text-fg-muted hover:bg-active hover:text-fg',
};

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 gap-1.5 px-2.5 text-small',
  md: 'h-8 gap-1.5 px-3 text-body-strong',
  lg: 'h-9 gap-2 px-3.5 text-body-strong',
  // Sign-in screens.
  xl: 'h-11 gap-2 px-4 text-body-strong',
};

export const buttonClass = (variant: ButtonVariant, size: ButtonSize, extra?: string): string =>
  cn(
    'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-sm',
    'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
    'disabled:pointer-events-none disabled:opacity-50',
    'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    VARIANT[variant],
    SIZE[size],
    extra,
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading = false, className, children, type = 'button', onClick, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      // aria-disabled, not disabled: a button that is working keeps the keyboard focus.
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, cn('relative', className))}
      onClick={(event) => {
        if (loading) event.preventDefault();
        else onClick?.(event);
      }}
      {...rest}
    >
      {/* The label stays in place while loading so the width never jumps. */}
      <span className={cn('inline-flex min-w-0 items-center gap-[inherit]', loading && 'opacity-0')}>
        {icon}
        {children}
      </span>
      {loading ? (
        <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
          <Spinner size="sm" />
        </span>
      ) : null}
    </button>
  );
});
