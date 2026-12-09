import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ThankYouContent } from "@/components/sections/thank-you/ThankYouContent";
import { ThankYouTracker } from "@/components/sections/thank-you/ThankYouTracker";
import { buildPageMetadata } from "@/lib/seo/canonical";
import { THANK_YOU_CONTENT } from "@/lib/thank-you/content";

// The only form on this site is the job application; every other type is a www page.
const TYPE = "job-application";

export const dynamicParams = false;

export function generateStaticParams(): { type: string }[] {
  return [{ type: TYPE }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  if (type !== TYPE) return { robots: { index: false, follow: true } };
  const content = THANK_YOU_CONTENT[TYPE];
  return buildPageMetadata({
    title: content.metaTitle,
    description: content.metaDescription,
    path: `/thank-you/${TYPE}`,
    noindex: true,
  });
}

export default async function ThankYouPage({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<React.ReactElement> {
  const { type } = await params;
  if (type !== TYPE) notFound();

  return (
    <main id="main-content">
      <ThankYouTracker type={TYPE} />
      <ThankYouContent content={THANK_YOU_CONTENT[TYPE]} />
    </main>
  );
}
