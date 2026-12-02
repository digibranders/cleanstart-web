import { appendRegistrations, eventSheetId } from '../event-pages/sheet';
import type { LeadHandler, LeadHandlerContext, LeadHandlerResult, LeadSubmission } from './types';

/** Adds each event registration as a row in the events Google Sheet (one tab per event). */
const NAME = 'event-registration-sheet';

export const eventSheetHandler: LeadHandler = {
  name: NAME,
  kind: 'secondary',
  async run(submission: LeadSubmission, ctx: LeadHandlerContext): Promise<LeadHandlerResult> {
    const source = submission.source ?? '';
    if (!source.startsWith('event:')) return { handler: NAME, status: 'skipped', reason: 'not-an-event' };
    if (ctx.duplicateOfLeadId != null) return { handler: NAME, status: 'skipped', reason: 'duplicate-submission' };
    if (ctx.leadId == null) return { handler: NAME, status: 'skipped', reason: 'no-lead-id' };
    const spreadsheetId = eventSheetId();
    if (!spreadsheetId) return { handler: NAME, status: 'skipped', reason: 'no-sheet-configured' };

    try {
      const slug = source.slice('event:'.length);
      const found = await ctx.payload.find({ collection: 'eventPages', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
      const title = String(found.docs[0]?.title ?? slug);
      await appendRegistrations(spreadsheetId, { slug, title }, ctx.formFieldDefs ?? [], [
        { leadId: ctx.leadId, createdAt: new Date(), fields: submission.fields },
      ]);
      return { handler: NAME, status: 'synced' };
    } catch (error) {
      return { handler: NAME, status: 'failed', error: error instanceof Error ? error.message : String(error) };
    }
  },
};
