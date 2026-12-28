'use client';

import { useRouter } from 'next/navigation';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { APPLICATION_STAGES, type ApplicationStage, STAGE_LABELS } from '../../../lib/careers/stages';
import { MenuSelect } from '../MenuSelect';

import { moveApplications } from './update';

/** The two decisions made most often, one click each. Every other stage is in the menu. */
const QUICK = [
  { stage: 'shortlisted', label: 'Shortlist', className: 'cs-btn cs-btn--primary' },
  { stage: 'rejected', label: 'Reject', className: 'cs-btn cs-btn--subtle' },
] as const;

export const StageControl = ({
  id,
  stage: saved,
  changed,
  onChanged,
}: {
  readonly id: number;
  readonly stage: ApplicationStage;
  /** Who set the stage and when, or empty when it was never changed. */
  readonly changed: string;
  /** Loads the application again. Needed where the page was not built on the server. */
  readonly onChanged?: () => void;
}): ReactElement => {
  const router = useRouter();
  const [stage, setStage] = useState(saved);
  const [busy, setBusy] = useState(false);

  // Undo, or a colleague's change that arrives with a refresh.
  useEffect(() => setStage(saved), [saved]);

  const move = async (next: ApplicationStage): Promise<void> => {
    if (busy || next === stage) return;
    const before = stage;
    setStage(next);
    setBusy(true);
    if (!(await moveApplications([id], next, onChanged ?? (() => router.refresh())))) setStage(before);
    setBusy(false);
  };

  return (
    <div className="cs-application__stage">
      <h2 className="cs-application__heading">Stage</h2>
      <MenuSelect
        value={stage}
        ariaLabel="Stage"
        options={APPLICATION_STAGES.map((one) => ({ value: one, label: STAGE_LABELS[one] }))}
        onChange={(next) => void move(next)}
      />
      <div className="cs-application__quick">
        {QUICK.filter((one) => one.stage !== stage).map((one) => (
          <button key={one.stage} type="button" className={one.className} onClick={() => void move(one.stage)}>
            {one.label}
          </button>
        ))}
      </div>
      {changed ? <p className="cs-applicant__sub">{changed}</p> : null}
    </div>
  );
};
