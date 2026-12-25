import type { ReactElement } from 'react';

import type { ApplicationStage } from '../../payload/lib/careers/stages';
import { Button } from '../ui';

import { StageMenu } from './StageMenu';
import { DECISIONS } from './decisions';

const count = (n: number): string => n.toLocaleString('en-US');

/** Takes the place of the stage tabs while anything is selected, so the rows never jump. */
export function SelectionBar({
  compact,
  stage,
  selected,
  hidden,
  allInView,
  total,
  canSelectAll,
  onSelectAll,
  onMove,
  onClear,
}: {
  /** The list is narrow, beside an open candidate: the buttons go under the count. */
  readonly compact: boolean;
  /** The one stage the view shows, or null for All. */
  readonly stage: ApplicationStage | null;
  readonly selected: number;
  readonly hidden: number;
  readonly allInView: boolean;
  readonly total: number;
  /** The whole page is ticked and the view holds more. */
  readonly canSelectAll: boolean;
  readonly onSelectAll: () => void;
  readonly onMove: (stage: ApplicationStage) => void;
  readonly onClear: () => void;
}): ReactElement {
  return (
    <div className={compact ? 'flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 px-2.5 py-2' : 'flex h-12 min-w-0 flex-1 items-center gap-3 px-2.5'}>
      <output className="shrink-0 text-body-strong text-fg tabular-nums">
        {allInView ? `All ${count(total)} in this view selected` : `${count(selected)} selected`}
        {!allInView && hidden > 0 ? <span className="font-normal text-fg-muted">, {count(hidden)} on other pages</span> : null}
      </output>
      <div className="flex flex-wrap items-center gap-2">
        {DECISIONS.filter((decision) => decision.stage !== stage).map((decision) => (
          <Button key={decision.stage} onClick={() => onMove(decision.stage)} icon={<decision.icon size={16} aria-hidden="true" />}>
            {decision.label}
          </Button>
        ))}
        <StageMenu current={stage} size="md" onMove={onMove} />
      </div>
      {canSelectAll ? (
        <button type="button" onClick={onSelectAll} className="rounded-xs text-body-strong text-accent-fg hover:underline">
          Select all {count(total)} in this view
        </button>
      ) : null}
      <Button variant="ghost" className={compact ? undefined : 'ml-auto'} onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
