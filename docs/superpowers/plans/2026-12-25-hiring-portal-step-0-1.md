# Hiring portal (step 0 and step 1) implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repair resume deletion, then ship a standalone hiring portal (served by the CMS app, later at `hr.cleanstart.com`) whose first page lets HR screen applications by role and stage.

**Architecture:** Payload stays the backend. Applications gain four HR-owned fields that move only through one custom write route. The portal is a second route tree in `apps/cms` with its own root layout, tokens and components; it reads through trimmed custom routes and never through Payload's filename file route.

**Tech stack:** Next.js 16, Payload 3.84.1, Postgres 16, Zod, Vitest, Biome. New in `apps/cms`: `tailwindcss` 4.3.0, `@tailwindcss/postcss` 4.3.0, `@fontsource-variable/figtree` ^5.3.1, `@phosphor-icons/react` ^2.1.10. The portal's look changed on 2026-12-25 to its own design; where this plan names Studio's design system, the spec's Constraints section wins.

**Spec:** `docs/superpowers/specs/2026-12-25-hiring-portal-design.md`. Read it first; this plan does not repeat it.

## Global constraints

- Work only in the worktree `.claude/worktrees/hiring-portal` on `feat/hiring-portal`. Nothing under `apps/cms/src/studio/**`, `apps/cms/src/app/(studio)/**` or `docs/studio/**` is created or changed.
- Local database is `cleanstart_hr` (a copy of the local `cleanstart`). Dev server on port 3210. Never copy production rows.
- TypeScript strict, no `any`, explicit return types on exports. Zod at every route boundary. No `@payloadcms/ui` render components.
- Migrations are hand-written and `IF NOT EXISTS` guarded, registered in `apps/cms/src/migrations/index.ts`. `payload-types.ts` is generated, never edited.
- No em-dashes or en-dashes anywhere. Sentence case UI copy.
- A name, email, phone, filename or search text never appears in a URL.
- Tests first, seen failing. Run with `pnpm exec vitest run --poolOptions.forks.singleFork <files>` from `apps/cms`. Lint with `../../node_modules/.bin/biome lint <files>`. One `pnpm typecheck` per slice, one `pnpm build` at the very end.
- Stage by explicit path. One commit per task. No push, no deploy: both need the owner's go-ahead.
- Each slice ends with a fresh reviewer reading its diff, and each screen with a browser pass in both themes.

## Review focus

1. A resume already deleted (purged row): every route and the drawer must cope with `resume: null`.
2. A stage change racing a filter: bulk-by-filter must change only rows that match at write time, and report the real count.
3. A role outside admin, editor, hr holding a valid session: every screening route answers 403, and the portal shows the no-access screen.
4. Search text with `%`, `_` or leading spaces: it is treated as plain text, trimmed, and an empty string means no search.
5. A filename with quotes, non-ASCII characters or a path separator: the file route's `Content-Disposition` stays valid and the path cannot escape the upload folder.

## File map

| Path (under `apps/cms/src`) | Responsibility |
|---|---|
| `migrations/20261225_100000_career_applications_resume_nullable.ts` | Step 0 schema change |
| `migrations/20261225_110000_career_applications_screening.ts` | Stage enum, four columns, indexes, audit action value |
| `payload/lib/careers/stages.ts` | Stage values, labels, type |
| `payload/lib/careers/screening/access.ts` | `canScreen(user)` |
| `payload/lib/careers/screening/schema.ts` | Zod schemas for the routes |
| `payload/lib/careers/screening/where.ts` | Filter to Payload `Where` |
| `payload/lib/careers/screening/shape.ts` | Trimmed row, detail and file shapes |
| `payload/lib/careers/screening/roles.ts` | Active job ids and per-role counts |
| `payload/endpoints/careers-screening.ts` | query, update, roles, detail routes |
| `payload/endpoints/careers-screening-file.ts` | id-keyed file route |
| `payload/endpoints/export-applications-csv.ts` | Audited CSV |
| `hr/lib/host.ts` | HR host, base path, API allow-list |
| `hr/styles/`, `hr/theme/`, `hr/ui/` | Tokens, theme and base components (copies of the Studio branch's standalone files) |
| `hr/server/session.ts` | Signed-in user for portal pages |
| `hr/shell/` | App frame, sidebar, user menu, status screens |
| `hr/applications/` | The Applications page, drawer and their pure helpers |
| `app/(hr)/` | Root layout and the portal's routes |

---

## Slice 1: step 0, resume files can be deleted

### Task 1: reproduce, then fix the schema and both delete paths

**Files:** create the `resume_nullable` migration; modify `migrations/index.ts`, `payload/collections/CareerApplications.ts`, `payload/collections/Resumes.ts`, `payload/lib/retention/purge-career-applications.ts` (+ test), `payload/lib/careers/dsar.ts` (+ test), `payload/lib/careers/retry-hr-email.ts`, `payload-types.ts` (generated).

- [ ] Reproduce on `cleanstart_hr` with SQL: insert a resume row and an application pointing at it, `DELETE FROM resumes WHERE id = ...`, expect a NOT NULL violation. Record the error text.
- [ ] Failing tests:
  - purge: the row update (with `resume: null`, `coverLetterFile: null`, `location: null`, `howDidYouHear: null`) is called before any `resumes` delete; both files are deleted.
  - dsar: the application delete is called before the `resumes` deletes; the cover letter file is deleted too.
  - `Resumes.access.update` and `.delete` return false for an `hr` and an `editor` user, true for `admin`.
- [ ] Migration `up`: `ALTER TABLE "career_applications" ALTER COLUMN "resume_id" DROP NOT NULL;`. `down`: restore NOT NULL only when no row has a null.
- [ ] Collection: `resume` loses `required`; comments corrected. `Resumes`: `update` and `delete` become `isAdmin`.
- [ ] Purge and erasure reordered as tested. `retry-hr-email.ts` accepts an application without a resume.
- [ ] `pnpm generate:types`; run the migration on `cleanstart_hr`; repeat the SQL delete, expect success with `resume_id` now null.
- [ ] Tests pass, lint, typecheck, commit.

---

## Slice 2: data and routes

### Task 2: stage, notes and the migration

**Files:** create `payload/lib/careers/stages.ts` (+ test), the `screening` migration; modify `CareerApplications.ts`, `collections/audit-log.ts`, `collections/Jobs.ts`, `migrations/index.ts`, `lib/retention/purge-career-applications.ts` (+ test), `payload-types.ts`.

**Produces:**
- `APPLICATION_STAGES = ['new','shortlisted','interview','offer','hired','on_hold','rejected'] as const`, `type ApplicationStage`, `STAGE_LABELS: Record<ApplicationStage, string>` (New, Shortlisted, Interview, Offer, Hired, On hold, Rejected).
- Fields `stage` (required, default `new`, index), `hrNotes` (maxLength 5000), `stageChangedAt`, `stageChangedBy` (to `users`), all `admin.readOnly` with field `access.update: () => false`.
- Audit action `career_applications_exported`.

- [ ] Failing tests: stages list and labels; purge clears `hrNotes`.
- [ ] Migration: enum `enum_career_applications_stage`; columns `stage NOT NULL DEFAULT 'new'`, `hr_notes`, `stage_changed_at`, `stage_changed_by_id` (FK `users`, `ON DELETE SET NULL`); indexes on `stage` and `(job_id, stage, created_at DESC)`; `ALTER TYPE ... ADD VALUE IF NOT EXISTS 'career_applications_exported'` on the audit action enum. `down` drops what it added (the enum value stays).
- [ ] Clean-up: `emailDelivery` out of both default column lists; collection description corrected.
- [ ] Generate types, migrate `cleanstart_hr`, tests, lint, commit.

### Task 3: schemas, filter and shapes

**Files:** create `screening/access.ts`, `schema.ts`, `where.ts`, `shape.ts`, `roles.ts`, each with a test.

**Produces:**
- `canScreen(user: unknown): boolean` (admin, editor, hr).
- `ScreeningFilterSchema`: `{ jobId?: number; stage: ApplicationStage | 'all'; applied: 'today'|'7d'|'30d'|'any'; q?: string }` (`q` trimmed, max 100, empty becomes undefined), `.strict()`.
- `ScreeningQuerySchema = filter + { page: int >= 1 (default 1); sort: 'newest'|'oldest' (default newest) }`.
- `ScreeningUpdateSchema`: `{ target: { ids: number[] (1..200) } | { filter: ScreeningFilter with stage not 'all' }, change: { stage?: ApplicationStage; hrNotes?: string (max 5000) } }`, strict at every level, at least one change key, `hrNotes` only with exactly one id.
- `buildScreeningWhere(filter, opts: { activeJobIds: number[]; now: Date }): Where`. No `jobId` means `job in activeJobIds`. `q` becomes an `or` of `like` on firstName, lastName, email, phone with `%` and `_` escaped.
- `SCREENING_PAGE_SIZE = 50`, `BULK_FILTER_CAP = 5000`.
- `toScreeningRow(doc): ScreeningRow`, `toScreeningDetail(doc, others): ScreeningDetail`, `toScreeningFile(resumeDoc): ScreeningFile | null` where `ScreeningFile = { id: number; filename: string; mimeType: string; filesize: number }`. No shape carries `ip`, `userAgent`, `honeypot`, consent or attribution.
- `loadActiveJobIds(payload): Promise<number[]>` (hiringStatus not `closed`, including unset) and `loadRoleCounts(payload): Promise<RoleCount[]>` with `RoleCount = { id: number; title: string; status: 'open'|'paused'|'closed'; newCount: number }`.

- [ ] Failing tests for each bullet, including the Review focus cases 1 and 4.
- [ ] Implement, pass, lint, commit.

### Task 4: the routes

**Files:** create `endpoints/careers-screening.ts`, `careers-screening-file.ts`, `export-applications-csv.ts`, each with a test; modify `CareerApplications.ts` (register), `lib/careers/resume-store.ts` (local fallback).

**Produces (all under `/api/career-applications`):**
- `POST /screening/query` returns `{ ok: true, rows: ScreeningRow[], total: number, page: number, pageSize: 50, stageCounts: Record<ApplicationStage, number> }`.
- `POST /screening/update` returns `{ ok: true, updated: number, previous?: { id: number; stage: ApplicationStage }[] }`.
- `GET /screening/roles` returns `{ ok: true, roles: RoleCount[], activeNew: number }`.
- `GET /screening/detail/:id` returns `{ ok: true, application: ScreeningDetail }` or 404.
- `GET /screening/file/:id` streams the file; `?download=1` forces attachment.
- `GET /export-csv?job=&stage=&applied=` returns CSV and writes the audit row.
- Errors: `{ ok: false, error: 'forbidden' | 'invalid' | 'not_found', issues? }` with 403, 400, 404.

- [ ] Failing tests: 403 for a `seo` user and for no user on every route; unknown key rejected; `hrNotes` with two ids rejected; filter with stage `all` rejected; bulk-by-filter writes with the same `where` it counted and stops at the cap; stamps set; no applicant field in the update data; file route sends `inline` for PDF, `attachment` for DOCX, a sanitised `Content-Disposition` (Review focus 5) and 404 for a missing object; CSV writes the audit row.
- [ ] Implement, pass, lint, typecheck, commit.
- [ ] Reviewer reads the slice 1 and 2 diffs. Fix or record every finding.

---

## Slice 3: the portal frame

### Task 5: styling stack, tokens and base components

**Files:** modify `apps/cms/package.json`, lockfile; create `apps/cms/postcss.config.mjs`, `hr/styles/{tokens.css,primitives.css,hr.css}`, `hr/theme/*`, `hr/ui/*`.

- [ ] Add the four packages. Copy from `feat/studio-build` with `git show`: `styles/tokens.css`, `styles/primitives.css`, `styles/studio.css` (as `hr.css`), `theme/*`, and the `ui` components the portal uses (Button, IconButton, Badge, Checkbox, TextInput, Textarea, Select, Tabs, Skeleton, EmptyState, Kbd, Avatar, PageHeader). Fix imports to `@/hr/...`; drop anything that reaches into Studio server code.
- [ ] Verify the Payload admin's CSS is unchanged by the new PostCSS config: build output of an admin page looks the same in the browser.
- [ ] Copied tests that still apply run and pass. Lint, typecheck, commit.

### Task 6: host, session, frame and sign-in

**Files:** create `hr/lib/host.ts` (+ test), `hr/server/session.ts`, `hr/shell/{AppShell,Sidebar,UserMenu,StatusScreen}.tsx`, `app/(hr)/layout.tsx`, `app/(hr)/hr/sign-in/page.tsx`, `app/(hr)/hr/(app)/layout.tsx`, `app/(hr)/hr/(app)/page.tsx`, `app/(hr)/hr/(app)/applications/page.tsx`, `app/(hr)/hr/(app)/[...rest]/page.tsx`, `app/(hr)/hr/(app)/error.tsx`; modify `next.config.ts`, `src/proxy.ts` (+ test), `payload.config.ts`, `.env.example`, `.github/workflows/deploy-cms.yml`.

**Produces:**
- `hrHost(): string | null` from `HR_PORTAL_HOST`; `isHrHost(host: string | null): boolean`; `hrBase(host): '' | '/hr'`; `isAllowedHrApiPath(pathname: string): boolean` for `/api/users/{login,logout,me,refresh-token,forgot-password}`, `/api/career-applications/screening/*`, `/api/career-applications/export-csv`.
- `getHrSession(): Promise<{ user: User; allowed: boolean } | null>`.
- Rewrite on the HR host: every path not starting with `api`, `_next`, `admin` or `hr` maps to `/hr/<path>`. `/admin` on the HR host redirects to the CMS host. With the env var set, `/hr/*` on the CMS host redirects to the HR host.

- [ ] Failing tests: host helpers; allow-list (allowed path passes, `/api/users` list and `/api/leads` answer 404 on the HR host, CMS host untouched); proxy behaviour with and without the env var.
- [ ] Implement. Signed-out goes to sign-in with a `next` path (same-origin paths only); wrong role sees the no-access screen; under 1024px the wider-window notice.
- [ ] Browser pass at 1280 by 720, 1100 and 900 wide, both themes, keyboard only, no console errors. Screenshots to the owner.
- [ ] Lint, typecheck, commit. Reviewer reads the slice 3 diff.

---

## Slice 4: Applications

### Task 7: pure helpers

**Files:** create `hr/applications/{url-state.ts,format.ts,selection.ts}` with tests.

**Produces:** `parseUrlState(params): UrlState` and `toSearch(state): string` for `role`, `stage`, `applied`, `order`, `pg`, `open` (unknown values fall back to defaults); `relativeTime(iso, now)`, `exactTime(iso)`, `fileSize(bytes)`, `fileKind(mime): 'PDF'|'DOC'|'DOCX'|'File'`; a selection reducer (toggle, page, all in view, clear).

- [ ] Failing tests, implement, pass, commit.

### Task 8: list, toolbar and bulk actions

**Files:** create `hr/applications/{ApplicationsScreen.tsx,useScreening.ts,Toolbar.tsx,StageTabs.tsx,RolePicker.tsx,ApplicationsTable.tsx,SelectionBar.tsx,api.ts}`; modify the applications page.

- [ ] Build per the spec's "The Applications page": every state, URL state, Undo toast, confirm for all-in-view.
- [ ] Seed script `apps/cms/scripts/seed-hr-demo.ts`: about 120 made-up applications across three roles, including a repeat applicant, a `.docx`, a purged row and a paused role.
- [ ] Browser pass as in Task 6 plus the hard content list. Screenshots to the owner.

### Task 9: candidate drawer

**Files:** create `hr/applications/{CandidateDrawer.tsx,ResumeViewer.tsx,NotesField.tsx,useShortcuts.ts}` (+ test for `useShortcuts` key mapping).

- [ ] Prove the inline PDF first: an iframe of `/api/career-applications/screening/file/:id` under the CMS headers. If it cannot render without weakening them, ship "Open in new tab" and Download only.
- [ ] Build per the spec's "The candidate drawer".
- [ ] Browser pass, screenshots, lint, typecheck, commit. Reviewer reads the slice 4 diff.

### Task 10: finish

- [ ] Docs: `CLAUDE.md`, `AGENTS.md`, `docs/features/careers-applications.md`, `docs/operations/CMS-DEPLOYMENT.md`.
- [ ] `pnpm --filter @cleanstart/cms lint`, `typecheck`, the careers and hr test files, one `build`.
- [ ] Whole-branch review. Report to the owner with what was and was not verified, and ask before any push.

Cutover to `hr.cleanstart.com` (DNS, Caddy, Cloudflare, `HR_PORTAL_HOST`) is not in this plan's build tasks. It is asked for separately once the portal is live at `/hr` on the CMS host.
