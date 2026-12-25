import type { Access } from 'payload';
import { describe, expect, it } from 'vitest';

import { Resumes } from './Resumes';

const run = (access: Access | undefined, roles: string[]): unknown =>
  access?.({ req: { user: { id: 1, roles } } } as never);

describe('Resumes access', () => {
  it.each(['hr', 'editor'])('does not let %s replace or delete a resume file', (role) => {
    expect(run(Resumes.access?.update, [role])).toBe(false);
    expect(run(Resumes.access?.delete, [role])).toBe(false);
  });

  it('lets an admin replace or delete a resume file', () => {
    expect(run(Resumes.access?.update, ['admin'])).toBe(true);
    expect(run(Resumes.access?.delete, ['admin'])).toBe(true);
  });

  it.each(['admin', 'editor', 'hr'])('still lets %s read resume files', (role) => {
    expect(run(Resumes.access?.read, [role])).toBe(true);
  });
});
