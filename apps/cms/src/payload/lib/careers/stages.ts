/** Where an application stands in hiring. Ordered as the portal shows them. */
export const APPLICATION_STAGES = ['new', 'shortlisted', 'interview', 'offer', 'hired', 'on_hold', 'rejected'] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  new: 'New',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offer: 'Offer',
  hired: 'Hired',
  on_hold: 'On hold',
  rejected: 'Rejected',
};

export const isApplicationStage = (value: unknown): value is ApplicationStage =>
  typeof value === 'string' && (APPLICATION_STAGES as readonly string[]).includes(value);
