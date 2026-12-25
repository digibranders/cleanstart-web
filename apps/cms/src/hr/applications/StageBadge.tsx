import type { ReactElement } from 'react';

import { type ApplicationStage, STAGE_LABELS } from '../../payload/lib/careers/stages';
import { Badge, type BadgeTone } from '../ui';

// Blue for anyone still in the running, cyan for hired, amber for a decision still owed. New and Rejected stay quiet.
const TONE: Record<ApplicationStage, BadgeTone> = {
  new: 'neutral',
  shortlisted: 'accent',
  interview: 'accent',
  offer: 'accent',
  hired: 'success',
  on_hold: 'warning',
  rejected: 'neutral',
};

export function StageBadge({ stage }: { readonly stage: ApplicationStage }): ReactElement {
  return <Badge tone={TONE[stage]}>{STAGE_LABELS[stage]}</Badge>;
}
