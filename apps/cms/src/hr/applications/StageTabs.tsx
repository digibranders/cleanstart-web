'use client';

import { DropdownMenu } from '@cleanstart/ui';
import { CaretDown } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { APPLICATION_STAGES, STAGE_LABELS } from '../../payload/lib/careers/stages';
import { cn } from '../lib/cn';
import { Button } from '../ui';

import type { StageCounts } from './moves';
import type { StageFilter } from './url-state';

export function StageTabs({
  compact,
  counts,
  value,
  onChange,
}: {
  /** Beside an open candidate there is no room for eight tabs, so they become a menu. */
  readonly compact: boolean;
  /** Null until the first load, when a count would be a guess. */
  readonly counts: StageCounts | null;
  readonly value: StageFilter;
  readonly onChange: (stage: StageFilter) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const all = counts ? Object.values(counts).reduce((sum, count) => sum + count, 0) : null;
  const tabs: { id: StageFilter; label: string; count: number | null }[] = [
    ...APPLICATION_STAGES.map((stage) => ({ id: stage, label: STAGE_LABELS[stage], count: counts?.[stage] ?? null })),
    { id: 'all', label: 'All', count: all },
  ];
  const withCount = (tab: (typeof tabs)[number]): string => (tab.count === null ? tab.label : `${tab.label} (${tab.count.toLocaleString('en-US')})`);
  const current = tabs.find((tab) => tab.id === value);

  if (compact) {
    return (
      <div className="flex h-12 items-center">
        <Button ref={trigger} variant="ghost" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((shown) => !shown)}>
          <span className="sr-only">Stage: </span>
          {current ? withCount(current) : null}
          <CaretDown size={13} aria-hidden="true" />
        </Button>
        <DropdownMenu
          open={open}
          onClose={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
          anchorRef={trigger}
          placement="bottom-start"
          ariaLabel="Stage"
          items={tabs.map((tab) => ({
            kind: 'item' as const,
            id: tab.id,
            label: withCount(tab),
            onSelect: () => {
              setOpen(false);
              onChange(tab.id);
            },
          }))}
        />
      </div>
    );
  }

  return (
    <fieldset className="flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]">
      <legend className="sr-only">Stage</legend>
      {tabs.map((tab) => {
        const on = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative flex h-12 shrink-0 items-center gap-1.5 px-2.5 text-body-strong transition-[color] duration-(--duration-fast) focus-visible:-outline-offset-2',
              "after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:rounded-full after:content-['']",
              on ? 'text-accent-fg after:bg-accent' : 'text-fg-muted hover:text-fg hover:after:bg-line-strong',
            )}
          >
            {tab.label}
            {tab.count === null ? null : (
              <span className={cn('text-small tabular-nums', on ? 'text-accent-fg' : 'text-fg-subtle')}>{tab.count.toLocaleString('en-US')}</span>
            )}
          </button>
        );
      })}
    </fieldset>
  );
}
