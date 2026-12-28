'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { NOTES_MAX } from '../../payload/lib/careers/screening/limits';
import { Textarea } from '../ui';

import { SignInLink } from './SignInLink';
import { type ApiFailure, FAILURE_TEXT, failureOf, saveNotes } from './api';
import { saveInOrder } from '../../payload/lib/careers/note-saves';

type State = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved' } | { kind: 'failed'; why: ApiFailure | null };

/**
 * Saves when the box loses focus, when the panel moves to someone else and when
 * the page closes. A failed save keeps the text: in the box while it is on
 * screen, and through `onUnsaved` after it is gone.
 */
export function NotesBox({
  id,
  saved,
  draft,
  name,
  signInHref,
  onSaved,
  onUnsaved,
}: {
  readonly id: number;
  readonly saved: string;
  /** Text from an earlier save that failed. It opens in the box, unsaved. */
  readonly draft: string | undefined;
  readonly name: string;
  readonly signInHref: string;
  readonly onSaved: (id: number, text: string) => void;
  readonly onUnsaved: (id: number, text: string, name: string) => void;
}): ReactElement {
  const [text, setText] = useState(draft ?? saved);
  const [state, setState] = useState<State>(draft === undefined ? { kind: 'idle' } : { kind: 'failed', why: null });
  const latest = useRef(draft ?? saved);
  const onServer = useRef(saved);
  const mounted = useRef(false);

  // A reload can bring a colleague's newer notes. They replace what is shown only while nothing is typed here.
  useEffect(() => {
    if (latest.current.trim() !== onServer.current.trim()) return;
    onServer.current = saved;
    if (latest.current.trim() === saved.trim()) return;
    latest.current = saved;
    setText(saved);
  }, [saved]);

  const save = useCallback(async (): Promise<void> => {
    const sending = latest.current;
    if (sending.trim() === onServer.current.trim()) return;
    const before = onServer.current;
    onServer.current = sending;
    setState({ kind: 'saving' });
    try {
      await saveInOrder(id, () => saveNotes(id, sending));
      onSaved(id, sending.trim());
      setState({ kind: 'saved' });
    } catch (error) {
      // Only step back if no later save has taken over.
      if (onServer.current === sending) onServer.current = before;
      if (mounted.current) setState({ kind: 'failed', why: failureOf(error) });
      else onUnsaved(id, sending, name);
    }
  }, [id, name, onSaved, onUnsaved]);

  useEffect(() => {
    mounted.current = true;
    const onHide = (): void => void save();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      mounted.current = false;
      void save();
    };
  }, [save]);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="hr-notes" className="text-body-strong text-fg">
          Notes
        </label>
        <output className="text-small text-fg-muted">
          {state.kind === 'saving' ? 'Saving' : null}
          {state.kind === 'saved' ? 'Saved' : null}
        </output>
      </div>
      <Textarea
        id="hr-notes"
        rows={1}
        maxLength={NOTES_MAX}
        placeholder="Seen by everyone with portal access"
        value={text}
        invalid={state.kind === 'failed'}
        describedBy={state.kind === 'failed' ? 'hr-notes-error' : undefined}
        onChange={(event) => {
          setText(event.target.value);
          latest.current = event.target.value;
          if (state.kind === 'saved') setState({ kind: 'idle' });
        }}
        onBlur={() => void save()}
        className="mt-1.5"
      />
      {state.kind === 'failed' ? (
        <div id="hr-notes-error" role="alert" className="mt-1.5 flex flex-wrap items-center gap-2 text-small text-danger">
          <span>
            Not saved. {state.why === null ? 'You typed this earlier.' : FAILURE_TEXT[state.why]}
          </span>
          {state.why === 'access' ? <SignInLink href={signInHref} /> : null}
          <button type="button" onClick={() => void save()} className="rounded-xs font-semibold underline">
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );
}
