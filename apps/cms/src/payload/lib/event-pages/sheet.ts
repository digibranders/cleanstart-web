import { google, type sheets_v4 } from 'googleapis';

import { buildAnswerRows } from '../lead-handlers/event-alert';
import type { FormFieldDef } from '../lead-handlers/validate-fields';

/**
 * Mirrors event registrations into a Google Sheet: one tab per event (named by
 * the event slug, which is unique), one row per registration.
 *
 * Columns follow the labels in the tab's header row, so a form that gains a
 * question later adds a column at the end instead of shifting existing rows.
 * Values are written RAW, so a visitor typing "=HYPERLINK(...)" stays text.
 */

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];
const SUBMITTED = 'Submitted (IST)';
const LEAD_ID = 'Lead ID';
const MAX_TAB_NAME = 100;

export type SheetRow = { leadId: number | string; createdAt: Date; fields: Record<string, unknown> };

export const eventSheetId = (): string | null => process.env.EVENT_REGISTRATIONS_SHEET_ID?.trim() || null;

const buildClient = (): sheets_v4.Sheets | null => {
  const raw = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
  if (!raw) return null;
  const sa = JSON.parse(raw) as { client_email?: string; private_key?: string };
  const auth = new google.auth.JWT({
    ...(sa.client_email ? { email: sa.client_email } : {}),
    ...(sa.private_key ? { key: sa.private_key } : {}),
    scopes: SCOPES,
  });
  return google.sheets({ version: 'v4', auth });
};

/** Sheet tab names may not contain : \ / ? * [ ] and are capped at 100 characters. */
export const tabName = (slug: string): string => slug.replace(/[:\\/?*[\]]/gu, '-').slice(0, MAX_TAB_NAME);

const quoted = (tab: string): string => `'${tab.replace(/'/gu, "''")}'`;

const istStamp = (d: Date): string =>
  d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

const alreadyExists = (err: unknown): boolean => err instanceof Error && /already exists/iu.test(err.message);

/** The header row of a tab, creating the tab (bold, frozen header) when it is missing. */
const ensureTab = async (sheets: sheets_v4.Sheets, spreadsheetId: string, tab: string): Promise<string[]> => {
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties(sheetId,title)' });
  const existing = meta.data.sheets?.find((s) => s.properties?.title === tab);
  if (!existing) {
    try {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [{ addSheet: { properties: { title: tab, gridProperties: { frozenRowCount: 1 } } } }],
        },
      });
    } catch (err) {
      // Two registrations can race to create the same tab; the loser just carries on.
      if (!alreadyExists(err)) throw err;
    }
    return [];
  }
  const header = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${quoted(tab)}!1:1` });
  return (header.data.values?.[0] ?? []).map(String);
};

/**
 * Appends registrations to the event's tab. Rows whose Lead ID is already in
 * the tab are skipped, so a re-run of the backfill never duplicates.
 * Returns how many rows were written.
 */
export const appendRegistrations = async (
  spreadsheetId: string,
  slug: string,
  defs: readonly FormFieldDef[],
  rows: readonly SheetRow[],
): Promise<number> => {
  const sheets = buildClient();
  if (!sheets) throw new Error('GOOGLE_APPLICATION_CREDENTIALS_JSON is not set');
  const tab = tabName(slug);
  let header = await ensureTab(sheets, spreadsheetId, tab);

  const labels = [SUBMITTED, ...buildAnswerRows(defs, {}).map(([label]) => label), LEAD_ID];
  const missing = labels.filter((l) => !header.includes(l));
  if (missing.length > 0) {
    header = [...header, ...missing];
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${quoted(tab)}!A1`,
      valueInputOption: 'RAW',
      requestBody: { values: [header] },
    });
    if (missing.length === header.length) {
      const sheetId = (await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties(sheetId,title)' })).data.sheets?.find(
        (s) => s.properties?.title === tab,
      )?.properties?.sheetId;
      if (sheetId != null) {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [
              {
                repeatCell: {
                  range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
                  cell: { userEnteredFormat: { textFormat: { bold: true } } },
                  fields: 'userEnteredFormat.textFormat.bold',
                },
              },
            ],
          },
        });
      }
    }
  }

  const idCol = header.indexOf(LEAD_ID);
  const seen = new Set<string>();
  if (idCol >= 0) {
    const col = String.fromCharCode(65 + (idCol % 26));
    const ids = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${quoted(tab)}!${col}2:${col}` });
    for (const [v] of ids.data.values ?? []) seen.add(String(v));
  }

  const values = rows
    .filter((r) => !seen.has(String(r.leadId)))
    .map((r) => {
      const byLabel = new Map<string, string>(
        buildAnswerRows(defs, r.fields).map(([label, value]) => [label, value ?? ''] as [string, string]),
      );
      byLabel.set(SUBMITTED, istStamp(r.createdAt));
      byLabel.set(LEAD_ID, String(r.leadId));
      return header.map((h) => byLabel.get(h) ?? '');
    });
  if (values.length === 0) return 0;

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${quoted(tab)}!A1`,
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values },
  });
  return values.length;
};
