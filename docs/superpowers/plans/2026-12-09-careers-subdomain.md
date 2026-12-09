# careers.cleanstart.com: Plan

> Status: proposal, awaiting sign-off. Nothing is built, and no DNS or Vercel change has been made.
> Code-level task steps get written once the architecture below is approved.

**Goal:** move the careers listing and every job posting off `www.cleanstart.com` and onto `careers.cleanstart.com`. www keeps the business audience, and job seekers get a site built for them.

**Recommended architecture:** a new Next.js app, `apps/careers`, in this monorepo, deployed as its own Vercel project. It reads the same Payload CMS (`jobs`, `departments`, `job-locations`) and posts to the same `careers-apply` endpoint, so editors and HR change nothing in their workflow.

---

## 1. What the data says (read this before setting expectations)

Google Search Console, `sc-domain:cleanstart.com`, 2026-09-01 to 2026-12-05:

| Page | Clicks | Impressions |
|---|---|---|
| `/` (homepage) | 1,804 | 14,665 |
| `/careers` | 311 | 5,527 |
| `/job/*` (all postings) | about 20 | about 600 |
| Next-best business page (`/about-us`) | 106 | 8,832 |

- In **organic search**, careers is the second-largest landing page, but it is about 10% of clicks in the top 40 pages, not the majority.
- Google for Jobs is active: `JOB_DETAILS` and `JOB_LISTING` search appearances, and `utm_source=google_jobs_apply` URLs. This traffic must survive the move.
- If "most traffic is jobs" comes from **GA4** (LinkedIn, Indeed, Naukri and other referrals, or direct visits from job links), that is where the split pays off most. The GA4 service account available here cannot see the CleanStart property, so this was **not verified**. Check it in GA4: *Landing page + Session default channel group*, same dates.

**What the move fixes:**
- Clean business analytics. www GA4, GSC and HubSpot stop counting applicants as visitors, so bounce rate, engagement and conversion rate describe buyers.
- Clearer topical signals for www. Google treats a subdomain largely as its own site, so job pages stop sitting next to product pages in www's crawl and sitemap.
- A focused candidate experience: no product mega menu or demo CTAs, and room for employer-brand content.

**What it does not fix:**
- Brand searches such as "cleanstart careers" or "cleanstart jobs" will still show www in some results (sitelinks, the homepage) until Google re-learns. A link on www to the careers site stays.
- It does not raise rankings for the business pages by itself. Authority (DA 57) is still the main constraint (see the SEO memory notes).

---

## 2. Architecture decision

| | A. New `apps/careers` app (recommended) | B. Second host on `apps/web` |
|---|---|---|
| How | Own Next app and Vercel project. Shares `packages/ui`, `packages/forms`, `packages/types` | `proxy.ts` rewrites `careers.` host to the careers routes in the same app |
| SEO isolation | Full: own `robots.txt`, `sitemap.xml`, canonical base, layout, GTM gate | Partial: about 15 files read the single `SITE_URL` (`lib/seo/canonical.ts`, `robots.ts`, `indexing.ts`, `og.ts`, `sitemap.ts`, `layout.tsx` and others). Each needs to learn the host |
| Risk to www | None. www deploys are untouched | Every careers change ships in the www build, and a host bug can leak careers canonicals into www or the reverse |
| Code | Moves about 10 existing files; www loses code | Adds host branching across shared SEO code |
| Precedent | Partner portal is already split out | None |

**Recommendation: A.** Keep it in this monorepo, not a separate repo: it needs the CMS types and the shared form rules, and the CMS revalidation hooks live here.

---

## 3. URL map and redirects

Keep the paths. Only the host changes. This is the smallest change Google has to learn.

| Old URL | New URL | Code |
|---|---|---|
| `www.cleanstart.com/careers` | `careers.cleanstart.com/` | 308 |
| `www.cleanstart.com/job/:slug` | `careers.cleanstart.com/job/:slug` | 308 |
| `www.cleanstart.com/careers/:slug` | `careers.cleanstart.com/job/:slug` | 308, one hop (today it goes to `/job/:slug` first) |
| `www.cleanstart.com/jobs` | `careers.cleanstart.com/` | 308, one hop (today the Webflow seed sends it to `/careers`) |
| `careers.cleanstart.com/careers` | `careers.cleanstart.com/` | 308 |

- Put the www redirects in `apps/web/next.config.ts`. Replace the existing `/careers/:slug` rule; do not stack a second rule after it.
- Update the `/jobs` row in the CMS `redirects` collection (seeded from `apps/cms/src/payload/lib/webflow-import/redirects-seed.ts`) so it points to the new host, or delete it and let `next.config.ts` own the rule.
- **Rule conflict to approve.** CLAUDE.md forbids renaming route segments after launch because it breaks indexed URLs. A host move carries the same risk. Permanent redirects plus an unchanged path keep it low, but it needs your explicit sign-off.

**Closed and deleted jobs:** today unknown `[slug]` routes can return 200 (soft 404). On the careers site, an expired or unpublished job should return **410** (or 404) and drop out of the sitemap at once. `jobValidThrough` already feeds `validThrough` in the JobPosting schema, so keep that.

---

## 4. CMS sync: what changes in `apps/cms`

Editors keep using the same `Jobs`, `Departments`, `JobLocations` and `CareerApplications` collections. Only the URL builders and outbound hooks learn about the new host.

| Concern | File | Change |
|---|---|---|
| Job URL prefix and listing | `src/payload/lib/route-prefixes.ts`, `src/payload/lib/web-pages.ts` | Jobs get a base URL of `CAREERS_SITE_URL`; listing becomes `/` |
| Admin "view" and preview links | `src/payload/collections/Jobs.ts` (`seoSidebarFields`, preview) | Point at the careers host |
| On-publish revalidation | `src/payload/hooks/revalidate-web-publish.ts` | `WEB_REVALIDATE_URL` is one target. Add `CAREERS_REVALIDATE_URL` and `CAREERS_REVALIDATE_SECRET`, and send `jobs` events there |
| IndexNow | `src/payload/hooks/indexnow-publish.ts` | Submit careers URLs with `host=careers.cleanstart.com`; the key file must be served by `apps/careers` |
| Slug-change redirects | `src/payload/hooks/slug-change-redirect.ts` | Path-only today. Job redirects must be read by `apps/careers`, not www |
| Site search (www ⌘K) | `src/payload/hooks/search-sync.ts`, `lib/search/index-schema.ts` | Either drop `jobs` from the www index, or keep them with absolute careers URLs. Recommend: drop, and keep one "Careers" static entry |
| Sitemap collector | `src/payload/lib/sitemap/collect.ts` | Remove jobs from the www set |
| Page registry | `src/payload/lib/page-registry-seed.ts` | Remove `/careers` and `/job/[slug]` rows (www no longer has them) so `verify:page-registry` stays green; record the careers app's own pages separately |
| Apply endpoint CORS | `src/payload/endpoints/careers-apply.ts` | Add `https://careers.cleanstart.com` to `LEAD_SUBMIT_ALLOWED_ORIGINS`. This value comes from a GitHub Actions variable on deploy, so editing the droplet `.env` will not stick. A stale value already broke every form once (see INCIDENTS) |
| Emails | `src/payload/lib/careers/hr-email.ts` | Any job link in the HR and applicant emails points at the careers host; re-run `emails:render` |
| Turnstile | Cloudflare dashboard | Add `careers.cleanstart.com` to the widget's hostname list or the apply form fails |

New env vars: `CAREERS_SITE_URL`, `CAREERS_REVALIDATE_URL`, `CAREERS_REVALIDATE_SECRET`. Add them to `apps/cms/.env.example` and to the deploy workflow's rendered env.

No schema or migration change is needed.

---

## 5. The new site: `apps/careers`

**Moves out of `apps/web`** (careers is the only consumer):
- `src/app/careers/page.tsx` becomes `apps/careers/src/app/page.tsx`
- `src/app/job/[slug]/page.tsx` becomes `apps/careers/src/app/job/[slug]/page.tsx`
- `src/components/sections/careers/*` (CareersBrowser, CareersContent, JobsList, CareerDetailHero, CareerDetailContent, JobApplyForm)
- `src/lib/jobs.ts`, `src/lib/jobs-utils.ts`
- The shared form fields (`TextField`, `PhoneField`, `field-surface.ts`) are needed by both apps. Move them to `packages/ui` rather than copy them.

**Built new, small:**
- Layout with a light careers header (logo links back to www, "Open roles", "Life at CleanStart") and a short footer with legal links.
- `robots.ts`, `sitemap.ts` (home plus open jobs only), `/api/revalidate`, the IndexNow key route.
- Canonical base `https://careers.cleanstart.com`, Organization `sameAs` back to www, JobPosting schema copied as is.
- GTM: same container, host gate extended to `careers.cleanstart.com`. In GA4, either a second web stream or a hostname filter so careers never lands in business reports.
- Consent banner and CSP copied from `apps/web`.
- `vercel.json` with its own `ignoreCommand` scoped to `apps/careers` and shared packages, so CMS-only commits do not cancel builds (see the Vercel skip-check memory note).

Later, optional: "Life at CleanStart", team and benefits pages. Google's Indexing API officially supports JobPosting pages and gets new or closed jobs in and out of Google for Jobs within hours. Worth adding after launch.

---

## 6. Changes left on www

- `src/lib/nav-config.ts`, `src/components/sections/Footer.tsx`, `about/AboutCTA.tsx`, `teams/TeamsCTA.tsx` (2 links), `nav/pieces/JobsCard.tsx`, `nav/pieces/SpotlightRenderer.tsx`, `lib/thank-you/content.ts`: point "Careers" at `https://careers.cleanstart.com`. Plain external link, no `nofollow`: a followed link from www tells Google the two sites belong together.
- `src/app/sitemap.ts`: drop `/careers` and the jobs block.
- `src/lib/detail-route-not-found-guard.ts`: drop the `/job/` entry.
- `docs/web/WEB-PAGES.md`, CLAUDE.md and AGENTS.md: record the split.

---

## 7. Search Console and analytics

- `sc-domain:cleanstart.com` already covers the subdomain, so data keeps flowing and no Change of Address is needed (that tool is for whole-site moves).
- Add a URL-prefix property for `https://careers.cleanstart.com/` to see careers on its own, and submit its sitemap there.
- After launch, use URL Inspection on `/` and two job pages, and check the Job postings enhancement report for errors.

---

## 8. Rollout order

1. **Build** `apps/careers` on `development`, plus the CMS changes behind `CAREERS_SITE_URL`. Unit tests: redirect table, sitemap contents, revalidate auth, 410 on closed jobs, canonical host.
2. **DNS and Vercel (needs your approval):** create the Vercel project, add `careers.cleanstart.com`, add the CNAME at the DNS provider, set env vars in Vercel and GitHub Actions, add the hostname to Turnstile.
3. **Soft launch:** careers site live with `noindex`, www unchanged. Submit a test application end to end (CMS record, HR email with resume, applicant email).
4. **Cutover, one deploy for each app, same hour:** careers site goes indexable; www ships the 308s, link updates and sitemap removal; CMS ships the URL builders and second revalidation target. Run the search reindex.
5. **Verify** within the day: every old URL returns one 308 to the right place (script over the current sitemap's job URLs), the careers sitemap is fetched, the apply form works from the new origin.
6. **Watch for 4 to 6 weeks:** GSC impressions for `/job/*` moving to the new host, Google for Jobs appearances, application count against the previous 4 weeks. Keep the redirects permanently.

**Rollback:** remove the 308 rules on www and point the CMS URL builders back. The old routes can stay in git history until week 6 so this is a revert, not a rebuild.

---

## 9. Open questions

1. Architecture A (new app) or B (second host on `apps/web`)?
2. Sign-off on the host move given the "never rename a route post-launch" rule.
3. Does the careers site get new content (culture, benefits, team) at launch, or ship as a straight move first? Recommend: straight move first.
4. Who owns DNS for `cleanstart.com` (Cloudflare?) and can add the record?
