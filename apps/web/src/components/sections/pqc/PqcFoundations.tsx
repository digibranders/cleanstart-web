import type React from 'react';
import Image from 'next/image';
import { Container, Section } from '@/components/layout';
import { Reveal, RevealItem, RevealStagger } from '@/components/ui/Reveal';
import { BODY_STYLE, H2_STYLE } from './type';

/*
 * "Build on Software Foundations Ready for PQC Migration": five capabilities as
 * a bento with exactly five cells, two wide over three narrow (a 6-column grid,
 * 3+3 then 2+2+2). Post-Quantum Algorithms is the claim the page is about, so it
 * takes the one dark cell; the others are lighter surfaces of different kinds
 * (soft violet, white hairline, cyan ring) so the grid has rhythm instead of
 * five matching boxes. Each cell carries a 3D icon from the site's set.
 *
 * Wide cells put the icon on the right, narrow cells stand it above the text;
 * below lg every cell is a row with the icon first and the cells stack in
 * order. Nothing here moves on hover. The cells reveal in turn as they scroll
 * in, once.
 *
 * The footnote is the brief's and sits under the grid, small, because it
 * qualifies all five cells.
 *
 * Copy is the brief's, verbatim.
 */

interface Capability {
  title: string;
  body: React.ReactNode;
  image: string;
  alt: string;
}

const grad = (text: string): React.ReactElement => <span className="cs-text-gradient-impact">{text}</span>;

const ALGORITHMS: Capability = {
  title: 'Post-Quantum Algorithms',
  body: (
    <>
      OpenSSL 3.5 LTS supports {grad('ML-KEM')}, {grad('ML-DSA')} and {grad('SLH-DSA')} standardized algorithms.
    </>
  ),
  image: '/images/attack-surface-reduction/approach-icon-secure.webp',
  alt: '3D icon of a padlock with a gear',
};

const HYBRID: Capability = {
  title: 'Hybrid Key Exchange',
  body: 'Support hybrid TLS key exchange combining classical and post-quantum cryptographic mechanisms.',
  image: '/images/compare/icon-provenance.webp',
  alt: '3D icon of two cubes joined by a chain',
};

const CONSISTENT: Capability = {
  title: 'Consistent Cryptographic Foundations',
  body: 'Build packages from source against the system OpenSSL foundation to reduce independently bundled implementations.',
  image: '/images/vulnerability-remediation/trust-icon-source-built.webp',
  alt: '3D icon of a code bracket on a cube',
};

const CBOM: Capability = {
  title: 'Cryptographic Bill of Materials',
  body: 'Generate SBOMs and CBOMs to provide visibility into software components and cryptographic assets.',
  image: '/images/compare/icon-sbom.webp',
  alt: '3D icon of a document with component cubes',
};

const REBUILT: Capability = {
  title: 'Continuously Rebuilt Foundations',
  body: 'Adopt updated cryptographic fixes and improvements through refreshed images without managing source rebuilds.',
  image: '/images/about/icon-secure-foundation.webp',
  alt: '3D icon of a shield with a check above a brick wall',
};

const CARD_SHADOW = '0 4px 24px -4px rgba(40,30,90,0.04), 0 20px 48px -12px rgba(40,30,90,0.08)';

interface Surface {
  background: string;
  border: string;
  boxShadow: string;
  title: string;
  text: string;
}

const DARK: Surface = {
  background: 'linear-gradient(180deg, #151021 0%, #131E8F 62.5%, #471EC0 100%)',
  border: '1px solid rgba(255,255,255,0.1)',
  boxShadow: '0 28px 56px -40px rgba(40,20,120,0.65)',
  title: '#FFFFFF',
  text: 'rgba(255,255,255,0.8)',
};
const VIOLET: Surface = {
  background: 'linear-gradient(180deg, #F6F2FF 0%, #EBE4FB 100%)',
  border: '1px solid rgba(154,81,255,0.2)',
  boxShadow: CARD_SHADOW,
  title: '#111111',
  text: 'rgba(17,17,17,0.68)',
};
const WHITE: Surface = {
  background: '#FFFFFF',
  border: '1px solid rgba(154,81,255,0.18)',
  boxShadow: CARD_SHADOW,
  title: '#111111',
  text: 'rgba(17,17,17,0.68)',
};
const CYAN: Surface = {
  background: 'linear-gradient(180deg, #F2FBFE 0%, #E1F5FC 100%)',
  border: '1px solid rgba(44,193,235,0.35)',
  boxShadow: CARD_SHADOW,
  title: '#111111',
  text: 'rgba(17,17,17,0.68)',
};

interface CellProps {
  capability: Capability;
  surface: Surface;
  wide?: boolean;
  className?: string;
}

function Cell({ capability, surface, wide = false, className }: CellProps): React.ReactElement {
  const dark = surface === DARK;
  const iconBox = wide
    ? 'h-[clamp(96px,9vw,148px)] w-[clamp(96px,9vw,148px)]'
    : 'h-[clamp(88px,8vw,124px)] w-[clamp(88px,8vw,124px)]';

  return (
    <RevealItem className={className}>
      <article
        className={`relative flex h-full items-center gap-5 overflow-hidden ${
          wide ? 'lg:flex-row-reverse lg:justify-between lg:gap-8' : 'lg:flex-col lg:items-start lg:justify-start lg:gap-6'
        }`}
        style={{
          borderRadius: '24px',
          background: surface.background,
          border: surface.border,
          boxShadow: surface.boxShadow,
          padding: 'clamp(20px, 2.2vw, 32px)',
        }}
      >
        {dark && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            aria-hidden
            src="/images/ciso/outcomes-vector-corner.svg"
            alt=""
            className="pointer-events-none absolute -bottom-28 -right-24 w-[420px] select-none opacity-30"
            loading="lazy"
            decoding="async"
          />
        )}

        <div className={`relative shrink-0 ${iconBox}`}>
          {dark && (
            <span
              aria-hidden
              className="absolute left-1/2 top-1/2 aspect-square w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background: 'radial-gradient(closest-side, rgba(154,81,255,0.45) 0%, rgba(154,81,255,0) 100%)',
              }}
            />
          )}
          <Image
            src={capability.image}
            alt={capability.alt}
            fill
            sizes="(min-width: 1024px) 148px, 96px"
            className="object-contain"
            style={{ filter: 'drop-shadow(0 14px 18px rgba(40,20,90,0.28))' }}
          />
        </div>

        <div className="relative min-w-0">
          <h3
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: 'var(--fs-h4)',
              fontWeight: 600,
              letterSpacing: '-0.03em',
              lineHeight: 1.25,
              color: surface.title,
            }}
          >
            {capability.title}
          </h3>
          <p style={{ ...BODY_STYLE, marginTop: '8px', maxWidth: wide ? '34ch' : '40ch', color: surface.text }}>
            {capability.body}
          </p>
        </div>
      </article>
    </RevealItem>
  );
}

export function PqcFoundations(): React.ReactElement {
  return (
    <Section data-section="PqcFoundations" className="overflow-hidden bg-white">
      <Container className="relative">
        <Reveal header className="text-center">
          <h2 style={{ ...H2_STYLE, margin: '0 auto', maxWidth: '22ch', color: '#111111' }}>
            Build on Software Foundations{' '}
            <span className="cs-text-gradient-impact">Ready for PQC Migration</span>
          </h2>
        </Reveal>

        <RevealStagger
          className="mx-auto grid grid-cols-1 gap-4 lg:grid-cols-6"
          style={{ marginTop: 'clamp(32px, 3.6vw, 56px)', maxWidth: '1120px' }}
        >
          <Cell capability={ALGORITHMS} surface={DARK} wide className="lg:col-span-3" />
          <Cell capability={HYBRID} surface={VIOLET} wide className="lg:col-span-3" />
          <Cell capability={CONSISTENT} surface={WHITE} className="lg:col-span-2" />
          <Cell capability={CBOM} surface={CYAN} className="lg:col-span-2" />
          <Cell capability={REBUILT} surface={VIOLET} className="lg:col-span-2" />
        </RevealStagger>

        <p
          className="mx-auto text-center"
          style={{
            ...BODY_STYLE,
            marginTop: 'clamp(20px, 2.2vw, 32px)',
            maxWidth: '1120px',
            fontSize: 'var(--fs-caption)',
            color: 'rgba(17,17,17,0.6)',
          }}
        >
          Capabilities vary by image, component and configuration.
        </p>
      </Container>
    </Section>
  );
}
