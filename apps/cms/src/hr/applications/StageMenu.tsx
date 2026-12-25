'use client';

import { DropdownMenu } from '@cleanstart/ui';
import { CaretDown } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import type { ReactElement } from 'react';

import { APPLICATION_STAGES, type ApplicationStage, STAGE_LABELS } from '../../payload/lib/careers/stages';
import { Button, type ButtonSize } from '../ui';

import { DECISIONS } from './decisions';

/** The stages that have no button of their own, New included: it is the way back. */
export function StageMenu({
  current,
  size,
  onMove,
}: {
  readonly current: ApplicationStage | null;
  readonly size: ButtonSize;
  readonly onMove: (stage: ApplicationStage) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = (): void => {
    setOpen(false);
    trigger.current?.focus();
  };
  const stages = APPLICATION_STAGES.filter((stage) => stage !== current && !DECISIONS.some((decision) => decision.stage === stage));
  return (
    <>
      <Button ref={trigger} size={size} variant="ghost" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((shown) => !shown)}>
        Other stage
        <CaretDown size={14} aria-hidden="true" />
      </Button>
      <DropdownMenu
        open={open}
        onClose={close}
        anchorRef={trigger}
        placement="bottom-start"
        ariaLabel="Move to another stage"
        items={stages.map((stage) => ({
          kind: 'item' as const,
          id: stage,
          label: STAGE_LABELS[stage],
          onSelect: () => {
            close();
            onMove(stage);
          },
        }))}
      />
    </>
  );
}
