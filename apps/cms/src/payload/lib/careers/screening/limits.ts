// Kept apart from schema.ts so the portal's browser code can read them without loading zod.
export const SCREENING_PAGE_SIZE = 50;
export const BULK_IDS_CAP = 200;
export const BULK_FILTER_CAP = 5000;
export const NOTES_MAX = 5000;
/** Postgres `integer`: a larger id cannot exist, and would be an error rather than a miss. */
export const MAX_ID = 2_147_483_647;
