import { describe, expect, it } from 'vitest';

import { neighboursOf } from './neighbours';

describe('neighboursOf', () => {
  it('gives the rows above and below in the list', () => {
    expect(neighboursOf('[9,8,7]', 8)).toEqual({ previous: 9, next: 7 });
    expect(neighboursOf('[9,8,7]', 9)).toEqual({ previous: null, next: 8 });
    expect(neighboursOf('[9,8,7]', 7)).toEqual({ previous: 8, next: null });
  });

  it('gives nothing when the application was not opened from the list', () => {
    const none = { previous: null, next: null };
    expect(neighboursOf('[9,8,7]', 1)).toEqual(none);
    expect(neighboursOf(null, 1)).toEqual(none);
    expect(neighboursOf('not json', 1)).toEqual(none);
    expect(neighboursOf('{"a":1}', 1)).toEqual(none);
  });
});
