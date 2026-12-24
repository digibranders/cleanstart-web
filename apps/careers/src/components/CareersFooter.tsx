import type { ReactNode } from "react";

import { CookiePreferencesButton } from "@/components/consent";
import { Container } from "@/components/layout";
import { sectionIndexHref } from "@/lib/nav/section-index";

const WWW = "https://www.cleanstart.com";

const FOOTER_LINKS = [
  { label: "How we work", href: `${WWW}/teams` },
  { label: "About us", href: `${WWW}/about-us` },
  { label: "Legal", href: `${WWW}${sectionIndexHref("/legal")}` },
  { label: "Privacy Policy", href: `${WWW}/privacy-policy` },
  { label: "Acceptable Use Policy", href: `${WWW}/legal/acceptable-use-policy` },
  { label: "Visit cleanstart.com", href: WWW },
];

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm text-white/70 transition-colors duration-200 hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-[#33BAEC]";

export function CareersFooter(): ReactNode {
  return (
    <footer className="bg-[#0B0820] text-white">
      <Container>
        <div className="flex flex-col gap-2 border-t border-white/10 py-4 md:flex-row md:items-center md:justify-between md:gap-6">
          <span className="text-white/60" style={{ fontSize: "var(--fs-caption)" }}>
            &copy;2026 CleanStart. All rights reserved.
          </span>
          <ul className="flex flex-wrap items-center gap-x-5">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={LINK_CLASS}
                  style={{ fontSize: "var(--fs-caption)" }}
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <CookiePreferencesButton
                className={`${LINK_CLASS} cursor-pointer`}
              />
            </li>
          </ul>
        </div>
      </Container>
    </footer>
  );
}
