'use client';

import { useListQuery } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useEffect, useMemo, useState } from 'react';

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
