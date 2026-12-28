'use client';

import { useRouter } from 'next/navigation';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { saveInOrder } from '../../../lib/careers/note-saves';
import { NOTES_MAX } from '../../../lib/careers/screening/limits';
import { showToast } from '../ToastBus';

import { failureText, saveNotes } from './update';

type State = 'idle' | 'saving' | 'saved' | 'failed';
const STATE_TEXT: Record<State, string> = { idle: '', saving: 'Saving', saved: 'Saved', failed: 'Not saved' };

/** Saves when the box loses focus, and when the page is left with the cursor still in it. */
export const NotesField = ({ id, saved }: { readonly id: number; readonly saved: string }): ReactElement => {
  const router = useRouter();
  const [text, setText] = useState(saved);
  const [state, setState] = useState<State>('idle');
  const latest = useRef(saved);
  const onServer = useRef(saved);

  const save = useCallback(async (): Promise<void> => {
    const sending = latest.current;
    if (sending.trim() === onServer.current.trim()) return;
    const before = onServer.current;
    onServer.current = sending;
    setState('saving');
    try {
      await saveInOrder(id, () => saveNotes(id, sending));
      setState('saved');
      router.refresh();
    } catch (error) {
      // Only step back if no later save has taken over.
      if (onServer.current === sending) onServer.current = before;
      setState('failed');
      showToast({ message: `Notes for application ${id} were not saved. ${failureText(error)}`, type: 'error' });
    }
  }, [id, router]);

  useEffect(() => {
    const onHide = (): void => void save();
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      void save();
    };
  }, [save]);

  return (
    <div className="cs-application__notes">
      <div className="cs-application__notes-head">
        <label className="cs-application__heading" htmlFor="application-notes">
          Notes
        </label>
        <output className="cs-applicant__sub">{STATE_TEXT[state]}</output>
      </div>
      <textarea
        id="application-notes"
        rows={4}
        maxLength={NOTES_MAX}
        value={text}
        aria-describedby="application-notes-help"
        onChange={(event) => {
          setText(event.target.value);
          latest.current = event.target.value;
          setState('idle');
        }}
        onBlur={() => void save()}
      />
      <p id="application-notes-help" className="cs-applicant__sub">
        Saved when you click outside the box. Everyone who can see applications can read them.
      </p>
      {state === 'failed' ? (
        <button type="button" className="cs-btn cs-btn--subtle" onClick={() => void save()}>
          Save again
        </button>
      ) : null}
    </div>
  );
};
