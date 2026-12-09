import type React from 'react';
import { Header } from '@/components/nav/Header';
import { Footer } from '@/components/sections/Footer';
import { FadeUp } from '@/components/ui/FadeUp';
import { PqcHero } from '@/components/sections/pqc/PqcHero';
import { PqcChallenge } from '@/components/sections/pqc/PqcChallenge';
import { PqcReadinessPath } from '@/components/sections/pqc/PqcReadinessPath';
import { PqcFoundations } from '@/components/sections/pqc/PqcFoundations';
import { PqcVerification } from '@/components/sections/pqc/PqcVerification';
import { PqcIndustries } from '@/components/sections/pqc/PqcIndustries';
import { PqcCTA } from '@/components/sections/pqc/PqcCTA';
import { buildPageMetadata } from '@/lib/seo/canonical';
import { breadcrumbSchema } from '@/lib/seo/jsonld';
import { JsonLdGraph } from '@/components/JsonLdGraph';
import { getPageGraph } from '@/lib/seo/compose-page';

/*
 * /post-quantum-cryptography
 *
 * Landing page built from the client's "PQC LP" brief (third version: the
 * readiness path, the five software foundations and the verification steps).
 * Launched 2026-12-09: indexable, in the sitemap and in PAGE_REGISTRY_SEED.
 * Linked from the Solutions menu, under Compliance.
 * Title and description are ours (description is under 160 characters).
 *
 * Band rhythm: dark hero, white, tinted, white (the five foundations), tinted (the
 * report panel), DARK, so only one dark run reaches the footer's CTA card (the same
 * shape as the telecom page).
 */
export const metadata = buildPageMetadata({
  title: 'Post-Quantum Cryptography Software Foundations | CleanStart',
  absoluteTitle: true,
  description:
    'Find cryptographic algorithms with CBOMs, assess PQC readiness, deploy hardened images and verify which key exchange is actually negotiated.',
  path: '/post-quantum-cryptography',
  eyebrow: 'Solutions',
});

export const revalidate = 21600; // 6h ISR fallback; on-demand publish revalidation keeps this fresh

export default async function PostQuantumCryptographyPage(): Promise<React.ReactElement> {
  const graph = await getPageGraph('/post-quantum-cryptography', [
    breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Post-Quantum Cryptography' }]),
  ]);
  return (
    <>
      <JsonLdGraph id="pqc-jsonld" graph={graph} />
      <Header />
      <main id="main-content">
        <PqcHero />
        <FadeUp>
          <PqcChallenge />
        </FadeUp>
        <FadeUp>
          <PqcReadinessPath />
        </FadeUp>
        <FadeUp>
          <PqcFoundations />
        </FadeUp>
        <FadeUp>
          <PqcVerification />
        </FadeUp>
        <FadeUp>
          <PqcIndustries />
        </FadeUp>
      </main>
      <Footer cta={<PqcCTA />} />
    </>
  );
}
