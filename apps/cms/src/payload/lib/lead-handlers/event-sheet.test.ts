import { describe, expect, it, vi } from 'vitest';

import { eventSheetHandler } from './event-sheet';
import type { LeadHandlerContext, LeadSubmission } from './types';

vi.mock('../event-pages/sheet', () => ({
  eventSheetId: () => process.env.EVENT_REGISTRATIONS_SHEET_ID || null,
  appendRegistrations: vi.fn(async () => 1),
}));

const sub = (source: string | undefined): LeadSubmission =>
  ({ formId: 1, formSchemaVersion: 1, fields: {}, source }) as LeadSubmission;
const ctx = (over: Partial<LeadHandlerContext> = {}): LeadHandlerContext =>
  ({ payload: { find: async () => ({ docs: [{ title: 'Dinner' }] }) }, leadId: 5, duplicateOfLeadId: undefined, formFieldDefs: [], ...over }) as LeadHandlerContext;

describe('eventSheetHandler', () => {
  it('skips non-event leads', async () => {
    expect((await eventSheetHandler.run(sub('https://x'), ctx())).status).toBe('skipped');
  });
  it('skips when no sheet is configured', async () => {
    process.env.EVENT_REGISTRATIONS_SHEET_ID = '';
    const r = await eventSheetHandler.run(sub('event:a'), ctx());
    expect(r).toMatchObject({ status: 'skipped', reason: 'no-sheet-configured' });
  });
  it('writes an event registration', async () => {
    process.env.EVENT_REGISTRATIONS_SHEET_ID = 'sheet1';
    expect((await eventSheetHandler.run(sub('event:a'), ctx())).status).toBe('synced');
  });
});
