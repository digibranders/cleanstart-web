'use client';

import { useDocumentInfo, useListQuery } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useEffect, useMemo, useState } from 'react';

import { type FileDoc, toScreeningFile } from '../../../lib/careers/screening/shape';

import { FileViewer } from './FileViewer';
import { type ResumeOwner, fetchOwners } from './resume-owners';

type Found = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; owner: ResumeOwner | undefined };

const useOwner = (id: number, page: readonly number[]): Found => {
  const [found, setFound] = useState<Found>({ state: 'loading' });
  useEffect(() => {
    let current = true;
    fetchOwners(page.includes(id) ? page : [id])
      .then((owners) => current && setFound({ state: 'ready', owner: owners.get(id) }))
      .catch(() => current && setFound({ state: 'failed' }));
    return () => {
      current = false;
    };
  }, [id, page]);
  return found;
};

const Owner = ({ found }: { readonly found: Found }): ReactElement => {
  if (found.state === 'loading') return <span className="cs-applicant__sub">Loading</span>;
  if (found.state === 'failed') return <span className="cs-applicant__sub">Could not load the applicant</span>;
  if (!found.owner) return <span className="cs-applicant__sub">No application uses this file</span>;
  const { applicationId, name, role, kind } = found.owner;
  return (
    <span className="cs-applicant">
      <Link href={`/admin/collections/career-applications/${applicationId}`} prefetch={false} className="cs-applicant__name">
        {name}
      </Link>
      <span className="cs-applicant__sub">
        {role}
        {kind === 'Cover letter' ? ', cover letter' : ''}
      </span>
    </span>
  );
};

/** Whose file it is, with a link to the application it came with. */
export const ResumeOwnerCell = ({ rowData }: { readonly rowData: { id: number } }): ReactElement => {
  const { data } = useListQuery();
  const docs = data?.docs;
  const page = useMemo(() => (docs ?? []).map((doc) => Number(doc.id)), [docs]);
  return <Owner found={useOwner(rowData.id, page)} />;
};

const ALONE: readonly number[] = [];

/** The resume's own page: whose it is, and the file itself. */
export const ResumeOwnerField = (): ReactElement | null => {
  const { id, initialData } = useDocumentInfo();
  const found = useOwner(Number(id), ALONE);
  const file = toScreeningFile(initialData as FileDoc | undefined);
  return (
    <div className="cs-resume">
      <div className="cs-application__card">
        <h2 className="cs-application__heading">Applicant</h2>
        <Owner found={found} />
      </div>
      {file ? <FileViewer title={found.state === 'ready' && found.owner ? found.owner.kind : 'File'} file={file} /> : null}
    </div>
  );
};
