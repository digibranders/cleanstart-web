import Link from "next/link";
import type { Job } from "@/lib/jobs";
import { careersListingHref } from "@/lib/jobs-utils";
import { Pagination } from "@/components/ui/Pagination";
import { JobCard } from "./JobCard";
import { RevealStagger, RevealItem } from "@/components/ui/Reveal";

interface JobsListProps {
  jobs: Job[];
  hasActiveFilter: boolean;
  currentPage: number;
  totalPages: number;
  activeDepartment: string;
  activeLocation: string;
  searchQuery: string;
}

function buildPageHref(
  page: number,
  activeDepartment: string,
  activeLocation: string,
  searchQuery: string,
): string {
  const params = new URLSearchParams();
  if (activeDepartment) params.set("department", activeDepartment);
  if (activeLocation) params.set("location", activeLocation);
  if (searchQuery) params.set("q", searchQuery);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return careersListingHref(qs);
}

export function JobsList({
  jobs,
  hasActiveFilter,
  currentPage,
  totalPages,
  activeDepartment,
  activeLocation,
  searchQuery,
}: JobsListProps): React.ReactElement {
  if (jobs.length === 0) {
    return (
      <div
        className="flex-1 flex flex-col items-center justify-center gap-4 text-center"
        style={{ minHeight: "320px" }}
      >
        <h2
          className="font-display"
          style={{
            fontSize: "var(--fs-h5)",
            fontWeight: 600,
            lineHeight: 1.3,
            letterSpacing: "-0.02em",
            color: "#111",
          }}
        >
          {hasActiveFilter ? "No roles match your search" : "No open roles right now"}
        </h2>
        <p
          className="font-sans max-w-[44ch]"
          style={{
            fontSize: "var(--fs-body)",
            lineHeight: 1.5,
            color: "rgba(17,17,17,0.65)",
          }}
        >
          {hasActiveFilter
            ? "Try a different keyword, department or location."
            : "New roles are posted here as soon as they open. Check back soon."}
        </p>
        {hasActiveFilter ? (
          <Link
            href={careersListingHref()}
            className="inline-flex items-center justify-center font-sans text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#33BAEC] focus-visible:outline-offset-[3px]"
            style={{
              height: "44px",
              padding: "0 20px",
              borderRadius: "10px",
              background: "#4a3bf1",
              fontSize: "var(--fs-body-sm)",
              fontWeight: 500,
            }}
          >
            Clear filters
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-4">
      <RevealStagger className="flex flex-col gap-4">
        {jobs.map((job) => (
          <RevealItem key={job.id}>
            <JobCard job={job} />
          </RevealItem>
        ))}
      </RevealStagger>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        buildHref={(p) =>
          buildPageHref(p, activeDepartment, activeLocation, searchQuery)
        }
      />
    </div>
  );
}
