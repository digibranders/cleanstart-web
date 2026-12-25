# Error tracking and monitoring

Every CleanStart app reports to Statusboard, the owner's monitoring board at
`https://statusboard.fynix.digital`. Statusboard speaks the Sentry protocol, so
the apps use `@sentry/nextjs` and only the address (the DSN) points elsewhere.
It stores errors and job check-ins. It does not store traces, replays or logs,
so `tracesSampleRate` is 0 everywhere.

## What is reported

| Source | How | Where in code |
|---|---|---|
| Browser errors (www, careers, events, CMS admin) | SDK started from `instrumentation-client.ts` at each app root | `apps/*/instrumentation-client.ts` |
| Server and edge errors while rendering or in a route handler | `onRequestError` | `apps/*/instrumentation.ts` |
| A crash of the whole page tree | `global-error.tsx` | `apps/*/src/app/global-error.tsx` |
| Faults inside the CMS REST API (5xx only) | Payload `afterError` hook | `apps/cms/src/payload/hooks/report-server-error.ts` |
| One of our own sites refused by a form endpoint (origin missing from `LEAD_SUBMIT_ALLOWED_ORIGINS`) | error, one issue per form and site. Other origins are scanners and are not reported | `apps/cms/src/payload/lib/report-refusal.ts` |
| Turnstile refusals | warning, one issue per form, reason and Cloudflare error code, so a wrong secret key opens its own issue | same file |
| A site built without a real Turnstile site key, or whose host the widget rejects | fatal, from the browser, one issue per site | `apps/web/src/lib/forms/turnstile-site-key.ts` |
| A visitor pressed Submit and the Turnstile script was not on the page, or the widget had failed | warning, from the browser, one issue per site. The form holds the submit, so the CMS never sees this case | `reportWidgetMissing` in the same file, and inline in `apps/events/src/components/TurnstileWidget.tsx` |
| Every run of a scheduled CMS job, and the error of a failed run | check-in named after the task slug | `apps/cms/src/payload/jobs/check-in.ts` |

Refusals are reported because a refusal is an ordinary 403, not an exception. On
2026-12-24 the careers form refused every application for about 11 hours and
nothing recorded it (see `INCIDENTS.md`).

Statusboard alerts when an issue is new, when a resolved one returns, or when its
rate jumps (20 or more events in an hour and five times its usual hourly rate,
for an issue older than a day). So a report must be new exactly when something
of ours breaks. A post with no token or a made-up one is now a script or a bot: the forms hold
the submit until the widget has produced a token, and hold a token that is 240
seconds old or more. A `timeout-or-duplicate` refusal from one of our own sites
should therefore be rare: read the visitor's earlier requests in the access log. Those two issues stay open and
only their rate matters, but read a new event before dismissing it. The first
one, on 2026-12-25, was a real applicant.

## Statusboard projects

| App | Error project | Env vars |
|---|---|---|
| `apps/cms` | CleanStart CMS (id 12) | `SENTRY_DSN` GitHub secret, rendered to the droplet `.env` and passed to the image build as `NEXT_PUBLIC_SENTRY_DSN` |
| `apps/web` | CleanStart Website (id 13) | `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` on the Vercel project, production only |
| `apps/careers` | CleanStart Careers site (id 14) | same, on its Vercel project |
| `apps/events` | CleanStart Events site | same, on its Vercel project |

Set the DSN for the production target only. Preview deploys must not report:
they run with `NODE_ENV=production`, so Statusboard would alert on them.

Alerts go to phone push and email when an issue is new, returns after being
resolved, or suddenly happens far more often. Statusboard holds alerts back
after 10 from one project in an hour.

## Rules that are easy to break

- **The browser file must be named `instrumentation-client.ts`.** Turbopack does
  not load `sentry.client.config.ts`. Under that name browser reporting was
  silently off on every site until 2026-12-25.
- **No `tunnelRoute`.** The SDK only tunnels `*.ingest.sentry.io` addresses, so
  browsers post straight to Statusboard. Its origin must stay in `connect-src`:
  `apps/web/src/lib/security/csp.ts` (www and careers) and
  `apps/cms/next.config.ts` (CMS admin).
- **A new scheduled job needs a monitor.** Create a "scheduled job" monitor in
  Statusboard whose check-in name is the task slug and whose check-in project is
  CleanStart CMS. Without one the check-ins are ignored and a dead job goes
  unnoticed.
- **Reports never carry a request body.** `scrubErrorReport` runs as `beforeSend`
  in the server and edge config of every app. It drops the body, the cookies and
  the IP, User-Agent, Cookie and Authorization headers. A form post arrives as one
  raw string, so redacting by field name does not work on it. Do not add the body
  back to debug a form: read the stored row in the CMS instead.
- **Uptime and form checks live in Statusboard only.** The two form checks send a
  CORS preflight (`OPTIONS` with an `Origin` header) to the apply and lead
  endpoints. They prove the origin allow-list, not Turnstile or delivery.

## Source maps

Not uploaded yet, so browser stack traces are minified. To switch them on, create
an upload token in Statusboard (project settings) and set `SENTRY_URL`
(`https://statusboard.fynix.digital`), `SENTRY_ORG` (`statusboard`),
`SENTRY_PROJECT` (the project slug) and `SENTRY_AUTH_TOKEN` on the build.
