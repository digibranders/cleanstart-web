import { LEAD_CHANNEL_OPTIONS, LEAD_DEVICE_OPTIONS } from '../lead-handlers/attribution';

import { exactTime } from './format';

export type SubmissionFact = { label: string; value: string };

type Touch = { source?: string | null; medium?: string | null; campaign?: string | null };

/** The stored fields that say how an application arrived, as opposed to who sent it. */
export type SubmissionDoc = {
  id: number;
  turnstilePassed?: boolean | null;
  source?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  consentGivenAt?: string | null;
  consentSnapshot?: string | null;
  privacyPolicyVersion?: string | null;
  piiRedactedAt?: string | null;
  utm?: Touch | null;
  attribution?: {
    channel?: string | null;
    device?: string | null;
    firstTouch?: (Touch & { landingPage?: string | null; referrer?: string | null }) | null;
  } | null;
};

/** Shown wherever a failed check is: it must not read as a judgement of the applicant. */
export const HUMAN_CHECK_HELP = 'The spam check did not pass in this browser. Often a real person, sometimes spam.';

export const IST = 'Asia/Kolkata';

/** "25 Dec 2026, 1:04 PM IST", or empty when there is no date. */
export const istTime = (iso: string | null | undefined): string => {
  const text = iso ? exactTime(iso, IST) : '';
  return text && `${text} IST`;
};

const labelIn = (options: readonly { label: string; value: string }[], value: string | null | undefined): string =>
  options.find((option) => option.value === value)?.label ?? '';

const campaign = (touch: Touch | null | undefined): string =>
  [touch?.source, touch?.medium, touch?.campaign].filter(Boolean).join(' / ');

export const submissionFacts = (doc: SubmissionDoc): SubmissionFact[] => {
  const first = doc.attribution?.firstTouch;
  const facts: [string, string | null | undefined][] = [
    ['Application number', String(doc.id)],
    [
      'Human check',
      doc.turnstilePassed === false
        ? `Failed. ${HUMAN_CHECK_HELP}`
        : 'Passed',
    ],
    ['Sent from page', doc.source],
    ['Channel', labelIn(LEAD_CHANNEL_OPTIONS, doc.attribution?.channel)],
    ['Campaign', campaign(doc.utm)],
    ['First seen from', first?.referrer],
    ['First page visited', first?.landingPage],
    ['First campaign', campaign(first)],
    ['Device', labelIn(LEAD_DEVICE_OPTIONS, doc.attribution?.device)],
    ['Browser', doc.userAgent],
    ['IP address', doc.ip],
    ['Consent given', istTime(doc.consentGivenAt)],
    ['Consent text', doc.consentSnapshot],
    ['Privacy policy version', doc.privacyPolicyVersion],
    ['Personal details removed', istTime(doc.piiRedactedAt)],
  ];
  return facts.flatMap(([label, value]) => (value ? [{ label, value }] : []));
};
