'use client';

import { useDocumentInfo } from '@payloadcms/ui';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { useCallback, useEffect, useState } from 'react';

import { type FileDoc, type ScreeningDetail, toScreeningFile } from '../../../lib/careers/screening/shape';

import { ApplicantHeading, ContactCard, stageChange } from './ApplicantFacts';
import { FileViewer } from './FileViewer';
import { ListNav } from './ListNav';
import { type ResumeOwner, fetchOwners } from './resume-owners';
import { StageControl } from './StageControl';

type Found =
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'nobody' }
  | { state: 'ready'; person: ScreeningDetail; kind: ResumeOwner['kind'] };

const load = async (fileId: number): Promise<Found> => {
  const owner = (await fetchOwners([fileId])).get(fileId);
  if (!owner) return { state: 'nobody' };
  const res = await fetch(`/api/career-applications/screening/detail/${owner.applicationId}`, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`Could not read the application (${res.status}).`);
  return { state: 'ready', person: ((await res.json()) as { application: ScreeningDetail }).application, kind: owner.kind };
};

const HEADING = {
  loading: 'Loading applicant',
  failed: 'The applicant could not be loaded',
  nobody: 'No application uses this file',
} as const;

/**
 * A stored file with the person who sent it: the same heading, contact details
 * and stage as the application page, next to the file itself.
 */
export const ResumePage = (): ReactElement => {
  const { id, initialData } = useDocumentInfo();
  const fileId = Number(id);
  const file = toScreeningFile(initialData as FileDoc | undefined);
  const [found, setFound] = useState<Found>({ state: 'loading' });

  const reload = useCallback(async (): Promise<void> => {
    try {
      setFound(await load(fileId));
    } catch {
      setFound({ state: 'failed' });
    }
  }, [fileId]);
  useEffect(() => void reload(), [reload]);

  const person = found.state === 'ready' ? found.person : null;

  return (
    <div className="cs-application">
      <header className="cs-application__head">
        <ListNav collectionSlug="resumes" plural="Resumes" singular="Resume" id={fileId} />
        {found.state === 'ready' ? (
          <ApplicantHeading person={found.person} />
        ) : (
          <h1 className="cs-application__name">{HEADING[found.state]}</h1>
        )}
        {found.state === 'failed' ? (
          <button type="button" className="cs-btn cs-btn--subtle" onClick={() => void reload()}>
            Try again
          </button>
        ) : null}
      </header>
      <div className={person || found.state === 'loading' ? 'cs-application__body' : undefined}>
        {person ? (
          <div className="cs-application__side">
            <section className="cs-application__card">
              <StageControl id={person.id} stage={person.stage} changed={stageChange(person)} onChanged={() => void reload()} />
            </section>
            <ContactCard person={person} />
            <Link className="cs-btn cs-btn--subtle cs-application__open" href={`/admin/collections/career-applications/${person.id}`} prefetch={false}>
              Open full application
            </Link>
          </div>
        ) : found.state === 'loading' ? (
          <div className="cs-application__card cs-application__waiting" aria-hidden="true" />
        ) : null}
        <div className="cs-application__main">
          {file ? <FileViewer documents={[{ title: found.state === 'ready' ? found.kind : 'File', file }]} /> : null}
        </div>
      </div>
    </div>
  );
};

export default ResumePage;
