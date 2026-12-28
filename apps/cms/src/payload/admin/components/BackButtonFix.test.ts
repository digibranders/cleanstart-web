import { describe, expect, it } from 'vitest';

import { backWasIgnored } from './BackButtonFix';

describe('backWasIgnored', () => {
  it('spots a page Next.js does not know it should leave', () => {
    expect(backWasIgnored(null, '/admin/collections/jobs', '/admin/collections/jobs/1')).toBe(true);
  });

  it('leaves a working Back button and jumps within a page alone', () => {
    expect(backWasIgnored({ __NA: true }, '/admin/collections/jobs', '/admin/collections/jobs/1')).toBe(false);
    expect(backWasIgnored(null, '/admin/collections/jobs', '/admin/collections/jobs')).toBe(false);
  });
});
