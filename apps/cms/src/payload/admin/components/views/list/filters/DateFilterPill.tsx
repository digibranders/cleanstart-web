'use client';

import { DateTimePicker, Popover } from '@cleanstart/ui';
import type { ReactElement } from 'react';
import { useRef, useState } from 'react';

import { istDay } from './list-filter-where';

const DAY_MS = 24 * 60 * 60_000;
const PRESETS = [
  { label: 'Today', days: 1 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
] as const;

/** The calendar compares days in the browser's own time; a bare `YYYY-MM-DD` would be read as UTC. */
const localMidnight = (day: string): string => `${day}T00:00:00`;

type Props = {
  readonly label: string;
  /** `[from, to]` as `YYYY-MM-DD`, or empty when nothing is picked. */
  readonly days: ReadonlyArray<string>;
  readonly onChange: (next: ReadonlyArray<string>) => void;
};

/** A range of days in the `ListFilterBar` row: ready-made ranges, or a first and last day. */
export const DateFilterPill = ({ label, days, onChange }: Props): ReactElement => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [from = '', to = ''] = days;
  const today = istDay(Date.now());
  const firstOf = (count: number): string => istDay(Date.now() - (count - 1) * DAY_MS);
  const preset = to === '' ? PRESETS.find((one) => firstOf(one.days) === from) : undefined;
  const isActive = from !== '' || to !== '';

  const setDays = (nextFrom: string, nextTo: string): void => onChange(nextFrom || nextTo ? [nextFrom, nextTo] : []);

  return (
    <div className="cs-filter-pill">
      <button
        ref={trigger}
        type="button"
        className={`cs-filter-pill__trigger${isActive ? ' is-active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <span>{preset ? `${label}: ${preset.label.toLowerCase()}` : label}</span>
        {isActive && !preset ? <span className="cs-filter-pill__count">1</span> : null}
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true" className="cs-filter-pill__chevron">
          <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={trigger}
        ariaLabel={`Filter by ${label.toLowerCase()} date`}
        className="cs-filter-pill__popover"
      >
        <div className="cs-date-filter">
          {PRESETS.map((one) => (
            <button
              key={one.label}
              type="button"
              className="cs-date-filter__preset"
              aria-pressed={one === preset}
              onClick={() => {
                setDays(firstOf(one.days), '');
                setOpen(false);
              }}
            >
              {one.label}
            </button>
          ))}
          <span>From</span>
          <DateTimePicker
            ariaLabel={`${label} from`}
            placeholder="Any day"
            value={from || null}
            maxDate={localMidnight(to || today)}
            onChange={(day) => setDays(day ?? '', to)}
          />
          <span>To</span>
          <DateTimePicker
            ariaLabel={`${label} to`}
            placeholder="Today"
            value={to || null}
            {...(from ? { minDate: localMidnight(from) } : {})}
            maxDate={localMidnight(today)}
            onChange={(day) => setDays(from, day ?? '')}
          />
        </div>
        <div className="cs-filter-pill__footer">
          {isActive ? (
            <button type="button" className="cs-filter-pill__clear" onClick={() => onChange([])}>
              Clear
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="cs-filter-pill__done" onClick={() => setOpen(false)}>
            Done
          </button>
        </div>
      </Popover>
    </div>
  );
};
