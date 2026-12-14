import Link from "next/link";
import { HeroReveal } from "@/components/ui/Reveal";
import { CleanSightDemo } from "./CleanSightDemo";

export function CleanSightHero(): React.ReactElement {
  return (
    <section
      data-section="CleanSightHero"
      className="relative overflow-hidden"
      style={{
        background:
          "linear-gradient(179.996deg, rgb(21,16,33) 12%, rgb(16,18,62) 20%, rgb(19,30,143) 45%, rgb(71,30,192) 75%, rgb(71,31,195) 100%)",
        paddingTop: "calc(clamp(96px, 9.5vw, 138px) + var(--cs-header-extra))",
        paddingBottom: "var(--spacing-section-md)",
      }}
    >
      <div className="mx-auto flex max-w-[var(--container-default)] flex-col items-center px-6 text-center sm:px-10">
        <HeroReveal y={50} duration={1.0} lcp>
          <h1
            className="text-white"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "var(--fs-display)",
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
              textWrap: "balance",
            }}
          >
            Continuous Software Visibility
          </h1>
        </HeroReveal>

        <HeroReveal y={30} delay={0.2} duration={0.8}>
          <p
            className="mx-auto mt-5 max-w-[620px] text-white"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "var(--fs-lead)",
              fontWeight: 400,
              letterSpacing: "-0.02em",
              lineHeight: 1.4,
              opacity: 0.8,
              textWrap: "balance",
            }}
          >
            Discover software assets, dependencies, compliance readiness and
            inherited risk across environments.
          </p>
        </HeroReveal>

        <HeroReveal y={30} delay={0.35} duration={0.8}>
          <Link
            href="/book-a-demo"
            className="cs-btn-glass mt-8"
            style={
              {
                "--cs-btn-px": "22px",
                "--cs-btn-fs": "15px",
              } as React.CSSProperties
            }
          >
            <span>Book a Demo</span>
          </Link>
        </HeroReveal>
      </div>

      <HeroReveal y={40} delay={0.45} duration={1.0} className="mt-10 lg:mt-14">
        <CleanSightDemo />
      </HeroReveal>
    </section>
  );
}
