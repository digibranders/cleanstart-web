import { COMMON_FREE_EMAIL_DOMAINS, validateBusinessEmail } from "@cleanstart/forms";

/**
 * Client-side field rules for the marketing forms.
 *
 * These mirror what `apps/cms` enforces at `/api/leads/submit`; the server is
 * the gate, this is the fast feedback. Anything rejected here would also be
 * rejected there, so the two can never disagree in the direction that matters.
 */

export const requiredText = (
  value: string,
  label: string,
  { min = 1, max = 100 }: { min?: number; max?: number } = {},
): string | null => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return `${label} is required.`;
  if (trimmed.length < min) return `${label} must be at least ${min} characters.`;
  if (trimmed.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
};

export const optionalText = (
  value: string,
  label: string,
  { max = 100 }: { max?: number } = {},
): string | null => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
};

/**
 * @param requireBusiness pass true to reject free-mail addresses (gmail,
 *        outlook and the like). Every public form accepts them today.
 */
export const emailError = (
  value: string,
  { requireBusiness = false }: { requireBusiness?: boolean } = {},
): string | null => {
  const result = validateBusinessEmail(value, {
    freeDomains: COMMON_FREE_EMAIL_DOMAINS,
    requireBusiness,
  });
  return result.ok ? null : result.message;
};

// The same two patterns the CMS applies (apps/cms/src/payload/lib/url-shape.ts):
// a full http(s) link, or a bare domain it prefixes with https:// itself.
const HTTP_LINK = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
const BARE_DOMAIN = /^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?::\d+)?(?:\/[^\s]*)?$/i;

/** Optional, but "N/A" or a name in it costs the applicant the whole submission. */
export const linkedinError = (value: string): string | null => {
  const trimmed = value.trim();
  if (trimmed === "" || HTTP_LINK.test(trimmed) || BARE_DOMAIN.test(trimmed)) return null;
  return "Enter your LinkedIn profile link, for example linkedin.com/in/yourname, or leave this blank.";
};

/**
 * Maps the field-level issues the lead API returns back onto the form, so a
 * domain that only the server's full list catches lands under the email field
 * rather than in a generic banner.
 */
export const issuesToErrors = (
  issues: readonly { fieldName: string; message: string }[] | undefined,
  fieldByApiName: Readonly<Record<string, string>>,
): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const issue of issues ?? []) {
    const field = fieldByApiName[issue.fieldName];
    if (field) out[field] = issue.message;
  }
  return out;
};
