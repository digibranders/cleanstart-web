import type { CwvMetric, CwvRating, LabResult } from '../../dashboards/overview-types';
import type { CruxCredentials } from '../credentials';

export type Strategy = 'mobile' | 'desktop';

/**
 * Turns a pasted path or URL into one of our own https pages, or null. This is
 * the boundary that stops the API key being spent on someone else's site.
 */
export const resolvePageUrl = (input: string, origin: string): string | null => {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const ownHosts = [new URL(origin).hostname, 'cleanstart.com', 'careers.cleanstart.com'];
    // "www.cleanstart.com/x" has no scheme, so URL() would read it as a path on our own site.
    const bare = ownHosts.includes((raw.split(/[/?#]/)[0] ?? '').toLowerCase());
    const url = new URL(bare ? `https://${raw}` : raw, origin);
    // The apex redirects, and Google keeps visitor data under the final address.
    if (url.hostname === 'cleanstart.com') url.hostname = new URL(origin).hostname;
    if (url.protocol !== 'https:' || url.port || !ownHosts.includes(url.hostname)) return null;
    return `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
};

interface Audit {
  score: number | null;
  title: string;
  numericValue?: number;
  displayValue?: string;
  metricSavings?: Record<string, number>;
}

export interface LighthouseResult {
  runtimeError?: { code?: string };
  categories?: {
    performance?: { score: number | null; auditRefs: Array<{ id: string; group?: string }> };
  };
  audits?: Record<string, Audit>;
}

// Lighthouse's own score bands; its lab metrics do not share the field thresholds.
const rateScore = (score: number): CwvRating =>
  score >= 0.9 ? 'good' : score >= 0.5 ? 'needs-improvement' : 'poor';

const labMetric = (audit: Audit | undefined): CwvMetric | null =>
  typeof audit?.numericValue === 'number' && typeof audit.score === 'number'
    ? { p75: audit.numericValue, rating: rateScore(audit.score) }
    : null;

const saving = (audit: Audit): number =>
  Object.values(audit.metricSavings ?? {}).reduce((sum, n) => sum + n, 0);

export const mapLighthouse = (lh: LighthouseResult | undefined): LabResult | null => {
  const perf = lh?.categories?.performance;
  if (!lh || lh.runtimeError?.code || typeof perf?.score !== 'number') return null;
  const audits = lh.audits ?? {};
  const fixes = perf.auditRefs
    .filter((ref) => ref.group === 'insights' || ref.group === 'diagnostics')
    .map((ref) => audits[ref.id])
    .filter((a): a is Audit => typeof a?.score === 'number' && a.score < 0.9)
    .sort((a, b) => saving(b) - saving(a))
    .slice(0, 5)
    .map((a) => ({ title: a.title, detail: a.displayValue ?? null }));
  return {
    score: Math.round(perf.score * 100),
    lcp: labMetric(audits['largest-contentful-paint']),
    tbt: labMetric(audits['total-blocking-time']),
    cls: labMetric(audits['cumulative-layout-shift']),
    fixes,
  };
};

/** One live Lighthouse run through the PageSpeed Insights API (about 20 to 40 seconds). */
export const fetchLab = async (
  creds: CruxCredentials,
  url: string,
  strategy: Strategy,
): Promise<LabResult | null> => {
  const qs = new URLSearchParams({ url, strategy, category: 'performance', key: creds.apiKey });
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${qs}`, {
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { lighthouseResult?: LighthouseResult };
  return mapLighthouse(body.lighthouseResult);
};
