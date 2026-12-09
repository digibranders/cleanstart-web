import type { MetadataRoute } from "next";
import { fetchCMS } from "@/lib/cms-fetch";
import { effectiveModifiedAt } from "@/lib/published-date";
import { SITE_URL } from "@/lib/seo/canonical";
import { isIndexingAllowed } from "@/lib/seo/indexing";

/** Same filter and field set as the jobs block of apps/web/src/app/sitemap.ts. */
const JOBS_QUERY =
  "where[_status][equals]=published&where[hiringStatus][equals]=open&depth=0&limit=1000" +
  "&select[slug]=true&select[contentUpdatedAt]=true&select[publishedAt]=true" +
  "&select[displayPublishedAt]=true&select[publicationDate]=true&select[seo]=true";

type JobDoc = {
  slug: string;
  contentUpdatedAt?: string | null;
  publishedAt?: string | null;
  displayPublishedAt?: string | null;
  publicationDate?: string | null;
  seo?: { indexable?: string | null } | null;
};

// Rendered per request, as on www: a prerendered sitemap route is not reachable by revalidatePath.
export const dynamic = "force-dynamic";

// A failed CMS read throws on purpose: a 5xx makes crawlers keep their last good copy.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexingAllowed()) return [];

  const data = await fetchCMS<{ docs: JobDoc[] }>(`/api/jobs?${JOBS_QUERY}`, {
    revalidateSeconds: 3600,
    tags: ["sitemap:jobs"],
  });
  const jobs = (data.docs ?? []).filter((j) => !j.seo?.indexable || j.seo.indexable === "index");

  return [
    { url: SITE_URL },
    ...jobs.map((j) => {
      const modified = effectiveModifiedAt(j);
      return {
        url: `${SITE_URL}/job/${j.slug}`,
        ...(modified ? { lastModified: new Date(modified) } : {}),
      };
    }),
  ];
}
