/*
 * The industry pages' CTA card, rendered in the Footer's locked CTA slot on the
 * site's shared CTA treatment: decorative purple grid, corner glow ellipses, a
 * violet cube, dark text and a solid blue button. Headline left, supporting
 * line and button stacked on the right (same layout as FipsCTA and VulnCTA).
 *
 * Shared by every /industries/* page; each page passes only its own copy.
 */

'use client';

import Link from 'next/link';
import { Reveal } from '@/components/ui/Reveal';

interface IndustryCTAProps {
  /** Value for `data-section`, so each page's card stays addressable in tests and screenshots. */
  section: string;
  headline: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
  /** Optional second, outlined button beside the primary. Both props are needed to render it. */
  secondaryLabel?: string;
  secondaryHref?: string;
}

const BUTTON_VARS = {
  '--cs-btn-h': '44px',
  '--cs-btn-px': '20px',
  '--cs-btn-fs': '16px',
} as React.CSSProperties;

export function IndustryCTA({
  section,
  headline,
  description,
  buttonLabel,
  buttonHref,
  secondaryLabel,
  secondaryHref,
}: IndustryCTAProps): React.ReactElement {
  return (
    <div
      data-section={section}
      className="relative h-full w-full overflow-hidden"
      style={{ background: '#ffffff' }}
    >
      {/* Decorative radial-faded purple grid. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        aria-hidden
        src="/images/cleansight/cta-union.svg"
        width={1101}
        height={1101}
        alt=""
        className="pointer-events-none absolute hidden select-none lg:block"
        style={{
          left: '547px',
          top: '-220px',
          width: '1101px',
          height: '1101px',
          opacity: 0.5,
        }}
        loading="lazy"
        decoding="async"
      />

      {/* Ellipse glow, top-left. */}
      <div
        aria-hidden
        className="pointer-events-none absolute select-none lg:hidden"
        style={{
          left: '-158px',
          top: '-134px',
          width: '223.44px',
          height: '223.44px',
          borderRadius: '50%',
          background: '#DF9BFF',
          opacity: 0.8,
          filter: 'blur(53px)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute hidden select-none lg:block"
        style={{
          left: '-139px',
          top: '-168px',
          width: '320px',
          height: '320px',
          borderRadius: '50%',
          background: '#DF9BFF',
          opacity: 0.8,
          filter: 'blur(121.5px)',
          zIndex: 2,
        }}
      />

      {/* Ellipse glow, bottom-right. */}
      <div
        aria-hidden
        className="pointer-events-none absolute select-none lg:hidden"
        style={{
          right: '-145px',
          bottom: '-141px',
          width: '223.44px',
          height: '223.44px',
          borderRadius: '50%',
          background: '#DF9BFF',
          opacity: 0.8,
          filter: 'blur(53px)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute hidden select-none lg:block"
        style={{
          left: '1159px',
          top: '244px',
          width: '511px',
          height: '511px',
          borderRadius: '50%',
          background: '#DF9BFF',
          opacity: 0.8,
          filter: 'blur(121.5px)',
          zIndex: 1,
        }}
      />

      {/* Decorative violet cube, bottom-RIGHT corner. It used to sit
          bottom-left, where it ran under the headline's last line. The right
          side of the card is clear below the button, so the cube reads as
          decoration there instead of as something behind the text. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        aria-hidden
        src="/images/vulnerability-remediation/cta-cube.webp"
        alt=""
        className="pointer-events-none absolute hidden select-none lg:block"
        style={{
          right: '-60px',
          bottom: '-50px',
          width: '170px',
          height: '170px',
          objectFit: 'contain',
          opacity: 0.5,
          zIndex: 3,
        }}
        loading="lazy"
        decoding="async"
      />

      {/* Smaller cube for the stacked layout. `lg:hidden` rather than
          `md:hidden`: the large cube above is `lg:block`, so gating this one at
          md left 768-1023px with no cube at all. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        aria-hidden
        src="/images/vulnerability-remediation/cta-cube.webp"
        alt=""
        className="pointer-events-none absolute select-none lg:hidden"
        style={{
          right: '-24px',
          bottom: '-24px',
          width: '120px',
          height: '120px',
          objectFit: 'contain',
          opacity: 0.85,
          zIndex: 1,
        }}
        loading="lazy"
        decoding="async"
      />

      {/*
       * One content block across all widths, on the same grid LibrariesCTA and
       * the other product CTAs use: stacked and centred below lg, two columns
       * above it.
       *
       * `lg:items-start` is the point of the grid. The previous flex row centred
       * each column on its own axis, and the right column is taller (three lines
       * plus a button), so the headline settled below the supporting line's
       * first line and the two read as misaligned. Top-aligning the columns and
       * centring the grid as a whole (`lg:content-center`) puts their first
       * lines on one baseline.
       *
       * This also replaces a duplicated mobile block that repeated the headline,
       * description and button in the DOM at every width.
       */}
      <div className="absolute inset-0 z-[2] flex flex-col items-center justify-center gap-5 px-8 text-center md:px-12 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:content-center lg:items-start lg:justify-center lg:gap-x-[clamp(32px,4vw,56px)] lg:p-[clamp(32px,4vw,56px)_clamp(40px,5vw,72px)] lg:text-left">
        <Reveal
          header
          className="relative z-10 w-full min-w-0"
          style={{ maxWidth: 'min(460px, 100%)' }}
        >
          <p
            className="font-display"
            style={{
              fontSize: 'var(--cta-card-title)',
              fontWeight: 600,
              letterSpacing: 'var(--cta-card-title-ls)',
              lineHeight: 'var(--cta-card-title-lh)',
              color: '#111111',
              textWrap: 'balance',
              margin: 0,
            }}
          >
            {headline}
          </p>
        </Reveal>

        <Reveal
          header
          delay={0.15}
          y={20}
          className="relative z-10 flex w-full min-w-0 flex-col items-center gap-[18px] lg:items-start"
        >
          <p
            className="text-center font-sans lg:text-left"
            style={{
              color: 'rgba(17, 17, 17, 0.8)',
              maxWidth: '660px',
              fontSize: 'var(--cta-card-desc)',
              fontWeight: 400,
              letterSpacing: 'var(--cta-card-desc-ls)',
              lineHeight: 'var(--cta-card-desc-lh)',
              margin: 0,
            }}
          >
            {description}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            <Link href={buttonHref} className="cs-btn-blue" style={BUTTON_VARS}>
              <span>{buttonLabel}</span>
            </Link>
            {secondaryLabel && secondaryHref ? (
              <Link href={secondaryHref} className="cs-btn-outline-blue" style={BUTTON_VARS}>
                <span>{secondaryLabel}</span>
              </Link>
            ) : null}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
