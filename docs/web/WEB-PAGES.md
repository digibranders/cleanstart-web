# apps/web — Page Inventory

All marketing and content pages for `apps/web`. This is the single source of truth for
page slugs, categories, types, and build status across the dev journey.

**When a page is built:**
1. Add its route in `apps/web/src/app/[slug]/page.tsx`
2. Mark status as ✅ in this file
3. Update its `href` in `apps/web/src/lib/nav-config.ts` from `"/"` to the real slug

**Nav link rule:** `nav-config.ts` uses the real slug only for ✅ pages. ⬜ and 🚧 pages use `"/"` as a placeholder. This file is the authority — when updating nav-config.ts, check the status column here first.

---

## Page Types

| Type | Description |
|------|-------------|
| **Static** | Fully static marketing page — no CMS data, built entirely from Figma |
| **CMS Listing** | Renders a list of CMS collection items (blogs, events, webinars, etc.) |
| **CMS Detail** | Dynamic route `[slug]` that renders a single CMS document |
| **Legal** | Static legal/compliance copy pages |
| **Utility** | Error pages, redirects, system pages |

---

## Status Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Built and verified |
| 🚧 | In progress |
| ⬜ | Not started |

---

## Core Pages

**Every comparison table opens by conceding the parity.** Above each matrix, `ParityLede`
states how many of the rows give both vendors the SAME answer before the reader scrolls
one: "Chainguard and CleanStart give the same answer on 15 of 26 capabilities. This table
is about the other 11." Both numbers are computed by `matrixDifferenceCount`, so the
concession can never drift from the table. This is deliberate and it is the opposite of
what every competitor in this market does (2026-09-21 research: Chainguard, RapidFort,
Minimus and Echo all show only rows they win, at 4 to 8 rows of prose with no checkmarks).
A reader arriving on a comparison query assumes the page is selling; saying first how much
is identical is what makes the differences land, and it fixes the scanning problem a
26-to-32-row tick matrix has on its own. The lede also carries the differences switch,
which previously sat alone at the right of the chapter index.

**The chapter index is one scrolling line, not a wrapping row.** Moving the switch into the
lede did NOT fix C1's chip wrap, contrary to what commit 3b4c3298 claimed: C1 has five
groups whose chips total 1244px, and its widest ("Vulnerability Management & Remediation",
350px) dropped onto a second row alone at 1440, 1280 and 1024. Lifting the "Jump to" label
out of the row bought 69px and fixed 1440 only. `flex-wrap` cannot be balanced and an
equal-width grid strands the same chip in a row of empty cells, so `ChapterIndex` scrolls
horizontally instead, with a right-edge fade applied only while it actually overflows
(a permanent mask clips the last chip on a row that fits). The track needs `min-w-0` on the
nav: a flex item defaults to `min-width: auto`, and without it the track grows past its
container and scrolls the page sideways. Verified no page-level horizontal scroll at 1440,
1280, 1024, 768 and 375 on C1 and C3. C2 and C3 have four groups and fit without the fade
down to 1024.

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 1 | Homepage | `/` | Static | ✅ | Built |
| 11 | Book a Demo | `/book-a-demo` | Static | ✅ | Lead capture form page (form is static UI; LeadHandler wiring pending) |
| 20 | Partners | `/partners` | Static | ✅ | Hero, Why Partner, Global Network (region tabs), Testimonials, Partner Types. Become-a-Partner form posts to the dedicated CMS endpoint `/api/partner-applications/apply` (off HubSpot/`forms`). |
| 21 | Pricing | `/pricing` | Static | ✅ | Hero ("Choose Your Plan"), two plan cards (For Developers / Enterprise Image with FIPS + SLSA L3), and an offerings grid (Community Images, Custom Images, Clean Libraries, Custom Images, Additional Services). All sales CTAs → `/contact-us`; "View Images" → images.cleanstart.com. Built 2026-06-15 from Figma 1458:3571. Nav: standalone flat item beside Partners. |
| 31 | Deal Registration | `/deal-registration` | Static | ✅ | Form is static UI; LeadHandler wiring pending |

---

## Company Pages

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 22 | About Us | `/about-us` | Static | ✅ | Route at `src/app/about-us/` |
| 23 | Careers | `/careers` | CMS Listing | ➡️ moved to careers.cleanstart.com (308 from `/careers`, `/careers/:slug`, `/job/:slug`, `/jobs`) | Backed by Payload `jobs` + `jobLocations` collections; published roles only. Apply form is live on CMS-native open jobs → `POST /api/career-applications/apply` (resume to private R2, application row, Brevo HR notification). |
| 23b | Job – Single | `/job/[slug]` | CMS Detail | ➡️ served by apps/careers; www route is shadowed by the 308 | Route at `src/app/job/[slug]/` (singular — sibling to the `/careers` listing). Emits JobPosting + BreadcrumbList JSON-LD (open roles only). |
| 24 | Community | `/community` | Static | ✅ | Built 2026-05-22 from Figma 732:3192 |
| 25 | Contact Us | `/contact-us` | Static | ✅ | Built 2026-05-23 from Figma 817:14719 |
| 26 | Teams | `/teams` | Static | ✅ | All 5 sections built (2026-05-20) |

---

## Solutions Pages

> **`/industries` segment.** The industry pages are the only nested static routes on the site; everything else is one segment. `/industries` itself has no page and therefore 404s — a segment with no hub forfeits the main reason to nest (a hub that ranks for the category term and passes equity down) and dead-ends anyone who truncates the URL. Build the hub, or the nesting is decoration.

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 2 | Attack Surface Reduction | `/attack-surface-reduction` | Static | ✅ | Ported from retired `web` branch. |
| 4 | FIPS Compliance | `/fips` | Static | ✅ | All 7 sections built |
| 5 | Vulnerability Remediation | `/vulnerability-remediation` | Static | ✅ | All 7 sections built |
| 9 | For CISO | `/for-ciso` | Static | ✅ | All 8 sections built (2026-05-20) |
| 10 | For Developers | `/for-developers` | Static | ✅ | Route at `src/app/for-developers/`. Linked from the homepage AudienceTabs and the nav (`nav-config.ts`). |
| 12 | Impact Estimator | `/impact-estimator` | Static | ✅ | Interactive Operational Impact simulator (light theme). Client `ImpactSimulator` + isolated `model.ts` engine (client-owned bands from ROI 1.xlsx). Sections: Hero (eyebrow + H1), Simulator (sticky inputs, gauge, KPI cards, hours card, copy-link button beside the trust line, mobile summary strip), How-it's-calculated chain, FAQ (six questions, FAQPage JSON-LD), Footer CTA. Inputs round-trip through the URL via `url-state.ts` (unit-tested; e2e in `tests/e2e/impact-estimator.spec.ts`). Nav-linked under Solutions › Capability since 2026-09-02 (`gauge` glyph); **Indexable 2026-09-02**: `noindex,nofollow` dropped, listed in `STATIC_ROUTES`. `pageRegistry` row (id=44) in place, so the page emits a WebPage node. Renamed from `/roi-calculator` on 2026-09-02; the old path 308s to the new one in `next.config.ts`. |
| 13 | Financial Services | `/industries/financial-services` | Static | ✅ | Title, description and H1 are the SEO team's, applied verbatim. **Renamed from `/financial-services` 2026-08-31** while that URL was noindex, unlinked and out of the sitemap in production, so nothing was de-ranked; a 301 is registered in the CMS `redirects` collection (id=41) regardless, since it did resolve publicly. **Live 2026-08-31**: indexable (the `noindex,nofollow` pair dropped) and listed in `STATIC_ROUTES`. Nav-linked (Solutions › By industry). Breadcrumb, `JsonLdGraph` and `pageRegistry` row (id=42) in place. **Renamed again 2026-09-08** to `/industries/financial-services`, this time post-launch from an indexed, sitemap-listed, nav-linked URL. Its 301 is in `next.config.ts` (not the CMS) so it deploys with the route move. **Two CMS rows still key on the old path and must be updated at deploy:** `pageRegistry` id=42 (else the JSON-LD graph resolves to nothing) and `redirects` id=41 (else `/financial-services` 301s into a 404). |
| 14 | Software / SaaS | `/industries/software-applications` | Static | ✅ | **Renamed 2026-09-08** from `/industries/modern-applications`, post-launch from an indexed, sitemap-listed, nav-linked URL; 301 in `next.config.ts` so it deploys with the route move. H1 changed to "Software Moves Faster. / Security Must Be Smarter." and nav label to "Software / SaaS" (Solutions › By industry). Title, description and breadcrumb rewritten to match: title is now "Container Security for SaaS and Software \| CleanStart" (the sibling's shape), breadcrumb "Software and SaaS". The H1 carries no keyword, so the title tag is the only place the head term lives. Built as `/saas`, then `/industries/saas-container-security`, and settled at this path 2026-09-02 before ever being indexed or linked, so the earlier paths carry no redirects. **Live 2026-09-02**: indexable, listed in `STATIC_ROUTES`. Breadcrumb and `JsonLdGraph` in place; the `pageRegistry` row (id=43) keys on path and **must be updated to `/industries/software-applications` in prod** or the WebPage node drops out. |
| 15 | Telecom | `/industries/telecom` | Static | ✅ | Built 2026-11-06 from the client's Telecom brief (copy verbatim, except two lines trimmed at the owner's request: Network Functions drops "telecom", Compliance drops "requirements"; H1 "Telecom Networks Run on Software. Security Must Keep Up."). Live in production 2026-11-06 as noindex. **Launched 2026-11-12**: indexable (`noindex` dropped) and listed in `STATIC_ROUTES`. Nav-linked (Solutions › By industry) and in the footer Solutions column. Title "Container Security for Telecom Networks \| CleanStart" and the meta description approved at launch. Breadcrumb and `JsonLdGraph` in place; the `pageRegistry` row (order 63) **must exist in prod** (`seed-page-registry.ts`) or the WebPage node drops out. Pillar sentences link to `/vulnerability-remediation`, `/attack-surface-reduction`, `/software-bill-materials` and `/fips`. CTA card is the shared `industries/IndustryCTA`, which the two sibling pages also use. |
| 15a | Post-Quantum Cryptography | `/post-quantum-cryptography` | Static | ✅ | Built from the client's PQC LP brief (third copy deck, copy verbatim). Nav-linked (Solutions › Compliance). **Launched 2026-12-09**: indexable (`noindex` and `nofollow` dropped) and listed in `STATIC_ROUTES`. The `pageRegistry` row (order 65) **must exist in prod** (`seed-page-registry.ts`) or the WebPage node drops out. |
| 16 | State of Software Dependency Trust 2026 (report) | `/resources/state-of-software-dependency-trust` | Static | 🟡 Live, noindex | Gated research-report landing, built 2026-11-06 from the client's Report LP copy (verbatim) plus the report's own methodology and sources page. **A static page, not rendered from the CMS:** copy lives in `components/sections/resource/dependency-trust/content.ts`, metadata and JSON-LD in the route file. Only the report's record id (37) and its gate form id (11) are hardcoded in the route; the signed download is minted server-side from the record when the form is submitted. The proxy's slug guard lets this one path through (`STATIC_PAGE_PATHS` in `lib/detail-route-not-found-guard.ts`), because the CMS has no published document at that slug. **Live in production 2026-11-06 but `noindex`**, not in `STATIC_ROUTES`, not linked from any nav. Title and description are ours, pending SEO sign-off. `pageRegistry` seed row in place (row not yet created in prod: run `seed-page-registry.ts`). To launch for search: drop `noindex` in the route and add the path to `STATIC_ROUTES`. |
| 3 | Enhance SCA | `/software-composition-analysis` | Static | ❌ removed | **Deleted 2026-07-07** — page, `sca` section components, and image assets fully removed (was orphaned: `index,follow` but absent from nav/sitemap, so Google kept surfacing an unlinked page). Route now 301s to `/guide/software-composition-analysis` via the `redirects` collection (see `post-launch-redirects-seed.ts`). |

---

## Products Pages

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 6 | CleanSight | `/cleansight` | Static | ✅ | All 8 sections built |
| 6b | CleanSight scan request | `/cleansight-campaign` | Static | ✅ | Campaign landing page restored from the old Webflow page. Webflow served it at `/cleansight-demo-request` behind a 301 from `/cleansight-campaign`; the new site uses `/cleansight-campaign` (the URL shared with the team) and the old `/cleansight-demo-request` slug 301s to it. Built 2026-11-02, simplified 2026-11-03 to the site's form-page pattern (`DemoHero` band, `BookDemoBody` wrapper, shield-check lists from Book a Demo): two sections, the Webflow copy unchanged on the left and the lead form (`ScanRequestForm`, CMS form slug `cleansight-campaign`, fields firstname/lastname/email/company/jobtitle required, phone optional) on the right. No copy was added to the old page's text; the old page's dashboard hero image was left out. Submits to a thank-you page of the same type. **`noindex` until signed off**, so it has no `pageRegistry` row (listed in `INTENTIONALLY_UNREGISTERED`) and is not in the sitemap. **HubSpot:** leads relay to the HubSpot form `website-cleansight-campaign` (website folder, GUID in `seed-website-forms.ts`); marketing@ also gets an internal email from `lead-handlers/notification.ts`. No visitor confirmation email yet (add a builder to `lead-handlers/confirmation.ts`). **Prod steps:** run `seed-website-forms.ts cleansight-campaign`, and **delete the existing `redirects` row for `/cleansight-campaign`** (it points at `/cleansight` and sends the page away), then add `/cleansight-demo-request` to `/cleansight-campaign`. |
| 7 | CleanStart SBOM | `/software-bill-materials` | Static | ✅ | All 4 sections built |
| 8 | CleanStart Images | `/cleanstart-images` | Static | ✅ | All 5 sections built (Hero, Browse, EasyStart, UVP, Environment) |
| 8b | CleanStart Platform | `/cleanstart-platform` | Static | ❌ removed | **Deleted 2026-09-02** — route, `cleanstart-platform` section components and image assets removed. The page was never finished: it shipped `noindex`, absent from `nav-config.ts` and de-listed from the sitemap, so nothing was de-ranked and no redirect was seeded. It did resolve publicly and was advertised in `public/llms.txt` (entry removed), so register a 301 in the CMS `redirects` collection if the bare URL is still being hit. `cta-cube-textured.webp` moved to `public/images/teams/` — the Teams CTA was the only other consumer. Recover the whole page from git history (last built state: commit before this deletion) when it is rebuilt.  |
| 8c | Clean Libraries | `/clean-libraries` | Static | ✅ | Built 2026-06-17 from Figma 1512:988. 4 sections (Hero, Dependency-Risk cards, Invisible-Pipeline diagram, Built-Into-Workflow cards) + Govern-Every-Dependency CTA. Linked from Products nav (`folder` icon) and from the Pricing "Clean Libraries" offering. |
| 8d | Tricorder | `/tricorder` | Static | ✅ | Built 2026-09-16 from the "The Intelligence Layer" copy doc (no Figma; every scene is drawn in SVG/CSS on the site's tokens). Sections: `TricorderHero` (scan-console artifact on a radar sweep) → `TricorderThreatGap` ("Not Every Threat Has a CVE", three evidence cards: version timeline / behaviour diff / relationship graph) → `TricorderContext` ("Three Ways to Read Software Components", the copy doc's own diagram, rebuilt in the site's language: the three signal groups (History / Behavior / Relationships) each showing what they read (the 1.4.1→1.4.2→1.4.3 version chain; Network / Shell / File System / Code; Maintainer → Packages → Infrastructure → Endpoints), their currents converging into the `COMPONENT package-name@1.4.3` card, where the diagram ends. The `TRICORDER VERDICT` card was removed on 2026-09-22: `TricorderPipeline` directly below already ends on the verdict, so carrying it here resolved the same story twice. Two deliberate translations from the doc's mock: glass panels on the dark gradient instead of a white page (the page's light/dark alternation depends on this section staying dark), and the site's teal in place of the doc's green, which is not in the palette. Fixed 1320 × 402 canvas via `ScaleToFit`; stacks below lg. Heading is centred, like the sections either side of it, since 2026-12-09) → `TricorderPipeline` (Analyze → Compare → Correlate → Enrich → Verdict terminal) → `TricorderSubstrate` (the three products on glass pedestals with the shared hexagonal product art from `cleanstart-factory/`, currents dropping into a perspective "intelligence layer" floor that carries the Tricorder emblem and the four stages; headed "One Intelligence Layer. Three Decision Points."; cards run Clean Libraries → Clean Images → CleanSight, the order the sub-head names and the order a component meets them in life (build, release, fleet), reordered 2026-09-22 from the older Images-first order; each card is **titled** by its decision point (`Build-time` / `Release-time` / `Fleet-level`): that is the card's `h3`, at `--fs-h4` in white with its glyph beside it and the link arrow opposite, and the product name drops under it as a tinted `--fs-body` line above the blurb. The section outline therefore reads H2 "Three Decision Points" into three decision-point H3s. Do not restore the product name to the title slot. The footer bar and its hairline were removed 2026-09-22 because the H2 promises three decision points and the cards were burying them. The labels are deliberately short: the H2 carries the word "decision" once, so repeating it on two of three chips (and breaking the set with "intelligence" on the third) was noise. Do not re-lengthen them without re-reading the H2; `PRODUCTS` order drives the cards, the landing dots and the branch gradient together, so that array is the one place to change it; anchor `#one-intelligence-layer`, hardcoded and unaffected by the heading rewrite) + `TricorderCTA` in the footer slot ("Talk to an Expert" → `/contact-us`). Emits BreadcrumbList + SoftwareApplication. **Copy fidelity:** every headline, sub-head and body line is the copy doc's verbatim, including the four stage names and their descriptions and the `Analyze → Compare → Correlate → Enrich → Verdict` flow arrows. The `TricorderPipeline` sub-head and all four stage descriptions were rewritten from the doc on 2026-09-22, so check the revision date before restoring older wording; the product-card and lens lines come from the doc's own embedded mockups. "Talk to an Expert" is the only CTA the doc specifies, so it is the only one the page carries. Everything else rendered inside the visualisations (package names, versions, findings, code lines, graph nodes, the CTA verdict ledger) is **illustrative sample data, not product claims** — replace it if product supplies real examples. Indexable and in `STATIC_ROUTES` (the `noindex,nofollow` hold and the nav removal of 2026-09-18 were both lifted on 2026-09-22); linked from Products nav (`lens` glyph, last in the Products group because Tricorder is the layer the other three run on), the footer Product column and `llms.txt`. SERP title is `Malicious Package Detection | Tricorder by CleanStart` and the meta description leads on malicious/tampered components passing CVE scans: the page's H1 and OG card keep the brand line ("The Intelligence Layer for Software Trust"), the `<title>` targets the query, same split as `/cleansight`. **Still open: add a `pageRegistry` row for `/tricorder` in the CMS** (`webPageType: WebPage`, title `Tricorder`): every sibling product page has one, and without it `getPageGraph` emits no WebPage node, so the `primaryImageOfPage` the page already passes (`/images/tricorder/hub-intelligence-cube.webp`) is dropped on the floor. **Also open: the page is ~240 words of body copy.** Every ranking signal below is in place, but that is too thin to compete on a commercial term; it needs a real prose or FAQ section before it will rank for anything but the brand. |

---

## Comparison Pages

Competitive comparison pages live under the `/compare/` segment. One page per competitor,
plus the segment's own listing route at `/compare` (C0, built 2026-09-21).

**Slug wording, not the segment, moved.** The SEO team's metadata table (2026-09-21) writes
top-level, rival-first slugs (`/red-hat-vs-cleanstart/`). The user kept the `/compare/`
segment, so new pages are `/compare/<rival>-vs-cleanstart`. C1 predates that wording, is
indexed as `/compare/cleanstart-vs-docker-hardened-images`, and **must not be renamed** — if
SEO wants its wording aligned, that is a 301 in the redirects layer.

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| C0 | Compare (hub) | `/compare` | Static | ✅ | **Launched 2026-09-22** with the two comparisons it lists: `noindex, nofollow` dropped, `/compare` added to the sitemap's `STATIC_ROUTES`, listed in `llms.txt`. The footer's `Compare` link moved from the Product column to Company and points here, never at a single comparison. The hub's meta description is ours (SEO's table has no hub row) and is kept inside the snippet budget; the per-comparison descriptions run 159-180 chars and are left as SEO's table writes them. **Open: no `pageRegistry` row** for `/compare`. **Built 2026-09-21.** The segment's listing route, which the intro above previously said did not exist. `CompareIndexHero` (dark, text plus three counted figures) → `CompareIndexList` (three `CornerTile` cards on the light wash, corner rotation per `cornerAt`), then a bare `<Footer />` with no CTA card, the pattern `CaseStudiesGrid` and the resource centre use. **A dark-glass redesign of these cards was built and rejected on 2026-09-21 (a7a07580, reverted by 9c21666e): dark panels on a dark band are not this site's vocabulary for a listing page.** The card was reworked inside the existing vocabulary instead: the differences count is set as a stat (`--fs-display` at 700, the treatment `CleanSightStats` uses) rather than the caption-sized grey text it was, the proportion bar matches the site's one existing meter in `Testimonials` (3px rounded track, brand-gradient fill), and the chips take the violet tint the capability table already uses for the CleanStart column. **Cards are CSS subgrid** (`CornerTile` takes an opt-in `subgridRows`; the chain is grid → `RevealItem` → tile, each spanning six rows) so marks, headline, standfirst, metric, chips and link sit on the same six lines across all three. That replaced `min-height` floors, which cannot work here: the three standfirsts run to four, five or six lines depending on width, and an `md:min-h-[4lh]` held at 1440 and drifted at 1280. Do not reintroduce a floor. **Every card composes itself from the comparison's own `CompareContent`** — headline from `titleParts`, sentence from that document's `standfirst`, counts from `matrixRowCount` / `matrixDifferenceCount` over its own matrix, link from its `path` — so a card cannot drift from the page it opens and a fourth comparison is one array entry in `app/compare/page.tsx`. Each card carries the same identical/differ proportion bar the comparison pages open with, and previews the capabilities that comparison records as absent for the rival and present for CleanStart (`cleanstartOnlyRows`, capped at three with a `+N more` chip). That test is strict on purpose: the rival's cell must be the source table's own "—", so a chip only ever repeats what one source document already states and says nothing about a vendor the comparison does not name. The hero's three figures are counted from the three matrices; "84 capability rows" is the sum of three tables and deliberately not a claim that 84 distinct capabilities exist across them, because **the three documents share only 5 capability labels out of roughly 30** (measured 2026-09-21). A cross-vendor table on the hub is therefore NOT possible without a normalisation pass mapping labels between documents ("Hermetic build" vs "Hermetic build pipeline"), which is an SEO/product call, not a code change. Emits BreadcrumbList + ItemList. Outline: 1 H1, 3 H2 (one per card). **All of this page's copy is written here, not by SEO**: the metadata table has a row per comparison and none for the hub, so the title, description, H1 and standfirst want their own row before launch. **`noindex,nofollow` and absent from `app/sitemap.ts`** — it launches when C2 and C3 do, because a hub indexed while two of its three cards are `noindex` advertises more than the site shows. **The footer's "Compare" link points here since 2026-09-22** (`Footer.tsx`, Product column), on instruction, ahead of the rest of the launch. Until the `noindex, nofollow` pair comes off, that site-wide link resolves to a URL search engines crawl and drop, and C1 no longer has a site-wide internal link of its own. One further one-line change still belongs to the launch and is deliberately NOT made yet: add the Compare crumb in `ComparePage.tsx`, which today would point the live C1's BreadcrumbList at a `noindex` URL. |
| C1 | Docker Hardened Images vs CleanStart | `/compare/cleanstart-vs-docker-hardened-images` | Static | ✅ | **Rebuilt from scratch 2026-09-02** against the new SEO doc "Docker Hardened Images vs CleanStart - Final" (supersedes the 2026-07-31 build, which was never signed off). Six bands, one per document heading: `CompareHero` (with the `CompareFoundationStacks` inheritance diagram) → `CompareFoundations` → `CompareMatrix` → `CompareBuildFlow` → `CompareDifferentiators` → `CompareFAQ`, plus `CompareCTA` in the footer slot. All copy, the 32-row / 5-group capability matrix and the 8 FAQs live in `compare-content-dhi.ts`; the FAQPage JSON-LD derives from it. Since 2026-09-21 the sections are the shared, content-driven ones in `ComparePage`, which the Red Hat and Chainguard pages also render. Emits BreadcrumbList + FAQPage. Outline: 1 H1, 6 H2 (5 document sections + the CTA), 3 document H3 + 8 FAQ H3. Meta title/description/URL are the document's. The matrix is one `<table>` that reflows to labelled cards below `lg` (no second mobile copy) with a sticky column head. **Launched 2026-09-08**: the `noindex,nofollow` pair is gone and the path is back in `app/sitemap.ts`. Verified 2026-09-21 against a production-gated build (`index, follow`). **Not in `nav-config.ts`** (decision 2026-08-04). Its one site-wide internal link, the footer's "Compare", was repointed to the C0 hub on 2026-09-22, so until that hub is indexed this page's only inbound internal link is from a `noindex, nofollow` route; revisit before expecting it to rank. **2026-09-22:** the rest of the family launched, so this page's BreadcrumbList gained the middle `Compare` crumb and the footer's `Compare` link moved to the Company column. |
| C2 | Red Hat Hardened Images vs CleanStart | `/compare/red-hat-vs-cleanstart` | Static | ✅ | **Launched 2026-09-22:** `noindex, nofollow` dropped, path added to the sitemap's `STATIC_ROUTES`, and the BreadcrumbList now carries the middle `Compare` crumb (held back until the hub was indexable). Listed in `llms.txt`. The footer's `Compare` link moved from the Product column to Company and points at the hub, which is the comparison family's only site-wide internal link. **Open: no `pageRegistry` row**, so `getPageGraph` emits no WebPage node here. **Built 2026-09-21** from the SEO doc "RedHat.docx". Renders the shared `ComparePage` composition; all copy is in `compare-content-red-hat.ts`. **Slug, meta title and meta description are the SEO team's comparison-page metadata table (2026-09-21), not the .docx.** The table writes the slug top-level and rival-first (`/red-hat-vs-cleanstart/`); the user kept the `/compare/` segment (2026-09-21), so the page takes the table's wording under the shared segment. Word order therefore differs from C1, which is indexed and cannot be renamed. Trailing slash omitted because `next.config` leaves `trailingSlash` at its `false` default and Next 308s the slashed form. Both earlier paths (`/compare/cleanstart-vs-red-hat-hardened-images`, then briefly top-level `/red-hat-vs-cleanstart`) were pre-launch and never indexed, so no redirect is owed. The meta description is the table's. The .docx has no labelled Meta Description line of its own (verified run-by-run: bold title, one unlabelled sentence, then the CTA), so its second line is used as the hero standfirst and the table supplies the meta tag. Outline follows the document exactly: 1 H1, 6 H2 (5 document sections + the CTA), 3 differentiator H3 + 6 FAQ H3. The two vendor names in "Two Approaches" stay `<p>` — this document sets them as table cells, not headings. Three bands carry a heading and no standfirst because the document writes none; `BandHeader` sets the heading on its own rather than inventing one. 26-row / 4-group matrix, with the source table's `✓*` rendered as a `qualified` cell. Build-process band is the two lanes and the shared Production gate and nothing else: the document gives it no standfirst, no per-vendor sentence and no key-characteristics list. Both lanes run seven stages, so neither has a head start and there is no inherited-base ghost. Rival mark is the Red Hat hat cropped out of `stacks-color/redhat.svg` (the full lockup is a white wordmark that vanishes on the white plate). **`noindex,nofollow` and absent from `app/sitemap.ts` pending sign-off** — drop both directives and add the `STATIC_ROUTES` entry together. Three strings still want SEO's review before launch: the matrix caption, the matrix footnote and the asterisk note, none of which the document or the metadata table writes. The document also reuses its own title as the matrix heading, so those words are set as both the H1 and an H2; giving `matrix.heading` its own wording is a one-line change. Orphaned like C1 until launch: no `nav-config.ts` entry and no inbound links. |
| C3 | Chainguard vs CleanStart | `/compare/chainguard-vs-cleanstart` | Static | ✅ | **Launched 2026-09-22:** `noindex, nofollow` dropped, path added to the sitemap's `STATIC_ROUTES`, and the BreadcrumbList now carries the middle `Compare` crumb (held back until the hub was indexable). Listed in `llms.txt`. The footer's `Compare` link moved from the Product column to Company and points at the hub, which is the comparison family's only site-wide internal link. **Open: no `pageRegistry` row**, so `getPageGraph` emits no WebPage node here. **Built 2026-09-21** from the SEO doc "Chainguard vs CleanStart". Second page on the shared `ComparePage` composition; all copy is in `compare-content-chainguard.ts` and the sections are the same ones the Docker page renders. Outline follows the document exactly: 1 H1, 5 H2 (4 document sections + the CTA), 2 foundation H3 + 3 differentiator H3 + 6 FAQ H3. The two vendor names in "Two Approaches" are H3 (`labelAsHeading`) because this document sets them as headings; the Docker document does not. The H1 keeps its ": Secure Container Images Compared" suffix (`titleParts.trail`) because the document reuses "Chainguard vs CleanStart" verbatim as the capability table's label. 26-row / 4-group matrix with the source table's `✓*` rendered as a `qualified` cell; the document supplies no footnote text for the asterisk, so `qualifiedNote` says only that the source marks the capability as qualified. Build-process band is the two lanes and the shared Production gate and nothing else: the document gives it no standfirst, no per-vendor sentence and no key-characteristics list, and none were written. Chainguard's lane is the longer of the two (7 on-lane stages to CleanStart's 6), so there is no inherited-base ghost. Rival mark is Chainguard's own logomark set in the page's neutral slate rather than its brand blurple (#6226FB), which is within a few degrees of CleanStart violet. **`noindex,nofollow` and absent from `app/sitemap.ts` pending sign-off** — drop both directives and add the `STATIC_ROUTES` entry together. Four strings want SEO's review before launch: the matrix caption, the matrix footnote, the asterisk note and the CTA destination, none of which the document writes. **Meta title and description are SEO's metadata table (2026-09-21), not the .docx header** — the two differ in emphasis, and the document's own standfirst still runs on the page. The table's description is 170 characters and will truncate in a SERP around 155-160; left as supplied rather than trimmed. Slug settled 2026-09-21, before launch, so no redirect is owed: the `/compare/` segment per the user's instruction, with the table's rival-first wording inside it. The table writes the slug top-level; the segment overrides that. C1 keeps `cleanstart-vs-…` because it is indexed. Orphaned like C1: no `nav-config.ts` entry and no inbound links. |

---

## Resources Pages

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 13 | Blogs (Listing) | `/blogs` | CMS Listing | ✅ | Route at `src/app/blogs/` |
| 12 | Blog – Single Post | `/blogs/[slug]` | CMS Detail | ✅ | Route at `src/app/blogs/[slug]/` (plural — sibling to the `/blogs` listing). Emits BlogPosting + BreadcrumbList JSON-LD; authors link to `/author/[slug]`. |
| 13b | Guides (Listing) | `/guide` | CMS Listing | ✅ | Route at `src/app/guide/page.tsx` (singular hub, sibling to `/guide/[slug]` — matches the indexed detail path for clean hub-and-spoke SEO). Payload `guides` collection. Compact 4×4 grid (16/page), search-only (collection has no category). Built 2026-06-04 from Figma 1248:8204. |
| 13c | Guide – Single | `/guide/[slug]` | CMS Detail | ✅ | Route at `src/app/guide/[slug]/` |
| 13d | Advisories (Listing) | `/advisories` | CMS Listing | ✅ | Route at `src/app/advisories/`. Payload `advisories` collection. Outline-free table (Technology, Vulnerability, CVE ID, Published, Status) with Technology and Status pill filters and CVE-or-name search, filtered in the browser from URL params (`technology`, `status`, `q`). Hero is the shared `BlogsHero` via `ADVISORIES_SECTION`. In the Resources mega menu under Insights. Rebuilt 2026-10-27 to the client brief; spec in `docs/superpowers/specs/2026-10-27-advisories-structured-design.md`. |
| 13e | Advisory (Single) | `/advisories/[slug]` | CMS Detail | ✅ | Route at `src/app/advisories/[slug]/`. H1 `CVE IDs: name`, meta line `CVSS: 9.2 Critical · Published`, then Vulnerability, Impacted packages and versions, and Resolution (three rich-text fields). Emits Article (`genre: Security advisory`) + BreadcrumbList JSON-LD. |
| 14 | Knowledge Hub | `/knowledge-hub` | CMS Detail | ✅ | Route at `src/app/knowledge-hub/`. `/knowledge-hub` has **no listing page** — `page.tsx` redirects to the first article (`getKnowledgeLanding()[0]`, e.g. `/knowledge-hub/vex-documents`), so the entry point is the reading view with the full sidebar, not a category index. `[slug]` detail with full sidebar tree. Payload `knowledgeBase` collection (253 articles). Detail emits Article/BreadcrumbList/VideoObject JSON-LD + resolveCmsSeo. Sidebar renders all article links in SSR HTML (crawlable link graph); every article carries a Home → Knowledge Hub → Category breadcrumb. Nav points at `/knowledge-hub` (redirects to the first article). `/knowledge-hub` is excluded from the sitemap (it redirects); the `/knowledge-hub/<slug>` articles are emitted instead. |
| 15 | Newsroom | `/news` | CMS Listing | ✅ | Route at `src/app/news/`. REGION filter. |
| 15b | News – Single | `/news/[slug]` | CMS Detail | ✅ | Route at `src/app/news/[slug]/`. Emits NewsArticle + BreadcrumbList JSON-LD; authors link to `/author/[slug]`. |
| 16 | Podcast | `/podcast` | CMS Listing | ✅ | Route at `src/app/podcast/`; Payload `podcastEpisodes` collection + `podcastPage` global (YT embeds) |
| 17 | Resource Center | `/resource-center` | CMS Listing | ✅ | Route at `src/app/resource-center/` |
| 17b | Resource Detail | `/resources/[slug]` | CMS Detail | ✅ | Route at `src/app/resources/[slug]/` (plural). Emits Article + BreadcrumbList JSON-LD. Optional `gateForm` gates the download. |
| 16b | Videos | `/videos` | Static listing | ✅ (dark launch) | Route at `src/app/videos/page.tsx`. Ships dark: noindex and nofollow, not in the sitemap, not in the Resources menu, all controlled by `VIDEOS_PAGE_PUBLIC` in `src/lib/videos-launch.ts` (flip it to `true` on final approval). Explainers and product demos only (talks and webinars live on `/webinars` and `/podcast`). There is no page per video, by decision of the 2026-10-26 SEO call: a video would duplicate the title of the blog or guide on the same topic. Instead each card plays in place (`VideoCard` over `VideoPlayer`, YouTube embed, widens to two columns while playing, one video at a time). Filters live in the URL (`?format=&topic=&q=&sort=`) and apply in memory: format tabs, a left topic rail on desktop (`TopicRail`, counts follow the chosen format and search), a Topic dropdown below lg, search, sort. Topic and sort dropdowns are custom (`VideoSelect`, base-ui Select), never native selects. The newest video plays in the hero. Emits BreadcrumbList + one ItemList of VideoObject entries (embed URL, thumbnail, duration) as the indexable record. Source: `lib/videos-catalog.ts` merged with the CleanStart YouTube RSS feed (`lib/videos.ts`, cached 1h), or the Payload `videos` collection when `VIDEOS_SOURCE=cms` (see "Videos CMS cutover" in `docs/operations/PRODUCTION-ROLLOUT.md`). In the Resources mega menu under Events. |
| 17c | Case Studies | `/case-studies` | CMS Listing | ✅ | Payload `case-studies` collection (listing-only, no detail). Cards link straight to the public R2 PDF download. Reuses home `BuiltForTeams` (no CMS). Built 2026-06-03 from Figma 1198:1231. |
| — | Author Page | `/author/[slug]` | CMS Detail | ✅ | Dynamic route at `src/app/author/[slug]/`, Payload `authors`. AuthorHero + AuthorBio + AuthorDetails + AuthorPosts ("More from {author}" — crawlable blog grid via `getPostsByAuthor`). Emits ProfilePage/Person + BreadcrumbList JSON-LD. |

---

## Events Pages

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 18 | In-Person Events | `/events` | CMS Listing | ✅ | Payload `events` collection. COUNTRY filter on past events. |
| 18b | Event – Single | `/event/[slug]` | CMS Detail | ✅ | Route at `src/app/event/[slug]/` (singular — sibling to the `/events` listing). Emits Event + BreadcrumbList JSON-LD. |
| 19 | Webinars | `/webinars` | CMS Listing | ✅ | Payload `webinars` collection. No detail route by design (registration is external/in-house form). |

---

## Legal Pages

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 28 | Legal Hub | `/legal` | Legal | ✅ | Default view: Additional Third-Party Terms; sidebar lists related legal docs |
| 28a | Acceptable Use Policy | `/legal/acceptable-use-policy` | Legal | ✅ | Linked from `/legal` sidebar |
| 29 | Privacy Policy | `/privacy-policy` | Legal | ✅ | |
| 30 | Terms & Conditions | `/terms-and-condition` | Legal | ❌ | Dropped — not building. Acceptable Use Policy covers the equivalent legal surface |

---

## Utility Pages

| # | Page Name | URL Slug | Type | Status | Notes |
|---|-----------|----------|------|--------|-------|
| 27 | 404 Error Page | `/404` | Utility | ✅ | Next.js `not-found.tsx` (noindex, full header/footer nav). |
| — | Guide OG Cover | `/guide-cover/[slug]` | Utility | ✅ | `ImageResponse` route — generated 1200×630 branded OG/social cover for guides without a hero image (`?kw=` keyword). Not a page; not in nav or sitemap. |
| — | Draft Preview | `/preview/[collection]/[slug]` | Utility | ✅ | Draft-mode preview route at `src/app/preview/[collection]/[slug]/`. Renders unpublished CMS docs for editors via Payload draft preview; noindex, not in nav or sitemap. |
| — | Thank You | `/thank-you/[type]` | Utility | ✅ | Post-submission confirmation for Book a Demo, Contact, Deal Registration and Job Application. One parameterised route; the four types match the GA4 `form_name` values so reports join without a lookup. `dynamicParams = false`, so an unknown type 404s. noindex, disallowed in robots.txt, omitted from the sitemap. The page always renders; only the `thank_you_view` conversion event is gated, on a one-shot in-memory handoff that dies on refresh. Newsletter, gated downloads and Become a Partner deliberately keep their inline banner. |

---

## Open Issues

- **CMS Detail pages** require the CMS (`apps/cms`) collection to be fully published and the
  Payload REST/local API connected to `apps/web` before they can be built end-to-end.
  Build the static shell and layout first, wire data fetch second.

- **Author Page slug** (`/author/sanket-modi`) suggests a dynamic route `/author/[slug]`.
  The `authors` collection in Payload is the data source.

---

## Build Order Recommendation

Build static pages first (no CMS dependency), then CMS listing pages, then CMS detail pages.

**Wave 1 — Static marketing (highest business value)**
Homepage ✅ → About Us ✅ → Book a Demo → Contact Us → Pricing → Products (3 pages) → Solutions (6 pages)

**Wave 2 — Static supporting**
Partners → Careers → Teams → Community → Deal Registration

**Wave 3 — CMS listing pages** (needs CMS live)
Blogs ✅ → Knowledge Hub ✅ → Newsroom ✅ → Resource Center ✅ → Webinars ✅ → Events ✅ → Podcast ✅

**Wave 4 — CMS detail / dynamic routes**
Blog Single Post ✅ → Author Page ✅ → Event Single ✅ → Job Single ✅ → Resource Detail ✅ → News Detail ✅ → Knowledge Hub Article ✅

**Wave 5 — Legal + Utility**
Legal Hub → Privacy Policy → 404 Page  (Terms & Conditions dropped)
