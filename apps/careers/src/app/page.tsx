import type { Metadata } from "next";
import { Suspense } from "react";
import { CareersBrowser } from "@/components/sections/careers/CareersBrowser";
import {
  CareersContent,
  selectJobs,
} from "@/components/sections/careers/CareersContent";
import { getJobLocations, getJobs, type JobLocation } from "@/lib/jobs";
import { buildListingMetadata } from "@/lib/seo/canonical";
import { JsonLd, breadcrumbSchema, itemListSchema } from "@/lib/seo/jsonld";

export const revalidate = 21600; // 6h ISR fallback; on-demand publish revalidation keeps this fresh

const TITLE = "Software Supply Chain Security Jobs | CleanStart Careers";
const DESCRIPTION =
  "Join CleanStart and help secure the software supply chain. See open roles in security, engineering, and compliance at a growing cybersecurity company.";

export function generateMetadata(): Metadata {
  return buildListingMetadata({ title: TITLE, description: DESCRIPTION, basePath: "/", eyebrow: "Careers" });
}

/**
 * Same static-listing pattern as apps/web /careers: the full job set is fetched
 * once, filtering and pagination run on the client, and the Suspense fallback is
 * the server-rendered unfiltered first page so crawlers get real HTML.
 */
export default async function CareersListingPage(): Promise<React.ReactElement> {
  const emptyResponse = {
    docs: [],
    hasNextPage: false,
    page: 1,
    totalDocs: 0,
    totalPages: 1,
  };
  const [jobsRes, locations] = await Promise.all([
    getJobs({ limit: 1000 }).catch(() => emptyResponse),
    getJobLocations().catch((): JobLocation[] => []),
  ]);

  const allJobs = jobsRes.docs;
  const initial = selectJobs(
    allJobs,
    { department: "", location: "", search: "", status: "open", page: 1 },
    locations,
  );

  return (
    <>
      <JsonLd id="careers-breadcrumbs" data={breadcrumbSchema([{ name: "Careers" }])} />
      {allJobs.length > 0 && (
        <JsonLd
          id="careers-list"
          data={itemListSchema(
            "CleanStart Open Roles",
            "/",
            allJobs.map((j) => ({ name: j.title, path: `/job/${j.slug}` })),
          )}
        />
      )}
      {/* Clips the listing's background decor, which www's footer slot used to cover. `clip`, not `hidden`: hidden makes this div the sticky scroll container and the filter sidebar stops sticking. */}
      <div id="open-roles" className="relative overflow-clip">
        <Suspense
          fallback={
            <CareersContent
              jobs={initial.jobs}
              availableDepartments={initial.availableDepartments}
              availableLocations={initial.availableLocations}
              hasActiveFilter={false}
              activeDepartment=""
              activeLocation=""
              searchQuery=""
              currentPage={initial.currentPage}
              totalPages={initial.totalPages}
            />
          }
        >
          <CareersBrowser allJobs={allJobs} locations={locations} />
        </Suspense>
      </div>
    </>
  );
}
