import type React from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import { Container, Section } from '@/components/layout';
import { Reveal } from '@/components/ui/Reveal';
import { BODY_STYLE, H2_STYLE } from './type';

/*
 * "From Capability to Verification": five checks, each stronger evidence than
 * the one before, drawn as a verification report. One dark panel holds the five
 * checks as rows (numeral, name, sentence, a tick); beside them sits the 3D
 * shield with a rosette, the thing the checks lead to: evidence tied to one
 * image digest. Below lg the shield drops under the rows. The band behind the
 * panel is the tinted one, so it alternates with the white Foundations band above.
 *
 * Each row brightens as it scrolls into view and its tick lands just after, so
 * the report appears to be checked off as the visitor reads it. That is CSS
 * scroll-driven animation (.cs-pqc-row and .cs-pqc-vf-tick in globals.css), no
 * JS; where it is unsupported, or under reduced motion, every row stays lit.
 * Nothing loops. The last row's tick is filled solid, the others are outlined.
 *
 * Copy is the brief's, verbatim.
 */

interface Step {
  n: string;
  title: string;
  body: string;
}

const STEPS: readonly [Step, Step, Step, Step, Step] = [
  {
    n: '01',
    title: 'Installed',
    body: 'Verify that the image contains cryptographic libraries with the required PQC capabilities.',
  },
  {
    n: '02',
    title: 'Linked',
    body: 'Assess whether applications or services are linked to the identified cryptographic implementation.',
  },
  {
    n: '03',
    title: 'Configured',
    body: 'Assess whether supported services are configured to use post-quantum or hybrid mechanisms.',
  },
  {
    n: '04',
    title: 'Enabled',
    body: 'Determine whether supported PQC capabilities are enabled for use.',
  },
  {
    n: '05',
    title: 'Traceable',
    body: 'Associate cryptographic assessment evidence with the specific image digest.',
  },
];

export function PqcVerification(): React.ReactElement {
  return (
    <Section data-section="PqcVerification" className="overflow-hidden" style={{ background: '#EFEDF7' }}>
      <Container className="relative">
        <Reveal header className="text-center">
          <h2 style={{ ...H2_STYLE, color: '#111111' }}>
            From Capability to <span className="cs-text-gradient-impact">Verification</span>
          </h2>
        </Reveal>

        <Reveal delay={0.12} y={24}>
          <div
            className="relative mx-auto grid grid-cols-1 items-center gap-8 overflow-hidden lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:gap-10"
            style={{
              marginTop: 'clamp(32px, 3.6vw, 56px)',
              maxWidth: '1120px',
              borderRadius: '28px',
              background: 'linear-gradient(180deg, #151021 0%, #131E8F 62.5%, #471EC0 100%)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 40px 80px -48px rgba(40,20,120,0.7)',
              padding: 'clamp(24px, 3.4vw, 52px)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              aria-hidden
              src="/images/ciso/outcomes-vector-corner.svg"
              alt=""
              className="pointer-events-none absolute -bottom-32 -right-24 w-[460px] select-none opacity-25"
              loading="lazy"
              decoding="async"
            />

            <ol className="relative m-0 list-none p-0">
              {STEPS.map((step, i) => {
                const last = i === STEPS.length - 1;
                return (
                  <li
                    key={step.title}
                    className="cs-pqc-row flex items-start gap-4 sm:gap-6"
                    style={{
                      padding: 'clamp(16px, 1.6vw, 22px) 0',
                      borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.1)',
                    }}
                  >
                    <span
                      className="cs-text-gradient-impact shrink-0"
                      style={{
                        minWidth: '2.1ch',
                        fontFamily: 'var(--font-display)',
                        fontSize: 'var(--fs-h3)',
                        fontWeight: 600,
                        letterSpacing: '-0.04em',
                        lineHeight: 1.1,
                      }}
                    >
                      {step.n}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3
                        style={{
                          margin: 0,
                          fontFamily: 'var(--font-display)',
                          fontSize: 'var(--fs-h4)',
                          fontWeight: 600,
                          letterSpacing: '-0.03em',
                          lineHeight: 1.2,
                          color: '#FFFFFF',
                        }}
                      >
                        {step.title}
                      </h3>
                      <p style={{ ...BODY_STYLE, marginTop: '6px', maxWidth: '52ch', color: 'rgba(255,255,255,0.72)' }}>
                        {step.body}
                      </p>
                    </div>

                    <span
                      aria-hidden
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        border: `1.5px solid ${last ? '#2CC1EB' : 'rgba(110,200,255,0.55)'}`,
                        background: last ? '#2CC1EB' : 'rgba(110,200,255,0.08)',
                        color: last ? '#0B1240' : '#6EC8FF',
                        boxShadow: last ? '0 0 22px rgba(44,193,235,0.55)' : 'none',
                      }}
                    >
                      <Check className="cs-pqc-vf-tick" size={18} strokeWidth={2.5} />
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="relative mx-auto aspect-square w-[min(60vw,200px)] lg:w-full lg:max-w-[340px]">
              <span
                aria-hidden
                className="absolute left-1/2 top-[46%] aspect-square w-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  background:
                    'radial-gradient(closest-side, rgba(154,81,255,0.5) 0%, rgba(44,193,235,0.12) 60%, rgba(154,81,255,0) 100%)',
                }}
              />
              <span
                aria-hidden
                className="absolute bottom-[6%] left-1/2 h-[24%] w-[96%] -translate-x-1/2 rounded-[50%]"
                style={{ border: '1px solid rgba(110,200,255,0.3)' }}
              />
              <span
                aria-hidden
                className="absolute bottom-[10%] left-1/2 h-[16%] w-[66%] -translate-x-1/2 rounded-[50%]"
                style={{
                  border: '1px solid rgba(154,81,255,0.55)',
                  background: 'radial-gradient(closest-side, rgba(154,81,255,0.4), rgba(154,81,255,0))',
                }}
              />
              <Image
                src="/images/compare/icon-fips.webp"
                alt="3D icon of a shield with a rosette"
                fill
                sizes="(min-width: 1024px) 340px, 200px"
                className="z-[1] object-contain"
                style={{ filter: 'drop-shadow(0 22px 28px rgba(8,4,40,0.55))' }}
              />
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
