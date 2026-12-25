import { describe, expect, it } from 'vitest';

import { linkedinError } from './validate';

describe('linkedinError', () => {
  it('accepts a blank value: the field is optional', () => {
    expect(linkedinError('')).toBeNull();
    expect(linkedinError('   ')).toBeNull();
  });

  it('accepts a profile link with or without https://', () => {
    expect(linkedinError('linkedin.com/in/dana-lee')).toBeNull();
    expect(linkedinError('www.linkedin.com/in/dana-lee-123/')).toBeNull();
    expect(linkedinError('https://www.linkedin.com/in/dana-lee-123/')).toBeNull();
  });

  it('stops what the server would refuse, so the applicant is told before the upload', () => {
    for (const value of ['N/A', 'na', 'dana lee', '@dana', 'linkedin.com/in/dana lee', '/in/dana']) {
      expect(linkedinError(value), value).toMatch(/LinkedIn profile link/);
    }
  });
});
