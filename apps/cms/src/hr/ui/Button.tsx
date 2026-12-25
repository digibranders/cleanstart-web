import { Spinner } from '@cleanstart/ui';
import { forwardRef, useId } from 'react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';

import { cn } from '../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly icon?: ReactNode;
  readonly loading?: boolean;
  /** The action exists but cannot run right now. Renders aria-disabled plus this reason as visible text. */
  readonly unavailableReason?: string | undefined;
  readonly children: ReactNode;
};

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line-strong bg-surface text-fg shadow-raised hover:bg-hover',
  ghost: 'text-fg-muted hover:bg-active hover:text-fg',
  danger: 'border border-line-strong bg-surface text-danger shadow-raised hover:border-danger hover:bg-danger-soft',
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
    // aria-disabled keeps focus and hover, so keyboard users reach the reason.
    'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    VARIANT[variant],
    SIZE[size],
    extra,
  );

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading = false, unavailableReason, disabled, className, children, type = 'button', onClick, ...rest },
  ref,
) {
  const reasonId = useId();
  const blocked = loading || Boolean(unavailableReason);
  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    if (blocked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  const button = (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-disabled={blocked || undefined}
      aria-busy={loading || undefined}
      aria-describedby={unavailableReason ? reasonId : undefined}
      className={buttonClass(variant, size, cn('relative', className))}
      onClick={handleClick}
      {...rest}
    >
      {/* The label stays in place while loading so the width never jumps. */}
      <span className={cn('inline-flex items-center gap-[inherit]', loading && 'opacity-0')}>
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
  if (!unavailableReason) return button;
  return (
    <span className="inline-flex items-center gap-2">
      {button}
      <span id={reasonId} className="text-small text-fg-subtle">
        {unavailableReason}
      </span>
    </span>
  );
});
