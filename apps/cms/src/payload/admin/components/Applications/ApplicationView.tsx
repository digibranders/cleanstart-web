import Link from 'next/link';
import type { DocumentViewServerProps } from 'payload';
import type { ReactElement } from 'react';

import { exactTime } from '../../../lib/careers/format';
import { loadDetail } from '../../../lib/careers/screening/detail';
import type { ApplicationDoc, ScreeningDetail } from '../../../lib/careers/screening/shape';
import { STAGE_LABELS } from '../../../lib/careers/stages';
import { IST, type SubmissionDoc, submissionFacts } from '../../../lib/careers/submission-facts';

import { ApplicantHeading, ContactCard, Fact, stageChange } from './ApplicantFacts';
import { FileViewer } from './FileViewer';
import { ListNav } from './ListNav';
import { NotesField } from './NotesField';
import { StageControl } from './StageControl';

const LIST = '/admin/collections/career-applications';

const Others = ({ others }: Pick<ScreeningDetail, 'others'>): ReactElement | null =>
  others.length === 0 ? null : (
    <section className="cs-application__card">
      <h2 className="cs-application__heading">Other applications from this email</h2>
      <ul className="cs-application__others">
        {others.map((other) => (
          <li key={other.id}>
            <Link href={`${LIST}/${other.id}`} prefetch={false}>
              {other.roleTitle}
            </Link>
            <span className="cs-applicant__sub">
              {exactTime(other.appliedAt, IST).split(',')[0]}, {STAGE_LABELS[other.stage].toLowerCase()}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );

/**
 * The page for one application: who applied, where they stand and their resume,
 * side by side. Replaces Payload's form, which showed 30 locked fields and only
 * the resume's file name. What the applicant sent cannot be edited here.
 */
export const ApplicationView = async ({ doc, initPageResult }: DocumentViewServerProps): Promise<ReactElement> => {
  const person = await loadDetail(initPageResult.req, doc as unknown as ApplicationDoc);

  return (
    <div className="cs-application">
      <header className="cs-application__head">
        <ListNav key={person.id} collectionSlug="career-applications" plural="Applications" singular="Application" id={person.id} />
        <ApplicantHeading person={person} />
      </header>

      <div className="cs-application__body">
        <div className="cs-application__side">
          <section className="cs-application__card">
            <StageControl
              key={`stage-${person.id}`}
              id={person.id}
              stage={person.stage}
              changed={stageChange(person)}
            />
            {person.removed ? null : <NotesField key={`notes-${person.id}`} id={person.id} saved={person.notes} />}
          </section>
          <ContactCard person={person} />
          <Others others={person.others} />
          <details className="cs-application__card">
            <summary className="cs-application__heading">How this application was sent</summary>
            <dl className="cs-application__facts">
              {submissionFacts(doc as unknown as SubmissionDoc).map((fact) => (
                <Fact key={fact.label} label={fact.label}>
                  {fact.value}
                </Fact>
              ))}
            </dl>
          </details>
        </div>

        <div className="cs-application__main">
          {person.coverLetter ? (
            <details className="cs-application__card">
              <summary className="cs-application__heading">Cover letter</summary>
              <p className="cs-application__letter">{person.coverLetter}</p>
            </details>
          ) : null}
          {person.coverLetterFile ? <FileViewer title="Cover letter file" file={person.coverLetterFile} preview={false} /> : null}
          {person.resume ? (
            <FileViewer key={person.resume.id} title="Resume" file={person.resume} />
          ) : (
            <p className="cs-file__none">{person.removed ? 'The resume was removed.' : 'No resume is attached to this application.'}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplicationView;
