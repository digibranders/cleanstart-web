'use client';

import { Tooltip } from '@cleanstart/ui';
import { ArrowUpRight, FileText, NotePencil } from '@phosphor-icons/react';
import type { MouseEvent, ReactElement } from 'react';

import type { ScreeningRow } from '../../payload/lib/careers/screening/shape';
import type { ApplicationStage } from '../../payload/lib/careers/stages';
import { cn } from '../lib/cn';
import { Avatar, Checkbox, IconButton, Skeleton } from '../ui';

import { StageBadge } from './StageBadge';
import { UnverifiedBadge } from './UnverifiedBadge';
import { fileHref } from './api';
import { DECISIONS } from './decisions';
import { exactTime, fileKind, fullName, relativeTime } from '../../payload/lib/careers/format';
import { headerState } from './selection';

export type TableLayout = {
  /** Beside the open candidate panel only the columns that identify someone stay. */
  readonly compact: boolean;
  readonly showRole: boolean;
  readonly showStage: boolean;
};

const TH = 'sticky top-0 z-(--z-sticky) h-9 border-b border-line-subtle bg-raised px-3 text-left text-small font-semibold text-fg-muted';
/** Columns that give way below 1280px; both are in the candidate panel. */
const WIDE = 'hidden xl:table-cell';
const TD = 'h-14 border-b border-line-subtle px-3';
const LINK = 'flex w-fit items-center gap-1 rounded-xs text-body text-accent-fg hover:underline';

const Missing = ({ children }: { readonly children: string }): ReactElement => <span className="text-fg-subtle">{children}</span>;

function Head({ layout, selection }: { readonly layout: TableLayout; readonly selection?: ReactElement }): ReactElement {
  const { compact, showRole, showStage } = layout;
  return (
    <thead>
      <tr>
        <th scope="col" className={cn(TH, 'w-12 pl-5')}>
          {selection ?? <span className="sr-only">Select</span>}
        </th>
        <th scope="col" className={TH}>
          Candidate
        </th>
        {showRole && !compact ? (
          <th scope="col" className={cn(TH, 'w-[19%]')}>
            Role
          </th>
        ) : null}
        {compact ? null : (
          <th scope="col" className={cn(TH, WIDE, 'w-[11%]')}>
            Based in
          </th>
        )}
        <th scope="col" className={cn(TH, compact ? 'w-[112px] pr-4 text-right' : 'w-[110px]')}>
          Applied
        </th>
        {compact ? null : (
          <>
            <th scope="col" className={cn(TH, 'w-[88px]')}>
              Resume
            </th>
            <th scope="col" className={cn(TH, WIDE, 'w-[96px]')}>
              LinkedIn
            </th>
            {showStage ? (
              <th scope="col" className={cn(TH, 'w-[112px]')}>
                Stage
              </th>
            ) : null}
            <th scope="col" className={cn(TH, 'w-[140px] pr-5')}>
              Decision
            </th>
          </>
        )}
      </tr>
    </thead>
  );
}

function ResumeLink({ row, name }: { readonly row: ScreeningRow; readonly name: string }): ReactElement {
  if (!row.resume) return <Missing>No file</Missing>;
  const kind = fileKind(row.resume.mimeType);
  return (
    <a
      href={fileHref(row.resume.id)}
      target="_blank"
      rel="noreferrer"
      title={row.resume.filename}
      aria-label={kind === 'PDF' ? `Open the resume of ${name}, PDF, in a new tab` : `Download the resume of ${name}, ${kind}`}
      className={LINK}
    >
      <FileText size={16} aria-hidden="true" />
      {kind}
    </a>
  );
}

export function ApplicationsTable({
  rows,
  layout,
  selected,
  openId,
  now,
  onOpen,
  onToggle,
  onTogglePage,
  onMove,
}: {
  readonly rows: readonly ScreeningRow[];
  readonly layout: TableLayout;
  readonly selected: ReadonlySet<number>;
  readonly openId: number | null;
  readonly now: Date;
  readonly onOpen: (id: number) => void;
  readonly onToggle: (id: number) => void;
  readonly onTogglePage: (checked: boolean) => void;
  readonly onMove: (row: ScreeningRow, stage: ApplicationStage) => void;
}): ReactElement {
  const { compact, showRole, showStage } = layout;
  const header = headerState(
    rows.map((row) => row.id),
    selected,
  );
  // The row opens the candidate, but a click on a control inside it belongs to that control.
  const openFromRow = (event: MouseEvent<HTMLTableRowElement>, id: number): void => {
    if ((event.target as HTMLElement).closest('a, button, input, label')) return;
    onOpen(id);
  };

  return (
    <table className="w-full table-fixed border-separate border-spacing-0 text-body">
      <Head
        layout={layout}
        selection={
          <Checkbox
            id="hr-select-page"
            label="Select every application on this page"
            hideLabel
            checked={header === 'all'}
            indeterminate={header === 'some'}
            onChange={() => onTogglePage(header !== 'all')}
          />
        }
      />
      <tbody>
        {rows.map((row) => {
          const name = fullName(row);
          const isOpen = row.id === openId;
          const isSelected = selected.has(row.id);
          const second = compact && showRole ? row.roleTitle : (row.email ?? (row.removed ? 'Removed after 365 days' : 'No email'));
          return (
            // biome-ignore lint/a11y/useKeyWithClickEvents: a larger mouse target for the name button, which keyboards use
            <tr
              key={row.id}
              aria-current={isOpen || undefined}
              onClick={(event) => openFromRow(event, row.id)}
              className={cn('cursor-pointer', isOpen || isSelected ? 'bg-accent-soft/50 [&>td]:border-surface' : 'hover:bg-hover')}
            >
              <td className={cn(TD, 'pl-5')}>
                <Checkbox label={`Select ${name}`} hideLabel checked={isSelected} onChange={() => onToggle(row.id)} />
              </td>
              <td className={TD}>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={row.removed ? '' : name} id={row.id} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-open-row={row.id}
                        title={name}
                        onClick={() => onOpen(row.id)}
                        className="truncate rounded-xs text-left text-body-strong text-fg hover:underline"
                      >
                        {name}
                      </button>
                      {row.unverified && !row.removed ? <UnverifiedBadge /> : null}
                      {row.hasNotes ? (
                        <Tooltip content="Has notes">
                          <span className="shrink-0 text-fg-subtle">
                            <NotePencil size={15} aria-hidden="true" />
                            <span className="sr-only">Has notes</span>
                          </span>
                        </Tooltip>
                      ) : null}
                    </div>
                    <p className="truncate text-small text-fg-muted" title={second}>
                      {row.otherApplications > 0 && !compact ? <span className="font-semibold text-fg">Applied {row.otherApplications + 1} times, </span> : null}
                      {second}
                    </p>
                  </div>
                </div>
              </td>
              {showRole && !compact ? (
                <td className={TD}>
                  <p className="line-clamp-2 leading-[18px]" title={row.roleTitle}>
                    {row.roleTitle}
                  </p>
                </td>
              ) : null}
              {compact ? null : (
                <td className={cn(TD, WIDE)}>
                  {row.location ? (
                    <p className="truncate" title={row.location}>
                      {row.location}
                    </p>
                  ) : (
                    <Missing>Not given</Missing>
                  )}
                </td>
              )}
              <td className={cn(TD, 'whitespace-nowrap text-fg-muted', compact && 'pr-4 text-right text-small')}>
                <time dateTime={row.appliedAt} title={exactTime(row.appliedAt)}>
                  {relativeTime(row.appliedAt, now)}
                </time>
              </td>
              {compact ? null : (
                <>
                  <td className={TD}>
                    <ResumeLink row={row} name={name} />
                  </td>
                  <td className={cn(TD, WIDE)}>
                    {row.linkedinUrl ? (
                      <a href={row.linkedinUrl} target="_blank" rel="noreferrer" aria-label={`Open the LinkedIn profile of ${name} in a new tab`} className={LINK}>
                        Profile
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    ) : (
                      <Missing>Not given</Missing>
                    )}
                  </td>
                  {showStage ? (
                    <td className={TD}>
                      <StageBadge stage={row.stage} />
                    </td>
                  ) : null}
                  <td className={cn(TD, 'pr-5')}>
                    <div className="-ml-2 flex items-center gap-0.5">
                      {DECISIONS.map((decision) =>
                        decision.stage === row.stage ? (
                          <span key={decision.stage} className="size-9" />
                        ) : (
                          <IconButton
                            key={decision.stage}
                            label={`${decision.label} ${name}`}
                            tooltip={decision.label}
                            icon={<decision.icon size={18} aria-hidden="true" />}
                            onClick={() => onMove(row, decision.stage)}
                          />
                        ),
                      )}
                    </div>
                  </td>
                </>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const PLACEHOLDER_ROWS = ['w-40', 'w-32', 'w-44', 'w-36', 'w-48', 'w-32', 'w-40', 'w-36', 'w-44'];

/** The real header over grey bars in the shape of the rows, so nothing jumps when they arrive. */
export function TablePlaceholder({ layout }: { readonly layout: TableLayout }): ReactElement {
  const { compact, showRole, showStage } = layout;
  // One entry per column after the candidate, in the order of Head.
  const cells = compact ? [''] : [...(showRole ? [''] : []), WIDE, '', '', WIDE, ...(showStage ? [''] : []), ''];
  return (
    <table className="w-full table-fixed border-separate border-spacing-0" aria-busy="true">
      <caption className="sr-only">Loading applications</caption>
      <Head layout={layout} />
      <tbody>
        {PLACEHOLDER_ROWS.map((width, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list that never changes
          <tr key={index}>
            <td className={cn(TD, 'pl-5')}>
              <Skeleton className="size-[18px]" />
            </td>
            <td className={TD}>
              <div className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="flex flex-col gap-1.5">
                  <Skeleton className={cn('h-3', width)} />
                  <Skeleton className="h-2.5 w-28" />
                </div>
              </div>
            </td>
            {cells.map((extra, cell) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list that never changes
              <td key={cell} className={cn(TD, extra)}>
                <Skeleton className="h-3 w-3/5" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
