import { describe, expect, it } from 'vitest';

import { searchOptions } from './search-options';

const COUNTRIES = [
  { value: 'AU', label: 'Australia', keywords: ['AU'] },
  { value: 'IN', label: 'India', keywords: ['IN'] },
  { value: 'ID', label: 'Indonesia', keywords: ['ID'] },
  { value: 'TR', label: 'Türkiye', keywords: ['TR', 'Turkey'] },
  { value: 'UA', label: 'Ukraine', keywords: ['UA'] },
  { value: 'GB', label: 'United Kingdom', keywords: ['GB', 'UK', 'Great Britain'] },
  { value: 'US', label: 'United States', keywords: ['US', 'USA'] },
];

const find = (query: string): string[] => searchOptions(COUNTRIES, query).map((o) => o.value);

describe('searchOptions', () => {
  it('returns every option in its own order when nothing is typed', () => {
    expect(find('  ')).toEqual(COUNTRIES.map((o) => o.value));
  });

  it('puts an exact short name first', () => {
    expect(find('uk')).toEqual(['GB', 'UA']);
    expect(find('us')[0]).toBe('US');
  });

  it('puts names that start with the text before names that contain it', () => {
    expect(find('ind')).toEqual(['IN', 'ID']);
    expect(find('kingdom')).toEqual(['GB']);
  });

  it('ignores accents and finds an older name while it is being typed', () => {
    expect(find('turki')).toEqual(['TR']);
    expect(find('turke')).toEqual(['TR']);
  });

  it('works for options without keywords', () => {
    expect(searchOptions([{ label: 'City' }, { label: 'Region' }], 'reg')).toEqual([{ label: 'Region' }]);
  });

  it('returns nothing when nothing matches', () => {
    expect(find('zzz')).toEqual([]);
  });
});
