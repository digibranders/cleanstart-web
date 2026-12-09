import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import type React from "react";

import type { CtaResourceData } from "@/lib/lexical-cta";
import { ctaVariant, dependencyGraph } from "./cta-art";
import { CtaShell } from "./CtaShell";

// Loaded only on pages whose article uses one of these styles.
const CtaCanvas = dynamic(() => import("./CtaLive").then((m) => m.CtaCanvas));
const CtaDigestWall = dynamic(() => import("./CtaLive").then((m) => m.CtaDigestWall));
const CtaPull = dynamic(() => import("./CtaLive").then((m) => m.CtaPull));

export interface InlineCtaCardProps {
  heading: string;
  buttonLabel: string;
  buttonUrl: string;
  /** The style picked in the CMS. One this build does not know is drawn as Soft. */
  variant?: string | null | undefined;
  colourway?: string | null | undefined;
  /** Ticket only: the small line above the heading. */
  kicker?: string | null | undefined;
  /** Report shelf only, filled in by `resolveLexicalCtas`. */
  resource?: CtaResourceData | null | undefined;
  /** Pull command only, checked by `resolveLexicalCtas`. */
  images?: string[] | null | undefined;
}

const GRAPH = dependencyGraph();

function CtaLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}): React.ReactElement {
  return href.startsWith("http") ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** The drawing behind the heading of each strip style. */
function StripArt({ variant }: { variant: string }): React.ReactElement | null {
  switch (variant) {
    case "grain":
      return <CtaDigestWall />;
    case "bits":
    case "scan":
      return <CtaCanvas kind={variant} />;
    case "layers":
      return (
        <span className="article-cta__art" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      );
    case "blueprint":
      return (
        <svg className="article-cta__art" viewBox="0 0 220 124" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <circle className="is-dash" cx="110" cy="62" r="54" />
          <path className="is-thin" d="M110 0v10M110 114v10M48 62h10M162 62h10M20 14h8M24 10v8M192 106h8M196 102v8" />
          <path className="is-fill" d="M110 26l31 18-31 18-31-18z" />
          <path className="is-draw" pathLength={1} d="M110 26l31 18v36l-31 18-31-18V44z" />
          <path className="is-draw" pathLength={1} d="M79 44l31 18 31-18M110 62v36" />
          <path className="is-thin" d="M152 44h14M152 80h14M159 44v36M156 47l3-3 3 3M156 77l3 3 3-3" />
          <path className="is-thin" d="M79 104v10M110 104v10M79 109h31" />
        </svg>
      );
    case "guilloche":
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="article-cta__art"
          src="/images/article-cta/guilloche.svg"
          alt=""
          aria-hidden="true"
          width={330}
          height={330}
          loading="lazy"
          decoding="async"
        />
      );
    case "graph":
      return (
        <svg className="article-cta__art" viewBox="0 0 480 124" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          {GRAPH.edges.map(([a, b]) => (
            <line key={`${a.x},${a.y},${b.x},${b.y}`} className="is-edge" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          ))}
          <polyline className="is-chain" points={GRAPH.chain} />
          {GRAPH.nodes.map((n) => (
            <circle
              key={`${n.x},${n.y}`}
              className={n.onChain ? "is-chain-node" : "is-node"}
              cx={n.x}
              cy={n.y}
              r={n.onChain ? 3.6 : 2.1}
            />
          ))}
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Inline call-to-action card rendered from an `inlineCta` Lexical block inside
 * `.article-body`. Thirteen styles, picked per card in the CMS. Every one is
 * heading plus button; the button is always the only link, drawn with the
 * site's own `.cs-btn-blue` (light panels) or `.cs-btn-glass` (dark panels).
 * Panel, layout and artwork styles live in the `.article-cta` scope in
 * globals.css.
 */
export function InlineCtaCard({
  heading,
  buttonLabel,
  buttonUrl,
  variant: picked,
  colourway,
  kicker,
  resource,
  images,
}: InlineCtaCardProps): React.ReactElement | null {
  if (!heading && !buttonLabel) return null;

  const href = buttonUrl?.trim() || "#";
  const pullImages = images ?? [];
  const variant = ctaVariant(picked, { resource: Boolean(resource), images: pullImages.length > 0 });
  const headingEl = heading ? <p className="article-cta__heading">{heading}</p> : null;
  const button = (skin: "cs-btn-blue" | "cs-btn-glass"): React.ReactElement | null =>
    buttonLabel ? (
      <CtaLink href={href} className={`${skin} article-cta__button`}>
        {buttonLabel}
      </CtaLink>
    ) : null;

  switch (variant) {
    case "soft":
    case "solid":
      return (
        <div className={`article-cta article-cta--${variant}`}>
          {headingEl}
          {button(variant === "solid" ? "cs-btn-glass" : "cs-btn-blue")}
        </div>
      );

    case "report":
      return resource ? (
        <div className="article-cta article-cta--report">
          <div className="article-cta__stack" aria-hidden="true">
            <span className="article-cta__sheet" />
            <Image
              className="article-cta__cover"
              src={resource.coverUrl}
              alt=""
              width={148}
              height={192}
              sizes="148px"
            />
          </div>
          <div>
            <p className="article-cta__kicker">{resource.typeLabel}</p>
            {headingEl}
            {resource.summary ? <p className="article-cta__summary">{resource.summary}</p> : null}
            {button("cs-btn-glass")}
          </div>
        </div>
      ) : null;

    case "pull":
      return (
        <CtaPull heading={heading} images={pullImages}>
          {buttonLabel ? (
            <CtaLink href={href} className="article-cta__pull-link">
              {buttonLabel} <span aria-hidden="true">&rarr;</span>
            </CtaLink>
          ) : null}
        </CtaPull>
      );

    case "compact":
      return (
        <CtaShell className="article-cta article-cta--compact">
          <span className="article-cta__mark" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo-cleanstart-mark.svg" alt="" width={20} height={23} loading="lazy" decoding="async" />
          </span>
          {headingEl}
          {buttonLabel ? (
            <CtaLink href={href} className="article-cta__go">
              {buttonLabel}
              <span className="article-cta__go-arrow" aria-hidden="true">
                <b>&rarr;</b>
                <b>&rarr;</b>
              </span>
            </CtaLink>
          ) : null}
        </CtaShell>
      );

    case "ticket":
      return (
        <CtaShell className="article-cta article-cta--ticket">
          <div className="article-cta__ticket-main">
            {kicker?.trim() ? <p className="article-cta__kicker">{kicker.trim()}</p> : null}
            {headingEl}
          </div>
          <div className="article-cta__stub">
            {button("cs-btn-blue")}
            <span className="article-cta__barcode" aria-hidden="true" />
          </div>
        </CtaShell>
      );

    default:
      return (
        <CtaShell
          className={`article-cta article-cta--strip article-cta--${variant}${colourway === "violet" ? " article-cta--violet" : ""}`}
        >
          <StripArt variant={variant} />
          {headingEl}
          {button(variant === "blueprint" ? "cs-btn-blue" : "cs-btn-glass")}
        </CtaShell>
      );
  }
}
