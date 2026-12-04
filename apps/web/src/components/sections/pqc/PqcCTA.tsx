import type React from 'react';
import { IndustryCTA } from '@/components/sections/industries/IndustryCTA';

/*
 * Headline, supporting line and both button labels are the brief's, verbatim.
 * The brief names no destination for "Get a Free PQC Assessment" and no
 * assessment page exists, so it goes to the demo form, tagged with its source
 * like the hero button.
 */
export function PqcCTA(): React.ReactElement {
  return (
    <IndustryCTA
      section="PqcCTA"
      headline="Ready to Assess Your PQC Readiness?"
      description="Understand your cryptographic landscape and build on software foundations designed to support your post-quantum transition."
      buttonLabel="Get a Free PQC Assessment"
      buttonHref="/book-a-demo?source=pqc-page&source_cta=closing-assessment"
      secondaryLabel="Explore Clean Images"
      secondaryHref="/cleanstart-images"
    />
  );
}
