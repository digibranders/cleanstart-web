'use client';

import type { ReactElement } from 'react';

import { fileHref } from './file-href';

/** Opens the resume straight from the list. The server shows a PDF and downloads a Word file. */
export const ResumeCell = ({ cellData }: { readonly cellData?: number | { id: number } | null }): ReactElement =>
  cellData ? (
    <a href={fileHref(typeof cellData === 'number' ? cellData : cellData.id)} target="_blank" rel="noreferrer">
      Open resume
    </a>
  ) : (
    <span className="cs-applicant__sub">No resume</span>
  );

export default ResumeCell;
