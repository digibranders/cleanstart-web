import { describe, expect, it } from 'vitest';

import { splitListSearch } from './list-search';

const typed = (text: string) => ({
  or: ['firstName', 'lastName', 'email', 'phone', 'location'].map((field) => ({ [field]: { like: text } })),
});
const word = (value: string) => ({
  or: ['firstName', 'lastName', 'email', 'phone', 'location'].map((field) => ({ [field]: { contains: value } })),
});

describe('splitListSearch', () => {
  it('finds a full name that is stored as first and last name', () => {
    expect(splitListSearch(typed('Asha Verma'))).toEqual({ and: [word('Asha'), word('Verma')] });
  });

  it('keeps the other filters next to the search', () => {
    expect(splitListSearch({ and: [{ stage: { in: ['new'] } }, typed('Asha Verma')] })).toEqual({
      and: [{ stage: { in: ['new'] } }, { and: [word('Asha'), word('Verma')] }],
    });
  });

  it('treats % and _ as plain text', () => {
    expect(splitListSearch(typed('a_b'))).toEqual({ and: [word('a\\_b')] });
  });

  it('leaves every other query alone', () => {
    const where = { or: [{ email: { equals: 'a@example.com' } }, { phone: { like: '98' } }] };
    expect(splitListSearch(where)).toEqual(where);
    expect(splitListSearch({})).toEqual({});
  });
});
