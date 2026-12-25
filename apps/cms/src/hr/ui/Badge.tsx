import type { ReactElement, ReactNode } from 'react';

import { cn } from '../lib/cn';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const TONE: Record<BadgeTone, string> = {
  neutral: 'bg-neutral-soft text-fg-muted',
  accent: 'bg-accent-soft text-accent-fg',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

export function Badge({ tone = 'neutral', children }: { readonly tone?: BadgeTone; readonly children: ReactNode }): ReactElement {
  return <span className={cn('inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2.5 text-small font-medium', TONE[tone])}>{children}</span>;
}
