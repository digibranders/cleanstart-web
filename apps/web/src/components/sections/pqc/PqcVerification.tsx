import type React from 'react';
import { Check } from 'lucide-react';
import { Container, Section } from '@/components/layout';
import { Reveal, RevealItem, RevealStagger } from '@/components/ui/Reveal';
import { BODY_STYLE, H2_STYLE } from './type';

/*
 * "From Capability to Verification": five checks, each stronger evidence than
 * the one before (installed, linked, configured, negotiated, validated). They
 * are drawn as a staircase: from lg the five cards share one baseline for their
 * text while their tops climb left to right, and the surface tints from white
 * to violet, ending in the dark "Validated" card the others lead to. Below lg
 * the cards stack in the same order, with no rise.
 *
 * The numerals are the brief's. The page's other two chains (the Challenge
 * rail and the readiness path) run top to bottom and left to right on a flat
 * line; this one is the only band that climbs, because the brief's idea here is
 * confidence rising, not a process repeating.
 *
 * Copy is the brief's, verbatim. Reveal is a one-time stagger left to right.
 */

interface Step {
  n: string;
  title: string;
  body: string;
  /** Card surface, white to violet. The last step is drawn dark instead. */
  surface: string;
  line: string;
}

const STEPS: readonly [Step, Step, Step, Step, Step] = [
  {
    n: '01',
    title: 'Installed',
    body: 'Verify that the image contains a cryptographic library with the required PQC capabilities.',
    surface: '#FFFFFF',
    line: 'rgba(154,81,255,0.16)',
  },
  {
    n: '02',
    title: 'Linked',
    body: 'Confirm that the application or service is linked to the identified cryptographic library.',
    surface: '#FBF9FF',
    line: 'rgba(154,81,255,0.22)',
  },
  {
    n: '03',
    title: 'Configured',
    body: 'Check whether supported services are configured to use post-quantum or hybrid mechanisms.',
    surface: '#F5F1FF',
    line: 'rgba(154,81,255,0.3)',
  },
  {
    n: '04',
    title: 'Negotiated',
    body: 'Test the running service to verify which key exchange mechanism is actually negotiated.',
    surface: '#EEE7FF',
    line: 'rgba(124,79,240,0.4)',
  },
  {
    n: '05',
    title: 'Validated',
    body: 'Cross-reference the cryptographic implementation and module against applicable NIST validation records.',
    surface: 'linear-gradient(180deg, #151021 0%, #131E8F 62.5%, #471EC0 100%)',
    line: 'rgba(110,200,255,0.4)',
  },
];

const RISE_PX = 32;

export function PqcVerification(): React.ReactElement {
  return (
    <Section data-section="PqcVerification" className="overflow-hidden bg-white">
      <Container className="relative">
        <Reveal header className="text-center">
          <h2 style={{ ...H2_STYLE, color: '#111111' }}>
            From Capability to <span className="cs-text-gradient-impact">Verification</span>
          </h2>
        </Reveal>

        <RevealStagger
          className="mx-auto grid grid-cols-1 gap-3 lg:grid-cols-5 lg:items-end lg:gap-4"
          style={{ marginTop: 'clamp(36px, 4vw, 60px)', maxWidth: '1200px' }}
        >
          {STEPS.map((step, i) => {
            const last = i === STEPS.length - 1;
            return (
              <RevealItem key={step.title} className="flex">
                <article
                  className="relative flex w-full flex-col justify-between gap-6 overflow-hidden lg:min-h-[calc(340px+var(--rise))]"
                  style={
                    {
                      '--rise': `${i * RISE_PX}px`,
                      borderRadius: '24px',
                      background: step.surface,
                      border: `1px solid ${step.line}`,
                      padding: 'clamp(20px, 1.8vw, 26px)',
                      boxShadow: last
                        ? '0 30px 60px -36px rgba(40,20,120,0.7)'
                        : '0 4px 24px -4px rgba(40,30,90,0.04), 0 18px 40px -22px rgba(76,40,170,0.18)',
                    } as React.CSSProperties
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="cs-text-gradient-impact"
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 'var(--fs-h2)',
                        fontWeight: 600,
                        letterSpacing: '-0.04em',
                        lineHeight: 1,
                      }}
                    >
                      {step.n}
                    </span>
                    {last ? (
                      <span
                        aria-hidden
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{
                          background: 'rgba(110,200,255,0.16)',
                          border: '1px solid rgba(110,200,255,0.6)',
                          color: '#6EC8FF',
                        }}
                      >
                        <Check size={18} strokeWidth={2.25} />
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontFamily: 'var(--font-display)',
                        fontSize: 'var(--fs-h3)',
                        fontWeight: 600,
                        letterSpacing: '-0.035em',
                        lineHeight: 1.2,
                        color: last ? '#FFFFFF' : '#111111',
                      }}
                    >
                      {step.title}
                    </h3>
                    <p
                      className="lg:min-h-[10rem]"
                      style={{
                        ...BODY_STYLE,
                        marginTop: '8px',
                        color: last ? 'rgba(255,255,255,0.78)' : 'rgba(17,17,17,0.68)',
                      }}
                    >
                      {step.body}
                    </p>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </RevealStagger>
      </Container>
    </Section>
  );
}
