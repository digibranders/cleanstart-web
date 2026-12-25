import { describe, expect, it } from 'vitest';

import { canScreen } from './access';

describe('canScreen', () => {
  it.each(['admin', 'editor', 'hr'])('lets %s screen applications', (role) => {
    expect(canScreen({ id: 1, roles: [role] })).toBe(true);
  });

  it.each(['seo', 'author', 'events', 'legal'])('refuses %s', (role) => {
    expect(canScreen({ id: 1, roles: [role] })).toBe(false);
  });

  it('refuses a disabled account, whose session Payload keeps alive until its token expires', () => {
    expect(canScreen({ id: 1, roles: ['hr'], enabled: false })).toBe(false);
    expect(canScreen({ id: 1, roles: ['admin'], enabled: false })).toBe(false);
    expect(canScreen({ id: 1, roles: ['hr'], enabled: true })).toBe(true);
  });

  it('refuses a signed-out request and an account with no roles', () => {
    expect(canScreen(null)).toBe(false);
    expect(canScreen(undefined)).toBe(false);
    expect(canScreen({ id: 1 })).toBe(false);
  });
});
