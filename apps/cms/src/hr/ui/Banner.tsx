import { CheckCircle, Info, Warning, WarningOctagon } from '@phosphor-icons/react/dist/ssr';
import type { ReactElement, ReactNode } from 'react';

import { cn } from '../lib/cn';

export type BannerTone = 'info' | 'success' | 'warning' | 'danger';

const STYLE: Record<BannerTone, string> = {
  info: 'bg-accent-soft text-fg [&_svg]:text-accent-fg',
  success: 'bg-success-soft text-fg [&_svg]:text-success',
  warning: 'bg-warning-soft text-fg [&_svg]:text-warning',
  danger: 'bg-danger-soft text-fg [&_svg]:text-danger',
};

const ICON: Record<BannerTone, ReactElement> = {
  info: <Info size={20} aria-hidden="true" />,
  success: <CheckCircle size={20} aria-hidden="true" />,
  warning: <Warning size={20} aria-hidden="true" />,
  danger: <WarningOctagon size={20} aria-hidden="true" />,
};

export function Banner({
  tone,
  children,
  action,
}: {
  readonly tone: BannerTone;
  readonly children: ReactNode;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-sm px-3.5 py-3 text-body', STYLE[tone])}
    >
      {ICON[tone]}
      <div className="min-w-0 flex-1">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
