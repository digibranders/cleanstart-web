import type { ReactElement } from 'react';

import { cn } from '../lib/cn';

export function Skeleton({ className }: { readonly className: string }): ReactElement {
  return <div aria-hidden="true" className={cn('animate-pulse motion-reduce:animate-none rounded-sm bg-active [animation-duration:1.6s]', className)} />;
}
