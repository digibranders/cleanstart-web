import type { ReactElement } from 'react';

import { HUMAN_CHECK_HELP } from '../../../lib/careers/submission-facts';

/** For an application saved although the form's spam check did not pass. */
export const HumanCheckFlag = (): ReactElement => (
  <span className="cs-applicant__flag" title={HUMAN_CHECK_HELP}>
    Human check failed
  </span>
);
