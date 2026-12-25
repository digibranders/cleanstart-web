import type { ComboboxOption } from '@cleanstart/ui';

import type { RoleCount, RoleStatus } from '../../payload/lib/careers/screening/store';

/** Job ids start at 1, so 0 is free for "every role that is not closed" and the headings take negatives. */
export const ALL_ROLES = 0;

const GROUPS: readonly { status: RoleStatus; label: string }[] = [
  { status: 'open', label: 'Open' },
  { status: 'paused', label: 'Paused' },
  { status: 'closed', label: 'Closed' },
];

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const newLabel = (count: number): string => (count > 0 ? `${count.toLocaleString('en-US')} new` : 'No new applications');

export const roleOptions = (roles: readonly RoleCount[], activeNew: number, query: string): ComboboxOption<number>[] => {
  const words = plain(query).split(/\s+/).filter(Boolean);
  const matches = (title: string): boolean => words.every((word) => plain(title).includes(word));
  const options: ComboboxOption<number>[] = [];
  if (matches('All active roles')) options.push({ value: ALL_ROLES, label: 'All active roles', description: newLabel(activeNew) });
  GROUPS.forEach((group, index) => {
    const found = roles.filter((role) => role.status === group.status && matches(role.title));
    if (found.length === 0) return;
    options.push({ value: -(index + 1), label: group.label, disabled: true });
    for (const role of found) options.push({ value: role.id, label: role.title, description: newLabel(role.newCount) });
  });
  return options;
};
