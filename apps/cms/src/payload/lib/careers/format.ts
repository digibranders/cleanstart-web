const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const parts = (date: Date, timeZone: string | undefined, withTime: boolean): Record<string, string> => {
  const format = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit', hour12: true } : {}),
    timeZone,
  });
  return Object.fromEntries(format.formatToParts(date).map((part) => [part.type, part.value]));
};

const dayOf = (date: Date, timeZone?: string): string => {
  const p = parts(date, timeZone, false);
  return `${p.day} ${p.month} ${p.year}`;
};

/** "12 min ago" for the last week, the date after that. Built by hand so server and browser print the same text. */
export const relativeTime = (iso: string, now: Date, timeZone?: string): string => {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return 'Date unknown';
  const elapsed = now.getTime() - then.getTime();
  if (elapsed < MINUTE) return 'Just now';
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)} min ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)} hr ago`;
  if (elapsed < 2 * DAY) return 'Yesterday';
  if (elapsed < 7 * DAY) return `${Math.floor(elapsed / DAY)} days ago`;
  return dayOf(then, timeZone);
};

/** "25 Dec 2026, 1:04 PM" in the reader's time zone, or empty when the value is not a date. */
export const exactTime = (iso: string, timeZone?: string): string => {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return '';
  const p = parts(then, timeZone, true);
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${(p.dayPeriod ?? '').toUpperCase()}`;
};

export const fileSize = (bytes: number): string => {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1_048_576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
};

const FILE_KINDS: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/msword': 'DOC',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
};

export const fileKind = (mimeType: string): string => FILE_KINDS[mimeType] ?? 'File';

export const fullName = (person: { firstName: string | null; lastName: string | null; removed: boolean }): string => {
  if (person.removed) return 'Details removed';
  const name = [person.firstName, person.lastName].map((part) => part?.trim()).filter(Boolean).join(' ');
  return name || 'Name not given';
};
