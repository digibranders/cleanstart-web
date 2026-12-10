"use client";

import React, { useState } from "react";
import { Section, Container } from "@/components/layout";
import { Reveal } from "@/components/ui/Reveal";
import type { CompareFaq } from "./compare-types";

/**
 * The document's questions, in the home page's FAQ chrome: two
 * white cards side by side, hairline dividers, plus-to-cross toggles, one
 * item open at a time across both columns. The split waits for `lg`; at
 * tablet width these questions wrap to four lines a piece and the answers
 * become a ribbon, so below that they run as one column.
 *
 * The questions are `<h3>` inside the section's H2. The document does not
 * style them as headings, but an accordion whose trigger is not in a heading
 * gives screen-reader users no way to walk the list, and `<h3>` here nests
 * under the FAQ H2 without adding a level the document does not already have.
 *
 * Answers stay in the DOM when collapsed (height animated by a grid row) so
 * the text is in the page source for crawlers and matches the FAQPage JSON-LD
 * the route emits.
 */

const CARD =
  "flex flex-col gap-5 self-start max-lg:rounded-none max-lg:bg-transparent max-lg:p-0 max-lg:shadow-none lg:rounded-[40px] lg:bg-white lg:p-8 lg:shadow-[0_1px_0_rgba(0,0,0,0.04),_0_24px_48px_-24px_rgba(60,30,150,0.08)]";

function ToggleIcon({ open }: { open: boolean }): React.ReactElement {
  return (
    <span
      aria-hidden
      className="relative mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center"
      style={{
        transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        transform: open ? "rotate(45deg)" : "rotate(0deg)",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <rect x="2" y="8" width="14" height="2" rx="1" fill="#111111" />
        <rect x="8" y="2" width="2" height="14" rx="1" fill="#111111" />
      </svg>
    </span>
  );
}

function Row({
  faq,
  open,
  onToggle,
}: {
  faq: CompareFaq;
  open: boolean;
  onToggle: () => void;
}): React.ReactElement {
  const panelId = `compare-faq-panel-${faq.id}`;
  const buttonId = `compare-faq-trigger-${faq.id}`;

  return (
    <div>
      <h3 className="m-0">
        <button
          type="button"
          id={buttonId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="group flex w-full cursor-pointer items-start justify-between gap-6 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#33BAEC] lg:gap-10"
        >
          <span
            className="flex-1 font-display text-[#111111] transition-colors duration-200 group-hover:text-[#1B1F4F]"
            style={{
              fontSize: "var(--fs-h4)",
              fontWeight: "var(--fs-h4-weight)",
              lineHeight: "var(--fs-h4-lh)",
              letterSpacing: "var(--fs-h4-ls)",
            }}
          >
            {faq.question}
          </span>
          <ToggleIcon open={open} />
        </button>
      </h3>

      <section
        id={panelId}
        aria-labelledby={buttonId}
        aria-hidden={!open}
        inert={!open}
        style={{
          display: "grid",
          gridTemplateRows: open ? "1fr" : "0fr",
          opacity: open ? 1 : 0,
          transition:
            "grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out",
        }}
      >
        <div style={{ overflow: "hidden", minHeight: 0 }}>
          <p
            className="pt-3 pr-10"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "var(--fs-body)",
              lineHeight: "var(--fs-body-lh)",
              letterSpacing: "var(--fs-body-ls)",
              color: "#333333",
            }}
          >
            {faq.answer}
          </p>
        </div>
      </section>
    </div>
  );
}

function Column({
  items,
  openId,
  onToggle,
}: {
  items: readonly CompareFaq[];
  openId: string | null;
  onToggle: (id: string) => void;
}): React.ReactElement {
  return (
    <div className={CARD}>
      {items.map((faq, i) => (
        <React.Fragment key={faq.id}>
          <Row faq={faq} open={openId === faq.id} onToggle={() => onToggle(faq.id)} />
          {i < items.length - 1 && (
            <div aria-hidden className="h-px w-full bg-[#D9D9D9]" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export function CompareFAQ({
  heading,
  faqs,
}: {
  heading: string;
  faqs: readonly CompareFaq[];
}): React.ReactElement {
  const half = Math.ceil(faqs.length / 2);
  const left = faqs.slice(0, half);
  const right = faqs.slice(half);

  /*
   * One open question per column, not one for the section.
   *
   * A single `openId` shared by both columns meant opening a question on the
   * right silently closed the one the reader had open on the left, which is
   * not what two columns of an accordion look like they do. It also made the
   * two columns' heights swing by up to 200px depending on which side held
   * the open answer, so the ragged bottom edge moved as the reader worked.
   * Per-column state fixes the interaction; the heights that follow from it
   * are each column's own content, which is what `items-start` is for.
   */
  const [openLeft, setOpenLeft] = useState<string | null>(
    left[0]?.id ?? null,
  );
  const [openRight, setOpenRight] = useState<string | null>(null);

  const toggleIn =
    (set: React.Dispatch<React.SetStateAction<string | null>>) =>
    (id: string): void =>
      set((current) => (current === id ? null : id));

  return (
    // `padding="none"` with an explicit bottom: this is the last section, so it
    // owes the footer one CTA-card half of its own background to overlap (see
    // the layout contract in Footer.tsx).
    <Section
      padding="none"
      data-section="CompareFAQ"
      className="relative bg-white pt-[var(--spacing-section-lg)] pb-[var(--spacing-section-cta)]"
      aria-labelledby="compare-faq-title"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute select-none"
        style={{
          right: "162px",
          top: "143px",
          width: "262px",
          height: "262px",
          borderRadius: "262px",
          backgroundColor: "#2CC1EB",
          opacity: 0.18,
          filter: "blur(101.5px)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute select-none"
        style={{
          left: "215px",
          top: "560px",
          width: "262px",
          height: "262px",
          borderRadius: "262px",
          backgroundColor: "#DF9BFF",
          opacity: 0.45,
          filter: "blur(131.5px)",
        }}
      />

      <Container className="relative">
        <Reveal header style={{ maxWidth: "720px" }}>
          <h2
            id="compare-faq-title"
            className="font-display text-[#111111]"
            style={{
              fontSize: "var(--fs-h2)",
              fontWeight: "var(--fs-h2-weight)",
              letterSpacing: "var(--fs-h2-ls)",
              lineHeight: "var(--fs-h2-lh)",
            }}
          >
            {heading}
          </h2>
        </Reveal>

        <Reveal delay={0.1} y={24} className="mt-8 lg:mt-10">
          <div className="grid grid-cols-1 items-start gap-5 rounded-[24px] bg-white p-6 max-lg:shadow-[0_1px_0_rgba(0,0,0,0.04),_0_24px_48px_-24px_rgba(60,30,150,0.08)] sm:rounded-[40px] sm:p-8 lg:grid-cols-2 lg:gap-6 lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none">
            <Column
              items={left}
              openId={openLeft}
              onToggle={toggleIn(setOpenLeft)}
            />
            <div aria-hidden className="h-px w-full bg-[#D9D9D9] lg:hidden" />
            <Column
              items={right}
              openId={openRight}
              onToggle={toggleIn(setOpenRight)}
            />
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
