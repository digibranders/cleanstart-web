'use client';

import Link from 'next/link';
import type { ReactElement } from 'react';

import { fullName } from '../../../lib/careers/format';

import { HumanCheckFlag } from './HumanCheckFlag';

type Row = {
  id?: number;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  piiRedactedAt?: string | null;
  turnstilePassed?: boolean | null;
};

/** Who applied. Holds the row's link, so the application also opens from the keyboard or in a new tab. */
export const ApplicantCell = ({ rowData = {} }: { readonly rowData?: Row }): ReactElement => {
  const removed = Boolean(rowData.piiRedactedAt);
  const name = fullName({ firstName: rowData.firstName ?? null, lastName: rowData.lastName ?? null, removed });
  return (
    <span className="cs-applicant">
      <span className="cs-applicant__top">
        <Link href={`/admin/collections/career-applications/${rowData.id}`} prefetch={false} className="cs-applicant__name" title={name}>
          {name}
        </Link>
        {rowData.turnstilePassed === false && !removed ? <HumanCheckFlag /> : null}
      </span>
      {rowData.email && !removed ? <span className="cs-applicant__sub">{rowData.email}</span> : null}
    </span>
  );
};

export default ApplicantCell;
