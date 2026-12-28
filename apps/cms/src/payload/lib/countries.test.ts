import { searchOptions } from '@cleanstart/ui';
import { describe, expect, it } from 'vitest';

import { QUICK_CREATE_CONFIG } from '../admin/lib/quick-create-config';
import { COUNTRY_OPTIONS } from './countries';

const labelOf = (code: string): string | undefined => COUNTRY_OPTIONS.find((o) => o.value === code)?.label;

describe('COUNTRY_OPTIONS', () => {
  it('lists every ISO 3166-1 country once, with a real name', () => {
    expect(COUNTRY_OPTIONS).toHaveLength(249);
    expect(new Set(COUNTRY_OPTIONS.map((o) => o.value)).size).toBe(249);
    expect(COUNTRY_OPTIONS.filter((o) => !/^[A-Z]{2}$/.test(o.value) || o.label === o.value)).toEqual([]);
    expect(labelOf('IN')).toBe('India');
  });

  it('is sorted by name', () => {
    const names = COUNTRY_OPTIONS.map((o) => o.label);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it.each([
    ['uk', 'GB'],
    ['usa', 'US'],
    ['uae', 'AE'],
    ['holland', 'NL'],
    ['turkey', 'TR'],
  ])('finds %s first', (query, code) => {
    expect(searchOptions(COUNTRY_OPTIONS, query)[0]?.value).toBe(code);
  });
});

describe('New job location form', () => {
  it('asks for a country by name, not for a code', () => {
    const field = QUICK_CREATE_CONFIG.jobLocations?.fields.find((f) => 'name' in f && f.name === 'isoCountry');
    expect(field).toMatchObject({ type: 'select', label: 'Country', required: true, options: COUNTRY_OPTIONS });
  });
});
