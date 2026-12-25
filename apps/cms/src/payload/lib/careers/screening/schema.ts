import { z } from 'zod';

import { APPLICATION_STAGES } from '../stages';

export const SCREENING_PAGE_SIZE = 50;
export const BULK_IDS_CAP = 200;
export const BULK_FILTER_CAP = 5000;
export const NOTES_MAX = 5000;

const stage = z.enum(APPLICATION_STAGES);
const stageOrAll = z.union([stage, z.literal('all')]);
const applied = z.enum(['today', '7d', '30d', 'any']);
/** Postgres `integer`: a larger id cannot exist, and would be an error rather than a miss. */
export const MAX_ID = 2_147_483_647;

const id = z.number().int().positive().max(MAX_ID);

const searchText = z
  .string()
  .max(100)
  .transform((value) => value.trim() || undefined)
  .optional();

const filterShape = {
  jobId: id.optional(),
  stage: stageOrAll.default('new'),
  applied: applied.default('any'),
  q: searchText,
};

export const ScreeningFilterSchema = z.object(filterShape).strict();
export type ScreeningFilter = z.infer<typeof ScreeningFilterSchema>;

export const ScreeningQuerySchema = z
  .object({
    ...filterShape,
    page: z.number().int().min(1).default(1),
    sort: z.enum(['newest', 'oldest']).default('newest'),
  })
  .strict();
export type ScreeningQuery = z.infer<typeof ScreeningQuerySchema>;

// A bulk move by filter must name the one stage it moves from, so "everything"
// can never be the target by accident.
const filterTarget = z.object({ filter: z.object({ ...filterShape, stage }).strict() }).strict();
const idsTarget = z.object({ ids: z.array(id).min(1).max(BULK_IDS_CAP) }).strict();

const change = z
  .object({ stage: stage.optional(), hrNotes: z.string().max(NOTES_MAX).optional() })
  .strict()
  .refine((value) => value.stage !== undefined || value.hrNotes !== undefined, { message: 'Nothing to change.' });

export const ScreeningUpdateSchema = z
  .object({ target: z.union([idsTarget, filterTarget]), change })
  .strict()
  .refine((value) => value.change.hrNotes === undefined || ('ids' in value.target && value.target.ids.length === 1), {
    message: 'Notes can be saved for one application at a time.',
    path: ['change', 'hrNotes'],
  })
  // Nothing would move, and a caller repeating the request while more rows match would never finish.
  .refine((value) => !('filter' in value.target) || value.change.stage !== value.target.filter.stage, {
    message: 'These applications are already in that stage.',
    path: ['change', 'stage'],
  });
export type ScreeningUpdate = z.infer<typeof ScreeningUpdateSchema>;

/** The CSV export is a GET, so its filter is ids and enum values only: no search text in a URL. */
export const CsvQuerySchema = z
  .object({
    job: z.string().regex(/^[1-9]\d{0,9}$/).optional(),
    stage: stageOrAll.default('all'),
    applied: applied.default('any'),
  })
  .strict()
  .transform(({ job, ...rest }) => (job === undefined ? rest : { jobId: Number(job), ...rest }));
