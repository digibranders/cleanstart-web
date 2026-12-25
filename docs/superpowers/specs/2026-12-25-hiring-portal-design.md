# Hiring portal: design

Date: 2026-12-25 · Owner: Gaurav Jadhav · Status: awaiting approval

This document frames the whole hiring portal and specifies step 0 (a repair)
and step 1 (the portal and Applications screening) in enough detail to plan
from. Steps 2 to 4 are outlined only; each gets its own design before it is
built.

## Why

On 2026-12-25 the owner turned off both careers emails (`CAREERS_EMAILS_ENABLED`,
commit `91ce87e5`). Until then the HR notification email was the working inbox
and the CMS pages were a raw store behind it. The CMS is now HR's only view of
applications, and it cannot do the job:

- The Applications list shows job, name and email. No resume, phone, location
  or LinkedIn link.
- Applications are append-only, so nothing can be marked as read, shortlisted
  or rejected. There are 9,059 rows and no way to tell which were reviewed.
- There is no role filter. One role received 764 applications in 14 days.
- 97 candidates applied to the same role more than once in 14 days and each
  repeat looks like a new person.
- The Resumes page is a bare file list with no applicant or role, and HR can
  replace a file there.
- The backlog is large: on 2026-12-25, 8,003 applications sit on roles that
  are not closed (3,995 on one role; 956 arrived in the last 7 days) and 1,152
  on closed roles.

The owner's decisions, in order:

1. HR tracks candidates in our own system, not elsewhere.
2. The goal is a whole hiring portal for the HR team, not only a better list.
3. The portal covers hiring only (no employee records, leave, attendance or
   payroll).
4. The portal is its own web app with a custom UI at its own address
   (`hr.cleanstart.com`), served by the CMS application. It is not a set of
   pages inside the CMS admin and not a separately deployed app.

## The whole portal

| Step | What ships | Status |
|---|---|---|
| 0 | Resume files can actually be deleted (retention and erasure). Ships first, on its own. | Specified here |
| 1 | The portal itself (address, sign-in, frame, menu) and Applications screening: role and stage filters, candidate drawer with resume, stages, notes, repeat flag, bulk actions, CSV | Specified here |
| 2 | Home (what needs attention today), Roles with stage counts, Reports | Outline only |
| 3 | A login per person, hiring managers who see only their roles, Interviews with feedback | Outline only |
| 4 | Talent pool, search inside resumes, repeat applicants merged into one person | Outline only |

Each step must be usable on its own. Step 1 must not block the later steps and
must not build them early.

## Goals for step 1

1. HR can work one role at a time and see only what still needs a decision.
2. HR can read a candidate, open the resume and decide, without leaving the
   list and without downloading a file first where the browser can show it.
3. Every decision is recorded on the application and survives a reload.
4. HR can act on many applications at once and take a filtered list out as CSV.
5. Nothing HR does can alter or lose what the applicant submitted.

## Not in step 1

- Emails to candidates. The owner decided HR writes to shortlisted candidates
  itself. A "Write email" link opens HR's own mail client.
- A login per HR person. There is one shared `hr` account today, so "changed
  by" will read "HR Team" until step 3.
- Interviews, feedback forms, ratings, reports, talent pool, resume text search.
- Merging repeat applicants. Step 1 flags them and links the other applications.
- A phone or tablet layout. This is a desk tool and follows the design
  system's breakpoints: full layout from 1280px, sidebar collapsed from 1024
  to 1279px, and below 1024px a plain "The hiring portal needs a wider window"
  notice.
- A Home page (step 2). Until then the portal opens on Applications.
- Writing and publishing job postings. The posting editor (rich text, preview,
  publishing checklist, SEO) stays in the CMS. The portal links to it.
- A redesign of the CMS admin's own Applications list or its export. They keep
  working for admins; only a stale column and description are corrected (see
  "Clean-up that rides along").

## Must never happen

- An HR action changes or deletes any field the applicant submitted.
- A name, email, phone number or search text typed by HR appears in a URL,
  because the Caddy access log records every request path and query.
  That includes file names: Payload's own route is
  `/api/resumes/file/<filename>`, and the filename is the one the applicant
  uploaded, which often holds their name. The screening page does not use it
  (see "Resume files").
- A resume or cover letter file becomes reachable without a signed-in user who
  is allowed to read it.
- An unknown value shown as zero or blank. Missing values get words.

## Constraints

- **Look:** `docs/studio/01-DESIGN-SYSTEM.md` (direction B, approved by the
  owner on 2026-10-19) is the design system: its tokens, type scale, control
  heights, radii, elevation, app frame, icon rule and copy rules. Dark and
  light themes, following the system setting, with a switch in the user menu.
  The Studio behaviour docs do not govern the portal; only the design system
  is borrowed.
- **Portal code:** everything lives in the portal's own folders
  (`apps/cms/src/hr` and a route group in `apps/cms/src/app`), with its own
  token file and component set that follow the design system.
- **Studio's unfinished code:** `feat/studio-build` (last commit 2026-10-26,
  207 commits behind `main`) already has those tokens, 33 base components
  that import almost nothing outside their folder, a shell, and a second root
  layout for this same app (`app/(studio)/layout.tsx`: Geist through
  `next/font`, a theme bootstrap script, `noindex`). Use it as the reference.
  Where a component stands alone, the portal may start from a copy of it in
  its own folder.
  - No file under `apps/cms/src/studio/**`, `apps/cms/src/app/(studio)/**` or
    `docs/studio/**` is created or changed. Studio lands through its own
    process (`docs/studio/HANDOFF.md`: phase by phase, owner sign-off, merge
    to `development`), and this work must not pre-empt it.
  - When Studio does land, the portal's copies are replaced by imports. That
    is a known later clean-up, not a reason to wait.
  - **Check first:** which styling set-up those components rely on (they use
    utility classes such as `bg-canvas`), and whether the portal adopts it or
    writes plain CSS against the same tokens.
  - New packages, both already decided for Studio: `geist` and
    `@phosphor-icons/react`.
- No `@payloadcms/ui` render components. `@cleanstart/ui` primitives are
  allowed where the design system does not replace them.
- Migrations are hand-written, `IF NOT EXISTS` guarded, in the style of
  `apps/cms/src/migrations/`. Do not trust `payload migrate:create`.
- The installed Payload is 3.84.1 (`CLAUDE.md` still says 3.81.0). Check
  behaviour against the installed version.
- `apps/cms/src/payload-types.ts` is generated: run
  `pnpm --filter @cleanstart/cms generate:types` and commit the result.
- Zod at every endpoint boundary. Typed errors (`AppError` subclasses).
- Local testing uses made-up applications. Never copy production rows.
- The CMS sends `object-src 'none'` and `frame-src 'self'`
  (`apps/cms/next.config.ts`), and Cloudflare sits in front of production.
- A CMS deploy restarts the container and answers 502 for a few seconds. One
  applicant hit that on 2026-12-25. Deploy at a quiet hour.
- Studio (`docs/studio/`) is not live and lists `career-applications` as
  read-only. The generic update path stays closed (see "Write path"), so that
  statement stays true.

## Approaches considered

**Where the portal lives**

1. **Pages inside today's CMS admin.** Least work, because sign-in, menu and
   frame already exist. Rejected by the owner: it looks like the CMS and is
   not a product of its own.
2. **Its own portal at `hr.cleanstart.com`, served by the CMS application
   (chosen).** A separate route tree with its own layout, sign-in page and
   menu, in the same Next.js app as Payload. HR's existing account works
   directly, data and resume files are read on the same origin, and nothing
   new is deployed. Cost: a portal update ships with the CMS and restarts it.
3. **A fully separate app with its own deployment.** Looks the same to HR.
   Rejected: it needs a sign-in bridge to the CMS and a relay for every
   request and resume file, which add work and failure points HR cannot see.
4. **Buy a hiring tool.** Rejected by the owner in favour of building.

**How HR's decisions are written**

1. **A dedicated endpoint, with the collection's `update` access left closed
   (chosen).** One write path that accepts only `stage` and `hrNotes`. The
   stock edit page and the REST `PATCH` stay read-only, so no applicant field
   can be changed by any route.
2. **Open `update` to HR and close each applicant field with field-level
   access.** Fewer new files, but about 30 fields (including the attribution
   group) each need their own guard, and one missed guard makes applicant data
   editable.
3. **A separate "reviews" collection.** Keeps applications literally
   append-only, but filtering and sorting 9,000 rows by stage then needs a join
   on every list request.

## Step 0: resume files can be deleted

Found by the design review. The schema is confirmed against the production
database (2026-12-25), and the failure was reproduced on a local database the
same day: Postgres refuses the delete with a not-null error. It is a fault in
what exists today, not part of the portal, and it ships first as its own
small change.

- `career_applications.resume_id` is `NOT NULL` with `ON DELETE SET NULL`.
  Deleting a resume that an application points to therefore fails.
- The retention purge and erasure by email both try exactly that, and both
  log the failure as a warning and carry on.
  - **Purge:** the personal fields are cleared but the resume file stays.
  - **Erasure:** the application is deleted and the resume file is left
    behind with nothing pointing to it.
- No harm yet: production has 0 resume files without an application, and the
  oldest application is from 2026-06-24, so the purge first matters on
  2027-06-24. The existing tests mock Payload, which is why they pass.

The fix:

- Migration: drop `NOT NULL` on `resume_id`. The field loses `required` in the
  collection; the apply endpoint already refuses a submission without a
  resume, so nothing changes for applicants.
- With the constraint gone, deleting a file works while the application still
  points to it: Postgres clears the link. So both paths delete the files
  first, and what they do when a file delete fails is what changes:
  - **Purge:** deletes the resume and the cover letter file, then clears the
    personal fields (now including `location` and `howDidYouHear`). If a file
    could not be deleted, the row is left exactly as it is, so the next
    nightly run tries again and an erasure by email can still find it. The
    job raises a Sentry alert, because the run itself still succeeds.
  - **Erasure:** deletes the resume and the cover letter file (it skips the
    cover letter file today), then the application. If a file could not be
    deleted, the application is kept and reported as not deleted, so the
    erasure can be run again. The admin's erasure dialog says so.
  - Before this, both paths logged a warning and marked the work done. That
    is how the fault stayed hidden, and it would have left files that nothing
    points to.
- Storage failures now count. Payload's storage plugin deletes the stored
  object only after the row is gone, and it swallows a failure. A
  `beforeDelete` hook on `resumes` deletes the object first and lets the
  error stop the delete, so the row keeps pointing at a file that is still
  there.
- Erasure finds an application whatever the letter case of the stored email.
  Emails are stored as typed and the old lookup was case-sensitive, so
  `Ada@Example.com` was missed.
- **Found, not changed:** `career_applications.job_id` has the same
  `NOT NULL` with `ON DELETE SET NULL` pair, so a job posting that has
  applications cannot be deleted. That protects the applications, so it is
  left alone and reported to the owner.
- `resumes` update and delete become admin only, in this step. Today the
  `NOT NULL` is the only thing that stops an HR or editor account from
  deleting a resume an application needs; once it is gone, that delete would
  succeed and empty the application.
- Correct the comments in `CareerApplications.ts` and `dsar.ts` that say
  deletion works.
- Code that reads `resume` must accept an application without one.
- Tests assert the order of the calls and the failure handling. One local
  run of the real purge and the real erasure against made-up applications
  proved both files are deleted, and the same run failed with the old
  constraint put back.

## Step 1 design

### Who, what, first view

- **Who and when:** one or two HR people at a desk, working through hundreds of
  new applications for one role, many times a day.
- **The question:** who has applied to this role that I have not decided on,
  and is this one worth a call?
- **First view:** new applications for active roles, newest first, with the count
  still waiting per role. No click needed to see the work.
- **Hard content:** 764 applications for one role; a candidate who applied four
  times; a `.docx` resume the browser cannot show; a row whose personal data
  was removed after 365 days; a role that is closed; a search with no match.
- **The one idea:** the list is a queue. Deciding on a candidate removes them
  from "New" and moves focus to the next one, so the work visibly shrinks.

### Data

Four fields added to `career-applications`. Nothing existing changes shape.

| Field | Type | Notes |
|---|---|---|
| `stage` | select, required, default `new`, indexed | `new`, `shortlisted`, `interview`, `offer`, `hired`, `on_hold`, `rejected`. All seven go in now so later steps need no second enum change. |
| `hrNotes` | textarea, max 5,000 characters | One shared note per application. |
| `stageChangedAt` | date | Set by the endpoint. |
| `stageChangedBy` | relationship to `users` | Set by the endpoint. |

- `shortcut: one notes box and one "last changed" stamp, no history.` Step 2
  reports (time in each stage) and step 3 (several people) need a stage history
  table and a notes log. Upgrade then.
- All four fields are read-only in the stock edit page (`admin.readOnly`) and
  have field-level `update: () => false`, so they move only through the
  endpoint.
- **Migration:** adds the enum type, the four columns (`stage` is
  `NOT NULL DEFAULT 'new'`), a foreign key to `users` with `ON DELETE SET NULL`,
  an index on `stage`, and an index on `(job_id, stage, created_at DESC)`.
  With a `down`.
- **Existing rows:** all 9,059 start as `new`. Nothing records which ones HR
  already handled by email, so the design does not guess. The default view
  shows active roles only, which keeps the 68 closed roles' backlog out of the
  way.
- **Active role:** any job whose `hiringStatus` is not `closed`, so open,
  paused and unset all count. Applications to a paused role must not drop out
  of the default queue.

### Access

| Thing | Today | After |
|---|---|---|
| `career-applications` read | admin, editor, hr | unchanged |
| `career-applications` create, update | nobody | unchanged |
| `career-applications` delete | admin | unchanged |
| Stage and notes | not possible | admin, editor, hr, through the endpoint only |
| `resumes` read (and the file route) | admin, editor, hr | unchanged |
| `resumes` update, delete | admin, editor, hr | admin only (done in step 0) |
| `resumes` in the menu | everyone who can read | admin only (`admin.hidden` by role) |

The retention purge and the erasure-by-email path use `overrideAccess`, so
tightening `resumes` does not affect them.

### Write path

`POST /api/career-applications/screening/update`

- Body (Zod): a target and a change. The target is either `ids` (1 to 200
  integers) or `filter` (the same `jobId`, `stage`, `applied` and `q` the query
  endpoint takes, where `stage` must be one stage, not `all`). The change is
  at least one of `stage` (the enum) or `hrNotes` (string, max 5,000; allowed
  only with exactly one id). Unknown keys are rejected, so a body carrying
  `email` fails validation instead of being ignored.
- A `filter` target is how HR clears a backlog: "all 3,995 New for this role
  to On hold". It is capped at 5,000 rows per call and returns the count.
- Refuses anyone who is not admin, editor or hr (403).
- Writes with `overrideAccess: true`, data limited to the validated keys, and
  sets `stageChangedAt` and `stageChangedBy` when `stage` is present.
- For an `ids` target it returns the ids updated and their previous stages,
  which is what Undo sends back.

### Read path

`POST /api/career-applications/screening/query`

POST, so search text never reaches a URL or the access log.

- Body (Zod): `jobId` (optional; absent means all active roles), `stage` (the
  enum or `all`), `applied` (`today`, `7d`, `30d` or `any`), `q` (optional,
  max 100 characters), `page`, `sort` (`newest` or `oldest`).
- Search matches first name, last name, email and phone, ignoring case.
- Returns, for a page of 50: id, name, email, phone, location, role title and
  location snapshots, job id, applied time, LinkedIn URL, how they heard,
  stage, whether notes exist, whether personal data was removed, resume and
  cover letter file (id, filename, type, size, url), and `otherApplications`
  (count of other applications with the same email, any role). Plus the total
  and the count per stage for the current role and search.
- Never returns `ip`, `userAgent`, `honeypot`, consent text or attribution.
- `otherApplications` comes from one extra query over the emails on the page.

`GET /api/career-applications/screening/roles`

- Returns each job with its title, hiring status and count of `new`
  applications. Feeds the role picker, which groups them Open, Paused, Closed.

`GET /api/career-applications/screening/detail/:id`

- Returns one application in the same trimmed shape, plus cover letter text,
  notes, who changed the stage and when, and the other applications by the
  same email (id, role, applied time, stage).

`GET /api/career-applications/screening/file/:resumeId`

- Serves a resume or cover letter file by its id, so no filename reaches a
  URL. Reads the stored object (`lib/careers/resume-store.ts`); on a local
  machine without R2 it reads Payload's local upload folder.
- Sends the stored type, `X-Content-Type-Options: nosniff`,
  `Cache-Control: private, no-store`, and `Content-Disposition` with the
  filename: `inline` for a PDF, `attachment` for anything else or when
  `?download=1` is set.

`GET /api/career-applications/export-csv?job=<id>&stage=<stage>&applied=<range>`

- Follows `endpoints/export-partners-csv.ts` (paged reads, hard row cap, the
  same response headers), including its audit-log row: who exported, which
  filter, how many rows. That needs a new `career_applications_exported` value
  on the audit log's `action` enum, added in the step 1 migration.
- Only ids and enum values in the query.
- The CMS admin's generic export of applications (admin and editor only) is
  left as it is.
- Columns: applied at, role, first name, last name, email, phone, based in,
  LinkedIn, heard from, stage, notes.
- Exports the role and stage filter. It does not apply the search text, and
  the page says so next to the button.

All six refuse anyone who is not admin, editor or hr.

### Address, routing and sign-in

- **Address:** `hr.cleanstart.com`. Three production changes, each needing
  the owner's go-ahead when the time comes:
  - a DNS record in Cloudflare;
  - a site block in `/etc/caddy/Caddyfile` on the droplet, which today holds
    one site (`cms.cleanstart.com`, proxied to `localhost:3000`);
  - confirmation that Cloudflare's firewall and rate rules for the CMS host
    also cover the new host.
- **Routes:** a new route group in `apps/cms/src/app` with its own root
  layout, under the path `/hr`. On the HR host, `/applications` serves
  `/hr/applications`. `src/proxy.ts` runs only on `/api/*` today, so the page
  mapping is either a host-conditional rewrite in `next.config.ts` or a wider
  matcher; the builder picks one and tests that other hosts are unchanged.
- **API on the HR host:** only what the portal needs is served there: sign-in,
  sign-out, current user, session refresh, forgot password, the
  `career-applications/screening/*` routes and the CSV export. Every other
  `/api/*` path answers 404 on the HR host. Without this the whole CMS API
  would be reachable on a second hostname.
- **`/admin` on the HR host** redirects to the CMS host, so there is one admin
  origin.
- **`HR_PORTAL_HOST`:** the env var that names the HR host. It goes through
  `.github/workflows/deploy-cms.yml` and `apps/cms/.env.example`, the same way
  `CAREERS_EMAILS_ENABLED` did. Unset (local development, and production
  before cutover): no host mapping, and the portal is at `/hr` on the CMS
  host. Set: `/hr` on the CMS host redirects to the HR host.
- **Origins:** add the HR origin to `adminAllowedOrigins()` in
  `payload.config.ts` (it feeds Payload's `cors` and `csrf`).
- **Sign-in:** the portal's own page posts to Payload's `/api/users/login` on
  the same origin. The session cookie is per host, so signing in to the CMS
  does not sign in to the portal, and the reverse.
- **Who gets in:** admin, editor and hr. Any other signed-in account sees
  "This account has no access to the hiring portal" and a sign-out button.
  A signed-out visitor to any portal page goes to sign-in and returns to the
  page they asked for.
- **Forgot password:** uses Payload's existing reset email. Its link opens on
  the CMS host; after the reset the user signs in at the portal. The email
  goes through Brevo, whose free allowance ran out on 2026-12-25, so a reset
  can be delayed on a busy day.
- **Not indexed:** `noindex` on every portal page and response.
- **Reads on the server:** pages load data with Payload's Local API as the
  signed-in user, always with `overrideAccess: false`.

### The frame

The design system's app frame, section 4.6: a sidebar on the window and one
floating sheet that holds the page.

```
window
+--------------------+---------------------------------------------------------+
| CleanStart Hiring  |  sheet                                                  |
|                    |  Applications                              8,003 new    |
| Applications 8,003 |  role, stage, applied, search, export                   |
|                    |  the list (the only thing that scrolls)                 |
|                    |                                                         |
| Job postings (CMS) |                                                         |
|                    |                                                         |
| HR Team            |                                                         |
+--------------------+---------------------------------------------------------+
```

- **Menu in step 1:** Applications, and "Job postings", which opens the Jobs
  list in the CMS in a new tab. Home, Roles, Interviews, Talent pool and
  Reports appear when they are built. No menu item leads to an empty page.
- **User menu:** name and role, theme (System, Light, Dark), Sign out.
- **Status screens:** not found, something went wrong (with Try again), no
  access, and the wider-window notice.

### The Applications page

At `/applications`. Payload's list pipeline is not involved, so the page owns
its URL parameters.

Names and the smaller counts are made up for the sketch. 8,003 is the real
count on 2026-12-25.

```
Applications
[All active roles (8,003 new) v]   New 8,003 · Shortlisted 8 · Interview 0 · Offer 0 · Hired 0 · On hold 3 · Rejected 41 · All
[Search name, email or phone]   [Applied: Any time v]                                    Newest first v   Export CSV
------------------------------------------------------------------------------------------------------------------
[ ] Name              Role                    Based in     Applied       Resume    LinkedIn   Stage
[ ] Asha Verma    DevOps Engineer (CX)    Pune         12 min ago    PDF       Open       New
[ ] Imran Qureshi    DevOps Engineer (CX)    Bengaluru    15 min ago    PDF       Open       New      Applied 2 times
[ ] Meera Pillai        DevOps Engineer (CX)    Not given    18 min ago    DOCX      Not given  New
                                                                                       1 to 50 of 8,003   Previous  Next
```

- **Role picker:** searchable. "All active roles" first, then Open roles with
  their New count, then Paused, then Closed, each under its own heading.
- **Stage filter:** a row of buttons with counts. Opens on New.
- **Applied filter:** Today, Last 7 days, Last 30 days, Any time. Opens on Any
  time, so the count shown is the whole truth.
- **Columns:** the Role column hides when one role is picked. Applied shows
  relative time, with the exact date and time on hover and focus. Missing
  values read "Not given".
- **In the URL:** role, stage, applied range, sort, page and the open
  application id (`role`, `stage`, `applied`, `order`, `pg`, `open`), so
  reload and Back work. Search text is deliberately not in the URL.
- **Selecting:** the checkbox selects, the row opens. With a selection, an
  action bar takes the place of the filter row: "12 selected · Shortlist ·
  Hold · Reject · Clear".
- **Select everything in the view:** ticking the header box selects the page
  and offers "Select all 3,995 in this view". Acting on that asks first,
  naming the count and the move ("Move 3,995 applications for Full Stack
  Developer from New to On hold?"), because there is no one-click Undo at that
  size. It needs one stage selected, and it can be reversed the same way.
- **Feedback:** a stage change updates the row at once, then shows a message
  with Undo for 10 seconds. No "Are you sure?", because every change can be
  undone. In a filtered view the row leaves the list, the counts update and
  focus moves to the next row.
- **States:** loading shows the real header with placeholder rows; a refresh
  keeps the old rows; nothing matching says what was searched and offers "Show
  all stages"; an error says what failed with Try again and keeps filters.

### The candidate drawer

Opening a row slides a drawer in from the right, inside the sheet (the design
system's `Drawer`). The list stays, keeps its scroll and marks the open row.

Sample data, made up for the sketch.

```
Asha Verma                                             [Previous] [Next] [Close]
DevOps Engineer (Customer Experience) · Remote, Pune
Applied 25 Dec 2026, 1:04 PM (12 min ago)

[Shortlist]  [Hold]  [Reject]        Stage: New   More stages v

Email      asha@example.com            Copy   Write email
Phone      +91 98xxx xxxxx              Copy   Call
Based in   Pune
LinkedIn   linkedin.com/in/...          Open
Heard via  LinkedIn

Also applied: Senior DevOps Engineer, 20 Dec 2026 (Rejected)

Notes
[                                                   ]   Saved

Cover letter
(text, or "Not given")           Cover letter file: letter.pdf (88 KB)  Open  Download

Resume: Asha_Verma_DevOps.pdf (278 KB)                           Open in new tab  Download
+--------------------------------------------------------------------+
|  resume shown here when it is a PDF                                |
+--------------------------------------------------------------------+
```

- **Resume files:** Open, Download and the inline viewer all use the id-keyed
  file route above, never Payload's filename route.
- **Resume:** a PDF is shown inside the drawer. A DOC or DOCX cannot be shown by
  a browser, so the drawer shows the file name, type and size with Download.
- **Check first:** showing a PDF inline must be proven against the CMS's
  security headers and through Cloudflare before the drawer depends on it. If it
  cannot be made to work without weakening those headers, the drawer shows
  "Open in new tab" and Download only. Do not weaken the headers.
- **Notes:** save when the box loses focus or the drawer moves to another
  candidate, with a small "Saved". A failed save keeps the text and says so.
- **Removed data:** an application older than the retention window shows
  "Personal details and resume were removed after 365 days" in place of the
  contact block and the viewer.
- **Keyboard:** Up and Down (or K and J) move between candidates, S shortlists,
  H holds, R rejects, Escape closes and returns focus to the row. Single-letter
  shortcuts do nothing while a field has focus. Each button's tooltip shows its
  shortcut.

### Clean-up that rides along

- Remove `emailDelivery` from the default columns of the collection and of the
  `applications` join on `jobs`. It now always reads "Not sent".
- Fix the collection description that still says resumes are emailed to HR
  (`CareerApplications.ts`).
- Remove the Resumes quick link from the CMS's scoped dashboard for the `hr`
  role. HR still signs in to the CMS to write job postings.

### Privacy

- The retention purge (`lib/retention/purge-career-applications.ts`) must also
  clear `hrNotes`. The rest of the purge and erasure repair is step 0.
- HR notes are personal data about the candidate. Erasure by email deletes the
  whole application, notes included.
- **Open item, not changed here:** the access-request endpoint
  (`endpoints/leads-dsar.ts`) erases career applications but does not appear
  to include them in its export. If a candidate asks for their data, the
  application and HR's notes would have to be pulled by hand.
- CSV export puts applicant data on HR's computer. The page states that next
  to the button; nothing else can be done about it in the product.

## Calls made in this design, for the owner to overrule

- All 9,059 existing applications start as New.
- One shared notes box per application, no history, until step 3.
- The portal reuses the design system approved for Studio. Its components
  live in the portal's own folder; Studio's unfinished code is a reference and
  a source of copies, and is not merged.
- On the HR address, only the portal's own API routes are served.
- The CMS admin's own Applications list and export stay as they are, for
  admins. HR works in the portal.
- Job postings are still written in the CMS.
- Resume files are served by id through a new route, not by filename.
- Paused roles count as active.
- Acting on more than one page of applications asks for confirmation and has
  no one-click Undo.
- Work happens on a new branch, `feat/hiring-portal`.

## Tests

- Update endpoint: refuses other roles; rejects unknown keys; rejects `hrNotes`
  with more than one id; caps at 200 ids and 5,000 filtered rows; refuses a
  filter with stage `all`; sets the "changed" stamps; changes no applicant
  field.
- File route: refuses other roles; `inline` for a PDF and `attachment`
  otherwise; no filename in the path.
- Query endpoint: role, stage and search filters; counts per stage; the repeat
  count; never returns `ip`, `userAgent` or `honeypot`; refuses other roles.
- Roles, detail and CSV endpoints: shape and refusal.
- Purge: `hrNotes` is cleared (the rest is covered by step 0's tests).
- CSV: the audit-log row is written.
- Portal access: signed-out goes to sign-in and back; a role outside admin,
  editor and hr sees the no-access screen; `/admin` on the HR host redirects.
- Host mapping: HR host to `/hr`, other hosts unchanged, and `/hr` on the CMS
  host redirecting once `HR_PORTAL_HOST` is set.
- API allow-list on the HR host: an allowed path works, any other answers 404,
  and the CMS host is unaffected.
- Access: `resumes` update and delete refuse `hr`.
- The schema type snapshot test, if the collection has one.
- One browser pass on a local CMS with made-up applications, at 1280 by 720,
  at 1100 wide and below 1024, in both themes, by mouse and by keyboard,
  including a `.docx` resume, a repeat applicant, a removed-data row and an
  empty search.

Tests are written first and seen failing. Checks run are the targeted ones the
machine rules allow: lint and unit tests on changed files, one typecheck, one
build at the end.

## Quality bar

Set by the owner on 2026-12-25: the UI must look professional, with nothing
that reads as machine-made, and every piece of code is reviewed so that
nothing ships broken.

**The UI**

- Every screen passes the design system's own review checklist (section 10)
  before it is called done: tokens only, one button family, one input height,
  the type scale as written, both themes.
- The first thing on each screen is the work, not a welcome banner, a row of
  big number cards or a decorative illustration. No gradients, glows, emoji
  or filler copy. Sentence case, plain labels (design system section 8).
- Real content in every state: loading, refreshing, empty, nothing matching,
  error, removed data, no access. No lorem ipsum and no invented numbers.
- Text is never cut off without the full value on hover and focus. Long names,
  long role titles and long file names are tried on purpose.
- Keyboard and focus work everywhere, and contrast meets WCAG AA.

**The code**

- The work is cut into slices (below). For each slice: tests first and seen
  failing, then the code, then lint and typecheck on the changed files.
- Each slice's diff is read by a fresh reviewer who did not write it, before
  it is committed. Findings are fixed or written down with a reason.
- Each slice that has a screen is opened in a browser and its screenshots go
  to the owner. The browser console must be free of errors.
- No placeholder, no "fix later" comment, no skipped test.
- Nothing is reported as working without the command output or screenshot
  that shows it.

## Order of work

1. Step 0, on its own, deployed first.
2. Data and routes: the four fields, the migration, the six routes, with
   tests. Nothing visible yet.
3. The portal frame: route group, sign-in, sign-out, menu, status screens,
   both themes, reachable at `/hr` on the CMS host.
4. The Applications page and candidate drawer.
5. Cutover to `hr.cleanstart.com`: DNS, Caddy, Cloudflare, `HR_PORTAL_HOST`.

Slices 2 to 4 can go to production as they finish, because the portal is not
linked from anywhere until slice 5.

## Docs to update when it ships

- `CLAUDE.md` and `AGENTS.md`: a "Hiring portal" section (address, where the
  code lives, the design system it follows, `HR_PORTAL_HOST`), and the
  Applications rule (append-only for applicant data, stage and notes through
  one endpoint).
- `docs/features/careers-applications.md`.
- `docs/operations/CMS-DEPLOYMENT.md`: the second hostname.
- `apps/cms/.env.example`.

## Left to the builder

- File layout and component split inside the portal's own folder.
- The seed script for made-up local applications.
- How counts per role and per stage are computed, as long as the page loads in
  about a second with 10,000 rows.

## Outline of later steps

- **Step 2:** a Home page in the portal (new today, waiting on a decision, roles with no activity); a Roles view with
  counts per stage; reports on applications per role, source and time per
  stage. Needs the stage history table.
- **Step 3:** individual accounts, a hiring manager role scoped to chosen
  jobs, interviews with a feedback form per interviewer, notes as a log.
- **Step 4:** a talent pool flag, text extracted from resumes for search, and
  one person record across repeat applications.
