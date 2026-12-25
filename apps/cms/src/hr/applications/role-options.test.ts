import { describe, expect, it } from 'vitest';

import type { RoleCount } from '../../payload/lib/careers/screening/store';

import { ALL_ROLES, roleOptions } from './role-options';

const roles: RoleCount[] = [
  { id: 1, title: 'DevOps Engineer', status: 'open', newCount: 31, total: 40 },
  { id: 2, title: 'Account Executive', status: 'open', newCount: 1200, total: 1300 },
  { id: 3, title: 'Finance & Compliance', status: 'paused', newCount: 0, total: 6 },
  { id: 4, title: 'Senior DevOps Engineer', status: 'closed', newCount: 5, total: 12 },
];
const labels = (query: string): string[] => roleOptions(roles, 1231, query).map((option) => option.label);

describe('roleOptions', () => {
  it('lists all active roles first, then open, paused and closed under their own headings', () => {
    expect(labels('')).toEqual([
      'All active roles',
      'Open',
      'DevOps Engineer',
      'Account Executive',
      'Paused',
      'Finance & Compliance',
      'Closed',
      'Senior DevOps Engineer',
    ]);
  });

  it('makes headings impossible to choose', () => {
    const headings = roleOptions(roles, 1231, '').filter((option) => option.disabled);
    expect(headings.map((option) => option.label)).toEqual(['Open', 'Paused', 'Closed']);
  });

  it('shows how many are new, with thousands separators', () => {
    const options = roleOptions(roles, 1231, '');
    expect(options[0]).toMatchObject({ value: ALL_ROLES, description: '1,231 new' });
    expect(options.find((option) => option.value === 2)?.description).toBe('1,200 new');
    expect(options.find((option) => option.value === 3)?.description).toBe('No new applications');
  });

  it('finds roles by words in any order, ignoring case and accents, and drops empty headings', () => {
    expect(labels('engineer DEV')).toEqual(['Open', 'DevOps Engineer', 'Closed', 'Senior DevOps Engineer']);
    expect(labels('finance')).toEqual(['Paused', 'Finance & Compliance']);
    expect(labels('plumber')).toEqual([]);
  });
});
