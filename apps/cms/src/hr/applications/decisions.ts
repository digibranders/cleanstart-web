import { Check, Pause, X, type Icon } from '@phosphor-icons/react';

import type { ApplicationStage } from '../../payload/lib/careers/stages';

/** The three calls HR makes most, in the same order, wording and icon everywhere. */
export const DECISIONS: readonly { stage: ApplicationStage; label: string; icon: Icon; key: string }[] = [
  { stage: 'shortlisted', label: 'Shortlist', icon: Check, key: 'S' },
  { stage: 'on_hold', label: 'Hold', icon: Pause, key: 'H' },
  { stage: 'rejected', label: 'Reject', icon: X, key: 'R' },
];
