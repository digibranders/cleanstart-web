"use client";

import type React from "react";

interface CtaShellProps {
  className: string;
  children: React.ReactNode;
}

/**
 * The card frame for the art-led CTA styles. The button stays the only link,
 * for screen readers and keyboards, and a click anywhere else on the card is
 * handed to it. The site's buttons are positioned, so a stretched pseudo
 * element cannot cover the card from inside one. Also reports the pointer
 * position as `--mx` / `--my` for the styles that light up under it.
 */
export function CtaShell({ className, children }: CtaShellProps): React.ReactElement {
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the link inside is the keyboard target; this only widens its click area
    <div
      className={className}
      onClick={(e) => {
        if ((e.target as Element).closest("a, button") || String(window.getSelection())) return;
        e.currentTarget.querySelector("a")?.click();
      }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - box.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - box.top}px`);
      }}
    >
      {children}
    </div>
  );
}
