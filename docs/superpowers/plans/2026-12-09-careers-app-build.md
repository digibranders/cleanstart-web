# careers.cleanstart.com: build plan

> **For agentic workers:** execute one task at a time, in order. Each task is run by one subagent. Never run two at once (machine-load rule). Steps use checkbox (`- [ ]`) syntax.
>
> Strategy and rationale: `docs/superpowers/plans/2026-12-09-careers-subdomain.md`. Architecture A (separate app) was approved on 2026-12-09.

**Goal:** a new Next.js app, `apps/careers`, serving the careers listing at `/` and job postings at `/job/[slug]` on `careers.cleanstart.com`. It shares the CMS, components and SEO code with `apps/web`. A later cutover deploy redirects the www URLs to it.

**Architecture:** the careers pages depend on 88 files (about 12k lines) of `apps/web` code: the Lexical renderer, SEO helpers, form fields, consent, attribution and UI primitives. Copying them would fork that code. Instead, `apps/careers` maps the `@/*` alias to `../web/src/*` and keeps its own files under `~/*`. A shared module that resolves `@/` inside `apps/web` resolves to the same file from careers, so there is one copy. Host differences come from env (`NEXT_PUBLIC_SITE_URL=https://careers.cleanstart.com`), which `lib/seo/canonical.ts` already reads, so canonicals, JSON-LD and OG URLs follow without code changes.

**Tech stack:** Next.js 16.2.5, React 19.2.4, Tailwind v4, pnpm workspaces, Turbopack (`turbopack.root` = monorepo root), Payload REST via `apps/web/src/lib/cms-fetch.ts`.

**Deploy safety:** Tasks 1 to 4 change nothing live. The careers app is not on any domain until the user creates its Vercel project, and the CMS change does nothing until `CAREERS_SITE_URL` is set. Only Task 5 (www cutover) changes live behaviour, and it lands on `main` on cutover day.

## Rules for every task

- Work in the main checkout on `development`. Other Claude sessions share this checkout and its git index. **Do not commit, stage, stash or switch branches.** Leave changes in the working tree; the orchestrator reviews and commits.
- Touch only the files the task lists. If another file must change, say so in your report instead of changing it silently.
- No em-dashes or en-dashes in any code, comment, copy or doc (`verify:copy` fails the build on them).
- TypeScript strict, no `any`, explicit return types on exported functions.
- Checks: run only the commands the task lists, one at a time. No full test suites, no `next build` unless the task says so. Stop any dev server you start before you finish.
- Report: files changed, commands run with their result, and anything you could not do.

---

## Task 1: Spike: prove the alias import works

**Why first:** if Turbopack or `tsc` cannot resolve `@/*` into a sibling app, the whole plan changes. Find out with the smallest possible app.

**Files:**
- Create: `apps/careers/package.json`
- Create: `apps/careers/tsconfig.json`
- Create: `apps/careers/next.config.ts`
- Create: `apps/careers/next-env.d.ts`
- Create: `apps/careers/src/app/layout.tsx` (temporary, replaced in Task 2)
- Create: `apps/careers/src/app/page.tsx` (temporary, replaced in Task 3)

- [ ] **Step 1: `apps/careers/package.json`.** Copy the `dependencies` and `devDependencies` blocks from `apps/web/package.json` **exactly** (same versions), since the app compiles `apps/web` source and needs every package that source imports. Then set:

```json
{
  "name": "@cleanstart/careers",
  "version": "0.0.1",
  "description": "careers.cleanstart.com: job listing and postings. Reuses apps/web source through the @/ alias.",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "next dev --port 3002",
    "build": "node ../web/scripts/wait-for-cms.mjs && next build",
    "start": "next start --port 3002",
    "lint": "biome lint src",
    "typecheck": "tsc --noEmit",
    "test": "vitest run"
  }
}
```

Merge the copied dependency blocks into that object. Then run `pnpm install` from the repo root (one run, it links the workspace).

- [ ] **Step 2: `apps/careers/tsconfig.json`**

```json
{
  "extends": "@cleanstart/config/tsconfig.next.json",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "~/*": ["./src/*"],
      "@/*": ["../web/src/*"]
    },
    "incremental": true
  },
  "include": ["next-env.d.ts", "src/**/*.ts", "src/**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", ".next", ".turbo", "dist"]
}
```

- [ ] **Step 3: `apps/careers/next.config.ts`**

```ts
import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(process.cwd(), "..", ".."),
  },
  transpilePackages: ["@cleanstart/schema"],
  experimental: {
    staticGenerationRetryCount: 3,
    staticGenerationMaxConcurrency: 4,
  },
  expireTime: 31_536_000,
};

export default nextConfig;
```

- [ ] **Step 4: temporary layout and page.** `src/app/layout.tsx` renders `<html lang="en"><body>{children}</body></html>`. `src/app/page.tsx` imports `getJobs` from `@/lib/jobs` and `jobHref` (or whatever `apps/web/src/lib/jobs-utils.ts` exports for the job URL) and renders an unstyled `<ul>` of job titles with links. This exercises a server import chain (`jobs.ts` to `cms-fetch.ts` to `seo/cms-seo.ts`) through the alias.

- [ ] **Step 5: check types.** Run `pnpm --filter @cleanstart/careers typecheck`. Expected: exit 0. If `tsc` reports type errors inside `../web/src` files that `apps/web` itself does not report, that is a config mismatch: compare `apps/web/tsconfig.json` and fix the careers tsconfig, do not edit web files.

- [ ] **Step 6: check runtime.** Make sure the CMS is reachable on `localhost:3000` (`curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/api/health`). If it is not running, say so and skip to Step 7 with a typecheck-only verdict. If it is, start `pnpm --filter @cleanstart/careers dev` in the background, `curl -s http://localhost:3002/ | grep -c '<li'` and expect a count above 0, then stop the dev server.

- [ ] **Step 7: report** PASS or FAIL with the exact error text. On FAIL, do not try other architectures. Stop and report.

---

## Task 2: Careers app shell and SEO files

**Files:**
- Modify: `apps/careers/src/app/layout.tsx` (replace the temporary one)
- Create: `apps/careers/src/app/globals.css`
- Create: `apps/careers/src/components/CareersHeader.tsx`
- Create: `apps/careers/src/components/CareersFooter.tsx`
- Create: `apps/careers/src/app/robots.ts`
- Create: `apps/careers/src/app/not-found.tsx`
- Create: `apps/careers/src/app/api/revalidate/route.ts`
- Create: `apps/careers/src/proxy.ts`
- Create: `apps/careers/public/2abd211550dc3ce92123f2a22d86df7d.txt` (copy of the IndexNow key file in `apps/web/public/`)
- Copy: `apps/web/src/app/favicon.ico`, `icon.png`, `apple-icon.png` into `apps/careers/src/app/`
- Create: `apps/careers/vercel.json`
- Create: `apps/careers/.env.example`
- Create: `apps/careers/biome.json` only if `apps/web` has one (copy it)

- [ ] **Step 1: `globals.css`.** Import the www stylesheet so tokens (`--fs-*`, `--spacing-section-*`, colours, `.article-body` prose rules) are identical, and tell Tailwind to scan the shared component source:

```css
@import "../../../web/src/app/globals.css";
@source "../../../web/src/components";
@source "../../../web/src/lib";
@source "../";
```

Check `apps/web/src/app/globals.css` for its own `@source` lines. If they use relative paths, confirm they still resolve when imported from here (Tailwind resolves `@source` relative to the file that declares it, so they should).

- [ ] **Step 2: `layout.tsx`.** Base it on `apps/web/src/app/layout.tsx`. Keep: the three `next/font/google` fonts with the same `variable` names and options, `GtmHeadScript` and the GTM noscript, the consent banner, `AttributionProvider`, `SpeedInsights`, `PreviewBanner`, the `Organization` and `WebSite` JSON-LD graph (`organizationSchema`, `webSiteSchema`), metadata `metadataBase: new URL(SITE_URL)`, and `robots` from `isIndexingAllowed()`. Drop: `SearchProvider` (⌘K searches www content), `SmoothScrollProvider`, `ClickSpark`, the announcement bar and anything else that belongs to the www nav. Import shared modules through `@/`, the careers header and footer through `~/`. Metadata defaults: `title: { default: "Careers at CleanStart", template: "%s | CleanStart Careers" }`, `description: "Open roles at CleanStart. Help secure the software supply chain in security, engineering and go-to-market."`. Layout body: `<CareersHeader />`, `<main id="main">{children}</main>`, `<CareersFooter />`.

- [ ] **Step 3: `CareersHeader.tsx`** (server component). The CleanStart logo (same asset and sizing the www header uses; find it with `grep -rn "logo" apps/web/src/components/nav/Header.tsx`), linking to `/`, with "Careers" as a small label beside it. Right side: "Open roles" (`/#open-roles`, and give the jobs list section that id in Task 3), and "cleanstart.com" linking to `https://www.cleanstart.com` (plain link, no `rel="nofollow"`). Use `<Container>` from `@/components/layout`. Minimum 44 px tap targets, visible focus styles. Before writing it, invoke the `design-taste-frontend` skill and follow the repo's design rules in `CLAUDE.md` (tokens, no accent rule bars, `cs-btn-glass` for the primary button).

- [ ] **Step 4: `CareersFooter.tsx`.** One row: copyright, links to `https://www.cleanstart.com/privacy-policy` and the other legal pages (take the exact hrefs from `apps/web/src/components/sections/Footer.tsx`), the cookie-preferences control if the www footer has one, and "Visit cleanstart.com". Do not reuse the www `Footer`: its CTA-card geometry and business links are wrong here.

- [ ] **Step 5: `robots.ts`.** Read `apps/web/src/app/robots.ts` if it exists; otherwise `apps/web/src/lib/seo/robots.ts`. Reproduce it so robots blocks everything when `isIndexingAllowed()` is false, and otherwise allows all and lists `${SITE_URL}/sitemap.xml`. Import the helper through `@/` if it is exported; do not copy logic.

- [ ] **Step 6: `api/revalidate/route.ts`.** Reuse the www handler:

```ts
export { POST } from "@/app/api/revalidate/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
```

- [ ] **Step 7: `proxy.ts`.** Do **not** re-export the www proxy: it redirects the apex to www, looks up the whole CMS redirect table and runs the www detail-route guard. Write a short careers proxy that does, in this order:
  1. trailing-slash 308 and lowercase 308, using `shouldRedirectTrailingSlash`, `shouldLowercase` and `lowercasePreservingEscapes` imported from `@/proxy` (export `shouldRedirectTrailingSlash` there if it is not already exported; that one-word export is the only edit allowed in `apps/web` in this task);
  2. `/careers` and `/careers/` 308 to `/`;
  3. `lookupRedirect` for paths starting with `/job/` only (job slug-change redirects), with the same 410 and redirect handling as the www proxy;
  4. the security headers block from the www proxy (CSP via `buildCsp`, `Reporting-Endpoints`, HSTS in production, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, COOP, CORP, `Permissions-Policy`), importing the same constants and helpers the www proxy imports;
  5. `X-Robots-Tag` exactly as the www proxy sets it, using `isIndexingAllowed(host)`.

  The `config.matcher` must be a literal in this file (Next.js reads it statically). Copy the www matcher string.

  Add `apps/careers/src/proxy.test.ts` with Vitest cases: `/Job/Foo` redirects 308 to `/job/foo`; `/careers` redirects 308 to `/`; `/` gets a `Content-Security-Policy` or `Content-Security-Policy-Report-Only` header. Mock `lookupRedirect` to return `null`. Copy a `vitest.config.ts` from `apps/web` with the alias map changed to match the careers tsconfig (`~` to `./src`, `@` to `../web/src`).

- [ ] **Step 8: `vercel.json`.** Builds on `main` only, and skips when nothing careers-relevant changed. `apps/web/src` is included because careers compiles it.

```json
{
  "framework": "nextjs",
  "installCommand": "cd ../.. && pnpm install --frozen-lockfile",
  "buildCommand": "cd ../.. && pnpm --filter @cleanstart/careers build",
  "outputDirectory": ".next",
  "ignoreCommand": "git diff --quiet ${VERCEL_GIT_PREVIOUS_SHA:-HEAD^} HEAD -- . ../web/src ../web/public ../../packages ../../pnpm-lock.yaml 2>/dev/null && exit 0 || exit 1",
  "git": { "deploymentEnabled": { "main": true, "**": false } }
}
```

- [ ] **Step 9: `.env.example`.** List every `NEXT_PUBLIC_*` and server env var the shared code reads (grep `process.env.` across the files careers imports; at minimum `NEXT_PUBLIC_SITE_URL=https://careers.cleanstart.com`, `NEXT_PUBLIC_CAREERS_LISTING_PATH=/`, the CMS URL var `cms-fetch.ts` reads, `NEXT_PUBLIC_GTM_ID`, the Turnstile site key, `WEB_REVALIDATE_SECRET`, `REVALIDATE_SECRET`, `SENTRY_DSN` if used). One comment line each, no values.

- [ ] **Step 10: checks.** `pnpm --filter @cleanstart/careers typecheck`, `pnpm --filter @cleanstart/careers lint`, `pnpm --filter @cleanstart/careers test`. All exit 0.

---

## Task 3: Listing, job and thank-you pages

**Files:**
- Modify: `apps/web/src/lib/jobs-utils.ts` (add `CAREERS_LISTING_PATH`)
- Modify: `apps/web/src/components/sections/careers/JobsList.tsx:29,58`
- Modify: `apps/web/src/components/sections/careers/CareersSidebar.tsx:36`
- Modify: `apps/web/src/components/sections/careers/CareerDetailHero.tsx` (breadcrumb href)
- Modify: `apps/web/src/lib/thank-you/content.ts:70`
- Modify: `apps/careers/src/app/page.tsx` (replace the spike)
- Create: `apps/careers/src/app/job/[slug]/page.tsx`
- Create: `apps/careers/src/app/sitemap.ts`
- Create: `apps/careers/src/app/thank-you/[type]/page.tsx`
- Test: `apps/web/src/lib/jobs-utils.test.ts` (add or extend)

- [ ] **Step 1: listing path constant.** In `apps/web/src/lib/jobs-utils.ts`:

```ts
/** Listing URL path: "/careers" on www, "/" on careers.cleanstart.com (set per app via env). */
export const CAREERS_LISTING_PATH: string = process.env.NEXT_PUBLIC_CAREERS_LISTING_PATH ?? "/careers";

export function careersListingHref(query?: string): string {
  if (!query) return CAREERS_LISTING_PATH;
  return CAREERS_LISTING_PATH === "/" ? `/?${query}` : `${CAREERS_LISTING_PATH}?${query}`;
}
```

Add tests for `careersListingHref()` with no query (`/careers`) and with `"department=eng"` (`/careers?department=eng`). Use `vi.stubEnv` plus a dynamic import to also cover `/` and `/?department=eng`.

- [ ] **Step 2: use it.** Replace the hard-coded `/careers` hrefs in `JobsList.tsx` (lines 29 and 58), `CareersSidebar.tsx` (line 36), the "Careers" breadcrumb item in `CareerDetailHero.tsx`, and `thank-you/content.ts` line 70 with `careersListingHref(...)` or `CAREERS_LISTING_PATH`. Then `grep -rn '"/careers' apps/web/src/components/sections/careers apps/web/src/lib/jobs*.ts` must return nothing. www behaviour is unchanged because the env var is unset there.

- [ ] **Step 3: listing page.** `apps/careers/src/app/page.tsx` is `apps/web/src/app/careers/page.tsx` with these changes: imports through `@/`; no `Header`/`Footer` (the layout has them); `basePath: "/"` in `buildListingMetadata` (check its output: canonical must be `https://careers.cleanstart.com`, with no trailing `/careers`); title `"Open roles"`; breadcrumb `[{ name: "Careers" }]`; `itemListSchema(..., "/", ...)`; wrap the content in an element with `id="open-roles"`. Keep `revalidate = 21600`.

- [ ] **Step 4: job page.** `apps/careers/src/app/job/[slug]/page.tsx` is `apps/web/src/app/job/[slug]/page.tsx` with: imports through `@/`; no `Header`/`Footer`; breadcrumb trail `Careers (/)` then the job title. Keep `generateStaticParams`, `dynamicParams = true`, the draft path, `jobPostingSchema` and `validThrough` untouched. Closed roles stay noindexed and reachable, as today (see the comment at `apps/web/src/lib/jobs.ts:164`).

- [ ] **Step 5: sitemap.** `apps/careers/src/app/sitemap.ts`: `/` plus every open, published job, using the same `fetchDocs('jobs', JOBS_FILTER)` query and `effectiveModifiedAt` that `apps/web/src/app/sitemap.ts` uses (import them if exported; if they are module-private, export them from www with no other change). Empty array when `isIndexingAllowed()` is false, matching www.

- [ ] **Step 6: thank-you page.** `apps/careers/src/app/thank-you/[type]/page.tsx` re-uses the www thank-you page but only for `job-application`: read `apps/web/src/app/thank-you/[type]/page.tsx`, then export a page that calls `notFound()` for any other `type` and otherwise renders the www page component. `generateStaticParams` returns `[{ type: "job-application" }]`.

- [ ] **Step 7: checks.** `pnpm --filter @cleanstart/web typecheck`, `pnpm --filter @cleanstart/web lint`, `pnpm --filter @cleanstart/web exec vitest run src/lib/jobs-utils.test.ts`, `pnpm --filter @cleanstart/careers typecheck`, `pnpm --filter @cleanstart/careers lint`. If the CMS is up on `:3000`, start the careers dev server with `NEXT_PUBLIC_SITE_URL=http://localhost:3002 NEXT_PUBLIC_CAREERS_LISTING_PATH=/` and check: `/` returns 200 and lists jobs; one `/job/<slug>` returns 200 with a `JobPosting` JSON-LD block; `/careers` redirects to `/`; `/sitemap.xml` lists the job. Stop the server.

---

## Task 4: CMS: careers host, behind `CAREERS_SITE_URL`

With `CAREERS_SITE_URL` unset, every output must be byte-identical to today. Tests prove both states.

**Files:**
- Modify: `apps/cms/src/payload/lib/site-url.ts`
- Modify: `apps/cms/src/payload/lib/jsonld/url.ts` (`docCanonicalUrl`)
- Modify: `apps/cms/src/payload/lib/route-prefixes.ts` (jobs listing path)
- Modify: `apps/cms/src/payload/lib/web-pages.ts` (jobs listing path)
- Modify: `apps/cms/src/payload/lib/web-revalidate.ts` (second target)
- Modify: `apps/cms/src/payload/hooks/revalidate-web-publish.ts`
- Modify: `apps/cms/src/payload/endpoints/careers-apply.ts` (`DEFAULT_ALLOWED_ORIGINS`)
- Modify: `apps/cms/.env.example`
- Tests: the co-located `*.test.ts` of each modified file

- [ ] **Step 1: one source for the careers origin.** In `lib/site-url.ts`:

```ts
/** careers.cleanstart.com origin, or null while jobs still live on www. */
export const resolveCareersSiteUrl = (): string | null => {
  const raw = process.env.CAREERS_SITE_URL?.trim();
  return raw ? raw.replace(/\/+$/, '') : null;
};

/** Public origin for a collection's pages. Only jobs can move host. */
export const siteUrlForCollection = (collection: string, defaultBaseUrl: string): string =>
  collection === 'jobs' ? (resolveCareersSiteUrl() ?? defaultBaseUrl) : defaultBaseUrl;
```

Test both functions with the env var set and unset (`vi.stubEnv`).

- [ ] **Step 2: canonical URLs.** In `docCanonicalUrl` (`lib/jsonld/url.ts:83`), change the last line to `return absoluteUrl(siteUrlForCollection(collection, baseUrl), path);`. This one change moves IndexNow pings, search-index URLs, outbound webhook URLs, CMS JSON-LD and the CMS sitemap collector for jobs. Add a test: jobs doc with `CAREERS_SITE_URL=https://careers.cleanstart.com` gives `https://careers.cleanstart.com/job/<slug>`; unset gives the www URL; a `blogs` doc is unchanged in both. Then grep the callers listed by `grep -rln "docCanonicalUrl\|absoluteUrl(" apps/cms/src --include=*.ts` and check whether any of them builds a **jobs** URL with `absoluteUrl` directly instead of `docCanonicalUrl`; route those through `siteUrlForCollection` too and list them in the report.

- [ ] **Step 3: listing path.** In `route-prefixes.ts` (listing map, line 59) and `web-pages.ts` (line 25), the jobs listing path becomes `resolveCareersSiteUrl() ? '/' : '/careers'`. If these are module-level constants, make the jobs entry a getter or compute it in the accessor function, so a test can flip the env. Test both states through the exported accessor (`listingPathForCollection('jobs')`).

- [ ] **Step 4: second revalidation target.** In `lib/web-revalidate.ts`, add an optional `target?: 'web' | 'careers'` to `RevalidateRequest` (default `'web'`). For `'careers'`, read `CAREERS_REVALIDATE_URL` and `CAREERS_REVALIDATE_SECRET` instead of the `WEB_*` pair, with the same disabled-and-log-once behaviour when unset (its own warned flag). In `hooks/revalidate-web-publish.ts`, when `collection === 'jobs'` and `resolveCareersSiteUrl()` is set: send the job paths and the listing path (`/`) with `target: 'careers'`, and still send the `careers-open-count` tag (and only that) to www, because the www nav shows the open-roles count. With the env unset, the hook behaves exactly as today. Tests for both states, asserting the fetch URL and body.

- [ ] **Step 5: apply origins.** Add `'https://careers.cleanstart.com'` to `DEFAULT_ALLOWED_ORIGINS` in `endpoints/careers-apply.ts`. The production value comes from the `LEAD_SUBMIT_ALLOWED_ORIGINS` GitHub Actions variable; note in the report that the user must add the origin there too (do not edit the workflow).

- [ ] **Step 6: env example.** Add `CAREERS_SITE_URL`, `CAREERS_REVALIDATE_URL`, `CAREERS_REVALIDATE_SECRET` to `apps/cms/.env.example`, one comment line each, values blank. `apps/cms/.env.example` already has uncommitted edits from another session: add your lines without touching theirs.

- [ ] **Step 7: checks.** `pnpm --filter @cleanstart/cms exec vitest run <each modified test file>` (one invocation with all paths, `--maxWorkers=1`), `pnpm --filter @cleanstart/cms lint`, `pnpm --filter @cleanstart/cms typecheck`. All exit 0. Do not run the full CMS test suite or build.

---

## Task 5: www cutover changes and docs

This task's code ships on cutover day only. It is written now so it can be reviewed, and the orchestrator holds it uncommitted or on a clearly labelled commit until the user confirms the careers site is live.

**Files:**
- Modify: `apps/web/next.config.ts` (redirects)
- Delete: `apps/web/src/app/careers/page.tsx`, `apps/web/src/app/job/[slug]/page.tsx` (routes only; the components and libs they used stay, because careers imports them)
- Modify: `apps/web/src/app/sitemap.ts` (drop `/careers` and the jobs block)
- Modify: `apps/web/src/app/sitemap.test.ts` (match)
- Modify: `apps/web/src/lib/detail-route-not-found-guard.ts` (drop the `/job/` entry)
- Modify: `apps/web/src/lib/nav-config.ts:255`, `apps/web/src/components/sections/Footer.tsx:48`, `apps/web/src/components/sections/about/AboutCTA.tsx:80`, `apps/web/src/components/sections/teams/TeamsCTA.tsx:122,168`, `apps/web/src/components/nav/pieces/JobsCard.tsx:22`, `apps/web/src/components/nav/pieces/SpotlightRenderer.tsx:99`
- Modify: `apps/cms/src/payload/lib/page-registry-seed.ts:81,103` and, if needed, `apps/cms/src/payload/lib/page-registry-coverage.ts`
- Modify: `apps/cms/src/payload/lib/webflow-import/redirects-seed.ts:46`
- Modify: `docs/web/WEB-PAGES.md`, `CLAUDE.md`, `AGENTS.md` (same edit in both)

- [ ] **Step 1: redirects.** In `apps/web/next.config.ts` `redirects()`, replace the `/careers/:slug` to `/job/:slug` rule with these, all `permanent: true` (308), each one hop:

```ts
{ source: "/careers", destination: "https://careers.cleanstart.com/", permanent: true },
{ source: "/careers/:slug", destination: "https://careers.cleanstart.com/job/:slug", permanent: true },
{ source: "/job/:slug", destination: "https://careers.cleanstart.com/job/:slug", permanent: true },
{ source: "/jobs", destination: "https://careers.cleanstart.com/", permanent: true },
```

Keep the comment above the old rule, rewritten to explain the move (date 2026-12-09, strategy doc path). In `redirects-seed.ts` line 46, change the `/jobs` destination to `https://careers.cleanstart.com/` so a re-seed cannot recreate a two-hop chain (the live CMS row is a separate prod step for the user).

- [ ] **Step 2: remove the www routes and sitemap entries.** Delete the two page files. Remove `{ path: '/careers' }` and the `jobs` fetch and entries from `sitemap.ts`, and update `sitemap.test.ts`. Remove the `/job/` row from `detail-route-not-found-guard.ts` and its test cases.

- [ ] **Step 3: links.** Every listed "Careers" link becomes `https://careers.cleanstart.com`. Use a plain `<a>` (or `Link` with the absolute URL, whichever the file already uses for external links), no `target="_blank"`, no `rel="nofollow"`. `JobsCard.tsx` and `SpotlightRenderer.tsx` keep showing the open-roles count.

- [ ] **Step 4: page registry.** Remove the `/careers` and `/job/[slug]` rows from `PAGE_REGISTRY_SEED`. Run `pnpm --filter @cleanstart/cms verify:page-registry`; it must pass. (The prod `pageRegistry` rows are a separate prod step; list it in the report.)

- [ ] **Step 5: docs.** `WEB-PAGES.md`: mark `/careers` and `/job/[slug]` as moved to `careers.cleanstart.com` (`apps/careers`). `CLAUDE.md` and `AGENTS.md`, identical edits: add `apps/careers` to the repo layout and key versions; add a short "Careers site" section (what it is, the `@/` alias to `apps/web/src`, the env vars, that careers code must stay in `apps/web` because both apps compile it); add `careers.cleanstart.com` to Deploy rules (Vercel project, deploys from `main`); add `CAREERS_SITE_URL`, `CAREERS_REVALIDATE_URL`, `CAREERS_REVALIDATE_SECRET` where integrations and env are described. Add the careers checks to "Mandatory pre-completion checks".

- [ ] **Step 6: checks.** `pnpm --filter @cleanstart/web typecheck`, `pnpm --filter @cleanstart/web lint`, `pnpm --filter @cleanstart/web exec vitest run src/app/sitemap.test.ts src/lib/detail-route-not-found-guard.test.ts --maxWorkers=1` (whichever exist), `pnpm --filter @cleanstart/cms verify:page-registry`, `pnpm --filter @cleanstart/cms typecheck`.

---

## Final verification (orchestrator, once)

- [ ] Review each task's diff against this plan.
- [ ] One production build each, serially: `pnpm --filter @cleanstart/careers build`, then `pnpm --filter @cleanstart/web build` and `pnpm --filter @cleanstart/web verify:copy`. Both builds need the CMS in production mode (see the "web build needs prod CMS" memory note).
- [ ] Ask the user before committing.

## Launch-day patch

Task 5's www changes are held in `docs/superpowers/plans/2026-12-09-careers-cutover.patch`, not in the working tree, so nothing that redirects www traffic can ship before the careers site is live. On cutover day:

```bash
git apply docs/superpowers/plans/2026-12-09-careers-cutover.patch
```

Then remove `"../../app/job/[slug]/page.tsx"` from `PAGES` in `apps/web/src/lib/seo/breadcrumb-guard.test.ts` (the patch deletes that page), and run the Task 5 checks again.

## User-only steps (not for agents)

1. Create the Vercel project (root `apps/careers`, Node 22+) and its env vars from `apps/careers/.env.example`. **Soft launch on the project's `*.vercel.app` URL first**: `isNoindexHost` already keeps `.vercel.app` hosts noindexed and untracked, so test an application end to end there. For that test, temporarily add the `*.vercel.app` origin to `LEAD_SUBMIT_ALLOWED_ORIGINS` and to the Turnstile hostnames, and remove it after cutover. Attach `careers.cleanstart.com` and add the DNS CNAME only on cutover day, because the production domain is indexable from the moment it resolves.
2. Cloudflare Turnstile: add `careers.cleanstart.com` to the widget hostnames.
3. GitHub Actions variables for the CMS deploy: add the origin to `LEAD_SUBMIT_ALLOWED_ORIGINS`; add `CAREERS_REVALIDATE_URL` and `CAREERS_REVALIDATE_SECRET`. Set `CAREERS_SITE_URL` only on cutover day.
4. GTM: extend the host gate and add the GA4 stream or hostname filter.
5. Search Console: add the URL-prefix property, submit `https://careers.cleanstart.com/sitemap.xml`.
6. Cutover day, same hour: set `CAREERS_SITE_URL` and redeploy the CMS, merge Task 5 to `main`, update the prod `/jobs` redirect row and the `pageRegistry` rows, run the Meilisearch reindex.
