import { describe, expect, it } from 'vitest';

import { APPLICATION_STAGES, STAGE_LABELS, isApplicationStage } from './stages';
import { CareerApplications } from '../../collections/CareerApplications';

describe('application stages', () => {
  it('lists the stages in pipeline order, with the two exits last', () => {
    expect(APPLICATION_STAGES).toEqual(['new', 'shortlisted', 'interview', 'offer', 'hired', 'on_hold', 'rejected']);
  });

  it('has a plain label for every stage', () => {
    expect(STAGE_LABELS).toEqual({
      new: 'New',
      shortlisted: 'Shortlisted',
      interview: 'Interview',
      offer: 'Offer',
      hired: 'Hired',
      on_hold: 'On hold',
      rejected: 'Rejected',
    });
  });

  it('recognises a stage and rejects anything else', () => {
    expect(isApplicationStage('on_hold')).toBe(true);
    expect(isApplicationStage('all')).toBe(false);
    expect(isApplicationStage(undefined)).toBe(false);
  });
});

describe('CareerApplications screening fields', () => {
  const field = (name: string): Record<string, unknown> | undefined =>
    CareerApplications.fields.find((f) => 'name' in f && f.name === name) as Record<string, unknown> | undefined;

  it('starts every application as New and offers every stage', () => {
    const stage = field('stage');
    expect(stage).toMatchObject({ type: 'select', required: true, defaultValue: 'new', index: true });
    expect((stage?.options as { value: string }[]).map((o) => o.value)).toEqual([...APPLICATION_STAGES]);
  });

  it.each(['stage', 'hrNotes', 'stageChangedAt', 'stageChangedBy'])(
    'keeps %s out of the generic update path',
    (name) => {
      const access = field(name)?.access as { update?: (args: never) => boolean } | undefined;
      expect(access?.update?.({ req: { user: { id: 1, roles: ['admin'] } } } as never)).toBe(false);
    },
  );

  it('caps notes at 5,000 characters', () => {
    expect(field('hrNotes')).toMatchObject({ type: 'textarea', maxLength: 5000 });
  });

  it('no longer lists the email delivery column by default', () => {
    expect(CareerApplications.admin?.defaultColumns).not.toContain('emailDelivery');
  });
});
