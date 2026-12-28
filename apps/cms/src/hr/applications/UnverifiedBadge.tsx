import { Tooltip } from '@cleanstart/ui';
import type { ReactElement } from 'react';

import { Badge } from '../ui';

/** For an application stored although the human check did not pass. */
export function UnverifiedBadge(): ReactElement {
  return (
    <Tooltip content="The human check did not pass in this browser. Often a real person, sometimes spam.">
      <span className="shrink-0">
        <Badge tone="warning">Human check failed</Badge>
      </span>
    </Tooltip>
  );
}
