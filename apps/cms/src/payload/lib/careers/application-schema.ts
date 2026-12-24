import { z } from 'zod';

import { attributionSchema, utmSchema } from '../attribution-schema';
import { emailField, optionalPhoneField } from '../form-field-schemas';
import { classifyUrlShape, normalizeOptionalUrl } from '../url-shape';

const SLUG = /^[a-z0-9-]+$/;

// Uses the collection field's own normaliser and shape rule. z.string().url()
// accepted links the collection then refused, which failed the insert after
// the HR and applicant emails had already gone out.
const linkedinUrlField = z
  .string()
  .max(500)
  .optional()
  .transform((value) => normalizeOptionalUrl(value) ?? undefined)
  .refine((value) => value === undefined || classifyUrlShape(value) === 'url', {
    message: 'Enter your LinkedIn profile link, for example https://linkedin.com/in/yourname.',
  });

export const applicationFieldsSchema = z.object({
  jobSlug: z.string().min(1).max(200).regex(SLUG),
  firstName: z.string().min(1).max(120),
  lastName: z.string().min(1).max(120),
  email: emailField({ requireBusiness: false }),
  phone: optionalPhoneField(),
  location: z.string().max(160).optional(),
  howDidYouHear: z.string().max(120).optional(),
  coverLetter: z.string().max(5000).optional(),
  linkedinUrl: linkedinUrlField,
  source: z.string().max(2048).optional(),
  utm: utmSchema,
  attribution: attributionSchema,
  consent: z
    .object({
      snapshot: z.string().max(2000),
      givenAt: z.string().max(40),
      categories: z.array(z.string().max(40)).max(10).optional(),
    })
    .optional(),
  turnstileToken: z.string().max(2048).optional(),
  website: z.string().max(2048).optional(),
});

export type ApplicationFields = z.infer<typeof applicationFieldsSchema>;
