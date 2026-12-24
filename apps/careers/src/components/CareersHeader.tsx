import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Container } from "@/components/layout";

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#33BAEC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0820]";

export function CareersHeader(): ReactNode {
  return (
    <header className="relative z-20 bg-[#0B0820] text-white">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4 md:h-[72px]">
          <Link
            href="/"
            aria-label="CleanStart Careers home"
            className={`flex min-h-11 shrink-0 items-center gap-3 rounded-sm ${FOCUS_RING}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/cleanstart-logo.png"
              alt="CleanStart"
              width={153}
              height={32}
              loading="eager"
              decoding="async"
              className="h-7 w-auto object-contain"
            />
            <span
              className="border-l border-white/25 pl-3 text-white/80"
              style={{ fontSize: "var(--fs-caption)", fontWeight: 500 }}
            >
              Careers
            </span>
          </Link>

          <nav aria-label="Careers" className="flex items-center gap-2 sm:gap-5">
            <a
              href="https://www.cleanstart.com"
              className={`hidden min-h-11 items-center rounded-sm text-white/80 transition-colors duration-200 hover:text-white sm:inline-flex ${FOCUS_RING}`}
              style={{ fontSize: "var(--fs-caption)", fontWeight: 500 }}
            >
              <ArrowLeft aria-hidden="true" className="mr-1.5 size-4" strokeWidth={2} />
              Back to cleanstart.com
            </a>
          </nav>
        </div>
      </Container>
    </header>
  );
}
