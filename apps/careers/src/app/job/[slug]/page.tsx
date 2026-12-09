import type { Metadata } from "next";
import { JobDetail } from "@/components/sections/careers/JobDetail";
import { mediaUrl } from "@/lib/blog";
import {
  jobDepartment,
  getJobBySlug,
  getJobSlugs,
  locationDisplay,
} from "@/lib/jobs";
import { buildPageMetadata } from "@/lib/seo/canonical";
import { resolveCmsSeo } from "@/lib/seo/cms-seo";
import { effectiveModifiedAt } from "@/lib/published-date";

interface CareerDetailPageProps {
  params: Promise<{ slug: string }>;
}

// Slugs not returned here still render on first request, then cache (ISR).
export const dynamicParams = true;

/** Pre-render every published job; degrade to on-demand if CMS is down at build. */
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  try {
    return (await getJobSlugs()).map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: CareerDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) {
    return buildPageMetadata({
      title: "Career opening",
      description: "Open role at CleanStart.",
      path: `/job/${slug}`,
      noindex: true,
    });
  }
  const departmentLabel = jobDepartment(job)?.name ?? null;
  const descriptionParts = [
    `Apply for the ${job.title} role at CleanStart`,
    departmentLabel ? `in ${departmentLabel}` : null,
    `(${locationDisplay(job)})`,
  ].filter(Boolean);
  // Prefer the editor's SEO override (imported verbatim from Webflow) and fall
  // back to the role title / templated description, mirroring the other detail
  // routes (blogs, news, guides, events).
  const seo = resolveCmsSeo(job.seo, { absolutize: mediaUrl });
  return buildPageMetadata({
    title: seo.title ?? job.title,
    eyebrow: "Careers",
    description: seo.description ?? descriptionParts.join(" "),
    path: `/job/${job.slug}`,
    type: "article",
    modifiedTime: effectiveModifiedAt(job),
    noindex: seo.noindex || job.hiringStatus === "closed",
    nofollow: seo.nofollow,
    ...(seo.canonicalUrl ? { canonicalUrl: seo.canonicalUrl } : {}),
    ...(seo.image ? { image: seo.image } : {}),
  });
}

export default async function CareerDetailPage({
  params,
}: CareerDetailPageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  return (
    <main id="main-content">
      <JobDetail slug={slug} />
    </main>
  );
}
