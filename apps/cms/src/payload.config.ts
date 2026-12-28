import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { postgresAdapter } from '@payloadcms/db-postgres';

import { jobsCollectionOverrides, jobsEndpointAccess } from './payload/access/jobs';
import { withStuckJobRelease } from './payload/jobs/release-stuck-jobs';
import { resumePrefix } from './payload/lib/careers/resume-store';
import { resolveDbPoolMax } from './payload/lib/db-pool';
import { brevoEmailAdapter } from './payload/lib/email/payload-adapter';
import { cleanstartLexicalEditor } from './payload/lib/lexical/editor-config';
import { s3Storage } from '@payloadcms/storage-s3';
import { buildConfig } from 'payload';
import sharp from 'sharp';

import { AboutGalleries } from './payload/collections/AboutGalleries';
import { AuditLog } from './payload/collections/audit-log';
import { WebhookDeadLetter } from './payload/collections/WebhookDeadLetter';
import { Authors } from './payload/collections/Authors';
import { Advisories } from './payload/collections/Advisories';
import { VideoTopics } from './payload/collections/VideoTopics';
import { Videos } from './payload/collections/Videos';
import { Blogs } from './payload/collections/Blogs';
import { BrokenLinks } from './payload/collections/BrokenLinks';
import { CaseStudies } from './payload/collections/CaseStudies';
import { PageRegistry } from './payload/collections/PageRegistry';
import { Categories } from './payload/collections/Categories';
import { EmailAssets, EMAIL_ASSET_PREFIX } from './payload/collections/EmailAssets';
import { EmailSignatures } from './payload/collections/EmailSignatures';
import { SignatureTemplates } from './payload/collections/SignatureTemplates';
import { Events } from './payload/collections/Events';
import { Forms } from './payload/collections/Forms';
import { Guides } from './payload/collections/Guides';
import { Industries } from './payload/collections/Industries';
import { ResourceTypes } from './payload/collections/ResourceTypes';
import { Departments } from './payload/collections/Departments';
import { EventPages } from './payload/collections/EventPages';
import { Regions } from './payload/collections/Regions';
import { PressTypes } from './payload/collections/PressTypes';
import { WebinarTypes } from './payload/collections/WebinarTypes';
import { AnalyticsCache } from './payload/collections/AnalyticsCache';
import { ConsentLog } from './payload/collections/ConsentLog';
import { Integrations } from './payload/collections/Integrations';
import { JobLocations } from './payload/collections/JobLocations';
import { Jobs } from './payload/collections/Jobs';
import { KnowledgeBase } from './payload/collections/KnowledgeBase';
import { KnowledgeCategories } from './payload/collections/KnowledgeCategories';
import { Leads } from './payload/collections/Leads';
import { LegalDocuments } from './payload/collections/Legal';
import { Media } from './payload/collections/Media';
import { PartnerApplications } from './payload/collections/PartnerApplications';
import { DealRegistrations } from './payload/collections/DealRegistrations';
import { News } from './payload/collections/News';
import { NewsCategories } from './payload/collections/NewsCategories';
import { Pages } from './payload/collections/Pages';
import { PodcastEpisodes } from './payload/collections/PodcastEpisodes';
import { PreviewAudit } from './payload/collections/PreviewAudit';
import { Redirects } from './payload/collections/Redirects';
import { Resources } from './payload/collections/Resources';
import { CareerApplications } from './payload/collections/CareerApplications';
import { Resumes } from './payload/collections/Resumes';
import { SearchLog } from './payload/collections/SearchLog';
import { Users } from './payload/collections/Users';
import { Webinars } from './payload/collections/Webinars';
import { blogCtaSuggestionEndpoint } from './payload/endpoints/blog-cta-suggestion';
import { catalogImagesEndpoint } from './payload/endpoints/catalog-images';
import { navBadgeCountsEndpoint } from './payload/endpoints/nav-badge-counts';
import { cachePurgeEndpoint } from './payload/endpoints/cache-purge';
import { cacheSearchEndpoint } from './payload/endpoints/cache-search';
import { canonicalCheckEndpoint } from './payload/endpoints/canonical-check';
import { mediaRenameEndpoint } from './payload/endpoints/media-rename';
import { userReassignContentEndpoint } from './payload/endpoints/user-offboard';
import {
  previewRedirectEndpoint,
  previewRevokeEndpoint,
  previewTokenMintEndpoint,
  previewVerifyEndpoint,
} from './payload/endpoints/preview';
import { publishChecklistEndpoint } from './payload/endpoints/publish-checklist';
import { dsarFindEndpoint, dsarDeleteEndpoint } from './payload/endpoints/leads-dsar';
import { retryLeadSyncEndpoint } from './payload/endpoints/retry-lead-sync';
import {
  dashboardsGlobalEndpoint,
  dashboardsGscInspectEndpoint,
  dashboardsGscPerDocEndpoint,
} from './payload/endpoints/dashboards';
import { contentInsightsEndpoint } from './payload/endpoints/content-insights';
import { leadAttributionEndpoint } from './payload/endpoints/lead-attribution';
import { cruxEndpoint, ga4RealtimeEndpoint, pageSpeedEndpoint } from './payload/endpoints/dashboards-advanced';
import { ga4OverviewEndpoint, gscOverviewEndpoint } from './payload/endpoints/dashboards-overview';
import { calcomInboundEndpoint } from './payload/endpoints/integrations-inbound';
import { jsonLdEndpoint, jsonLdPreviewEndpoint } from './payload/endpoints/jsonld';
import { mediaIngestUrlEndpoint } from './payload/endpoints/media-ingest-url';
import { redirectsImportEndpoint } from './payload/endpoints/redirects-import';
import { redirectsRecordHitEndpoint } from './payload/endpoints/redirects-record-hit';
import { robotsEndpoint } from './payload/endpoints/robots';
import { searchAnalyticsEndpoint } from './payload/endpoints/search-analytics';
import { searchQueryEndpoint } from './payload/endpoints/search-query';
import { topicSuggestionsEndpoint } from './payload/endpoints/topic-suggestions';
import {
  imageSitemapEndpoint,
  newsSitemapEndpoint,
  sitemapEndpoint,
} from './payload/endpoints/sitemap';
import { checkBrokenLinksTask } from './payload/jobs/check-broken-links';
import { drainLeadQueueTask } from './payload/jobs/drain-lead-queue';
import { purgeCareerApplicationsTask } from './payload/jobs/purge-career-applications';
import { purgeDealRegistrationsTask } from './payload/jobs/purge-deal-registrations';
import { retryDealSyncTask } from './payload/jobs/retry-deal-sync';
import { retryHrEmailTask } from './payload/jobs/retry-hr-email';
import { purgeConsentLogTask } from './payload/jobs/purge-consent-log';
import { purgeLeadsPiiTask } from './payload/jobs/purge-leads-pii';
import { purgePreviewAuditTask } from './payload/jobs/purge-preview-audit';
import { purgeSearchLogTask } from './payload/jobs/purge-search-log';
import { reindexMeiliTask } from './payload/jobs/reindex-meili';
import { retryWebhookTask } from './payload/jobs/retry-webhook';
import { withCheckIn } from './payload/jobs/check-in';
import { reportServerError } from './payload/hooks/report-server-error';
import { analyticsCachePruneTask } from './payload/jobs/analytics-cache-prune';
import { refreshContentInsightsTask } from './payload/jobs/refresh-content-insights';
import { refreshCruxTask } from './payload/jobs/refresh-crux';
import { syncYoutubeVideosTask } from './payload/jobs/sync-youtube-videos';
import { dashboardRefreshDailyTask } from './payload/jobs/dashboard-refresh-daily';
import { dashboardRefreshFrequentTask } from './payload/jobs/dashboard-refresh-frequent';
import { registerLeadHandlers } from './payload/lib/lead-handlers';
import { wirePreviewControls } from './payload/lib/wire-preview';
// Per-document Analytics tab hidden — re-enable with the .map(wireAnalyticsTab) below.
// import { wireAnalyticsTab } from './payload/lib/wire-analytics-tab';
import { wireCustomFields } from './payload/lib/wire-custom-fields';
import { wireCustomListView } from './payload/lib/wire-custom-list-view';
import { wireExportButton } from './payload/lib/wire-export-button';
import { wirePublishGate } from './payload/lib/wire-publish-gate';
import { wireScopedNav, wireScopedNavGlobal } from './payload/lib/wire-scoped-nav';
import { ImpactStats } from './payload/globals/impactStats';
import { Legal } from './payload/globals/legal';
import { Spotlights } from './payload/globals/spotlights';
import { SeoDefaults } from './payload/globals/seoDefaults';
import { SiteSettings } from './payload/globals/siteSettings';
import { hrOrigin } from './hr/lib/host';

const dirname = path.dirname(fileURLToPath(import.meta.url));

const requireEnv = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const r2EnvComplete = (): boolean =>
  Boolean(
    process.env.R2_ENDPOINT &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET,
  );

const serverURL = process.env.PAYLOAD_PUBLIC_SERVER_URL ?? 'http://localhost:3000';

/**
 * CORS / CSRF allow-list for the admin REST surface. Defaults to the
 * configured serverURL only; PAYLOAD_CORS_ORIGINS lets ops widen it
 * (e.g. add a staging admin origin) without a code change.
 *
 * Public form-submit / search-analytics endpoints have their own
 * narrower CORS gating inside the handlers, so they aren't affected
 * by this list.
 */
const DEFAULT_ADMIN_ALLOWED_ORIGINS = [
  'https://cleanstart.com',
  'https://www.cleanstart.com',
];

const adminAllowedOrigins = (): string[] => {
  const raw = process.env.PAYLOAD_CORS_ORIGINS;
  const listed =
    raw && raw.trim().length > 0
      ? raw
          .split(',')
          .map((s) => s.trim())
          .filter((s) => s.length > 0)
      : [serverURL, ...DEFAULT_ADMIN_ALLOWED_ORIGINS];
  // The hiring portal signs in from its own host, so its origin is always allowed.
  const portal = hrOrigin();
  return Array.from(new Set(portal ? [...listed, portal] : listed));
};

// Top-level folder prefix for all R2 uploads.
// Derived from NODE_ENV so the correct folder is used automatically:
//   next dev   → NODE_ENV=development → 'dev'
//   next start → NODE_ENV=production  → 'web'
// R2_UPLOAD_PREFIX overrides this for staging or special environments.
const r2UploadPrefix: string =
  process.env.R2_UPLOAD_PREFIX ??
  (process.env.NODE_ENV === 'production' ? 'web' : 'dev');

// Storage plugin: enabled only when all four R2 env vars are set so dev
// iteration without R2 still works (Media falls back to the local
// staticDir on the collection). In production, the absence of any of
// these is a misconfiguration we'd rather fail loudly on, so we only
// guard the plugin construction — buildConfig itself still runs.
const storagePlugins = r2EnvComplete()
  ? [
      s3Storage({
        collections: {
          media: {
            prefix: r2UploadPrefix,
            // Serve files directly from the R2 CDN — bypass Payload's
            // /api/media/file proxy so URLs resolve to the public base.
            disablePayloadAccessControl: true,
            generateFileURL: ({ filename, prefix }) => {
              const publicBase = process.env.R2_PUBLIC_BASE ?? '';
              const effectivePrefix = prefix || r2UploadPrefix;
              return `${publicBase}/${effectivePrefix}/${encodeURIComponent(filename)}`;
            },
          },
          resumes: {
            prefix: resumePrefix(),
          },
          // Email assets keep their uploaded filename and a fixed prefix so
          // the CDN URL embedded in already-sent mail never moves. Unlike
          // `media` there is no per-doc prefix field — the value is constant
          // per environment (see EMAIL_ASSET_PREFIX).
          emailAssets: {
            prefix: EMAIL_ASSET_PREFIX,
            disablePayloadAccessControl: true,
            generateFileURL: ({ filename, prefix }) => {
              const publicBase = process.env.R2_PUBLIC_BASE ?? '';
              const effectivePrefix = prefix || EMAIL_ASSET_PREFIX;
              return `${publicBase}/${effectivePrefix}/${encodeURIComponent(filename)}`;
            },
          },
        },
        bucket: requireEnv('R2_BUCKET'),
        config: {
          endpoint: requireEnv('R2_ENDPOINT'),
          credentials: {
            accessKeyId: requireEnv('R2_ACCESS_KEY_ID'),
            secretAccessKey: requireEnv('R2_SECRET_ACCESS_KEY'),
          },
          region: 'auto',
          forcePathStyle: true,
        },
      }),
    ]
  : [];

// Field component paths for the seven field types no collection uses yet.
// They are registered into the import map so they resolve if/when those field
// types appear, without a regenerate. Already baked into the committed
// importMap.js — see GENERATING_IMPORT_MAP below.
const FORWARD_COMPAT_FIELD_PATHS = [
  '@/payload/admin/components/fields/PointField.tsx#PointField',
  '@/payload/admin/components/fields/RadioField.tsx#RadioField',
  '@/payload/admin/components/fields/CollapsibleField.tsx#CollapsibleField',
  '@/payload/admin/components/fields/TabsField.tsx#TabsField',
  '@/payload/admin/components/fields/RowField.tsx#RowField',
  '@/payload/admin/components/fields/JoinField.tsx#JoinField',
  '@/payload/admin/components/fields/CodeField.tsx#CodeField',
] as const;

// `importMap.generators` run ONLY during `payload generate:importmap`. Payload
// does NOT strip generators from the client config (getClientConfig keeps
// `admin.importMap`), so a generator left in the runtime config serializes a
// function into the client `RootProvider` and throws "Functions cannot be
// passed directly to Client Components" on every /admin render. Gate the
// generator to the generate:importmap invocation; the runtime config then
// carries no function and the committed importMap.js already has these paths.
const GENERATING_IMPORT_MAP = process.argv.some(
  (arg) => arg === 'generate:importmap' || arg.endsWith(':importmap'),
);

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
      generators: GENERATING_IMPORT_MAP
        ? [
            ({ addToImportMap }) => {
              for (const p of FORWARD_COMPAT_FIELD_PATHS) {
                addToImportMap(p);
              }
            },
          ]
        : [],
    },
    components: {
      actions: [
        './payload/admin/components/SkipLink.tsx#SkipLink',
        './payload/admin/components/SaveShortcut.tsx#SaveShortcut',
        // Global cross-collection helper — after every failed save /
        // publish attempt it scrolls the first invalid field into view
        // and pulses it. Lives in `actions` rather than per-collection
        // `beforeDocumentControls` so it applies to taxonomy collections
        // (authors, categories, …) outside the publish-gate set too.
        './payload/admin/components/ScrollToInvalidField.tsx#ScrollToInvalidField',
        './payload/admin/components/CommandPalette.tsx#CommandPalette',
        './payload/admin/components/FieldDescriptionTooltip.tsx#FieldDescriptionTooltip',
        // SavedStateIndicator — floating "Saved X ago" chip in the
        // bottom-right corner. Re-enabled: it is a trust signal on par
        // with Webflow/Notion/Linear. Renders position:fixed so it
        // interferes with nothing else in the doc-controls strip.
        './payload/admin/components/SavedStateIndicator.tsx#SavedStateIndicator',
        './payload/admin/components/NavBadges.tsx#NavBadges',
        './payload/admin/components/NavGroupPersistence.tsx#NavGroupPersistence',
        './payload/admin/components/EditorFullscreenToggle.tsx#EditorFullscreenToggle',
        './payload/admin/components/ShortcutHelpDialog.tsx#ShortcutHelpDialog',
        // ListCellEnhancer removed — list-cell formatting now uses
        // React-rendered Cell components (DateCell / BooleanChipCell /
        // BytesCell) wired in wire-custom-fields.ts. The old approach
        // rewrote cell DOM via a global MutationObserver and crashed
        // React's reconciler on sort (removeChild NotFoundError).
        './payload/admin/components/ToastBus.tsx#ToastBus',
        './payload/admin/components/BackButtonFix.tsx#BackButtonFix',
        // Note: SchedulePublishDialog is NOT mounted here as a global action.
        // The Cmd/Ctrl-Shift-S shortcut is wired inside CmsPublishButton so
        // only one dialog instance ever mounts, eliminating the duplicate-
        // dialog race when the shortcut fires while the controlled instance
        // is already open.
      ],
      afterNavLinks: [
        './payload/admin/components/UserMenu.tsx#UserMenu',
        './payload/admin/components/EventRegistrationsNavLink.tsx#EventRegistrationsNavLink',
        './payload/admin/components/AnalyticsNavLink.tsx#AnalyticsNavLink',
        // Mounted here (inside the nav) rather than in `actions` so the
        // sidebar auto-collapse policy runs on every admin page — the
        // custom document-edit chrome (CmsEditView) doesn't render the
        // `actions` slot, so an actions-mounted policy never ran on
        // editor views.
        './payload/admin/components/NavOpenOnDesktop.tsx#NavOpenOnDesktop',
        // Resizable + collapsible SEO/meta rail on document edit views.
        // Mounted in the nav (like NavOpenOnDesktop) so it renders on every
        // admin page; it's a DOM enhancer that self-activates only when an
        // edit-view sidebar (`.document-fields--has-sidebar`) is present.
        './payload/admin/components/DocSidebarResizer.tsx#DocSidebarResizer',
      ],
      beforeNavLinks: ['./payload/admin/components/SidebarHeader.tsx#SidebarHeader'],
      // Wave 5 — branded hero injected above the stock LoginForm. Full
      // login-route replacement waits for the 2FA backend (Phase I).
      beforeLogin: ['./payload/admin/components/auth/CmsLoginHero.tsx#CmsLoginHero'],
      afterLogin: ['./payload/admin/components/auth/CmsLoginFooter.tsx#CmsLoginFooter'],
      graphics: {
        Logo: './payload/admin/Logo.tsx#Logo',
        Icon: './payload/admin/Icon.tsx#Icon',
      },
      views: {
        dashboard: {
          Component:
            './payload/admin/components/Dashboard/Dashboard.tsx#Dashboard',
        },
        // Wave 5 — replaces the stock /admin/account screen with our
        // own profile + password + reserved-2FA layout.
        account: {
          Component:
            './payload/admin/components/auth/CmsAccountView.tsx#CmsAccountView',
        },
        // Phase J2 — dedicated filterable analytics page (GA4 + GSC).
        analytics: {
          Component: './payload/admin/components/Analytics/AnalyticsView.tsx#AnalyticsView',
          path: '/analytics',
        },
        // Phase 3 — content-joined intelligence (decay, leaderboards, etc.).
        contentInsights: {
          Component: './payload/admin/components/ContentInsights/ContentInsightsView.tsx#ContentInsightsView',
          path: '/content-insights',
        },
        // Marketing lead-attribution report (channel / campaign / landing page).
        leadAttribution: {
          Component:
            './payload/admin/components/LeadAttribution/LeadAttributionView.tsx#LeadAttributionView',
          path: '/lead-attribution',
        },
        // Registrations for the events on events.cleanstart.com: pick an event, search, delete, export.
        eventRegistrations: {
          Component:
            './payload/admin/components/EventRegistrations/EventRegistrationsView.tsx#EventRegistrationsView',
          path: '/event-registrations',
        },
        // On-demand ISR cache purge — global + custom path/tag (admin-only).
        cache: {
          Component: './payload/admin/components/cache/CacheView.tsx#CacheView',
          path: '/cache',
        },
      },
    },
    meta: {
      title: 'CleanStart CMS',
      titleSuffix: ' — CleanStart CMS',
      description:
        'CleanStart CMS — content, leads, and publishing for cleanstart.com.',
      icons: [
        {
          type: 'image/svg+xml',
          rel: 'icon',
          url: '/icon.svg',
        },
      ],
    },
  },
  collections: [
    // Array order drives the order *within* each sidebar group; the
    // group strings on each collection drive the grouping itself, and
    // the visual group order is the flex `order` in _nav.scss. This
    // array is laid out group-by-group in that same visual order
    // (Content → Taxonomies → Marketing → SEO → Recruiting → System)
    // with each group internally ordered by editor frequency-of-use.
    // (Globals + SEO defaults live in the `globals` array below.)

    // Content — articles lead (highest publishing velocity); Media sits
    // with the production workflow; reference records (About galleries,
    // Authors) trail.
    Blogs,
    Advisories,
    VideoTopics,
    News,
    Guides,
    CaseStudies,
    Videos,
    KnowledgeBase,
    LegalDocuments,
    Resources,
    Events,
    EventPages,
    Webinars,
    PodcastEpisodes,
    Jobs,
    Media,
    Pages,
    AboutGalleries,
    Authors,

    // Taxonomies — mirror the content types they classify.
    Categories,
    NewsCategories,
    KnowledgeCategories,
    JobLocations,
    Industries,
    ResourceTypes,
    Departments,
    Regions,
    PressTypes,
    WebinarTypes,

    // Marketing — Leads (daily inbox) before Forms (one-time setup).
    Leads,
    Forms,
    PartnerApplications,
    DealRegistrations,

    // Brand — outbound email identity. Signatures are the daily object;
    // Templates and Email Assets are set-and-forget infrastructure behind them.
    EmailSignatures,
    SignatureTemplates,
    EmailAssets,

    // SEO — the SEO editor's toolkit. Redirects (every slug change) and
    // broken-link reports; SEO defaults global trails in the `globals`
    // array but renders in this same group.
    Redirects,
    BrokenLinks,
    PageRegistry,

    // Recruiting — Applications are the primary object; Resumes are the
    // attachment on them.
    CareerApplications,
    Resumes,

    // System — human-facing admin first, machine-only logs last.
    Users,
    Integrations,
    PreviewAudit,
    SearchLog,
    AuditLog,
    ConsentLog,
    AnalyticsCache,
    WebhookDeadLetter,
  ]
    .map(wirePublishGate)
    .map(wirePreviewControls)
    .map(wireCustomListView)
    .map(wireExportButton)
    // Departmental roles (hr/events) get a nav scoped to their domain only.
    .map(wireScopedNav)
    // Per-document Analytics tab hidden — re-enable by uncommenting this and its import.
    // .map(wireAnalyticsTab)
    .map(wireCustomFields),
  // Within-group order for the Globals group: settings → mega-menu spotlights →
  // impact stats → legal. SeoDefaults is grouped under 'SEO' (renders in the SEO
  // group, after the Redirects/BrokenLinks collections). (mainNav/footerNav/
  // announcements globals were removed 2026-06-22 — the live site hardcodes
  // nav/footer and has no banner, so they were dead.)
  globals: [SiteSettings, ImpactStats, Spotlights, Legal, SeoDefaults]
    .map(wireCustomFields)
    .map(wireScopedNavGlobal),
  endpoints: [
    jsonLdEndpoint,
    jsonLdPreviewEndpoint,
    sitemapEndpoint,
    newsSitemapEndpoint,
    imageSitemapEndpoint,
    robotsEndpoint,
    mediaIngestUrlEndpoint,
    mediaRenameEndpoint,
    redirectsImportEndpoint,
    redirectsRecordHitEndpoint,
    canonicalCheckEndpoint,
    cachePurgeEndpoint,
    blogCtaSuggestionEndpoint,
    catalogImagesEndpoint,
    navBadgeCountsEndpoint,
    cacheSearchEndpoint,
    searchQueryEndpoint,
    searchAnalyticsEndpoint,
    topicSuggestionsEndpoint,
    userReassignContentEndpoint,
    publishChecklistEndpoint,
    dsarFindEndpoint,
    dsarDeleteEndpoint,
    retryLeadSyncEndpoint,
    previewTokenMintEndpoint,
    previewVerifyEndpoint,
    previewRevokeEndpoint,
    previewRedirectEndpoint,
    // Exact-path overview endpoints MUST be registered before the
    // `/dashboards/:provider` param route below, or that route matches
    // `/dashboards/ga4-overview` (:provider="ga4-overview") first and 400s.
    ga4OverviewEndpoint,
    gscOverviewEndpoint,
    cruxEndpoint,
    pageSpeedEndpoint,
    ga4RealtimeEndpoint,
    dashboardsGlobalEndpoint,
    dashboardsGscPerDocEndpoint,
    dashboardsGscInspectEndpoint,
    contentInsightsEndpoint,
    leadAttributionEndpoint,
    calcomInboundEndpoint,
  ],
  hooks: {
    afterError: [reportServerError],
  },
  jobs: {
    // Admin-only job queue: see payload/access/jobs.ts for why every signed-in user must not reach it.
    access: {
      run: jobsEndpointAccess,
      queue: jobsEndpointAccess,
      cancel: jobsEndpointAccess,
    },
    jobsCollectionOverrides,
    tasks: [
      drainLeadQueueTask,
      purgeSearchLogTask,
      purgeLeadsPiiTask,
      purgeCareerApplicationsTask,
      purgeConsentLogTask,
      purgePreviewAuditTask,
      checkBrokenLinksTask,
      retryWebhookTask,
      reindexMeiliTask,
      dashboardRefreshFrequentTask,
      dashboardRefreshDailyTask,
      analyticsCachePruneTask,
      retryDealSyncTask,
      retryHrEmailTask,
      purgeDealRegistrationsTask,
      refreshContentInsightsTask,
      refreshCruxTask,
      syncYoutubeVideosTask,
    ].map(withStuckJobRelease).map(withCheckIn),
    autoRun: [
      {
        cron: '*/5 * * * *', // every 5 minutes
        queue: 'leadQueueDrain',
      },
      {
        cron: '*/5 * * * *', // every 5 minutes — retry failed webhook deliveries
        queue: 'webhookRetry',
      },
      {
        cron: '0 3 * * *', // daily at 03:00 UTC — searchLog 90-day retention
        queue: 'searchLogPurge',
      },
      {
        cron: '15 3 * * *', // daily at 03:15 UTC — leads PII 365-day redaction
        queue: 'leadsPiiPurge',
      },
      {
        cron: '30 3 * * *', // daily at 03:30 UTC — previewAudit 90-day retention
        queue: 'previewAuditPurge',
      },
      {
        cron: '45 3 * * *', // daily at 03:45 UTC — career-applications PII + resume 365-day purge
        queue: 'careerApplicationsPurge',
      },
      {
        cron: '0 4 * * *', // daily at 04:00 UTC — consentLog 24-month retention
        queue: 'consentLogPurge',
      },
      {
        cron: '30 4 * * *', // daily at 04:30 UTC — broken-link scan
        queue: 'brokenLinksScan',
      },
      {
        cron: '0 5 * * *', // daily at 05:00 UTC — Meilisearch drift check + self-healing
        queue: 'meiliReindex',
      },
      {
        cron: '*/15 * * * *', // every 15 minutes: Cloudflare Web Analytics dashboard cache refresh
        queue: 'dashboardRefreshFrequent',
      },
      {
        cron: '30 18 * * *', // daily at midnight IST (18:30 UTC): GSC, GA4 and Clarity dashboard cache refresh
        queue: 'dashboardRefreshDaily',
      },
      {
        cron: '0 7 * * *', // daily at 07:00 UTC — analyticsCache 90-day prune
        queue: 'analyticsCachePrune',
      },
      {
        cron: '*/10 * * * *', // every 10 minutes — re-attempt failed deal-registration HubSpot Deal sync
        queue: 'dealSyncRetry',
      },
      {
        cron: '*/10 * * * *', // every 10 minutes: re-send careers HR emails whose first send failed
        queue: 'hrEmailRetry',
      },
      {
        cron: '30 3 * * *', // daily at 03:30 UTC — deal-registration PII 365-day redaction
        queue: 'dealRegistrationsPurge',
      },
      {
        cron: '0 19 * * *', // daily at 00:30 IST (19:00 UTC): content-insights snapshot rebuild (after GSC refresh)
        queue: 'contentInsightsRefresh',
      },
      {
        cron: '45 18 * * 0', // weekly, Monday 00:15 IST (Sunday 18:45 UTC): Core Web Vitals (CrUX) cache
        queue: 'cruxRefresh',
      },
      {
        cron: '7 * * * *', // hourly at :07 UTC — YouTube channel sync (new uploads become needs-review drafts)
        queue: 'youtubeVideosSync',
      },
      {
        cron: '* * * * *', // every minute — Payload built-in schedulePublish jobs land in the `default` queue; wait_until gates actual execution
        queue: 'default',
      },
    ],
    // Positive opt-in: cron tasks register only when PAYLOAD_AUTO_RUN
    // is exactly 'true'. Vitest worker subprocesses (and CI runners
    // that fork the process) inherit the parent env but rarely have
    // this set, so the lead-queue drain / PII purge / broken-link scan
    // can't spuriously fire during tests.
    shouldAutoRun: () => process.env.PAYLOAD_AUTO_RUN === 'true',
  },
  plugins: storagePlugins,
  onInit: () => {
    registerLeadHandlers();
  },
  editor: cleanstartLexicalEditor(),
  secret: requireEnv('PAYLOAD_SECRET'),
  serverURL,
  cors: adminAllowedOrigins(),
  csrf: adminAllowedOrigins(),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  email: brevoEmailAdapter,
  db: postgresAdapter({
    pool: {
      connectionString: requireEnv('DATABASE_URI'),
      // `pg` defaults to max: 10, which is under what a single admin page
      // needs (the dashboard issues ~20 concurrent counts). The ceiling must
      // still sit below the server's `max_connections`, which is 20 in
      // production, not Postgres's default of 100. See lib/db-pool.ts.
      max: resolveDbPoolMax(process.env.DB_POOL_MAX),
      // Recycle idle connections so a burst doesn't pin the whole pool open
      // for the rest of the process's life.
      idleTimeoutMillis: 30_000,
      // Fail a checkout that can't be served rather than hanging the
      // request forever when the pool really is exhausted.
      connectionTimeoutMillis: 10_000,
    },
    // Migrations are authoritative in staging / prod / CI. Local dev
    // keeps `push: true` so editors can iterate on collection shape
    // without minting a migration on every save — the change is then
    // captured via `pnpm migrate:create <name>` when it settles. See
    // src/payload/migrations/README.md.
    //
    // Escape hatch: `PAYLOAD_DB_PUSH=force` enables push even in
    // production. Reserve for one-time schema-drift recovery when
    // migrations have fallen behind source. Set once, deploy, verify
    // schema, then unset and redeploy. Leaving it on in prod silently
    // overrides migrations every boot.
    push:
      process.env.PAYLOAD_DB_PUSH === 'force' ||
      (process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_DB_PUSH !== 'false'),
  }),
  sharp,
  graphQL: {
    disable: true,
  },
});
