import { describe, expect, it } from 'vitest';

import { exactTime, fileKind, fileSize, fullName, relativeTime } from './format';

const NOW = new Date('2026-12-25T07:34:00.000Z');
const ago = (minutes: number): string => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const IST = 'Asia/Kolkata';

describe('relativeTime', () => {
  it.each([
    [0, 'Just now'],
    [1, '1 min ago'],
    [12, '12 min ago'],
    [59, '59 min ago'],
    [60, '1 hr ago'],
    [23 * 60, '23 hr ago'],
    [24 * 60, 'Yesterday'],
    [47 * 60, 'Yesterday'],
    [48 * 60, '2 days ago'],
    [6 * 24 * 60, '6 days ago'],
  ])('%i minutes back reads "%s"', (minutes, expected) => {
    expect(relativeTime(ago(minutes), NOW, IST)).toBe(expected);
  });

  it('switches to the date after a week', () => {
    expect(relativeTime(ago(7 * 24 * 60), NOW, IST)).toBe('18 Dec 2026');
    expect(relativeTime('2025-11-20T10:00:00.000Z', NOW, IST)).toBe('20 Nov 2025');
  });

  it('never reads as the future when the server clock is a little ahead', () => {
    expect(relativeTime(ago(-3), NOW, IST)).toBe('Just now');
  });

  it('says so when the value is not a date', () => {
    expect(relativeTime('nonsense', NOW, IST)).toBe('Date unknown');
  });
});

describe('exactTime', () => {
  it('gives the day and the time in the reader\'s time zone', () => {
    expect(exactTime('2026-12-25T07:34:00.000Z', IST)).toBe('25 Dec 2026, 1:04 PM');
    expect(exactTime('2026-12-24T19:00:00.000Z', IST)).toBe('25 Dec 2026, 12:30 AM');
  });

  it('is empty for a value that is not a date', () => {
    expect(exactTime('nonsense', IST)).toBe('');
  });
});

describe('fileSize', () => {
  it.each([
    [0, '0 KB'],
    [300, '1 KB'],
    [278_000, '271 KB'],
    [1_048_576, '1.0 MB'],
    [5_600_000, '5.3 MB'],
  ])('%i bytes reads "%s"', (bytes, expected) => {
    expect(fileSize(bytes)).toBe(expected);
  });
});

describe('fileKind', () => {
  it.each([
    ['application/pdf', 'PDF'],
    ['application/msword', 'DOC'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX'],
    ['application/octet-stream', 'File'],
    ['', 'File'],
  ])('%s is %s', (mime, expected) => {
    expect(fileKind(mime)).toBe(expected);
  });
});

describe('fullName', () => {
  it('joins the names and survives a missing one', () => {
    expect(fullName({ firstName: 'Asha', lastName: 'Verma', removed: false })).toBe('Asha Verma');
    expect(fullName({ firstName: ' Asha ', lastName: null, removed: false })).toBe('Asha');
    expect(fullName({ firstName: null, lastName: null, removed: false })).toBe('Name not given');
  });

  it('says the details were removed for an application past retention', () => {
    expect(fullName({ firstName: null, lastName: null, removed: true })).toBe('Details removed');
  });
});
