import { Tooltip } from '@cleanstart/ui';
import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '../lib/cn';

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  /** The full name for screen readers. */
  readonly label: string;
  /** Shorter words for the tooltip, when the label repeats what is on the row. */
  readonly tooltip?: string;
  readonly icon: ReactNode;
  readonly size?: 'sm' | 'md';
  readonly variant?: 'ghost' | 'secondary';
  readonly shortcut?: string;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tooltip = label, icon, size = 'md', variant = 'ghost', shortcut, className, type = 'button', ...rest },
  ref,
) {
  return (
    <Tooltip content={shortcut ? `${tooltip} (${shortcut})` : tooltip}>
      <button
        ref={ref}
        type={type}
        aria-label={label}
        className={cn(
          'relative inline-grid shrink-0 place-items-center rounded-sm',
          'transition-[background-color,border-color,color] duration-(--duration-fast) ease-(--ease-out)',
          'disabled:pointer-events-none disabled:opacity-50',
          size === 'sm' ? 'size-7' : 'size-9',
          variant === 'secondary'
            ? 'border border-line-strong bg-surface text-fg shadow-raised hover:bg-hover'
            : 'text-fg-muted hover:bg-active hover:text-fg',
          className,
        )}
        {...rest}
      >
        {icon}
      </button>
    </Tooltip>
  );
});
