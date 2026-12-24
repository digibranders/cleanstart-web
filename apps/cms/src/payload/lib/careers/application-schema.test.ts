import { describe, expect, it } from 'vitest';

import { applicationFieldsSchema } from './application-schema';

const valid = {
  jobSlug: 'senior-engineer',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+14155552671',
  coverLetter: 'hi',
  linkedinUrl: 'https://linkedin.com/in/ada',
};

describe('applicationFieldsSchema', () => {
  it('accepts a valid payload', () => {
    expect(applicationFieldsSchema.safeParse(valid).success).toBe(true);
  });
  it('requires jobSlug, names, and email', () => {
    expect(applicationFieldsSchema.safeParse({ ...valid, jobSlug: '' }).success).toBe(false);
    expect(applicationFieldsSchema.safeParse({ ...valid, email: 'nope' }).success).toBe(false);
    expect(applicationFieldsSchema.safeParse({ ...valid, firstName: '' }).success).toBe(false);
  });
  it('allows optional fields to be omitted', () => {
    expect(
      applicationFieldsSchema.safeParse({ jobSlug: 'x', firstName: 'A', lastName: 'B', email: 'a@b.com' }).success,
    ).toBe(true);
  });
});

describe('applicationFieldsSchema — personal email allowed, E.164 phone required', () => {
  it('accepts a free-mail address, because applicants rarely apply from a work inbox', () => {
    expect(applicationFieldsSchema.safeParse({ ...valid, email: 'ada@gmail.com' }).success).toBe(
      true,
    );
  });

  it('still rejects a malformed address', () => {
    expect(applicationFieldsSchema.safeParse({ ...valid, email: 'ada@' }).success).toBe(false);
  });

  it('rejects a phone that is not E.164', () => {
    expect(applicationFieldsSchema.safeParse({ ...valid, phone: '555 0100' }).success).toBe(false);
  });
});

describe('applicationFieldsSchema: LinkedIn link follows the collection rule', () => {
  const parse = (linkedinUrl: string) =>
    applicationFieldsSchema.safeParse({ ...valid, linkedinUrl });

  it('adds https:// to a link pasted without it', () => {
    const result = parse('www.linkedin.com/in/ada');
    expect(result.success && result.data.linkedinUrl).toBe('https://www.linkedin.com/in/ada');
  });

  it('trims surrounding spaces and treats a blank value as not given', () => {
    const padded = parse('  https://linkedin.com/in/ada  ');
    expect(padded.success && padded.data.linkedinUrl).toBe('https://linkedin.com/in/ada');
    const blank = parse('   ');
    expect(blank.success && blank.data.linkedinUrl).toBeUndefined();
  });

  // Each of these passed the old z.string().url() check and then failed the
  // career-applications collection validator, after the emails had been sent.
  it.each(['https://www.linkedin.com/in/ada lovelace', 'linkedin:ada', 'ftp://linkedin.com/in/ada', 'javascript:alert(1)'])(
    'rejects %s before anything is stored or sent',
    (value) => {
      expect(parse(value).success).toBe(false);
    },
  );
});
