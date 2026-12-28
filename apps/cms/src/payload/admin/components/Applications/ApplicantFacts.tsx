import type { ReactElement, ReactNode } from 'react';

import { fullName } from '../../../lib/careers/format';
import type { ScreeningDetail } from '../../../lib/careers/screening/shape';
import { istTime } from '../../../lib/careers/submission-facts';

import { CopyButton } from './CopyButton';
import { HumanCheckFlag } from './HumanCheckFlag';

/** Who applied, for what and when: the heading of the application and the resume page. */
export const ApplicantHeading = ({ person }: { readonly person: ScreeningDetail }): ReactElement => (
  <>
    <h1 className="cs-application__name">
      {fullName(person)}
      {person.unverified && !person.removed ? <HumanCheckFlag /> : null}
    </h1>
    <p className="cs-application__role">
      {[person.roleTitle, person.roleLocation].filter(Boolean).join(', ')}
      <span className="cs-applicant__sub"> Applied {istTime(person.appliedAt)}</span>
    </p>
  </>
);

/** "Set by Asha on 25 Dec 2026, 5:46 PM IST", or empty when the stage was never changed. */
export const stageChange = ({ stageChangedAt, stageChangedBy }: ScreeningDetail): string =>
  stageChangedAt ? `${stageChangedBy ? `Set by ${stageChangedBy}` : 'Set'} on ${istTime(stageChangedAt)}` : '';

export const Fact = ({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement => (
  <div className="cs-application__fact">
    <dt>{label}</dt>
    <dd>{children || <span className="cs-applicant__sub">Not given</span>}</dd>
  </div>
);

const Facts = ({ person }: { readonly person: ScreeningDetail }): ReactElement => (
  <dl className="cs-application__facts">
    <Fact label="Email">
      {person.email ? (
        <>
          <a href={`mailto:${person.email}`}>{person.email}</a>
          <CopyButton what="Email" value={person.email} />
        </>
      ) : null}
    </Fact>
    <Fact label="Phone">
      {person.phone ? (
        <>
          <a href={`tel:${person.phone}`}>{person.phone}</a>
          <CopyButton what="Phone number" value={person.phone} />
        </>
      ) : null}
    </Fact>
    <Fact label="Based in">{person.location}</Fact>
    <Fact label="LinkedIn">
      {person.linkedinUrl ? (
        <a href={person.linkedinUrl} target="_blank" rel="noreferrer">
          {person.linkedinUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}
        </a>
      ) : null}
    </Fact>
    <Fact label="Heard from">{person.howDidYouHear}</Fact>
  </dl>
);

export const ContactCard = ({ person }: { readonly person: ScreeningDetail }): ReactElement => (
  <section className="cs-application__card">
    <h2 className="cs-application__heading">Contact</h2>
    {person.removed ? <p>Personal details and the resume were removed after 365 days.</p> : <Facts person={person} />}
  </section>
);
