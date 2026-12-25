/**
 * Client helper for relaying a lead-capture form submission to the CMS
 * `/api/leads/submit` endpoint. The CMS Zod schema in
 * `lead-handlers/payload-schema.ts` is the boundary contract.
 *
 * The statically-built marketing forms key on the stable `formSlug` (the CMS
 * row's DB id differs across environments); a gated resource passes `formId`
 * instead, because its gate form is whichever form the editor attached. The
 * endpoint resolves either to the live form and stamps the current schema
 * version. `fields` is a flat map
 * whose keys are the HubSpot internal property names. Consent is sent as a
 * snapshot object, plus an optional Turnstile token and the `website` honeypot.
 *
 * The endpoint always responds 200 for a tripped honeypot, so callers should
 * treat `{ ok: true }` as success and surface `error` only when `ok` is false.
 */
import { humanCheckUsed } from "@/lib/forms/human-check";
import { reportUnanswered } from "@/lib/forms/report-unanswered";
import type { AttributionSubmission } from "@/lib/attribution/types";
import { readHubspotContext } from "./hubspot-context";

const CMS_URL = process.env.NEXT_PUBLIC_CMS_URL ?? "http://localhost:3000";

export interface LeadConsent {
  snapshot: string;
  givenAt: string;
  /** Granular consent categories ticked, e.g. ["storage", "marketing"]. */
  categories?: string[];
}

export interface SubmitLeadInput {
  /** Stable slug of the CMS `forms` row (e.g. "book-a-demo"). */
  formSlug?: string;
  /**
   * Numeric id of the CMS `forms` row, for a form the page learns at runtime
   * rather than at build time. A gated resource carries its gate form's id
   * (the forms collection is not publicly readable, so the slug never reaches
   * the browser), and the API accepts either key.
   */
  formId?: number;
  /**
   * Flat map keyed by the CMS field name. Strings for ordinary inputs; a
   * boolean for a `consent`-type field, which the API validates as
   * `=== true` and the HubSpot relay leaves out of its field list.
   */
  fields: Record<string, string | boolean>;
  source?: string;
  consent?: LeadConsent;
  /** Cloudflare Turnstile token from the widget, when the form renders one. */
  turnstileToken?: string;
  /** Honeypot value — pass the hidden input's value, normally "". */
  website?: string;
  /**
   * Marketing attribution captured by AttributionProvider. Spread from
   * `useAttribution().getAttribution()`; carries last-touch `utm` and the
   * first-touch / click-ID / device `attribution` group.
   */
  attribution?: AttributionSubmission;
  /**
   * Set on a gated resource download. When the resource's gate form is the
   * form being submitted, the API answers with a signed download link.
   */
  context?: { resourceId: string | number };
}


/** A signed, short-lived download link for a gated resource. */
export interface LeadDownload {
  /** Always absolute, pointing at the CMS. */
  url: string;
  expiresAt: number;
}

/** One field-level rejection from the API's server-side re-validation. */
export interface LeadFieldIssue {
  fieldName: string;
  message: string;
}

export interface SubmitLeadResult {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
  /**
   * Present when `error` is "invalid_fields". Keyed by the API field name
   * (the HubSpot internal property), so callers map it back onto their own
   * inputs and render each message inline rather than in a generic banner.
   */
  issues?: LeadFieldIssue[];
  /** Present when the submission unlocked a gated resource. */
  download?: LeadDownload;
}

/**
 * The API returns the download as a path on the CMS. Left relative, the
 * browser would resolve it against the marketing site, which has no such route.
 */
const absoluteCmsUrl = (url: string): string =>
  /^https?:\/\//u.test(url) ? url : `${CMS_URL}${url}`;

export async function submitLead(input: SubmitLeadInput): Promise<SubmitLeadResult> {
  try {
    const context = { ...input.context, ...readHubspotContext() };
    const res = await fetch(`${CMS_URL}/api/leads/submit`, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...(input.formId != null ? { formId: input.formId } : {}),
        ...(input.formSlug != null ? { formSlug: input.formSlug } : {}),
        fields: input.fields,
        source: input.source?.slice(0, 2048),
        consent: input.consent,
        turnstileToken: input.turnstileToken,
        website: input.website ?? "",
        ...(input.attribution?.utm ? { utm: input.attribution.utm } : {}),
        ...(input.attribution?.attribution
          ? { attribution: input.attribution.attribution }
          : {}),
        ...(Object.keys(context).length > 0 ? { context } : {}),
      }),
    });
    const json = (await res.json().catch(() => null)) as SubmitLeadResult | null;
    if (!json) reportUnanswered(input.formSlug ?? "lead", `http_${res.status}`);
    if (!res.ok || !json?.ok) {
      return {
        ok: false,
        error: json?.error ?? "submit_failed",
        ...(json?.issues ? { issues: json.issues } : {}),
      };
    }
    return {
      ok: true,
      ...(json.duplicate != null ? { duplicate: json.duplicate } : {}),
      ...(json.download
        ? {
            download: {
              url: absoluteCmsUrl(json.download.url),
              expiresAt: json.download.expiresAt,
            },
          }
        : {}),
    };
  } catch {
    reportUnanswered(input.formSlug ?? "lead", "network_error");
    return { ok: false, error: "network_error" };
  } finally {
    humanCheckUsed();
  }
}
