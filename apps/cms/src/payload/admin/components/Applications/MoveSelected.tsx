'use client';

import { useRouter } from 'next/navigation';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { APPLICATION_STAGES, type ApplicationStage, STAGE_LABELS } from '../../../lib/careers/stages';

import { MenuSelect } from '../MenuSelect';

import { moveApplications } from './update';

/** Moves every ticked application to one stage. */
export const MoveSelected = ({ ids, onMoved }: { readonly ids: readonly number[]; readonly onMoved: () => void }): ReactElement => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const move = async (stage: ApplicationStage): Promise<void> => {
    setBusy(true);
    const moved = await moveApplications(ids, stage, () => router.refresh());
    setBusy(false);
    if (moved) onMoved();
  };

  return (
    <MenuSelect
      value={null}
      placeholder={busy ? 'Moving' : 'Move to stage'}
      ariaLabel="Move the selected applications to a stage"
      disabled={busy}
      options={APPLICATION_STAGES.map((stage) => ({ value: stage, label: STAGE_LABELS[stage] }))}
      onChange={(stage) => void move(stage)}
    />
  );
};
