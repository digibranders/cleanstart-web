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
| Turnstile refusals | warning, one issue per form, reason and Cloudflare error code, so a wrong secret key opens its own issue. The careers form stores the application as "Human check failed", so its issue reads "accepted a submission without the human check" | same file |
| A site built without a real Turnstile site key, or whose host the widget rejects | fatal, from the browser, one issue per site | `apps/web/src/lib/forms/turnstile-site-key.ts` |
| A visitor pressed Submit and the Turnstile script was not on the page | warning, from the browser, one issue per site. The form holds the submit, so the CMS never sees this case | `reportWidgetMissing` in the same file, and inline in `apps/events/src/components/TurnstileWidget.tsx` |
| A visitor pressed Submit after the Turnstile check had failed. The form runs the check again | warning, from the browser, one issue per site, Cloudflare's code in the `turnstile` tag. 300xxx and 600xxx mean Cloudflare took the visitor for a bot or the widget hung, which in-app browsers cause | `reportCheckFailed` in the same file (www). The careers form submits anyway and the CMS reports it (row above) |
| A form endpoint turned down a submission from one of our own sites (400, 413 or 429) | warning, one issue per form, error code and set of failing fields. Carries the code and the field names only, never a value or a message. At most one event a minute per issue. The careers, partner and deal forms are named after their endpoint; a lead form is named by its slug once the CMS has found the form (`invalid_fields`), and `lead` before that | `reportingRejections` in `apps/cms/src/payload/lib/report-refusal.ts`, wrapped around the careers, lead, partner and deal-registration handlers |
| A form post that got no answer from a handler: the connection dropped, the upload stalled until the server gave up (408), or the proxy answered for a restarting CMS (502) | warning, from the browser, one issue per form and failure code. Nearly always `network_error`: an answer made outside the handler has no CORS headers, so the browser hides its status | `apps/web/src/lib/forms/report-unanswered.ts`, called by every submit helper, and inline in `apps/events/src/lib/leads/submitLead.ts` |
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

### Reading a rejection or an unanswered post

A rejection issue is named like `careers form rejected a submission from
careers.cleanstart.com: invalid_body (email)`. The fields in brackets are the
ones the server refused. A new issue means the form let through something the
server will not take: fix the form's own check, because the visitor has already
lost an upload by the time the server says no. `rate_limited` from one of our
own sites is worth reading too: a campus or an office behind one address can hit
the limit on a busy hiring day.

An unanswered post shows as `network_error` whatever the cause, because the
browser cannot read an answer that has no CORS headers. It also cannot report at
all once the visitor's own connection is gone. So the event says that a visitor
on that form got no answer, and the access log on the droplet says why. Times in
it are UTC, and only about a day is kept:

```bash
ssh cleanstart-cms 'grep "career-applications/apply\|leads/submit" /var/log/caddy/access.log | grep -v "\"status\":200"'
```

A 408 after about five minutes with a small body is a stalled upload on the
visitor's side: the 327 seconds seen on 2026-12-25 fit the Node server's
300-second limit for receiving a request. A 502 with no body and a duration of
zero is the proxy answering while the CMS container restarts, which every CMS
deploy does for a few seconds.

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
