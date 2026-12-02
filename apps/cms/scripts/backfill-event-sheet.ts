#!/usr/bin/env -S node --no-warnings --experimental-strip-types
/**
 * One-shot: copy every existing event registration into the events Google
 * Sheet (one tab per event). Safe to re-run: rows already in a tab are skipped.
 *
 * In the prod container (env is in the process, there is no .env):
 *   /app/node_modules/.bin/tsx scripts/backfill-event-sheet.ts
 */
import { getPayload } from 'payload';

import { appendRegistrations, eventSheetId, syncOverview } from '../src/payload/lib/event-pages/sheet.ts';
import payloadConfig from '../src/payload.config.ts';

const spreadsheetId = eventSheetId();
if (!spreadsheetId) throw new Error('EVENT_REGISTRATIONS_SHEET_ID is not set');

const payload = await getPayload({ config: payloadConfig });
const events = await payload.find({ collection: 'eventPages', limit: 200, depth: 0, overrideAccess: true });

for (const event of events.docs) {
  const slug = String(event.slug);
  const leads = await payload.find({
    collection: 'leads',
    where: { source: { equals: `event:${slug}` } },
    sort: 'createdAt',
    limit: 5000,
    depth: 1,
    overrideAccess: true,
  });
  if (leads.docs.length === 0) continue;
  const form = leads.docs[0]?.form;
  const defs = typeof form === 'object' && form ? (form.fields ?? []) : [];
  const written = await appendRegistrations(
    spreadsheetId,
    { slug, title: String(event.title ?? slug) },
    defs,
    leads.docs.map((l) => ({ leadId: l.id, createdAt: new Date(l.createdAt), fields: (l.fields ?? {}) as Record<string, unknown> })),
  );
  console.log(`${slug}: ${written} of ${leads.docs.length} written`);
}
await syncOverview(
  spreadsheetId,
  events.docs.map((e) => ({ slug: String(e.slug), title: String(e.title ?? e.slug) })),
);
process.exit(0);
