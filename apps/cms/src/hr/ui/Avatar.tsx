import type { ReactElement } from 'react';

import { cn } from '../lib/cn';

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const TINTS = [
  'bg-(--avatar-1) text-(--avatar-1-text)',
  'bg-(--avatar-2) text-(--avatar-2-text)',
  'bg-(--avatar-3) text-(--avatar-3-text)',
  'bg-(--avatar-4) text-(--avatar-4-text)',
  'bg-(--avatar-5) text-(--avatar-5-text)',
] as const;

const SIZE = { sm: 'size-7 text-[11px]', md: 'size-8 text-[12px]', lg: 'size-12 text-heading' } as const;

/** Initials beside a printed name, so it is hidden from screen readers. The id picks the tint: one person keeps one colour. An empty name gives a grey disc. */
export function Avatar({ name, id, size = 'md' }: { readonly name: string; readonly id: number; readonly size?: keyof typeof SIZE }): ReactElement {
  return (
    <span aria-hidden="true" className={cn('inline-grid shrink-0 place-items-center rounded-full font-semibold ring-2 ring-surface', name ? TINTS[id % TINTS.length] : TINTS[4], SIZE[size])}>
      {initials(name)}
    </span>
  );
}
