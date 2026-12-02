'use client';

import { Combobox, type ComboboxOption, ConfirmDialog, Popover, Tooltip } from '@cleanstart/ui';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type EventSummary = {
  id: number | string;
  title: string;
  slug: string;
  status: string;
  total: number;
  latestAt: string | null;
};
type Column = { name: string; label: string };
type Entry = { id: number; createdAt: string; fields: Record<string, unknown> };
type Loaded = { columns: Column[]; entries: Entry[]; total: number; truncated: boolean };
type CabFilter = 'all' | 'yes' | 'no';

const PAGE_SIZE = 25;
const CAB_FIELD = 'cab_required';
const EVENTS_SITE = 'https://events.cleanstart.com';
const SKELETON_ROWS = [0, 1, 2, 3, 4];

const CAB_OPTIONS: ReadonlyArray<{ value: CabFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'yes', label: 'Needs cab' },
  { value: 'no', label: 'No cab' },
];

const cell = (value: unknown): string => {
  if (value === undefined || value === null || value === '') return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

const isYes = (value: unknown): boolean => cell(value).trim().toLowerCase() === 'yes';

const matches = (entry: Entry, query: string): boolean =>
  Object.values(entry.fields).some((value) => cell(value).toLowerCase().includes(query));

const dayOf = (iso: string): string => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const timeOf = (iso: string): string => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

const ago = (iso: string): string => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  if (minutes < 60) return rtf.format(-Math.max(minutes, 0), 'minute');
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), 'hour');
  return rtf.format(-Math.round(minutes / (60 * 24)), 'day');
};

const isRoute = (name: string): boolean => name.includes('pickup') || name.includes('drop');
const isPhone = (name: string): boolean => name.includes('phone');

const renderValue = (column: Column, value: unknown, index: number): ReactElement | string => {
  const text = cell(value);
  if (!text) return <span className="cs-event-regs__dash">-</span>;
  if (column.name === CAB_FIELD) {
    return (
      <span className={isYes(value) ? 'cs-event-regs__pill cs-event-regs__pill--yes' : 'cs-event-regs__pill'}>
        {isYes(value) ? 'Yes' : 'No'}
      </span>
    );
  }
  if (isPhone(column.name)) {
    return (
      <a className="cs-event-regs__phone" href={`tel:${text}`}>
        {text}
      </a>
    );
  }
  if (isRoute(column.name)) {
    return (
      <Tooltip content={text} placement="bottom-start">
        <span className="cs-event-regs__route">{text}</span>
      </Tooltip>
    );
  }
  return index === 0 ? <strong className="cs-event-regs__primary">{text}</strong> : text;
};

const eventSub = (event: EventSummary): string =>
  `/${event.slug} · ${event.total} registered${event.status === 'published' ? '' : ' · draft'}`;

function EventPicker({
  events,
  selected,
  onPick,
}: {
  events: EventSummary[];
  selected: EventSummary;
  onPick: (id: string) => void;
}): ReactElement {
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const options = useMemo<ReadonlyArray<ComboboxOption<string>>>(() => {
    const q = query.trim().toLowerCase();
    return events
      .filter((event) => !q || `${event.title} ${event.slug}`.toLowerCase().includes(q))
      .map((event) => ({ value: String(event.id), label: event.title, description: eventSub(event) }));
  }, [events, query]);

  const close = (): void => {
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        className="cs-event-regs__trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="cs-event-regs__trigger-text">
          <span className="cs-event-regs__trigger-title">{selected.title}</span>
          <span className="cs-event-regs__trigger-sub">{eventSub(selected)}</span>
        </span>
        <span className="cs-event-regs__caret" aria-hidden="true" />
      </button>
      <Popover
        open={open}
        onClose={close}
        anchorRef={anchorRef}
        matchAnchorWidth
        ariaLabel="Choose an event"
        className="cs-event-regs__popover"
      >
        <Combobox
          options={options}
          value={String(selected.id)}
          query={query}
          onQueryChange={setQuery}
          onChange={(id) => {
            onPick(id);
            close();
          }}
          renderOption={(option) => (
            <span className="cs-event-regs__opt">
              <span className="cs-event-regs__opt-title">{option.label}</span>
              <span className="cs-event-regs__opt-sub">{option.description}</span>
            </span>
          )}
          placeholder="Search events"
          emptyLabel="No events match."
          ariaLabel="Search events"
          autoFocus
        />
      </Popover>
    </>
  );
}

export function EventRegistrationsClient(): ReactElement {
  const router = useRouter();
  const params = useSearchParams();
  const [events, setEvents] = useState<EventSummary[] | null>(null);
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [cab, setCab] = useState<CabFilter>('all');
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/eventPages/summary', { credentials: 'include' })
      .then(async (res) => {
        const body = (await res.json()) as { ok?: boolean; events?: EventSummary[]; error?: string };
        if (cancelled) return;
        if (!res.ok || !body.events) setError(body.error ?? 'Could not load events.');
        else setEvents(body.events);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load events.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedId = params.get('event') ?? (events?.[0] ? String(events[0].id) : null);
  const selected = events?.find((event) => String(event.id) === selectedId) ?? null;

  const load = useCallback(async (id: string): Promise<void> => {
    setData(null);
    setError(null);
    try {
      const res = await fetch(`/api/eventPages/${id}/registrations`, { credentials: 'include' });
      const body = (await res.json()) as Loaded & { ok?: boolean; error?: string };
      if (!res.ok || body.ok === false) setError(body.error ?? 'Could not load registrations.');
      else setData(body);
    } catch {
      setError('Could not load registrations.');
    }
  }, []);

  useEffect(() => {
    if (selectedId) void load(selectedId);
  }, [selectedId, load]);

  const pick = (id: string): void => {
    setQuery('');
    setCab('all');
    setPage(1);
    setConfirming(null);
    router.replace(`/admin/event-registrations?event=${id}`);
  };

  const hasCab = data?.columns.some((c) => c.name === CAB_FIELD) ?? false;
  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.entries.filter(
      (entry) =>
        (!q || matches(entry, q)) &&
        (cab === 'all' || !hasCab || (cab === 'yes') === isYes(entry.fields[CAB_FIELD])),
    );
  }, [data, query, cab, hasCab]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const total = data?.total ?? selected?.total ?? 0;
  const cabCount = hasCab ? (data?.entries.filter((entry) => isYes(entry.fields[CAB_FIELD])).length ?? 0) : null;
  const columns = (data?.columns ?? []).filter((c) => !hasCab || !isRoute(c.name) || cab !== 'no');
  const rangeStart = filtered.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(current * PAGE_SIZE, filtered.length);

  const remove = async (leadId: number): Promise<void> => {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/eventPages/${selectedId}/registrations/${leadId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        setConfirming(null);
        setError('Could not delete that registration.');
        return;
      }
      setConfirming(null);
      await load(selectedId);
      setEvents((prev) =>
        prev ? prev.map((event) => (String(event.id) === selectedId ? { ...event, total: Math.max(0, event.total - 1) } : event)) : prev,
      );
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async (): Promise<void> => {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/eventPages/${selectedId}/registrations-csv`, { credentials: 'include' });
      if (!res.ok) {
        setError('Export failed. Please try again.');
        return;
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = res.headers.get('content-disposition')?.match(/filename="([^"]+)"/u)?.[1] ?? 'registrations.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  const emptyAll = data !== null && data.entries.length === 0;
  const pending = data?.entries.find((entry) => entry.id === confirming) ?? null;
  const pendingName = pending ? cell(pending.fields[data?.columns[0]?.name ?? '']) || 'This registration' : '';

  return (
    <div className="cs-event-regs">
      <header className="cs-event-regs__head">
        <div>
          <h1 className="cs-event-regs__title">Registrations</h1>
          <p className="cs-event-regs__subtitle">Everyone who signed up for an event on events.cleanstart.com.</p>
        </div>
      </header>

      {error ? (
        <p role="alert" className="cs-event-regs__error">
          {error}
        </p>
      ) : null}

      {!events && !error ? (
        <section className="cs-event-regs__card cs-event-regs__skeleton" aria-busy="true" aria-label="Loading events">
          {SKELETON_ROWS.map((n) => (
            <span key={n} className="cs-event-regs__skeleton-row" />
          ))}
        </section>
      ) : null}

      {events && events.length === 0 ? (
        <section className="cs-event-regs__card cs-event-regs__empty">
          <strong>No events yet</strong>
          <span>Create an event to start taking registrations.</span>
          <Link className="cs-btn cs-btn--primary" href="/admin/collections/eventPages/create">
            Create event
          </Link>
        </section>
      ) : null}

      {selected && events ? (
        <>
          <section className="cs-event-regs__card cs-event-regs__bar" aria-label="Event">
            <div className="cs-event-regs__picker">
              <span className="cs-event-regs__field-label">Event</span>
<EventPicker events={events} selected={selected} onPick={pick} />
            </div>
            <div className="cs-event-regs__meta">
              <span className={selected.status === 'published' ? 'cs-event-regs__chip cs-event-regs__chip--live' : 'cs-event-regs__chip'}>
                {selected.status === 'published' ? 'Published' : 'Draft'}
              </span>
              <a className="cs-event-regs__url" href={`${EVENTS_SITE}/${selected.slug}`} target="_blank" rel="noreferrer">
                events.cleanstart.com/{selected.slug}
              </a>
            </div>
            <div className="cs-event-regs__actions">
              <Link className="cs-btn cs-btn--subtle" href={`/admin/collections/eventPages/${selected.id}`}>
                Edit event
              </Link>
              <button type="button" className="cs-btn cs-btn--primary" onClick={() => void exportCsv()} disabled={busy || !total}>
                Export CSV
              </button>
            </div>
          </section>

          <section className="cs-event-regs__stats" aria-label="Summary">
            <div className="cs-event-regs__stat">
              <span className="cs-event-regs__stat-label">Registered</span>
              <span className="cs-event-regs__stat-value">{total}</span>
            </div>
            {cabCount !== null ? (
              <div className="cs-event-regs__stat">
                <span className="cs-event-regs__stat-label">Need a cab</span>
                <span className="cs-event-regs__stat-value">
                  {cabCount}
                  <span className="cs-event-regs__stat-of"> of {total}</span>
                </span>
              </div>
            ) : null}
            <div className="cs-event-regs__stat">
              <span className="cs-event-regs__stat-label">Latest registration</span>
              <span className="cs-event-regs__stat-value cs-event-regs__stat-value--text">
                {selected.latestAt ? ago(selected.latestAt) : 'None yet'}
              </span>
              {selected.latestAt ? (
                <span className="cs-event-regs__stat-sub">
                  {dayOf(selected.latestAt)}, {timeOf(selected.latestAt)}
                </span>
              ) : null}
            </div>
          </section>

          <section className="cs-event-regs__card cs-event-regs__panel" aria-label="Registrations">
            <div className="cs-event-regs__toolbar">
              <div className="cs-event-regs__search">
                <input
                  type="text"
                  inputMode="search"
                  autoComplete="off"
                  className="cs-event-regs__control cs-event-regs__search-input"
                  aria-label="Search registrations"
                  value={query}
                  placeholder="Search name, company or phone"
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                />
                {query ? (
                  <button
                    type="button"
                    className="cs-event-regs__clear"
                    onClick={() => {
                      setQuery('');
                      setPage(1);
                    }}
                  >
                    Clear
                  </button>
                ) : null}
              </div>
              {hasCab ? (
                <fieldset className="cs-event-regs__segments">
                  <legend className="cs-event-regs__sr">Cab filter</legend>
                  {CAB_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={cab === option.value}
                      className={cab === option.value ? 'cs-event-regs__segment cs-event-regs__segment--on' : 'cs-event-regs__segment'}
                      onClick={() => {
                        setCab(option.value);
                        setPage(1);
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </fieldset>
              ) : null}
              <span className="cs-event-regs__count">
                {filtered.length} of {data?.entries.length ?? 0}
              </span>
            </div>

            {data?.truncated ? (
              <p className="cs-event-regs__note">
                Showing the newest {data.entries.length} of {data.total}. Export the CSV for the full list.
              </p>
            ) : null}

            {!data && !error ? (
              <div className="cs-event-regs__skeleton" aria-busy="true" aria-label="Loading registrations">
                {SKELETON_ROWS.map((n) => (
                  <span key={n} className="cs-event-regs__skeleton-row" />
                ))}
              </div>
            ) : null}

            {data && rows.length === 0 ? (
              <div className="cs-event-regs__empty">
                <strong>{emptyAll ? 'No registrations yet' : 'No matching registrations'}</strong>
                <span>
                  {emptyAll
                    ? 'People who register on the event page will appear here.'
                    : 'Try a different search or clear the cab filter.'}
                </span>
              </div>
            ) : null}

            {rows.length > 0 ? (
              <div className="cs-event-regs__table-wrap">
                <table className="cs-event-regs__table">
                  <thead>
                    <tr>
                      <th scope="col">Submitted</th>
                      {columns.map((c) => (
                        <th key={c.name} scope="col">
                          {c.label}
                        </th>
                      ))}
                      <th scope="col">
                        <span className="cs-event-regs__sr">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((entry) => (
                      <tr key={entry.id}>
                        <td className="cs-event-regs__when">
                          {dayOf(entry.createdAt)}
                          <span className="cs-event-regs__when-time">{timeOf(entry.createdAt)}</span>
                        </td>
                        {columns.map((c, index) => (
                          <td key={c.name}>{renderValue(c, entry.fields[c.name], index)}</td>
                        ))}
                        <td className="cs-event-regs__row-actions">
                          <button
                            type="button"
                            className="cs-event-regs__delete"
                            aria-label={`Delete registration from ${cell(entry.fields[columns[0]?.name ?? ''])}`}
                            onClick={() => setConfirming(entry.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {data && filtered.length > 0 ? (
              <footer className="cs-event-regs__pager">
                <span>
                  {rangeStart} to {rangeEnd} of {filtered.length}
                </span>
                <div className="cs-event-regs__pager-buttons">
                  <button type="button" className="cs-btn cs-btn--subtle" disabled={current <= 1} onClick={() => setPage(current - 1)}>
                    Previous
                  </button>
                  <button type="button" className="cs-btn cs-btn--subtle" disabled={current >= pages} onClick={() => setPage(current + 1)}>
                    Next
                  </button>
                </div>
              </footer>
            ) : null}
          </section>
        </>
      ) : null}

      <ConfirmDialog
        open={pending !== null}
        onClose={() => {
          if (!busy) setConfirming(null);
        }}
        onConfirm={() => (pending ? remove(pending.id) : undefined)}
        title="Delete this registration?"
        tone="danger"
        confirmLabel="Delete registration"
        cancelLabel="Keep it"
        busy={busy}
        description={
          pending ? (
            <>
              <strong>{pendingName}</strong> will be removed from the database for good. The event count and the CSV
              export will drop by one. This cannot be undone.
            </>
          ) : null
        }
      />
    </div>
  );
}

export default EventRegistrationsClient;
