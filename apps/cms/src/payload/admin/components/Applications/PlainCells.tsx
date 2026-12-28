'use client';

import type { ReactElement } from 'react';

import { exactTime } from '../../../lib/careers/format';

/** Text as it is. Payload prints an empty value as "<No Location>". */
export const TextCell = ({ cellData }: { readonly cellData?: string | null }): ReactElement =>
  cellData ? <span className="cs-applicant__name">{cellData}</span> : <span className="cs-applicant__sub">Not given</span>;

/** When the row arrived, in India time like the rest of the hiring pages. */
export const ReceivedCell = ({ rowData = {} }: { readonly rowData?: { createdAt?: string } }): ReactElement => (
  <span className="cs-received">{rowData.createdAt ? exactTime(rowData.createdAt, 'Asia/Kolkata') : ''}</span>
);
