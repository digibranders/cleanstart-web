'use client';

import { useDocumentInfo } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useEffect, useState } from 'react';

import { type ApplicationStage, STAGE_LABELS } from '../../../lib/careers/stages';

import { ApplicantCell } from './ApplicantCell';
import { ReceivedCell } from './PlainCells';

type Row = {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  stage: ApplicationStage;
  createdAt: string;
  turnstilePassed?: boolean | null;
  piiRedactedAt?: string | null;
};

export type LoadState = { phase: 'loading' } | { phase: 'failed' } | { phase: 'ready'; rows: Row[]; total: number };

const SHOWN = 10;
const FIELDS = ['firstName', 'lastName', 'email', 'stage', 'createdAt', 'turnstilePassed', 'piiRedactedAt'] as const;

const load = async (jobId: number | string, signal: AbortSignal): Promise<LoadState> => {
  const params = new URLSearchParams({ depth: '0', limit: String(SHOWN), sort: '-createdAt' });
  params.set('where[job][equals]', String(jobId));
  for (const field of FIELDS) params.set(`select[${field}]`, 'true');
  const res = await fetch(`/api/career-applications?${params}`, { credentials: 'same-origin', signal });
  if (!res.ok) return { phase: 'failed' };
  const body = (await res.json()) as { docs: Row[]; totalDocs: number };
  return { phase: 'ready', rows: body.docs, total: body.totalDocs };
};

export const JobApplicationsList = ({
  jobId,
  state,
}: {
  readonly jobId: number | string;
  readonly state: LoadState;
}): ReactElement => {
  if (state.phase === 'loading') return <p className="cs-job-applications__note">Loading applications</p>;
  if (state.phase === 'failed') {
    return (
      <p className="cs-job-applications__note" role="alert">
        Could not load the applications. Refresh the page to try again.
      </p>
    );
  }
  const { rows, total } = state;
  if (total === 0) return <p className="cs-job-applications__note">No applications yet.</p>;

  const count = `${total.toLocaleString('en-US')} ${total === 1 ? 'application' : 'applications'}`;
  const all = new URLSearchParams({ 'where[job][in][0]': String(jobId) });
  return (
    <>
      <p className="cs-job-applications__note">
        {total > rows.length ? (
          <>
            Newest {rows.length} shown.{' '}
            <Link href={`/admin/collections/career-applications?${all}`} prefetch={false}>
              See all {count}
            </Link>
          </>
        ) : (
          count
        )}
      </p>
      <ul className="cs-job-applications__rows">
        {rows.map((row) => (
          <li key={row.id}>
            <ApplicantCell rowData={row} />
            <span>{STAGE_LABELS[row.stage]}</span>
            <ReceivedCell rowData={row} />
          </li>
        ))}
      </ul>
    </>
  );
};

/**
 * The newest applications on a job's page. Payload hands a join field bare ids
 * and no total, so the names and the count are read here.
 */
export const JobApplications = (): ReactElement | null => {
  const { id } = useDocumentInfo();
  const [state, setState] = useState<LoadState>({ phase: 'loading' });

  useEffect(() => {
    if (!id) return undefined;
    const request = new AbortController();
    setState({ phase: 'loading' });
    load(id, request.signal)
      .catch((): LoadState => ({ phase: 'failed' }))
      .then((next) => {
        if (!request.signal.aborted) setState(next);
      });
    return () => request.abort();
  }, [id]);

  // A job that is not saved yet cannot have applications.
  if (!id) return null;
  return (
    <div className="cs-job-applications field-type">
      <span className="field-label">Applications</span>
      <JobApplicationsList jobId={id} state={state} />
    </div>
  );
};
