# AGENTS.md — CleanStart repo

This file tells coding agents (Codex, Google Antigravity, Claude Code and others) *how* to work in this repo. It does not duplicate the architecture doc, which tells you *what* to build.

**Kept in sync with `CLAUDE.md`** (read by Claude Code). Codex and Google Antigravity read this file. Change the two together; they differ only in this intro, tool-neutral wording and the scoped-change rules below.

**Source of truth for *what*:** `docs/architecture/cleanstart-cms-architecture.html`. If this file and the arch doc disagree, the arch doc wins for product/architecture decisions; this file wins for code conventions.

**Current backlog:** `docs/BACKLOG.md`. Phases A–I are done. **Phase J — Integrations dashboard** is active. `apps/web` is live at `www.cleanstart.com`.

## Studio (the custom admin replacing Payload's admin UI)

If your task touches `apps/cms/src/studio/**`, `apps/cms/src/app/(studio)/**` or `docs/studio/**`, or you were asked to build Studio:

1. Read `docs/studio/HANDOFF.md` first and follow it exactly. It sets the worktree (`.claude/worktrees/studio-build`, branch `feat/studio-build`), the separate local database, the dev server port (3200), the per-task loop, the subagent rules and when to stop and ask.
2. Then read `docs/studio/06-IMPLEMENTER-GUIDE.md` and `docs/studio/10-ENGINEERING-STANDARDS.md`. The task plans are `docs/superpowers/plans/2026-10-16-studio-phase-0-1-foundation.md` (Phases 0 and 1) and `docs/studio/08-PHASE-2-7-TASKS.md`.
3. Log every task in `docs/studio/PROGRESS.md` with one appended line per event (`printf '%s\n' "…" >> docs/studio/PROGRESS.md`). Never rewrite or edit that file; several agents append to it at once.
4. The Studio docs decide Studio's behaviour, design and copy (`docs/studio/09-BEHAVIOUR-CONTRACT.md` is final for behaviour). Everything else in this file still applies: git rules, migrations, generated types, secrets, no em-dashes or en-dashes.
5. If a Studio doc is ambiguous or two docs disagree, stop and ask. Do not guess.

---

## Careers site

`apps/careers` serves `careers.cleanstart.com`: the listing at `/` and postings at `/job/[slug]`. The www paths `/careers`, `/careers/:slug`, `/job/:slug` and `/jobs` 308 to it (`apps/web/next.config.ts`).

- **One copy of the code.** `apps/careers` maps `@/*` to `../web/src/*` and keeps its own files under `~/*`. Everything the careers pages use (components, `lib/jobs`, SEO, forms, consent) stays in `apps/web/src`, because both apps compile it. Do not move or fork it into `apps/careers`.
- **Shared job body.** `apps/web/src/components/sections/careers/JobDetail.tsx` renders the posting without Header, Footer or `<main>`. `apps/careers` wraps it in `<main>`; the www editor draft preview (`/preview/jobs/[slug]`) wraps it in www chrome.
- **Host differences come from env.** `NEXT_PUBLIC_SITE_URL=https://careers.cleanstart.com` drives canonicals and JSON-LD; `NEXT_PUBLIC_CAREERS_LISTING_PATH=/` makes `careersListingHref()` emit `/`. See `apps/careers/.env.example`.
- **CMS env vars** (off until cutover): `CAREERS_SITE_URL` (switches job URLs, sitemap and search to the careers host), `CAREERS_REVALIDATE_URL` and `CAREERS_REVALIDATE_SECRET` (publish hook calls the careers `/api/revalidate`).
- **Applications post to the CMS from the browser.** Two settings must name this host or every application fails: the GitHub variable `LEAD_SUBMIT_ALLOWED_ORIGINS` must list `https://careers.cleanstart.com` (once set it replaces the code default, and it needs a CMS deploy to reach the droplet), and the Vercel variable `NEXT_PUBLIC_TURNSTILE_SITE_KEY` must hold the real site key (a `vercel env pull` copy is the text `[SENSITIVE]`, not the key). See the 2026-12-24 entry in `docs/operations/INCIDENTS.md`.
- **www links** to careers (nav, footer, CTAs) are the absolute URL `https://careers.cleanstart.com`. The www nav still shows the open-roles count.

---

## Hiring portal

HR screens job applications at `/hr` in `apps/cms`. When `HR_PORTAL_HOST` is set (planned: `hr.cleanstart.com`) that host serves the portal at its root and `/hr` on the CMS host redirects to it. Design: `docs/superpowers/specs/2026-12-25-hiring-portal-design.md`.

- **Code:** `apps/cms/src/hr/**`, the route group `apps/cms/src/app/(hr)/**`, the routes `payload/endpoints/careers-screening*.ts` and `export-applications-csv.ts`, and their logic in `payload/lib/careers/screening/`.
- **Its own look.** The portal shares no colours, type or layout with the CMS admin or Studio (the owner's decision). Tokens are in `src/hr/styles/`; use those utilities (`bg-surface`, `text-fg-muted`), never a raw colour. Tailwind runs only on `hr.css`.
- **Applicant data is append-only.** The generic update on `career-applications` stays closed. Stage and HR notes change only through `POST /api/career-applications/screening/update`, which writes those columns with one SQL statement each. Do not use `payload.update` there: it writes the whole row back and can undo a move made at the same moment.
- **Host rules live in `src/proxy.ts`**, not `next.config.ts` rewrites, because the droplet's env is not known at build time. A new portal API route must be added to `isAllowedHrApiPath` in `src/hr/lib/host.ts` or it answers 404 on the HR host.
- **Every page calls `requireScreener()`** with its own path. Layouts are not an access check.
- **Search text and names never go in a URL.** The search route is a POST.
- **Local data:** `HR_DEMO_PASSWORD=... pnpm exec tsx --env-file=.env scripts/seed-hr-demo.ts --yes` makes applications and two sign-ins, on a local database only.

---

## Local dev prerequisites

- **Node 22+** (24.x verified) · **pnpm 10.30.3+**
- **Postgres 16** on `localhost:5432` (Postgres.app / Homebrew). Database `cleanstart`, user `postgres`. The `infra/docker-compose.yml` Postgres is for staging/droplet parity, not local dev.
- **`apps/cms/.env`** — copy from `.env.example`, generate secret with `openssl rand -base64 32`.

**Key versions:**

```
apps/cms:  Next.js 16.2.5 · Payload 3.81.0 · React 19.0.0
apps/web:  Next.js 16.2.5 · React 19.2.4 · Tailwind CSS v4
apps/careers: Next.js 16.2.5 · React 19.2.4 · Tailwind CSS v4 (same as apps/web)
```

---

## Branching policy

| Branch        | Purpose                                          | Allowed scope |
| ------------- | ------------------------------------------------ | ------------- |
| `main`        | Production. Deploys go from here.                | Everything    |
| `development` | Day-to-day dev for `apps/cms` + `apps/web`.      | Everything    |

No other long-lived branches. No feature branches, no worktrees for routine work. Short-lived branches by other developers (e.g. `feat/yatish-resume`) are tolerated but don't enter the merge cycle until promoted to `development`. Both branches are kept in sync at the same HEAD after every merge.

### Scoped-change discipline

Every commit is scoped to the page or feature being worked on. Other pages, shared utilities and global config stay untouched unless the work needs them.

- **Working on one page** (for example `/for-developers`): touch only `apps/web/src/app/for-developers/`, `apps/web/src/components/sections/for-developers/` and `apps/web/public/images/for-developers/`. Do not bundle edits to other pages, `globals.css`, `nav-config.ts`, layout primitives, or TypeScript, ESLint, Prettier or Biome config.
- **Adding a page:** new route, sections and assets go under the page's own folders. The only expected cross-page edits are one entry in `apps/web/src/lib/nav-config.ts`, one row in `docs/web/WEB-PAGES.md` and one row in `apps/cms/src/payload/lib/page-registry-seed.ts`.
- **No bulk formatter sweeps.** A Prettier or Biome reflow across unrelated files is forbidden. Raise formatter config changes for discussion first, and never bundle them with feature work.
- **No "while I'm here" cleanups** in the same commit: no renaming shared variables, tweaking layout primitives or fixing unrelated pages.

### Forbidden git actions

- Never force-push `main`. Use forward merges and back-merges to align.
- Never create new long-lived branches without updating this section.
- Never `git add -A` or `git add .` at repo root. Stage specific paths.
- Never `--no-verify` on commits. If a hook fails, fix it.
- Never delete data or drop tables without explicit user confirmation, even in dev.

---

## Repo layout

```
cleanstart-website/                  monorepo · pnpm workspaces + Turborepo
├── apps/
│   ├── cms/                         Payload 3 admin + REST API · cms.cleanstart.com · port 3000
│   │   └── src/payload/{collections,globals,blocks,fields,access,lib,jobs,endpoints,hooks}/
│   ├── careers/                     Careers site · careers.cleanstart.com · Next.js 16 · port 3003 · compiles apps/web source via the @/ alias
│   └── web/                         Marketing site · www.cleanstart.com · Next.js 16 · Tailwind v4 · port 3001
│       ├── src/{app,components,lib}/
│       ├── figma.config.json         Figma Code Connect mapping
│       └── docs/                    TYPOGRAPHY-SYSTEM.md · RESPONSIVE-SYSTEM-AUDIT.md (canonical)
├── packages/
│   ├── types/                       re-exports apps/cms/payload-types
│   ├── ui/                          @cleanstart/ui primitives + tokens (shared by cms + web)
│   ├── fonts/                       Manrope, Sora, JetBrains Mono files + fonts.css (www, careers, events; never use next/font/google)
│   ├── forms/                       @cleanstart/forms — business-email + E.164 rules (shared by cms + web)
│   └── config/                      tsconfig · biome · eslint
├── migrations/webflow-import/       Phase H: ETL scripts
├── infra/                           docker-compose · Caddy · backup/restore
├── docs/                            BACKLOG.md · architecture · integrations · operations
└── CLAUDE.md                        this file
```

**Page inventory:** `docs/web/WEB-PAGES.md` — canonical list of all pages, slugs, types, build status. Update status when a page is completed.

**`packages/forms`** is framework-agnostic and holds the rules both apps must agree on: `validateBusinessEmail`, the free-mail/disposable domain corpus, and the E.164 helpers. Two entry points: `@cleanstart/forms` is client-safe (curated ~260-domain list), while `@cleanstart/forms/server` adds the full 13,797-domain corpus and **must never be imported from a client component**. Refresh the corpus with `pnpm --filter @cleanstart/forms refresh-domains`.

**`packages/ui`** hosts the shared React primitives (`Drawer`, `Dialog`, `Popover`, `Combobox`, `ConfirmDialog`, `Spinner`, `Tooltip`, `DropdownMenu`, `ContextMenu`, `DateTimePicker`, `Toast`) plus design tokens. Consumed by both `apps/cms` and `apps/web` — no duplication between apps.

When touching `apps/web`, preserve the Figma Code Connect setup: do not delete `figma.config.json` or restructure `src/components/` without understanding the connected Figma component mapping (stubs at `src/components/**/*.figma.tsx`).

### `@payloadcms/ui` is data-layer-only

Allowed imports: `useField`, `useFormFields`, `useDocumentInfo`, `useListQuery`, `useTableColumns`, `useSelection`, `useAuth`, `useConfig`, `useLocale`, `useTranslation`, `useDocumentDrawer` (hook only). No render-side components (`Button`, `Drawer`, `Modal`, `Pill`, `useEditDepth`-driven view shells, etc.). ESLint enforces the allow-list. The `@payloadcms/ui` major is pinned (`^3.81.0`); a new major is a data-layer upgrade only — never a UI upgrade.

---

## Mandatory pre-completion checks

Scope to what changed — do not re-lint the whole monorepo for a one-file change.

```bash
# apps/cms (when touched)
pnpm --filter @cleanstart/cms lint
pnpm --filter @cleanstart/cms typecheck
pnpm --filter @cleanstart/cms build
pnpm --filter @cleanstart/cms test       # if tests were touched or added

# apps/web (when a page was added, renamed, or removed — also when anything else touched)
pnpm --filter @cleanstart/cms verify:page-registry
pnpm --filter @cleanstart/web lint
pnpm --filter @cleanstart/web typecheck
pnpm --filter @cleanstart/web build
pnpm --filter @cleanstart/web verify:copy   # after build: no em/en-dashes in code-owned copy

# apps/careers (when touched, or when shared careers code in apps/web changes)
pnpm --filter @cleanstart/careers lint
pnpm --filter @cleanstart/careers typecheck
pnpm --filter @cleanstart/careers build
```

1. Fix before reporting — if lint/typecheck/build fails, fix and re-run.
2. Never skip, even for one-line changes.
3. Report: `lint ✓ · typecheck ✓ · build ✓`.
4. `payload generate:types` runs in CI and fails on drift. If you change a collection, regenerate types locally and commit the result.
5. `verify:page-registry` runs in CI and fails if any `apps/web` page has no `pageRegistry` row — see the "New page?" bullet under Component structure below. It's a `pnpm --filter @cleanstart/cms` script (CMS-side) even though what triggers it is a web-side page add.
6. **Do not trust `payload migrate:create`.** It diffs the config against the newest `.json` schema snapshot, and the last one committed is `20260611_061406_add_seo_keywords.json` — every migration since is hand-written with no snapshot. Running it emits every schema change made since June (879 statements on 2026-09-21). Use it only to *read* the SQL it proposes for your own tables, then hand-write a focused, `IF NOT EXISTS`-guarded migration in the style of the rest of `src/migrations/`, and delete the generated `.ts` + `.json`.

---

## Code conventions

- **TypeScript strict.** No `any`. Explicit return types on exported functions.
- **Zod at boundaries.** REST handlers, lead intake, webhook payloads, ETL inputs — validated with Zod before crossing the boundary.
- **No null punning.** Distinguish `undefined` (not set) from `null` (explicitly cleared) — Payload uses both meaningfully.
- **Errors are typed.** Throw subclasses of `AppError` (`ValidationError`, `NotFoundError`, `IntegrationError`, `RateLimitError`). No bare `throw new Error('...')` outside of truly unexpected paths.
- **No comments unless the WHY is non-obvious.** Don't restate what the code does.
- **Three similar lines beats a premature abstraction.** Don't extract helpers until you have a third caller.
- **Validate at system boundaries only.** Trust internal code. Don't add defensive checks for impossible states.
- **Lexical nodes** follow arch doc §`#table-handling` and §`#link-handling`. Custom nodes: `apps/cms/src/payload/lib/lexical/`.

---

## apps/web conventions

### Layout primitives (use these, never hand-roll)

- `<Section padding="sm|md|lg|cta|none">` — wraps with `--spacing-section-*` tokens. Default `md`.
- `<Container variant="default|wide|prose">` — max-width 1440/1600/720. Never hardcode `max-w-[1440px]`.

### Typography

**Source of truth:** `apps/web/docs/TYPOGRAPHY-SYSTEM.md` — the `--fs-*` token family.

- Consume role tokens (`--fs-display`, `--fs-h1`–`--fs-h5`, `--fs-lead`, `--fs-body`, `--fs-caption`, `--fs-button`, `--fs-eyebrow`, etc.). Never inline `text-[clamp()]` or `fontSize: "Xpx"`.
- Font family: `var(--font-display)` Manrope / `var(--font-sans)` Sora / `var(--font-mono)`.
- Font weight: 400 body / 500 nav-meta-button / 600 sub-head+card-title+hero / 700 article H1–H3. No 800.
- Hero H1 uses `--text-hero-marketing` (40→72px), `--text-hero-product` (36→56px), or `--text-hero-utility` (32→48px). Listing/detail pages reuse `_shared/DetailHero.tsx`.
- Legacy `--text-hero-*`/`--text-display-*`/`--text-body-*` tokens are aliased to `--fs-*` — don't use in new code.

### Responsive system

**Source of truth:** `apps/web/docs/RESPONSIVE-SYSTEM-AUDIT.md`. All earlier docs in `docs/_archive/` (`RESPONSIVE-AUDIT.md`, `design-tokens.md`, `typography.md`, `web-responsiveness plan.md`) are dead — do NOT copy from them.

- **Figma artboard is 1920px — dev target is 1440px.** Scale interior dimensions (cards, illustrations, gaps, section padding) by ~0.75×. Keep absolute sizes (body text, buttons, form inputs, icons) at industry standards regardless of Figma. See RESPONSIVE-SYSTEM-AUDIT.md §17 decision 6.
- Card-grid interiors: use container queries (`container-type: inline-size` + `cqi`), NOT viewport `vw` — viewport units produce the over-sizing bug. Card title-to-width ratio: 8–13% band. Ref: `FactoryCard.tsx`.
- No bare `w-[Xpx]` without `max-w` qualifier. Card widths: `w-full max-w-[Xpx]`. Card heights: `min-h-[clamp()]` or `aspect-ratio`, never `h-[Xpx]`.
- Every `<Image>` needs `sizes` matching rendered widths per breakpoint. SVGs: `preserveAspectRatio="xMidYMid meet"` (never `"none"`).
- Buttons: `--btn-fs-*`/`--btn-h-*`/`--btn-px-*`, never `clamp()`. Primary CTAs ≥ 44px tall.
- Section vertical padding: `--spacing-section-*` tokens via `<Section padding>` or `py-section-*` utilities. Do not invent `pt-Xpx sm:pt-Ypx lg:pt-Zpx` shapes.
- Form inputs ≥ 16px font-size (iOS Safari zoom rule). The shared field surface (`src/components/forms/field-surface.ts`, used by `TextField` and `PhoneField`) sets this through `--fs-input`; never override with `text-sm` (14 px).
- No `<br />` in prose — trust `max-width` + `text-wrap: balance` (applied globally on `h1`–`h4` via `@layer base`).
- Footer CTA-card geometry is owned by `Footer.tsx`. Per-page CTAs paint inside the slot via the `cta` prop.

### CMS prose / blog rendering

- Body content from RenderLexical lives inside `.article-body` (see `BlogDetailContent.tsx`).
- `.article-body .article-{paragraph|h1|h2|h3|...}` rules in `globals.css` consume the `--prose-*` token family. Body 17→18px / lh 1.6 / column max 680px / H3 ≥ 22px.
- **Do NOT use `text-[clamp()]` directly on prose elements** — wrap content in `.article-body` and let the rules apply.

### Section wrapper pattern

```tsx
import { Section, Container } from "@/components/layout";

<Section padding="md" className="relative overflow-hidden ...">
  <Container>{/* content */}</Container>
</Section>
```

### Form fields

Use the shared field components in `src/components/forms/`, never a per-form copy:

- `<TextField>` and `<PhoneField>` render on the one field surface (`field-surface.ts`) and put validation messages **inline underneath the field**. Native browser validation bubbles are not used: every public form is `noValidate`.
- `<PhoneField>` is the only way to collect a phone number. It composes E.164 from a country selector plus a digits-only input, and the selected country is where the lead's country comes from — do not add a separate country field alongside it.
- The country preselects from `useDetectedCountry()`, which reads Vercel's `x-vercel-ip-country` via `/api/geo` and falls back to the browser locale. It is a hint: never overwrite a country the visitor has already chosen.
- Email validation goes through `emailError()` in `lib/forms/validate.ts`. Free-mail addresses (gmail, outlook) are accepted on every public form since 2026-10-15; pass `requireBusiness: true` only if a form must reject them again, and tick `requireBusinessEmail` on the CMS form so the server agrees.
- Client validation is fast feedback, not the gate. The API re-checks every rule and returns `issues[]`; map those back onto fields with `issuesToErrors()` so a server-only rejection still lands under the right input.

### Component structure

- One section per file: `src/components/sections/[page]/SectionName.tsx`
- Page entry: `src/app/[page]/page.tsx`
- Nav links: `src/lib/nav-config.ts` only. Don't restructure `src/components/` or delete `figma.config.json`.
- **New page? Add a `pageRegistry` row or it's invisible to Schema Manager and ⌘K search.** Static pages (`src/app/[page]/page.tsx`) have no CMS document, so `apps/cms/src/payload/lib/page-registry-seed.ts` (`PAGE_REGISTRY_SEED`) is the *only* thing that gives them a Schema.org override AND a site-wide search entry — nothing else indexes a hardcoded page. This is a CMS-side change (`apps/cms`), not a web-side one. Add a row (`kind: 'static'`), then from `apps/cms` run:
  ```bash
  pnpm exec tsx --env-file=.env scripts/seed-page-registry.ts
  ```
  This creates the row and — because creation always fires the search-sync hook — pushes it into the Meilisearch `content` index immediately; no `--force` needed for a brand-new row. `pnpm --filter @cleanstart/cms verify:page-registry` (also gates CI) catches a page shipped without this — it diffs every `apps/web/src/app/**/page.tsx` route against `PAGE_REGISTRY_SEED` and fails on anything missing. A route that's deliberately unindexed (an internal tool, a noindex utility page) goes in `INTENTIONALLY_UNREGISTERED` in `apps/cms/src/payload/lib/page-registry-coverage.ts` instead, with a comment saying why — never silently skip the row.

### Image rules

- `next/image` for PNG/JPG content images (explicit `width`/`height`).
- `<img>` for decorative SVGs — add `// eslint-disable-next-line @next/next/no-img-element`.
- Decorative elements: `aria-hidden`, `pointer-events-none`, `select-none`, `loading="lazy"`, `decoding="async"`.

### Figma-to-code

- Gradient strings, letter-spacing, border-radius, shadows: **exact** from Figma. Border-radius in exact `px` — `40px` is not `rounded-2xl` (which is `16px`). Use `style={{}}` for values without exact Tailwind classes.
- Never recreate SVG assets in code — extract from Figma MCP. If MCP didn't return it, call `get_design_context` on the specific child node.
- Assets saved to `public/images/[page-name]/`. Before saving, detect actual format: `file --mime-type -b <file>` (`image/svg+xml` → `.svg` even if Figma called it `.png`). Verify the file exists on disk before referencing in JSX.

### CTA ↔ Footer overlap

- `mb-[-Xpx]` on the `<section>` element — **not** the card div inside it. `z-20` on the **inner card wrapper div** — not the section.
- `<Footer />` stays outside `<main>` as a sibling — no extra wrapper needed in `page.tsx`.
- The section must not have a solid background covering the overlap zone. If it has `bg-white`, replace with a gradient fading to `rgba(0,0,0,0)` at the bottom so the footer dark background bleeds through.

### FadeUp animation

- Wrap every below-fold section in `<FadeUp>` in `page.tsx`. Never wrap the Hero (above the fold).
- Continuous-frame sections (e.g. Hero + Factory) go inside **one** background wrapper div — not separate `<FadeUp>` wrappers for the background.
- `FadeUp` accepts `className` via spread — use `<FadeUp className="relative z-10">` if the section's card must render above a following sibling.

### Background decorative elements

- Exact Figma px positions (including negative values). Do not move an element inward to "fix" a negative position; partial off-screen clipping via `overflow-hidden` is intentional.
- Vertical guide lines: proportional positioning `left: calc(Xpx / 1920 * 100%)`, not fixed px.
- Radial gradient blobs: CSS `<div>` with `borderRadius: "50%"`, not SVG files.
- Bottom glow flares: `<div>` pinned `bottom-0 left-0 right-0`, `mix-blend-mode: screen` if Figma shows screen blend.
- Elements only visible at wide viewports: `className="hidden xl:block"`.

### Visual verification workflow

- **Always verify at the desktop viewport (1440×900)** in whatever browser preview your tool provides; never verify at mobile or tablet widths unless explicitly asked.
- Screenshot tools often capture only at `scrollY=0` (Claude Code's `preview_screenshot` does). To bring a section into view:
  ```js
  document.body.style.transform = `translateY(-${top - 100}px)`;
  document.body.style.transformOrigin = 'top left';
  ```
- Force FadeUp/animation wrappers visible before screenshotting:
  ```js
  document.querySelectorAll('*').forEach(el => {
    if (window.getComputedStyle(el).opacity === '0') {
      el.style.opacity = '1'; el.style.transform = 'none';
    }
  });
  ```
- A section is not done until its screenshot matches the Figma reference at 1440px.

---

## Forbidden actions

These are hard rules. Do not work around them — flag and stop instead.

- **Never edit `apps/cms/payload-types.ts` by hand.** It is generated. Run `pnpm --filter @cleanstart/cms generate:types`.
- **Never bypass the `LeadHandler` adapter** for lead writes. Even one-off scripts go through it. The R2 fallback queue is load-bearing for "no lead lost during outage".
- **Never hand-edit the `config` column in the `integrations` table.** Values are encrypted blobs produced by `lib/integrations/secrets.ts`. Use the admin UI or the `encryptJson` helper.
- **Never rename a Next.js route segment post-launch** (e.g. `/webinar/[slug]` → `/webinars/[slug]`). It breaks every indexed URL.
- **Never commit `.env*`, secrets, R2 keys, HubSpot tokens, or API keys.** They live in the operator's secrets store, GitHub Actions secrets, and `/opt/cleanstart/.env` on the droplet (chmod 600).
- **Never enable GraphQL** on the Payload admin (`graphQL: { disable: true }`).
- **Never bypass the publishing checklist** (arch doc §`#publishing-checklist`). It is the editor-facing safety gate.

---

## Schema decisions (locked)

- **Webinar/Event registration:** per-record `registrationMode: 'internal' | 'external'` discriminator; `registrationForm` (relationship to `forms`) and `registrationUrl` (URL string) conditionally required based on the mode.
- **Resource gating:** `gateForm` is an optional relationship to `forms`. Presence gates the download; absence makes it public.
- **Authors:** pure content collection. No `linkedUser` at v1. If multi-author self-editing is needed later, an additive migration adds an optional `linkedUser` relationship.
- **Guest Contributors:** still open. Ship as an additive optional `contributorType: 'staff' | 'guest'` field on the existing `authors` collection — do **not** create a separate collection.
- **Knowledge Hub:** `knowledgeBase` (versioned + drafts, slug-change-redirect hook, SEO field group) + `knowledgeCategories` (hierarchical with self-referencing `parent`).
- **Case studies:** listing **plus** a detail route at `/case-studies/[slug]` (reversed 2026-09-21; the collection was listing-only before). `summary` is the card blurb, `body` (Lexical) is the article. `outcomes` and `glance` are optional arrays the detail page reshapes around; `quote`/`quoteAuthor`/`quoteRole` are per-study and are **not** read from the homepage testimonial list; `featured` picks the listing spotlight, falling back to newest. Carries the full routed-collection machinery (slug-change redirect, SEO group, IndexNow, search sync) — adding a detail route without those breaks indexed URLs on rename.
- **Blog sidebar CTAs:** `blogs` carries two optional editor picks, `ctaResource` (relationship to published `resources`, the Learn step) and `ctaImage` (a catalog image slug, the Explore step). Both are overrides: unset, `apps/web/src/lib/blog-cta/` matches from the post's title, abstract, category and headings. A pick that is unpublished or not in the catalog is ignored, never linked. The POC step always points at `/book-a-demo` with `source` params. The admin labels them "Sidebar resource (Learn step)" and "Images portal entry (Explore step)" (not "image", which reads as a picture) and shows the automatic pick under each (`BlogCtaAutoPick`, via the CMS endpoint `GET /api/blog-cta-suggestion?id=`, which asks the web route of the same name using `WEB_REVALIDATE_URL` and `WEB_REVALIDATE_SECRET`); the scoring lives in apps/web only, so do not copy it into the CMS. The other layouts that were reviewed, and how to revive the Edge Dock (kept under the tag `design/blog-cta-edge-dock`), are in `docs/web/BLOG-CTA-VARIANTS.md`. Advisories use the same Ladder and bottom bar through `getAdvisoryCtas` in `lib/blog-cta/resolve.ts`, and carry the same two editor picks (`ctaResource`, `ctaImage`, migration `20261102_120000_advisories_cta_picks`). On advisories the image pick is a searchable picker (`CatalogImagePicker`, fed by `GET /api/catalog-images`) instead of a typed name; the automatic-pick hint under both fields works for either collection (`/api/blog-cta-suggestion?collection=advisories`). Unset, the advisory's `technology` label names the catalog image first (`matchImageHint`), then the text decides. Click events are `advisory_ladder_rail_<stage>`; the blog's `blog_ladder_*` names are unchanged.
- **Videos in articles:** the rich-text editor has a `videoEmbed` block (`apps/cms/src/payload/blocks/VideoEmbedBlock.ts`, inserted from the slash and Add menus) that stores only a relationship to a published `videos` doc plus an optional caption. Pages call `resolveLexicalVideos` (`apps/web/src/lib/lexical-videos.ts`) after `highlightLexical`, because the blog body renders inside a client component and cannot fetch; it writes `fields._video` on each block and removes a block whose video is gone, private or unpublished. The renderer draws it as `ArticleVideo` (poster first, YouTube only after a click). Wired on blog, guide, advisory, news, resource and knowledge hub pages; any other `RenderLexical` page renders the block as nothing until it adds the pass. A video edit does not purge articles: they refresh on their normal revalidate window.
- **Integrations (Phase J1):** `config` field encrypted at rest via `lib/integrations/secrets.ts`. Per-row `routing` group (`events[]`, `collections[]`, `formSlugs[]`, `minLeadScore`). Admin endpoints: `/api/integrations/:id/test`, `/health`, `/audit` (file: `payload/endpoints/integrations-actions.ts`). Dead-letter retry reuses `WebhookDeadLetter`. Router: `lib/integrations/router.ts`.

---

## Email

Every email the site sends is built in code and delivered through
`sendBrevoEmail` as `subject` + `htmlContent`. The registry at
`apps/cms/src/payload/lib/email/registry.ts` lists all of them with the form
that triggers each and the file that sends it.

- **One layout.** `lib/email/layout.ts` owns presentation; builders describe
  content as blocks. Table-based, inline styles, Arial, preheader, plated logo,
  postal address. Do not hand-write email HTML.
- **Never use a Brevo dashboard template for a form.** Brevo interpolates
  `{{ params.* }}` unescaped, so visitor input reaches inboxes as live markup,
  and a second design source means production sends two different-looking sets
  of email. `BREVO_TEMPLATE_ID`, `PARTNER_ADMIN_TEMPLATE_ID` and
  `PARTNER_USER_TEMPLATE_ID` are dead and can be unset.
- **Payload's own mail** (password reset) goes through the Brevo adapter at
  `lib/email/payload-adapter.ts`. Without it Payload logs mail to stdout and
  password resets silently never arrive.
- **Sender name is pinned in code, not inherited.** Mail that speaks for the
  site passes `SITE_SENDER_NAME` from `lib/email/brevo.ts`; only careers,
  partnerships and deal registration override it. `BREVO_SENDER_NAME` is
  rendered onto the droplet from a GitHub Actions Variable on every deploy, so
  editing `/opt/cleanstart/.env` does not survive a deploy, and it was set to
  the careers identity, which signed every demo and contact confirmation
  "CleanStart Careers".
- **`apps/cms/emails/` is generated.** Run `pnpm --filter @cleanstart/cms
  emails:render` after changing a template and commit the result;
  `emails:check` is the drift gate.

---

## Background jobs

Thirteen cron tasks in `apps/cms/src/payload/jobs/`. All gated by `PAYLOAD_AUTO_RUN=true` — set this in `.env` to enable; omitting it (e.g. in test runs) prevents spurious fires.

| Job | Schedule (UTC) | File |
|-----|---------------|------|
| Lead queue drain | every 5 min | `drain-lead-queue.ts` |
| Webhook retry | every 5 min | `retry-webhook.ts` |
| Deal-registration sync retry | every 10 min | `retry-deal-sync.ts` |
| Careers HR email retry | every 10 min | `retry-hr-email.ts` (re-sends HR notifications that failed in the last 24 hours; no-op unless `CAREERS_EMAILS_ENABLED` is `hr` or `true`, and without `CAREERS_HR_EMAIL` or R2) |
| Search-log purge (90-day) | daily 03:00 | `purge-search-log.ts` |
| Leads PII redaction (365-day) | daily 03:15 | `purge-leads-pii.ts` |
| Deal-registrations purge (365-day) | daily 03:30 | `purge-deal-registrations.ts` |
| Career-applications purge (365-day) | daily 03:45 | `purge-career-applications.ts` |
| Consent-log purge (24-month) | daily 04:00 | `purge-consent-log.ts` |
| Broken-links scan | daily 04:30 | `check-broken-links.ts` |
| Meilisearch reindex | daily 05:00 | `reindex-meili.ts` |
| Content-insights snapshot rebuild | daily 19:00 | `refresh-content-insights.ts` |
| Dashboard cache: GSC, GA4, Clarity | daily 18:30 (midnight IST) | `dashboard-refresh-daily.ts` |
| Dashboard cache: Cloudflare Web Analytics | every 15 min | `dashboard-refresh-frequent.ts` |
| Core Web Vitals (CrUX) refresh | weekly, Sunday 18:45 | `refresh-crux.ts` (no-op without `CRUX_API_KEY`) |
| YouTube video sync | hourly :07 | `sync-youtube-videos.ts` (RSS without `YOUTUBE_API_KEY`, Data API with it; new uploads become needs-review drafts) |

Update this table when adding/changing jobs. Every job needs a test file and the `PAYLOAD_AUTO_RUN` gate. Every scheduled job also reports its runs to Statusboard under its task slug (`withCheckIn` in `payload.config.ts`); a new job needs a "scheduled job" monitor there with that slug as its check-in name, or a dead job goes unnoticed.

---

## Live integrations

| Integration | Purpose | Key env vars |
|------------|---------|-------------|
| Cloudflare R2 | Media storage + lead fallback queue | `R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE` |
| HubSpot | Lead relay → Forms Submissions API (keyed by `forms.hubspotFormGuid`); Deal registration → CRM Deals API (`lib/deal-registrations/hubspot-deal.ts`), gated by `integrations` `hubspotCrm` row. Distinct paths. | `HUBSPOT_PORTAL_ID`, `HUBSPOT_PRIVATE_APP_TOKEN`, `HUBSPOT_DEAL_PIPELINE`, `HUBSPOT_DEAL_STAGE` |
| Microsoft Teams | Publish + lead notifications via Adaptive Cards | `WEBHOOK_TEAMS_URL`, `WEBHOOK_TEAMS_EVENTS` |
| Standard Webhooks | Generic HMAC-signed outbound webhook | `WEBHOOK_GENERIC_URL`, `WEBHOOK_GENERIC_EVENTS`, `WEBHOOK_GENERIC_SIGNING_SECRET` |
| Meilisearch | Full-text search + analytics | `MEILISEARCH_URL`, `MEILISEARCH_MASTER_KEY`, `MEILISEARCH_API_KEY` |
| Cloudflare Turnstile | Bot protection on `/api/leads/submit` + deal-reg | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` |
| Google Tag Manager | Loads every tracking tag on `apps/web` (GA4, Microsoft Clarity, Apollo.io, Leadfeeder). Tags live in the GTM UI; the loader, its host gate, Consent Mode defaults, the dataLayer contract (`lib/analytics/track.ts`) and the CSP stay in code. Inventory: `docs/web/TRACKING-TAGS.md`. | `NEXT_PUBLIC_GTM_ID` |
| Statusboard (error tracking) | Every app reports errors to the owner's Statusboard (`statusboard.fynix.digital`) through the Sentry SDK: browser, server, CMS API faults, refused form submissions and one check-in per scheduled job run. Errors only, no tracing. Details and the monitor list: `docs/operations/ERROR-TRACKING.md`. | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` |
| IndexNow | Bing/Yandex ping on publish (7 collections) | `INDEXNOW_KEY` |
| Careers site | `apps/careers` revalidation and host switch for job URLs. Details in the "Careers site" section. | `CAREERS_SITE_URL`, `CAREERS_REVALIDATE_URL`, `CAREERS_REVALIDATE_SECRET` |
| Brevo | Careers/partner transactional email (partner-form pair; `CAREERS_EMAILS_ENABLED`: `hr` emails HR about each job application, `true` also confirms to the applicant, anything else sends neither). Distinct from HubSpot — never receives careers/partner data. | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `CAREERS_EMAILS_ENABLED`, `CAREERS_HR_EMAIL`, `PARTNER_USER_TEMPLATE_ID`, `PARTNER_ADMIN_TEMPLATE_ID`, `PARTNERS_NOTIFY_EMAIL` |

See `apps/cms/.env.example` for full annotated list. Phase J2 planned: Zoho CRM, GA4, GSC. See `docs/integrations/INTEGRATIONS-RESEARCH-V2.md` for J1/J2/J3 milestones.

The `Integrations` collection (Phase J1) provides editor self-serve config for channels that don't require env-var changes (Teams channels, generic webhooks). The env-var channels above remain env-var-only until a J2 row migrates them.

---

## Test conventions

- **Unit:** Vitest, co-located as `*.test.ts` next to the file under test.
- **E2E:** Playwright, in `apps/cms/tests/e2e/`. Each spec tagged with the phase it covers (`@phase-d-preview`, `@phase-e-leads`, etc.) so CI can run a phase's gate suite.
- **Fixtures:** ETL fixtures (10 docs per collection) in `migrations/webflow-export/fixtures/`. Don't seed dev DB from prod data.
- **Schema-validation tests:** every collection has at least one test asserting `payload generate:types` output matches a snapshot of the public type surface.

---

## Deploy rules

- **`apps/cms`:** GitHub Actions (`.github/workflows/deploy-cms.yml`) on push to `main`. Docker image → droplet → `docker compose up -d --wait`. Caddy handles TLS. Single droplet at `cms.cleanstart.com`. Admin access is password-only at v1 — 2FA deferred (see `docs/BACKLOG.md` A9).
- **`apps/web`:** Vercel, deploys from `main`. Live at `www.cleanstart.com`. There is no staging domain — `staging.cleanstart.com` was deleted from DNS on 2026-07-29. Non-production QA happens on Vercel preview deploys (`*.vercel.app`), which `isNoindexHost` keeps noindex and untracked.
- **`apps/careers`:** its own Vercel project (root `apps/careers`), deploys from `main`. Live at `careers.cleanstart.com`. Same preview-deploy QA as `apps/web`.
- Postgres on the droplet, localhost-bound. Migrations via Payload's migration runner, never raw SQL.
- Cloudflare WAF in front of `cms.cleanstart.com`.
- The staging environment is retired (arch doc §`#staging`). Never point a non-production deploy at prod data.
- Backup-cron heartbeat is P1 alert (arch doc §`#logging-alerting`). If a backup script is changed, verify the heartbeat fires.

---

## Production rollout checklist

**Moved to `docs/operations/PRODUCTION-ROLLOUT.md`** — one-shot scripts for prod go-live (backfills, seeds, provisioning). Consult that file when running prod ops.

---

## When stuck

- **Schema:** arch doc §`#new-fields`.
- **Blocks:** arch doc §`#blocks`.
- **Editor workflow:** arch doc §`#authoring`, §`#publishing-checklist`, §`#preview-workflow`.
- **Ops/security:** arch doc §`#security-headers`, §`#rate-limiting`, §`#privacy-gdpr`.
- **Migration:** arch doc §`#migration`.
- **Integration:** `docs/integrations/INTEGRATIONS-RESEARCH.md`, `INTEGRATIONS-RESEARCH-V2.md`.
- **Background jobs:** arch doc §`#cron-jobs` + job file + test.
- **Which page to build:** `docs/web/WEB-PAGES.md`.
- **New page not showing up in ⌘K search / Schema Manager:** `apps/cms/src/payload/lib/page-registry-seed.ts` — see "New page?" under Component structure above.
- **Web production:** `docs/web/WEB-PRODUCTION.md`.
- **Prod one-shots:** `docs/operations/PRODUCTION-ROLLOUT.md`.
- **Past incidents & non-obvious bugs:** `docs/operations/INCIDENTS.md` — check it before deep-debugging a prod issue, and **append a new entry** whenever you fix a prod incident or a bug whose root cause was non-obvious (symptom → root cause → fix → reusable lesson).
- **Decision not documented?** Stop and ask.
