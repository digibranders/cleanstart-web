import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { StateView } from "@/components/feedback";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for does not exist or has moved.",
  robots: { index: false, follow: true },
};

export default function NotFound(): ReactNode {
  return (
    <main id="main-content">
      <StateView
        variant="not-found"
        actions={
          <Link href="/" className="cs-btn-glass">
            See open roles
          </Link>
        }
      />
    </main>
  );
}
