'use client';

import { dispatchToast } from '@cleanstart/ui';
import { ArrowSquareOut, CaretLeft, CaretRight, Copy, DownloadSimple, FileText, X } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import type { ScreeningDetail, ScreeningFile, ScreeningRow } from '../../payload/lib/careers/screening/shape';
import type { ApplicationStage } from '../../payload/lib/careers/stages';
import { isTyping } from '../lib/keys';
import { Avatar, Banner, Button, IconButton, Kbd, Skeleton, buttonClass } from '../ui';

import { NotesBox } from './NotesBox';
import { SignInLink } from './SignInLink';
import { StageBadge } from './StageBadge';
import { StageMenu } from './StageMenu';
import { UnverifiedBadge } from './UnverifiedBadge';
import { type ApiFailure, FAILURE_TEXT, failureOf, fetchDetail, fileHref } from './api';
import { DECISIONS } from './decisions';
import { exactTime, fileKind, fileSize, fullName, relativeTime } from '../../payload/lib/careers/format';
import { readAfterSaves } from '../../payload/lib/careers/note-saves';

const LINK = 'rounded-xs text-accent-fg hover:underline';

/** "25 Dec 2026, 1:04 PM (12 min ago)"; past a week the short form is the date itself, so it is left out. */
const appliedText = (iso: string, now: Date): string => {
  const exact = exactTime(iso);
  const short = relativeTime(iso, now);
  return exact === '' || exact.startsWith(short) ? exact || 'on an unknown date' : `${exact} (${short.toLowerCase()})`;
};

function CopyButton({ what, value }: { readonly what: string; readonly value: string }): ReactElement {
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      dispatchToast({ id: 'copy', message: `${what} copied.` });
    } catch {
      dispatchToast({ id: 'copy', tone: 'error', message: `The browser blocked copying. Select the ${what.toLowerCase()} and copy it by hand.` });
    }
  };
  return <IconButton size="sm" label={`Copy ${what.toLowerCase()}`} icon={<Copy size={15} aria-hidden="true" />} onClick={() => void copy()} />;
}

function Fact({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement {
  return (
    <div className="min-w-0">
      <dt className="text-small text-fg-subtle">{label}</dt>
      <dd className="flex h-7 min-w-0 items-center gap-1 text-body text-fg">{children}</dd>
    </div>
  );
}

const NotGiven = (): ReactElement => <span className="text-fg-subtle">Not given</span>;

function Contact({ person }: { readonly person: ScreeningRow }): ReactElement {
  return (
    <dl className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)_minmax(0,2fr)] gap-x-6 gap-y-2">
      <Fact label="Email">
        {person.email ? (
          <>
            <a href={`mailto:${person.email}`} title={person.email} className={`truncate ${LINK}`}>
              {person.email}
            </a>
            <CopyButton what="Email" value={person.email} />
          </>
        ) : (
          <NotGiven />
        )}
      </Fact>
      <Fact label="Phone">
        {person.phone ? (
          <>
            <a href={`tel:${person.phone}`} className={`whitespace-nowrap tabular-nums ${LINK}`}>
              {person.phone}
            </a>
            <CopyButton what="Phone number" value={person.phone} />
          </>
        ) : (
          <NotGiven />
        )}
      </Fact>
      <Fact label="Based in">{person.location ? <span className="truncate" title={person.location}>{person.location}</span> : <NotGiven />}</Fact>
      <Fact label="LinkedIn">
        {person.linkedinUrl ? (
          <a href={person.linkedinUrl} target="_blank" rel="noreferrer" title={person.linkedinUrl} className={`truncate ${LINK}`}>
            {person.linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
          </a>
        ) : (
          <NotGiven />
        )}
      </Fact>
      {person.howDidYouHear ? (
        <Fact label="Heard from">
          <span className="truncate" title={person.howDidYouHear}>
            {person.howDidYouHear}
          </span>
        </Fact>
      ) : null}
    </dl>
  );
}

function FileBar({ title, file }: { readonly title: string; readonly file: ScreeningFile }): ReactElement {
  const kind = fileKind(file.mimeType);
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <h3 className="text-heading text-fg">{title}</h3>
        <p className="truncate text-small text-fg-muted" title={file.filename}>
          {file.filename} ({kind}, {fileSize(file.filesize)})
        </p>
      </div>
      {kind === 'PDF' ? (
        <a href={fileHref(file.id)} target="_blank" rel="noreferrer" className={buttonClass('secondary', 'md')}>
          <ArrowSquareOut size={16} aria-hidden="true" />
          Open in new tab
        </a>
      ) : null}
      <a href={fileHref(file.id, true)} className={buttonClass('secondary', 'md')}>
        <DownloadSimple size={16} aria-hidden="true" />
        Download
      </a>
    </div>
  );
}

function Resume({ file, name }: { readonly file: ScreeningFile | null; readonly name: string }): ReactElement {
  if (!file) {
    return (
      <section>
        <h3 className="text-heading text-fg">Resume</h3>
        <p className="mt-1 text-body text-fg-muted">No resume is attached to this application.</p>
      </section>
    );
  }
  return (
    <section>
      <FileBar title="Resume" file={file} />
      {fileKind(file.mimeType) === 'PDF' ? (
        <iframe
          key={file.id}
          src={`${fileHref(file.id)}#navpanes=0&view=FitH`}
          title={`Resume of ${name}`}
          className="mt-3 block h-[calc(100dvh-240px)] min-h-[420px] w-full rounded-sm border border-line bg-raised"
        />
      ) : (
        <div className="mt-3 flex items-center gap-3 rounded-sm bg-raised px-4 py-3.5 text-body text-fg-muted">
          <FileText size={20} aria-hidden="true" className="shrink-0" />
          Word files cannot be shown in the browser. Download it to read it.
        </div>
      )}
    </section>
  );
}

export function CandidatePanel({
  id,
  row,
  now,
  refreshKey,
  draft,
  paused,
  previousId,
  nextId,
  signInHref,
  onOpen,
  onClose,
  onMove,
  onNotesSaved,
  onNotesUnsaved,
}: {
  readonly id: number;
  /** The candidate's row when they are on this page of the list: shown at once, while the rest loads. */
  readonly row: ScreeningRow | null;
  readonly now: Date;
  /** Changes when the list reloads, so the stage shown here follows it. */
  readonly refreshKey: number;
  /** Notes that could not be saved earlier. */
  readonly draft: string | undefined;
  /** A dialog is asking something: the shortcuts wait. */
  readonly paused: boolean;
  readonly previousId: number | null;
  readonly nextId: number | null;
  readonly signInHref: string;
  readonly onOpen: (id: number) => void;
  readonly onClose: () => void;
  readonly onMove: (person: ScreeningRow, stage: ApplicationStage) => void;
  readonly onNotesSaved: (id: number, text: string) => void;
  readonly onNotesUnsaved: (id: number, text: string, name: string) => void;
}): ReactElement {
  const [detail, setDetail] = useState<ScreeningDetail | null>(null);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [attempt, setAttempt] = useState(0);
  const body = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey and attempt only ask for a reload
  useEffect(() => {
    const controller = new AbortController();
    setFailure(null);
    readAfterSaves(id, () => fetchDetail(id, controller.signal))
      .then((found) => {
        if (!controller.signal.aborted) setDetail(found);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setFailure(failureOf(error));
      });
    return () => controller.abort();
  }, [id, refreshKey, attempt]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each candidate starts at the top
  useEffect(() => {
    body.current?.scrollTo({ top: 0 });
    // Coming back to someone must not start from the copy read before their notes changed.
    setDetail(null);
  }, [id]);

  const full = detail?.id === id ? detail : null;
  const person = row ?? full;
  const name = person ? fullName(person) : 'Candidate';

  const decide = (stage: ApplicationStage): void => {
    if (!person) return;
    setDetail((current) => current && { ...current, stage });
    onMove(person, stage);
  };

  const onKey = (event: KeyboardEvent): void => {
    if (paused || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || !(event.target instanceof HTMLElement)) return;
    // Keys pressed in a menu, a dialog, a message or the top bar belong to those.
    const onPage = event.target === document.body || event.target.closest('#hr-main') !== null;
    if (!onPage || event.target.closest('dialog, [role="dialog"], [role="menu"]')) return;
    const typing = isTyping(event.target);
    if (event.key === 'Escape') {
      if (!typing || event.target.closest('aside')) onClose();
      return;
    }
    if (typing) return;
    const key = event.key.toLowerCase();
    if (key === 'arrowdown' || key === 'j' || key === 'arrowup' || key === 'k') {
      event.preventDefault();
      const next = key === 'arrowdown' || key === 'j' ? nextId : previousId;
      if (next !== null) onOpen(next);
      return;
    }
    const decision = DECISIONS.find((one) => one.key.toLowerCase() === key);
    if (!decision || !person || person.stage === decision.stage || event.repeat) return;
    event.preventDefault();
    decide(decision.stage);
  };
  const latestOnKey = useRef(onKey);
  latestOnKey.current = onKey;
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => latestOnKey.current(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  return (
    <aside aria-label={`Application from ${name}`} className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-line-subtle bg-surface shadow-sheet">
      <div className="flex items-start gap-4 border-b border-line-subtle px-6 pb-4 pt-5">
        {person ? <Avatar name={person.removed ? '' : name} id={id} size="lg" /> : failure ? null : <Skeleton className="size-12 rounded-full" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            {/* One element throughout, so it keeps the focus when the details arrive. */}
            <h2 id="candidate-name" tabIndex={-1} title={person ? name : undefined} className="truncate rounded-xs text-title text-fg outline-none">
              {person ? name : failure ? 'Application' : 'Loading application'}
            </h2>
            {person ? <StageBadge stage={person.stage} /> : null}
            {person?.unverified && !person.removed ? <UnverifiedBadge /> : null}
          </div>
          {person ? (
            <>
              <p className="truncate text-body text-fg-muted" title={person.roleTitle}>
                {person.roleTitle}
                {person.roleLocation ? `, ${person.roleLocation}` : ''}
              </p>
              <p className="truncate text-small text-fg-subtle">
                Applied {appliedText(person.appliedAt, now)}
                {full?.stageChangedAt && full.stageChangedBy ? `. Stage set by ${full.stageChangedBy}, ${relativeTime(full.stageChangedAt, now).toLowerCase()}` : ''}
              </p>
            </>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center">
          <IconButton
            label="Previous candidate"
            shortcut="Up or K"
            disabled={previousId === null}
            icon={<CaretLeft size={18} aria-hidden="true" />}
            onClick={() => previousId !== null && onOpen(previousId)}
          />
          <IconButton
            label="Next candidate"
            shortcut="Down or J"
            disabled={nextId === null}
            icon={<CaretRight size={18} aria-hidden="true" />}
            onClick={() => nextId !== null && onOpen(nextId)}
          />
          <IconButton label="Close" shortcut="Esc" icon={<X size={18} aria-hidden="true" />} onClick={onClose} />
        </div>
      </div>

      {person ? (
        <div className="flex items-center gap-2 border-b border-line-subtle px-6 py-3">
          {DECISIONS.filter((decision) => decision.stage !== person.stage).map((decision) => (
            <Button
              key={decision.stage}
              size="lg"
              variant={decision.stage === 'shortlisted' ? 'primary' : 'secondary'}
              icon={<decision.icon size={16} aria-hidden="true" />}
              aria-keyshortcuts={decision.key}
              onClick={() => decide(decision.stage)}
            >
              {decision.label}
              <Kbd>{decision.key}</Kbd>
            </Button>
          ))}
          <StageMenu current={person.stage} size="lg" onMove={decide} />
        </div>
      ) : null}

      <div ref={body} className="relative flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-4">
        {failure ? (
          <Banner
            tone="danger"
            action={
              failure === 'missing' ? null : (
                <div className="flex items-center gap-2">
                  {failure === 'access' ? <SignInLink href={signInHref} /> : null}
                  <Button size="sm" onClick={() => setAttempt((n) => n + 1)}>
                    Try again
                  </Button>
                </div>
              )
            }
          >
            {FAILURE_TEXT[failure]}
          </Banner>
        ) : null}
        {person?.removed ? (
          <Banner tone="info">Personal details and the resume were removed after 365 days.</Banner>
        ) : person ? (
          <Contact person={person} />
        ) : null}
        {full ? (
          <>
            {full.removed ? null : (
              <NotesBox key={id} id={id} saved={full.notes} draft={draft} name={name} signInHref={signInHref} onSaved={onNotesSaved} onUnsaved={onNotesUnsaved} />
            )}
            {full.others.length > 0 ? (
              <section>
                <h3 className="text-heading text-fg">Also applied for</h3>
                <ul className="mt-1 flex flex-col">
                  {full.others.map((other) => (
                    <li key={other.id} className="flex min-h-8 items-center gap-2">
                      <button type="button" onClick={() => onOpen(other.id)} title={other.roleTitle} className={`truncate text-left ${LINK}`}>
                        {other.roleTitle}
                      </button>
                      <span className="shrink-0 text-small text-fg-subtle">{relativeTime(other.appliedAt, now)}</span>
                      <StageBadge stage={other.stage} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {full.removed ? null : (
              <>
                {full.coverLetter ? (
                  <details className="group">
                    <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-xs text-heading text-fg [&::-webkit-details-marker]:hidden">
                      <CaretRight size={14} aria-hidden="true" className="text-fg-subtle group-open:rotate-90" />
                      Cover letter
                    </summary>
                    <p className="mt-2 max-w-[68ch] whitespace-pre-line text-body text-fg">{full.coverLetter}</p>
                  </details>
                ) : null}
                {full.coverLetterFile ? <FileBar title="Cover letter file" file={full.coverLetterFile} /> : null}
                <Resume file={full.resume} name={name} />
              </>
            )}
          </>
        ) : failure ? null : (
          <div aria-hidden="true" className="flex flex-col gap-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-[420px] w-full" />
          </div>
        )}
      </div>
    </aside>
  );
}
