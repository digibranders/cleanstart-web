import { google, type sheets_v4 } from 'googleapis';

import { buildAnswerRows } from '../lead-handlers/event-alert';
import type { FormFieldDef } from '../lead-handlers/validate-fields';

/**
 * Mirrors event registrations into a Google Sheet.
 *
 * - "Overview" tab: KPI tiles and one summary row per event (live formulas).
 * - One tab per event, named by the event slug (unique): styled header, frozen,
 *   banded rows, a filter on every column, and a real date in column A.
 *
 * Columns follow the labels in the tab's header row, so a form that gains a
 * question later adds a column at the end instead of shifting existing rows.
 * Values are written RAW, so a visitor typing "=HYPERLINK(...)" stays text.
 */

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];
const SUBMITTED = 'Submitted (IST)';
const LEAD_ID = 'Lead ID';
const OVERVIEW = 'Overview';
const CAB_LABEL = 'Cab Required';
const MAX_TAB_NAME = 100;
const EVENTS_SITE = (process.env.EVENTS_SITE_URL ?? 'https://events.cleanstart.com').replace(/\/$/u, '');
const OVERVIEW_HEADER = ['Event', 'Registered', 'Need a cab', 'Today', 'Last 7 days', 'Latest registration', 'Registration page', 'Sheet tab'];
const HEADER_ROW = 3; // event tabs: rows 1-2 are the KPI strip, row 3 the column header
const DATA_ROW = HEADER_ROW + 1;
const TABLE_TOP = 9; // first event row on the Overview tab (1-based)
const DATE_FORMAT = 'dd mmm yyyy, hh:mm';

const NAVY = { red: 0.043, green: 0.122, blue: 0.227 };
const WHITE = { red: 1, green: 1, blue: 1 };
const TINT = { red: 0.953, green: 0.965, blue: 0.98 };
const MUTED = { red: 0.42, green: 0.46, blue: 0.52 };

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

/** Days since 1899-12-30 in IST, the serial a sheet set to Asia/Kolkata reads as a date. */
export const istSerial = (d: Date): number => (d.getTime() + 5.5 * 3_600_000) / 86_400_000 + 25_569;

const alreadyExists = (err: unknown): boolean => err instanceof Error && /already exists/iu.test(err.message);

const tabIds = async (sheets: sheets_v4.Sheets, spreadsheetId: string): Promise<Map<string, number>> => {
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties(sheetId,title)' });
  return new Map(
    (meta.data.sheets ?? []).flatMap((s) => (s.properties?.title != null && s.properties.sheetId != null ? [[s.properties.title, s.properties.sheetId] as [string, number]] : [])),
  );
};

const cell = (value: string | number, extra: sheets_v4.Schema$CellFormat = {}): sheets_v4.Schema$CellData => ({
  userEnteredValue: typeof value === 'number' ? { numberValue: value } : value.startsWith('=') ? { formulaValue: value } : { stringValue: value },
  userEnteredFormat: extra,
});

/** Creates the Overview tab: title, five KPI tiles and the per-event table header. */
const createOverview = async (sheets: sheets_v4.Sheets, spreadsheetId: string, ids: Map<string, number>): Promise<number> => {
  const top = TABLE_TOP;
  const kpis: [string, string, string?][] = [
    ['TOTAL REGISTRATIONS', `=SUM(B${top}:B)`],
    ['EVENTS', `=COUNTA(A${top}:A)`],
    ['TODAY', `=SUM(D${top}:D)`],
    ['LAST 7 DAYS', `=SUM(E${top}:E)`],
    ['NEED A CAB', `=SUM(C${top}:C)`],
  ];
  const header = OVERVIEW_HEADER;
  const requests: sheets_v4.Schema$Request[] = [];

  const sole = ids.size === 1 ? [...ids.entries()][0] : undefined;
  let sheetId: number;
  if (sole && sole[0] === 'Sheet1') {
    sheetId = sole[1];
    requests.push({ updateSheetProperties: { properties: { sheetId, title: OVERVIEW, index: 0, gridProperties: { hideGridlines: true } }, fields: 'title,index,gridProperties.hideGridlines' } });
  } else {
    const added = await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ addSheet: { properties: { title: OVERVIEW, index: 0, gridProperties: { hideGridlines: true } } } }] },
    });
    sheetId = added.data.replies?.[0]?.addSheet?.properties?.sheetId ?? 0;
  }

  requests.push(
    { updateSpreadsheetProperties: { properties: { timeZone: 'Asia/Kolkata' }, fields: 'timeZone' } },
    {
      updateCells: {
        start: { sheetId, rowIndex: 0, columnIndex: 0 },
        fields: 'userEnteredValue,userEnteredFormat',
        rows: [
          { values: [cell('Event registrations', { textFormat: { bold: true, fontSize: 20, foregroundColor: NAVY } })] },
          { values: [cell('Live from the CMS. One tab per event; use the filter arrows in each tab header.', { textFormat: { fontSize: 10, foregroundColor: MUTED } })] },
          { values: kpis.map(([label]) => cell(label, { backgroundColor: TINT, textFormat: { bold: true, fontSize: 9, foregroundColor: MUTED }, padding: { top: 8, left: 10 } })) },
          { values: kpis.map(([, formula]) => cell(formula, { backgroundColor: TINT, textFormat: { bold: true, fontSize: 24, foregroundColor: NAVY }, horizontalAlignment: 'LEFT', padding: { bottom: 8, left: 10 } })) },
        ],
      },
    },
    {
      updateCells: {
        start: { sheetId, rowIndex: top - 2, columnIndex: 0 },
        fields: 'userEnteredValue,userEnteredFormat',
        rows: [{ values: header.map((h) => cell(h, { backgroundColor: NAVY, textFormat: { bold: true, foregroundColor: WHITE }, verticalAlignment: 'MIDDLE' })) }],
      },
    },
    { updateDimensionProperties: { range: { sheetId, dimension: 'ROWS', startIndex: 3, endIndex: 4 }, properties: { pixelSize: 48 }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'ROWS', startIndex: top - 2, endIndex: top - 1 }, properties: { pixelSize: 32 }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 280 }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 1, endIndex: 5 }, properties: { pixelSize: 150 }, fields: 'pixelSize' } },
    { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 5, endIndex: 6 }, properties: { pixelSize: 190 }, fields: 'pixelSize' } },
    { repeatCell: { range: { sheetId, startRowIndex: top - 1, startColumnIndex: 5, endColumnIndex: 6 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE_TIME', pattern: DATE_FORMAT } } }, fields: 'userEnteredFormat.numberFormat' } },
    { repeatCell: { range: { sheetId, startRowIndex: top - 1, startColumnIndex: 1, endColumnIndex: 6 }, cell: { userEnteredFormat: { horizontalAlignment: 'LEFT' } }, fields: 'userEnteredFormat.horizontalAlignment' } },
    { updateSheetProperties: { properties: { sheetId, gridProperties: { frozenRowCount: top - 1 } }, fields: 'gridProperties.frozenRowCount' } },
  );
  await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests } });
  ids.set(OVERVIEW, sheetId);
  return sheetId;
};

export type SheetEvent = { slug: string; title: string };

const overviewRow = (event: SheetEvent, tabSheetId: number | undefined): (string | number)[] => {
  const tab = tabName(event.slug);
  const t = quoted(tab);
  const text = (v: string): string => v.replace(/"/gu, '""');
  return [
    event.title || event.slug,
    `=COUNTA(${t}!A${DATA_ROW}:A)`,
    `=IFERROR(COUNTIF(INDEX(${t}!A${DATA_ROW}:Z,0,MATCH("${CAB_LABEL}",${t}!A${HEADER_ROW}:Z${HEADER_ROW},0)),"Yes*"),0)`,
    `=COUNTIF(${t}!A${DATA_ROW}:A,">="&TODAY())`,
    `=COUNTIF(${t}!A${DATA_ROW}:A,">="&(TODAY()-6))`,
    `=IF(COUNT(${t}!A${DATA_ROW}:A)=0,"",MAX(${t}!A${DATA_ROW}:A))`,
    `=HYPERLINK("${text(`${EVENTS_SITE}/${event.slug}`)}","/${text(event.slug)}")`,
    tabSheetId == null ? '' : `=HYPERLINK("#gid=${tabSheetId}","Open tab")`,
  ];
};

/** Rewrites the Overview table from the given events (titles, links and formulas), in order. */
export const syncOverview = async (spreadsheetId: string, events: readonly SheetEvent[]): Promise<void> => {
  const sheets = buildClient();
  if (!sheets) throw new Error('GOOGLE_APPLICATION_CREDENTIALS_JSON is not set');
  const ids = await tabIds(sheets, spreadsheetId);
  const overviewId = ids.get(OVERVIEW) ?? (await createOverview(sheets, spreadsheetId, ids));
  const live = events.filter((e) => ids.has(tabName(e.slug)));
  for (const e of live) await upgradeTab(sheets, spreadsheetId, ids.get(tabName(e.slug)) as number, e, overviewId);
  await sheets.spreadsheets.values.clear({ spreadsheetId, range: `${OVERVIEW}!A${TABLE_TOP - 1}:H` });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${OVERVIEW}!A${TABLE_TOP - 1}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [OVERVIEW_HEADER, ...live.map((e) => overviewRow(e, ids.get(tabName(e.slug))))] },
  });
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        { repeatCell: { range: { sheetId: overviewId, startRowIndex: TABLE_TOP - 2, endRowIndex: TABLE_TOP - 1, startColumnIndex: 6, endColumnIndex: 8 }, cell: { userEnteredFormat: { backgroundColor: NAVY, textFormat: { bold: true, foregroundColor: WHITE }, verticalAlignment: 'MIDDLE' } }, fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment)' } },
        { repeatCell: { range: { sheetId: overviewId, startRowIndex: TABLE_TOP - 1, startColumnIndex: 1, endColumnIndex: 6 }, cell: { userEnteredFormat: { horizontalAlignment: 'LEFT' } }, fields: 'userEnteredFormat.horizontalAlignment' } },
        { updateDimensionProperties: { range: { sheetId: overviewId, dimension: 'COLUMNS', startIndex: 6, endIndex: 8 }, properties: { pixelSize: 260 }, fields: 'pixelSize' } },
      ],
    },
  });
};

const small = { fontSize: 8, bold: true, foregroundColor: MUTED };
const big = { fontSize: 12, bold: true, foregroundColor: NAVY };

/** The two-row strip at the top of an event tab: title, KPIs, page link and a way back to the Overview. */
const writeStrip = async (
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  tabSheetId: number,
  event: SheetEvent,
  overviewId: number | undefined,
): Promise<void> => {
  const tab = tabName(event.slug);
  const d = `A${DATA_ROW}:A`;
  const labels = ['EVENT', 'REGISTERED', 'TODAY', 'LAST 7 DAYS', 'NEED A CAB', 'LATEST', 'REGISTRATION PAGE', 'OVERVIEW'];
  const values = [
    event.title || event.slug,
    `=COUNTA(${d})`,
    `=COUNTIF(${d},">="&TODAY())`,
    `=COUNTIF(${d},">="&(TODAY()-6))`,
    `=IFERROR(COUNTIF(INDEX(A${DATA_ROW}:Z,0,MATCH("${CAB_LABEL}",A${HEADER_ROW}:Z${HEADER_ROW},0)),"Yes*"),0)`,
    `=IF(COUNT(${d})=0,"",MAX(${d}))`,
    `=HYPERLINK("${EVENTS_SITE}/${event.slug.replace(/"/gu, '')}","Open page")`,
    overviewId == null ? '' : `=HYPERLINK("#gid=${overviewId}","Back to Overview")`,
  ];
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${quoted(tab)}!A1`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [labels, values] },
  });
  const rng = (r0: number, r1: number) => ({ sheetId: tabSheetId, startRowIndex: r0, endRowIndex: r1, startColumnIndex: 0, endColumnIndex: 8 });
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        { repeatCell: { range: rng(0, 1), cell: { userEnteredFormat: { backgroundColor: TINT, textFormat: small, verticalAlignment: 'BOTTOM', padding: { left: 8 } } }, fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment,padding)' } },
        { repeatCell: { range: rng(1, 2), cell: { userEnteredFormat: { backgroundColor: TINT, textFormat: big, verticalAlignment: 'MIDDLE', horizontalAlignment: 'LEFT', padding: { left: 8 } } }, fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment,horizontalAlignment,padding)' } },
        { repeatCell: { range: { ...rng(1, 2), startColumnIndex: 5, endColumnIndex: 6 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE_TIME', pattern: DATE_FORMAT } } }, fields: 'userEnteredFormat.numberFormat' } },
        { updateDimensionProperties: { range: { sheetId: tabSheetId, dimension: 'ROWS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 20 }, fields: 'pixelSize' } },
        { updateDimensionProperties: { range: { sheetId: tabSheetId, dimension: 'ROWS', startIndex: 1, endIndex: 2 }, properties: { pixelSize: 28 }, fields: 'pixelSize' } },
        { updateDimensionProperties: { range: { sheetId: tabSheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 270 }, fields: 'pixelSize' } },
        { updateDimensionProperties: { range: { sheetId: tabSheetId, dimension: 'COLUMNS', startIndex: 1, endIndex: 12 }, properties: { pixelSize: 220 }, fields: 'pixelSize' } },
        { repeatCell: { range: { sheetId: tabSheetId, startRowIndex: HEADER_ROW - 1, endRowIndex: HEADER_ROW, startColumnIndex: 0, endColumnIndex: 12 }, cell: { userEnteredFormat: { wrapStrategy: 'WRAP' } }, fields: 'userEnteredFormat.wrapStrategy' } },
        { repeatCell: { range: { sheetId: tabSheetId, startRowIndex: HEADER_ROW, startColumnIndex: 0, endColumnIndex: 12 }, cell: { userEnteredFormat: { wrapStrategy: 'WRAP', verticalAlignment: 'MIDDLE' } }, fields: 'userEnteredFormat(wrapStrategy,verticalAlignment)' } },
        { updateSheetProperties: { properties: { sheetId: tabSheetId, gridProperties: { frozenRowCount: HEADER_ROW } }, fields: 'gridProperties.frozenRowCount' } },
      ],
    },
  });
};

/** Styles the header row (row 3), date column, filter and banding of an event tab. */
const styleTable = async (sheets: sheets_v4.Sheets, spreadsheetId: string, sheetId: number, withBanding: boolean): Promise<void> => {
  const h = HEADER_ROW - 1;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        { repeatCell: { range: { sheetId, startRowIndex: h, endRowIndex: h + 1 }, cell: { userEnteredFormat: { backgroundColor: NAVY, textFormat: { bold: true, foregroundColor: WHITE }, verticalAlignment: 'MIDDLE', padding: { left: 8, right: 8 } } }, fields: 'userEnteredFormat(backgroundColor,textFormat,verticalAlignment,padding)' } },
        { updateDimensionProperties: { range: { sheetId, dimension: 'ROWS', startIndex: h, endIndex: h + 1 }, properties: { pixelSize: 32 }, fields: 'pixelSize' } },
        { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 270 }, fields: 'pixelSize' } },
        { updateDimensionProperties: { range: { sheetId, dimension: 'COLUMNS', startIndex: 1, endIndex: 12 }, properties: { pixelSize: 220 }, fields: 'pixelSize' } },
        { repeatCell: { range: { sheetId, startRowIndex: h + 1, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE_TIME', pattern: DATE_FORMAT }, horizontalAlignment: 'LEFT' } }, fields: 'userEnteredFormat(numberFormat,horizontalAlignment)' } },
        { setBasicFilter: { filter: { range: { sheetId, startRowIndex: h } } } },
        ...(withBanding ? [{ addBanding: { bandedRange: { range: { sheetId, startRowIndex: h + 1 }, rowProperties: { firstBandColor: WHITE, secondBandColor: TINT } } } }] : []),
      ],
    },
  });
};

/** Creates an event tab: KPI strip, then a styled, frozen, filterable header and banded rows. */
const createTab = async (
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  event: SheetEvent,
  overviewId: number | undefined,
): Promise<number | null> => {
  let sheetId: number;
  try {
    const added = await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ addSheet: { properties: { title: tabName(event.slug), gridProperties: { frozenRowCount: HEADER_ROW } } } }] },
    });
    sheetId = added.data.replies?.[0]?.addSheet?.properties?.sheetId ?? 0;
  } catch (err) {
    // Two registrations can race to create the same tab; the loser just carries on.
    if (alreadyExists(err)) return null;
    throw err;
  }
  await styleTable(sheets, spreadsheetId, sheetId, true);
  await writeStrip(sheets, spreadsheetId, sheetId, event, overviewId);
  return sheetId;
};

/** Tabs made before the strip existed have their header in row 1: push it down and add the strip. */
const upgradeTab = async (
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  tabSheetId: number,
  event: SheetEvent,
  overviewId: number | undefined,
): Promise<void> => {
  const first = (await sheets.spreadsheets.values.get({ spreadsheetId, range: `${quoted(tabName(event.slug))}!A1` })).data.values?.[0]?.[0];
  if (first === SUBMITTED) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: [{ insertDimension: { range: { sheetId: tabSheetId, dimension: 'ROWS', startIndex: 0, endIndex: HEADER_ROW - 1 }, inheritFromBefore: false } }] },
    });
  }
  await writeStrip(sheets, spreadsheetId, tabSheetId, event, overviewId);
};

/**
 * Appends registrations to the event's tab. Rows whose Lead ID is already in
 * the tab are skipped, so a re-run of the backfill never duplicates.
 * Returns how many rows were written.
 */
export const appendRegistrations = async (
  spreadsheetId: string,
  event: SheetEvent,
  defs: readonly FormFieldDef[],
  rows: readonly SheetRow[],
): Promise<number> => {
  const sheets = buildClient();
  if (!sheets) throw new Error('GOOGLE_APPLICATION_CREDENTIALS_JSON is not set');
  const tab = tabName(event.slug);

  const ids = await tabIds(sheets, spreadsheetId);
  const overviewId = ids.get(OVERVIEW) ?? (await createOverview(sheets, spreadsheetId, ids));
  let header: string[] = [];
  const existingId = ids.get(tab);
  if (existingId != null) {
    await upgradeTab(sheets, spreadsheetId, existingId, event, overviewId);
    header = ((await sheets.spreadsheets.values.get({ spreadsheetId, range: `${quoted(tab)}!${HEADER_ROW}:${HEADER_ROW}` })).data.values?.[0] ?? []).map(String);
  } else {
    const created = await createTab(sheets, spreadsheetId, event, overviewId);
    if (created != null) {
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${OVERVIEW}!A${TABLE_TOP}`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'OVERWRITE',
        requestBody: { values: [overviewRow(event, created)] },
      });
    }
  }

  const labels = [SUBMITTED, ...buildAnswerRows(defs, {}).map(([label]) => label), LEAD_ID];
  const missing = labels.filter((l) => !header.includes(l));
  if (missing.length > 0) {
    header = [...header, ...missing];
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${quoted(tab)}!A${HEADER_ROW}`,
      valueInputOption: 'RAW',
      requestBody: { values: [header] },
    });
  }

  const idCol = header.indexOf(LEAD_ID);
  const seen = new Set<string>();
  if (idCol >= 0) {
    const col = String.fromCharCode(65 + (idCol % 26));
    const existing = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${quoted(tab)}!${col}${DATA_ROW}:${col}` });
    for (const [v] of existing.data.values ?? []) seen.add(String(v));
  }

  const values = rows
    .filter((r) => !seen.has(String(r.leadId)))
    .map((r) => {
      const byLabel = new Map<string, string | number>(
        buildAnswerRows(defs, r.fields).map(([label, value]) => [label, value ?? ''] as [string, string]),
      );
      byLabel.set(SUBMITTED, istSerial(r.createdAt));
      byLabel.set(LEAD_ID, String(r.leadId));
      return header.map((h) => byLabel.get(h) ?? '');
    });
  if (values.length === 0) return 0;

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${quoted(tab)}!A${HEADER_ROW}`,
    valueInputOption: 'RAW',
    insertDataOption: 'OVERWRITE',
    requestBody: { values },
  });
  return values.length;
};
