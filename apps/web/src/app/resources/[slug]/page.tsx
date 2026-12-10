import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Header } from "@/components/nav/Header";
import { Footer } from "@/components/sections/Footer";
import { FadeUp } from "@/components/ui/FadeUp";
import { ResourceDetailHero } from "@/components/sections/resource/ResourceDetailHero";
import { ResourceDetailContent } from "@/components/sections/resource/ResourceDetailContent";
import {
  getResourceBySlug,
  getResourceBySlugDraft,
  getResourceSlugs,
  mediaUrl,
  resolveResourceTypeLabel,
} from "@/lib/resources";
import { highlightLexical } from "@/lib/highlightLexical";
import { resolveLexicalCtas } from "@/lib/lexical-cta";
import { resolveLexicalVideos } from "@/lib/lexical-videos";
import { ogImageUrl } from "@/lib/seo/og";
import { buildPageMetadata } from "@/lib/seo/canonical";
import { resolveCmsSeo } from "@/lib/seo/cms-seo";
import { effectivePublishedAt } from "@/lib/published-date";
import {
  articleSchema,
  breadcrumbSchema,
  breadcrumbTrail,
} from "@/lib/seo/jsonld";
import { JsonLdGraph } from "@/components/JsonLdGraph";
import { buildPageGraph, seoOverride } from "@/lib/seo/compose-page";

interface ResourceDetailPageProps {
  params: Promise<{ slug: string }>;
}

// Slugs not returned here still render on first request, then cache (ISR).
export const dynamicParams = true;

/** Pre-render every published resource; degrade to on-demand if CMS is down at build. */
export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  try {
    const slugs = await getResourceSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: ResourceDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resource = await getResourceBySlug(slug);
  if (!resource) {
    return buildPageMetadata({
      title: "Resource",
      description: "CleanStart resource.",
      path: `/resources/${slug}`,
      noindex: true,
    });
  }
  // The share image is the hero image. It used to fall back to `asset`, which
  // is the downloadable file: a PDF is not an image, so social cards broke, and
  // on a gated resource it published the direct link to the file.
  const heroAbsolute = mediaUrl(resource.heroImage?.url);
  const seo = resolveCmsSeo(resource.seo, { absolutize: mediaUrl });
  return buildPageMetadata({
    title: seo.title ?? resource.title,
    description:
      seo.description ??
      resource.summary ??
      "Whitepapers, reports, datasheets, and case studies from CleanStart.",
    path: `/resources/${resource.slug}`,
    eyebrow: resolveResourceTypeLabel(resource),
    type: "article",
    publishedTime: effectivePublishedAt(resource) ?? resource.publishedAt ?? undefined,
    ...(seo.noindex ? { noindex: true, nofollow: seo.nofollow } : {}),
    ...(seo.canonicalUrl ? { canonicalUrl: seo.canonicalUrl } : {}),
    ...(seo.image
      ? { image: seo.image }
      : heroAbsolute && resource.heroImage
        ? {
            image: {
              url: heroAbsolute,
              width: resource.heroImage.width,
              height: resource.heroImage.height,
              alt: resource.heroImage.alt ?? resource.title,
            },
          }
        : {}),
  });
}

export async function renderResourceDetail({
  slug,
  draft = false,
}: {
  slug: string;
  draft?: boolean;
}): Promise<React.ReactElement> {
  const resource = draft
    ? await getResourceBySlugDraft(slug)
    : await getResourceBySlug(slug);
  if (!resource) notFound();

  const heroAbsolute = mediaUrl(resource.heroImage?.url);

  const jsonLd = (
    <JsonLdGraph
      id={`resource-jsonld-${resource.slug}`}
      graph={buildPageGraph({
        nodes: [
          breadcrumbSchema(breadcrumbTrail("resource", { title: resource.title })),
          articleSchema({
            title: resource.title,
            description: resource.summary ?? undefined,
            path: `/resources/${resource.slug}`,
            publishedAt: effectivePublishedAt(resource) ?? resource.publishedAt ?? undefined,
            imageUrl: heroAbsolute ?? ogImageUrl({ title: resource.title }),
            type: resolveResourceTypeLabel(resource),
          }),
        ],
        override: seoOverride(resource.seo),
      })}
    />
  );

  const highlightedBody = await highlightLexical(resource.body ?? null).then(resolveLexicalVideos).then(resolveLexicalCtas);
  const resourceWithHighlighted = { ...resource, body: highlightedBody ?? null };

  return (
    <>
      {jsonLd}
      <Header />
      <main
        id="main-content"
        style={{
          background:
            "linear-gradient(180deg, #151021 0%, #10123E 22%, #131E8F 48%, #471EC0 72%, #471FC3 100%)",
        }}
      >
        <ResourceDetailHero resource={resource} />

        <FadeUp>
          <ResourceDetailContent resource={resourceWithHighlighted} />
        </FadeUp>

      </main>
      <Footer />
    </>
  );
}

export default async function ResourceDetailPage({
  params,
}: ResourceDetailPageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  return renderResourceDetail({ slug });
}
