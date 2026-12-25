'use client';

import { ConfirmDialog, DropdownMenu, Spinner, useToast } from '@cleanstart/ui';
import { ArrowsDownUp, CaretDown, Check, DownloadSimple, MagnifyingGlass, WarningCircle, X } from '@phosphor-icons/react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { KeyboardEvent, ReactElement } from 'react';

import { SCREENING_PAGE_SIZE } from '../../payload/lib/careers/screening/limits';
import type { ScreeningRow } from '../../payload/lib/careers/screening/shape';
import type { RoleCount } from '../../payload/lib/careers/screening/store';
import { type ApplicationStage, STAGE_LABELS } from '../../payload/lib/careers/stages';
import { cn } from '../lib/cn';
import { Banner, Button, EmptyState, IconButton, TextInput } from '../ui';

import { ApplicationsTable, TablePlaceholder } from './ApplicationsTable';
import { CandidatePanel } from './CandidatePanel';
import { RolePicker } from './RolePicker';
import { SelectionBar } from './SelectionBar';
import { SignInLink } from './SignInLink';
import { StageTabs } from './StageTabs';
import { type ApiFailure, FAILURE_TEXT, type Previous, downloadCsv, failureOf, fetchList, fetchRoles, moveTo, moveView } from './api';
import { DECISIONS } from './decisions';
import { fullName } from './format';
import { type ListData, applyMove, groupByStage, neighbourOf } from './moves';
import { EMPTY_SELECTION, headerState, selectedOnPage, selectionReducer } from './selection';
import { type AppliedRange, type UrlState, parseUrlState, toSearch } from './url-state';

const APPLIED_LABELS: Record<AppliedRange, string> = { any: 'Any time', today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days' };
const APPLIED_ORDER: readonly AppliedRange[] = ['any', 'today', '7d', '30d'];
const UNDO_MS = 10_000;
const SEARCH_DELAY_MS = 250;

const number = (n: number): string => n.toLocaleString('en-US');
const applications = (n: number): string => `${number(n)} ${n === 1 ? 'application' : 'applications'}`;

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** The address bar holds the view, so reload, Back and a shared link all work. */
const useUrlState = (): [UrlState, (patch: Partial<UrlState>, how?: 'push' | 'replace') => void] => {
  const params = useSearchParams();
  const url = useMemo(() => parseUrlState(new URLSearchParams(params)), [params]);
  const setUrl = useCallback((patch: Partial<UrlState>, how: 'push' | 'replace' = 'push'): void => {
    const current = parseUrlState(new URLSearchParams(window.location.search));
    const next = `${window.location.pathname}${toSearch({ ...current, ...patch })}`;
    if (how === 'push') window.history.pushState(null, '', next);
    else window.history.replaceState(null, '', next);
  }, []);
  return [url, setUrl];
};

export function ApplicationsScreen({ signInHref }: { readonly signInHref: string }): ReactElement {
  const [url, setUrl] = useUrlState();
  const { role, stage, applied, order, pg, open } = url;
  const toast = useToast();

  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [list, setList] = useState<ListData | null>(null);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  /** The view the list was loaded for, and the view last answered (loaded or failed). */
  const [listView, setListView] = useState<string | null>(null);
  const [loadedView, setLoadedView] = useState<string | null>(null);
  const [roles, setRoles] = useState<{ roles: RoleCount[]; activeNew: number } | null>(null);
  const [reload, setReload] = useState(0);
  const [selection, select] = useReducer(selectionReducer, EMPTY_SELECTION);
  const [confirming, setConfirming] = useState<ApplicationStage | null>(null);
  const [moving, setMoving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [appliedOpen, setAppliedOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const listRequest = useRef<AbortController | null>(null);
  const movesInFlight = useRef(0);
  const drafts = useRef(new Map<number, string>());
  const appliedButton = useRef<HTMLButtonElement>(null);
  const searchBox = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const view = JSON.stringify([role, stage, applied, order, pg, q]);
  const changing = loadedView !== view;
  const refresh = useCallback((): void => setReload((n) => n + 1), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reload only asks for the same view again
  useEffect(() => {
    // A move in progress refreshes when it finishes; an answer from before it would bring the row back.
    if (movesInFlight.current > 0 && loadedView === view) return;
    const request = new AbortController();
    listRequest.current = request;
    fetchList({ role, stage, applied, q }, order, pg, request.signal)
      .then((found) => {
        if (request.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(found.total / SCREENING_PAGE_SIZE));
        if (pg > lastPage) {
          setUrl({ pg: lastPage }, 'replace');
          return;
        }
        setList(found);
        setListView(view);
        setFailure(null);
        setLoadedView(view);
        setNow(new Date());
      })
      .catch((error: unknown) => {
        if (request.signal.aborted) return;
        setFailure(failureOf(error));
        setLoadedView(view);
      });
    return () => request.abort();
  }, [view, reload]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the New counts change whenever the list reloads
  useEffect(() => {
    const request = new AbortController();
    fetchRoles(request.signal)
      .then(setRoles)
      // The list shows the failure; the picker keeps the counts it had.
      .catch(() => undefined);
    return () => request.abort();
  }, [reload]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = typed.trim();
      if (next === q) return;
      setQ(next);
      select({ type: 'clear' });
      setUrl({ pg: 1, open: null }, 'replace');
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [typed, q, setUrl]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new view starts at its first row
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [loadedView]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      event.preventDefault();
      searchBox.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const wasOpen = useRef(open);
  useEffect(() => {
    const before = wasOpen.current;
    wasOpen.current = open;
    if (before === open) return;
    if (open === null) {
      const target = document.querySelector<HTMLElement>(`[data-open-row="${before}"]`) ?? document.querySelector<HTMLElement>('[data-open-row]') ?? searchBox.current;
      target?.focus();
      return;
    }
    document.querySelector(`[data-open-row="${open}"]`)?.scrollIntoView({ block: 'nearest' });
    if (before === null || document.activeElement === document.body) document.getElementById('candidate-name')?.focus();
  }, [open]);

  const changeView = (patch: Partial<UrlState>): void => {
    select({ type: 'clear' });
    setUrl({ pg: 1, open: null, ...patch });
  };

  const openCandidate = (id: number): void => setUrl({ open: id }, open === null ? 'push' : 'replace');

  const undo = async (previous: readonly Previous[]): Promise<void> => {
    try {
      for (const group of groupByStage(previous)) await moveTo(group.ids, group.stage);
      toast.dismiss('stage');
      toast.push({ id: 'stage', message: previous.length === 1 ? 'Put back.' : `${applications(previous.length)} put back.` });
    } catch (error) {
      toast.push({ id: 'stage-error', tone: 'error', duration: 0, message: `Undo did not finish. ${FAILURE_TEXT[failureOf(error)]}` });
    }
    refresh();
  };

  const move = async (ids: readonly number[], to: ApplicationStage, who: string | null): Promise<void> => {
    listRequest.current?.abort();
    movesInFlight.current += 1;
    if (list) {
      if (open !== null && ids.includes(open) && stage !== 'all' && stage !== to) setUrl({ open: neighbourOf(list.rows, open, ids) }, 'replace');
      setList((current) => current && applyMove(current, ids, to, stage));
    }
    select({ type: 'drop', ids });
    try {
      const previous = await moveTo(ids, to);
      toast.dismiss('stage');
      if (previous.length > 0) {
        toast.push({
          id: 'stage',
          duration: UNDO_MS,
          message: `${who && previous.length === 1 ? who : applications(previous.length)} moved to ${STAGE_LABELS[to]}.`,
          action: { label: 'Undo', onClick: () => void undo(previous) },
        });
      }
    } catch (error) {
      toast.push({ id: 'stage-error', tone: 'error', duration: 0, message: `${who ?? applications(ids.length)} not moved to ${STAGE_LABELS[to]}. ${FAILURE_TEXT[failureOf(error)]}` });
    }
    movesInFlight.current -= 1;
    if (movesInFlight.current === 0) refresh();
  };

  const moveEverything = async (to: ApplicationStage): Promise<void> => {
    setMoving(true);
    try {
      const moved = await moveView({ role, stage, applied, q }, to);
      toast.push({ id: 'stage', message: `${applications(moved)} moved to ${STAGE_LABELS[to]}.` });
      select({ type: 'clear' });
      setUrl({ pg: 1, open: null }, 'replace');
    } catch (error) {
      toast.push({ id: 'stage-error', tone: 'error', duration: 0, message: `The move did not finish. ${FAILURE_TEXT[failureOf(error)]}` });
    }
    setMoving(false);
    setConfirming(null);
    refresh();
  };

  const exportCsv = async (): Promise<void> => {
    setExporting(true);
    try {
      const cutAt = await downloadCsv({ role, stage, applied });
      toast.push({
        id: 'export',
        duration: cutAt === null ? 6_000 : 0,
        message: cutAt === null ? 'CSV downloaded. It holds personal details, so keep it safe.' : `The CSV stops at ${number(cutAt)} rows. Choose one role to get the rest.`,
      });
    } catch (error) {
      toast.push({ id: 'export', tone: 'error', duration: 0, message: `The CSV was not made. ${FAILURE_TEXT[failureOf(error)]}` });
    }
    setExporting(false);
  };

  const onNotesSaved = useCallback((id: number, text: string): void => {
    drafts.current.delete(id);
    setList((current) => current && { ...current, rows: current.rows.map((row) => (row.id === id ? { ...row, hasNotes: text !== '' } : row)) });
  }, []);
  const onNotesUnsaved = useCallback(
    (id: number, text: string): void => {
      drafts.current.set(id, text);
      toast.push({
        id: 'notes-error',
        tone: 'error',
        duration: 0,
        message: 'Your last notes were not saved.',
        action: { label: 'Open them', onClick: () => setUrl({ open: id }, 'replace') },
      });
    },
    [setUrl, toast],
  );

  const rows = list?.rows ?? [];
  const pageIds = rows.map((row) => row.id);
  const openAt = open === null ? -1 : pageIds.indexOf(open);
  const previousId = openAt > 0 ? (pageIds[openAt - 1] ?? null) : null;
  const nextId = openAt >= 0 ? (pageIds[openAt + 1] ?? null) : null;

  const onKeyDown = (event: KeyboardEvent): void => {
    if (open === null || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    // React events bubble out of menus drawn elsewhere on the page; those keys belong to the menu.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (event.key === 'Escape') {
      setUrl({ open: null });
      return;
    }
    if (isTyping(event.target)) return;
    const key = event.key.toLowerCase();
    const go = key === 'arrowdown' || key === 'j' ? nextId : key === 'arrowup' || key === 'k' ? previousId : undefined;
    if (go !== undefined) {
      event.preventDefault();
      if (go !== null) openCandidate(go);
      return;
    }
    const decision = DECISIONS.find((one) => one.key.toLowerCase() === key);
    const person = rows[openAt];
    if (decision && person && person.stage !== decision.stage && !event.repeat) {
      event.preventDefault();
      void move([person.id], decision.stage, fullName(person));
    }
  };

  const total = list?.total ?? 0;
  const from = total === 0 ? 0 : (pg - 1) * SCREENING_PAGE_SIZE + 1;
  const to = Math.min(total, pg * SCREENING_PAGE_SIZE);
  const compact = open !== null;
  const broken = failure !== null && !changing && listView !== view;
  const layout = { compact, showRole: role === null, showStage: stage === 'all' };
  const { shown, hidden } = selectedOnPage(pageIds, selection.ids);
  const selecting = selection.ids.size > 0;
  const elsewhere = list && stage !== 'all' ? Object.values(list.stageCounts).reduce((sum, count) => sum + count, 0) - total : 0;
  const alreadyThere = (confirming && list?.stageCounts[confirming]) || 0;
  const roleTitle = role === null ? null : (roles?.roles.find((one) => one.id === role)?.title ?? null);

  const empty = (): ReactElement => {
    const showAll =
      elsewhere > 0 ? (
        <Button size="lg" onClick={() => changeView({ stage: 'all' })}>
          Show all stages ({number(elsewhere)})
        </Button>
      ) : null;
    if (q) {
      return (
        <EmptyState
          icon={<MagnifyingGlass size={22} aria-hidden="true" />}
          title={`No match for "${q}"${stage === 'all' ? '' : ` in ${STAGE_LABELS[stage]}`}`}
          description={elsewhere > 0 ? `${number(elsewhere)} found in other stages.` : 'Search looks at names, email addresses and phone numbers.'}
          action={showAll ?? <Button size="lg" onClick={() => setTyped('')}>Clear search</Button>}
        />
      );
    }
    if (applied !== 'any') {
      return (
        <EmptyState
          icon={<Check size={22} aria-hidden="true" />}
          title="Nothing here for these dates"
          description={`No ${stage === 'all' ? '' : `${STAGE_LABELS[stage].toLowerCase()} `}applications from ${applied === 'today' ? 'today' : `the ${APPLIED_LABELS[applied].toLowerCase()}`}.`}
          action={
            <Button size="lg" onClick={() => changeView({ applied: 'any' })}>
              Show any time
            </Button>
          }
        />
      );
    }
    if (stage === 'new') {
      return (
        <EmptyState
          icon={<Check size={22} aria-hidden="true" />}
          title="No new applications"
          description={elsewhere > 0 ? 'Every application here has had a decision.' : 'Applications appear here as people apply on the careers site.'}
          action={showAll}
        />
      );
    }
    return (
      <EmptyState
        icon={<Check size={22} aria-hidden="true" />}
        title={stage === 'all' ? 'No applications yet' : `Nobody in ${STAGE_LABELS[stage]}`}
        description={stage === 'all' ? 'Applications appear here as people apply on the careers site.' : 'Move someone here from their row or their application.'}
        action={showAll}
      />
    );
  };

  const problem = (): ReactElement => (
    <EmptyState
      icon={<WarningCircle size={22} aria-hidden="true" />}
      title="Applications could not be loaded"
      description={FAILURE_TEXT[failure ?? 'server']}
      action={
        failure === 'access' ? (
          <SignInLink href={signInHref} size="lg" />
        ) : (
          <Button
            size="lg"
            onClick={() => {
              setFailure(null);
              setLoadedView(null);
              refresh();
            }}
          >
            Try again
          </Button>
        )
      }
    />
  );

  return (
    // The handler only adds shortcuts; every one of them also has a button.
    <div onKeyDown={onKeyDown} className="flex min-h-0 flex-1 flex-col gap-3 px-6 pb-5 pt-4">
      <header className="flex items-center gap-3">
        <h1 className="mr-1 text-display text-fg">Applications</h1>
        <RolePicker roles={roles?.roles ?? null} activeNew={roles?.activeNew ?? 0} value={role} onChange={(next) => changeView({ role: next })} />
        <search className="ml-auto w-[280px]">
          <TextInput
            ref={searchBox}
            type="text"
            inputMode="search"
            aria-label="Search by name, email or phone"
            placeholder="Name, email or phone"
            autoComplete="off"
            maxLength={100}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            prefix={<MagnifyingGlass size={16} aria-hidden="true" />}
            suffix={typed ? <IconButton size="sm" label="Clear search" icon={<X size={14} aria-hidden="true" />} onClick={() => { setTyped(''); searchBox.current?.focus(); }} /> : null}
          />
        </search>
        <Button size="lg" loading={exporting} icon={<DownloadSimple size={16} aria-hidden="true" />} onClick={() => void exportCsv()} title={q ? 'Exports this role, stage and date range. Your search is not applied.' : undefined}>
          Export CSV
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 gap-4">
        <section
          aria-label="Applications"
          className={cn('flex min-w-0 flex-col overflow-hidden rounded-lg border border-line-subtle bg-surface shadow-sheet', compact ? 'w-[380px] shrink-0 xl:w-[420px]' : 'flex-1')}
        >
          <div className={cn('flex shrink-0 gap-2 border-b border-line-subtle', compact ? 'flex-col px-2.5' : 'items-center px-2.5 pr-3')}>
            {selecting ? (
              <SelectionBar
                compact={compact}
                stage={stage === 'all' ? null : stage}
                selected={selection.ids.size}
                hidden={hidden}
                allInView={selection.allInView}
                total={total}
                canSelectAll={!selection.allInView && stage !== 'all' && headerState(pageIds, selection.ids) === 'all' && total > shown}
                onSelectAll={() => select({ type: 'all-in-view', ids: pageIds })}
                onMove={(next) => (selection.allInView ? setConfirming(next) : void move([...selection.ids], next, null))}
                onClear={() => select({ type: 'clear' })}
              />
            ) : (
              <>
                <StageTabs compact={compact} counts={list?.stageCounts ?? null} value={stage} onChange={(next) => changeView({ stage: next })} />
                {compact ? null : (
                  <div className="ml-auto flex shrink-0 items-center">
                    {changing && list ? <Spinner size="sm" label="Updating" /> : null}
                    <Button ref={appliedButton} variant="ghost" aria-haspopup="menu" aria-expanded={appliedOpen} onClick={() => setAppliedOpen((shownNow) => !shownNow)}>
                      Applied: {APPLIED_LABELS[applied]}
                      <CaretDown size={13} aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" icon={<ArrowsDownUp size={15} aria-hidden="true" />} onClick={() => changeView({ order: order === 'newest' ? 'oldest' : 'newest' })}>
                      {order === 'newest' ? 'Newest first' : 'Oldest first'}
                    </Button>
                    <DropdownMenu
                      open={appliedOpen}
                      onClose={() => {
                        setAppliedOpen(false);
                        appliedButton.current?.focus();
                      }}
                      anchorRef={appliedButton}
                      placement="bottom-end"
                      ariaLabel="Applied"
                      items={APPLIED_ORDER.map((range) => ({
                        kind: 'item' as const,
                        id: range,
                        label: range === applied ? `${APPLIED_LABELS[range]} (current)` : APPLIED_LABELS[range],
                        onSelect: () => {
                          setAppliedOpen(false);
                          changeView({ applied: range });
                        },
                      }))}
                    />
                  </div>
                )}
              </>
            )}
          </div>

          <div ref={scroller} aria-busy={changing} className={cn('relative min-h-0 flex-1 overflow-y-auto transition-opacity duration-(--duration-base)', changing && list && 'pointer-events-none opacity-60')}>
            {failure && !changing && listView === view ? (
              <div className="p-3">
                <Banner tone="warning" action={<Button size="sm" onClick={refresh}>Try again</Button>}>
                  This list may be out of date. {FAILURE_TEXT[failure]}
                </Banner>
              </div>
            ) : null}
            {broken ? (
              problem()
            ) : !list ? (
              <TablePlaceholder layout={layout} />
            ) : rows.length === 0 && !changing ? (
              empty()
            ) : (
              <ApplicationsTable
                rows={rows}
                layout={layout}
                selected={selection.ids}
                openId={open}
                now={now}
                onOpen={openCandidate}
                onToggle={(id) => select({ type: 'toggle', id })}
                onTogglePage={(checked) => select({ type: 'page', ids: pageIds, checked })}
                onMove={(row: ScreeningRow, next) => void move([row.id], next, fullName(row))}
              />
            )}
          </div>

          {list && total > 0 && !broken ? (
            <footer className="flex h-12 shrink-0 items-center gap-2 border-t border-line-subtle px-5">
              <p className="mr-auto text-small text-fg-muted tabular-nums">
                {number(from)} to {number(to)} of {number(total)}
              </p>
              <Button disabled={pg <= 1} onClick={() => setUrl({ pg: pg - 1, open: null })}>
                Previous
              </Button>
              <Button disabled={to >= total} onClick={() => setUrl({ pg: pg + 1, open: null })}>
                Next
              </Button>
            </footer>
          ) : null}
        </section>

        {open === null ? null : (
          <CandidatePanel
            id={open}
            row={rows[openAt] ?? null}
            now={now}
            refreshKey={reload}
            draft={drafts.current.get(open)}
            previousId={previousId}
            nextId={nextId}
            signInHref={signInHref}
            onOpen={openCandidate}
            onClose={() => setUrl({ open: null })}
            onMove={(person, next) => void move([person.id], next, fullName(person))}
            onNotesSaved={onNotesSaved}
            onNotesUnsaved={onNotesUnsaved}
          />
        )}
      </div>

      <ConfirmDialog
        open={confirming !== null}
        onClose={() => {
          if (!moving) setConfirming(null);
        }}
        onConfirm={() => {
          if (confirming) void moveEverything(confirming);
        }}
        busy={moving}
        title={confirming ? `Move ${applications(total)} to ${STAGE_LABELS[confirming]}?` : ''}
        description={
          confirming && stage !== 'all'
            ? `This moves every application in ${STAGE_LABELS[stage]}${roleTitle ? ` for ${roleTitle}` : ' for all active roles'}${applied === 'any' ? '' : ` from ${applied === 'today' ? 'today' : `the ${APPLIED_LABELS[applied].toLowerCase()}`}`}${q ? ` that matches "${q}"` : ''}. ${alreadyThere > 0 ? `They join the ${number(alreadyThere)} already in ${STAGE_LABELS[confirming]}, and there` : 'There'} is no one-click undo at this size.`
            : ''
        }
        confirmLabel={confirming ? `Move to ${STAGE_LABELS[confirming]}` : ''}
        cancelLabel="Cancel"
      />
    </div>
  );
}
