"use client";

import {
  ArrowLeft, ArrowRight, Bell, Boxes, BrainCircuit, ChevronRight, ImageIcon,
  LayoutDashboard, Link2, PanelLeft, RotateCcw, Settings2, ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Container } from "@/components/layout";
import styles from "./CleanSightDemo.module.css";
import { DEMO_CVES, DEMO_IMAGES, type DemoImage } from "./demo-data";
import { ImageInventory, LayerView, RiskSummary, ScanSummary } from "./DemoDashboard";
import {
  DemoCompliance,
  DemoIntelligence,
  type IntelligenceTab,
} from "./DemoSecondaryViews";

type Area = "dashboard" | "images" | "intelligence" | "compliance";
type DemoView =
  | { area: Area; step: "overview" }
  | { area: Area; step: "image" | "fix"; image: DemoImage };

const NAVIGATION = [
  { label: "Dashboard", area: "dashboard", icon: LayoutDashboard },
  { label: "Integrations", area: null, icon: Link2 },
  { label: "Intelligence", area: "intelligence", icon: BrainCircuit },
  { label: "Images", area: "images", icon: ImageIcon },
  { label: "Assets", area: null, icon: Boxes },
  { label: "Compliance", area: "compliance", icon: ShieldCheck },
  { label: "Administration", area: null, icon: Settings2 },
] as const;

const INTEL_TABS: readonly IntelligenceTab[] = [
  "Overview",
  "Exposure",
  "Graph",
  "CVEs",
  "Stack",
  "SBOM",
];

const TITLES: Record<Area, string> = {
  dashboard: "Dashboard",
  images: "Container Images",
  intelligence: "Intelligence",
  compliance: "Compliance",
};

function AffectedImage({
  image,
  onCompare,
}: {
  image: DemoImage;
  onCompare: () => void;
}): React.ReactElement {
  return (
    <>
      <p className={styles.reference}>
        {image.registry}@{image.digest}
      </p>
      <dl className={styles.metrics}>
        <div>
          <dt>Scan findings</dt>
          <dd>{image.current.findings}</dd>
        </div>
        <div>
          <dt>Known exploited</dt>
          <dd className={image.current.knownExploited > 0 ? styles.danger : undefined}>
            {image.current.knownExploited}
          </dd>
        </div>
        <div>
          <dt>Affected workload</dt>
          <dd className={styles.workload}>{image.workload}</dd>
        </div>
      </dl>
      <div className={styles.detailPanel}>
        <h4 className={styles.cardTitle}>Example package finding</h4>
        <dl className={styles.packageMeta}>
          <div><dt>Package</dt><dd>{image.finding.packageName}</dd></div>
          <div><dt>Installed version</dt><dd>{image.finding.installedVersion}</dd></div>
          <div><dt>Fixed version</dt><dd className={styles.success}>{image.finding.fixedVersion}</dd></div>
          <div>
            <dt>Severity split</dt>
            <dd>
              Crit {image.current.crit} · High {image.current.high} · Med {image.current.med} · Low {image.current.low}
            </dd>
          </div>
        </dl>
      </div>
      <button type="button" className={styles.primary} onClick={onCompare}>
        Compare recommended fix <ArrowRight aria-hidden="true" size={16} />
      </button>
    </>
  );
}

function FixComparison({
  image,
  onReset,
}: {
  image: DemoImage;
  onReset: () => void;
}): React.ReactElement {
  const comparison = [
    {
      id: "current",
      label: "Current image",
      reference: `${image.name}:${image.version}`,
      scan: image.current,
    },
    {
      id: "recommended",
      label: "Recommended image",
      reference: image.recommended.reference,
      scan: image.recommended,
    },
  ];

  return (
    <>
      <p className={styles.outcome}>
        <strong>{image.current.findings - image.recommended.findings} fewer findings</strong>
        <span>Projected for {image.workload} with signed CleanStart replacement.</span>
      </p>
      <div className={styles.comparison}>
        {comparison.map(({ id, label, reference, scan }) => (
          <section
            key={id}
            aria-label={label}
            className={id === "recommended" ? styles.recommended : styles.detailPanel}
          >
            <h4 className={styles.cardTitle}>{label}</h4>
            <p className={styles.reference}>{reference}</p>
            <dl className={styles.packageMeta}>
              <div><dt>Scan findings</dt><dd>{scan.findings}</dd></div>
              <div><dt>Known exploited</dt><dd>{scan.knownExploited}</dd></div>
            </dl>
          </section>
        ))}
      </div>
      <div className={styles.actions}>
        <Link href="/book-a-demo" className={styles.primary}>
          Book a Demo <ArrowRight aria-hidden="true" size={16} />
        </Link>
        <button type="button" className={styles.quiet} onClick={onReset}>
          <RotateCcw aria-hidden="true" size={15} /> Reset demo
        </button>
      </div>
    </>
  );
}

export function CleanSightDemo(): React.ReactElement {
  const [view, setView] = useState<DemoView>({ area: "dashboard", step: "overview" });
  const [navigationVisible, setNavigationVisible] = useState(true);
  const [intelTab, setIntelTab] = useState<IntelligenceTab>("Overview");
  const [cveQuery, setCveQuery] = useState("");
  const [bellOpen, setBellOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const previous = useRef(view);

  useEffect(() => {
    if (previous.current !== view) {
      if (workspace.current) workspace.current.scrollTop = 0;
      heading.current?.focus();
    }
    previous.current = view;
  }, [view]);

  const open = (area: Area): void => {
    setBellOpen(false);
    setView({ area, step: "overview" });
  };

  const openIntelligence = (tab: IntelligenceTab, initialCveQuery = ""): void => {
    setBellOpen(false);
    setIntelTab(tab);
    setCveQuery(initialCveQuery);
    setView({ area: "intelligence", step: "overview" });
  };

  const inspect = (image: DemoImage): void => {
    setBellOpen(false);
    setView({ area: view.area, step: "image", image });
  };

  const inspectById = (imageId: string): void => {
    const found = DEMO_IMAGES.find((img) => img.id === imageId) ?? DEMO_IMAGES[0];
    if (found) inspect(found);
  };

  const goBack = (): void => {
    if (view.step === "fix") {
      setView({ area: view.area, step: "image", image: view.image });
    } else {
      open(view.area);
    }
  };

  const title = view.step === "overview"
    ? TITLES[view.area]
    : view.step === "image"
      ? `${view.image.name}:${view.image.version}`
      : "Recommended fix";

  const showIntelTopTabs = view.step === "overview" && view.area === "intelligence";

  return (
    <div id="cleansight-demo" className={styles.section}>
      <Container>
        <h2 className="sr-only">Try CleanSight</h2>
        <div className={styles.shell} data-sidebar={navigationVisible ? "visible" : "hidden"}>
          {navigationVisible && (
            <aside id="cleansight-demo-sidebar" className={styles.sidebar} aria-label="CleanSight app sidebar">
              <div className={styles.brand}>
                <Image src="/images/footer/cleanstart-mark.svg" alt="" width={26} height={30} sizes="26px" unoptimized />
                <div>
                  <strong>CleanSight</strong>
                  <span>Powered by CleanStart</span>
                </div>
              </div>
              <nav className={styles.navigation} aria-label="CleanSight navigation">
                {NAVIGATION.map(({ area, icon: Icon, label }) => (
                  <button
                    key={label}
                    type="button"
                    disabled={area === null}
                    title={area === null ? "Available in the full CleanSight product" : undefined}
                    aria-current={area === view.area ? "page" : undefined}
                    onClick={() => { if (area) open(area); }}
                  >
                    <Icon aria-hidden="true" size={15} />
                    <span>{label}</span>
                    {label === "Administration" && <ChevronRight aria-hidden="true" size={13} className={styles.navChevron} />}
                  </button>
                ))}
              </nav>
              <footer className={styles.account}>
                <div className={styles.accountRow}>
                  <span className={styles.avatar} aria-hidden="true">AD</span>
                  <span className={styles.accountEmail}>admin@cleansight.io</span>
                </div>
                <small>v2.2.1</small>
              </footer>
            </aside>
          )}
          <div className={styles.mainPanel}>
            <header className={styles.toolbar}>
              <button
                type="button"
                className={styles.sidebarToggle}
                aria-controls="cleansight-demo-sidebar"
                aria-expanded={navigationVisible}
                aria-label={navigationVisible ? "Hide CleanSight sidebar" : "Show CleanSight sidebar"}
                onClick={() => setNavigationVisible(!navigationVisible)}
              >
                <PanelLeft aria-hidden="true" size={16} />
              </button>
              {showIntelTopTabs ? (
                <>
                  <h3 ref={heading} tabIndex={-1} className="sr-only">{title}</h3>
                  <div className={styles.topTabs} role="tablist" aria-label="Intelligence views">
                    {INTEL_TABS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        role="tab"
                        aria-selected={intelTab === item}
                        className={styles.topTab}
                        onClick={() => setIntelTab(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <h3 ref={heading} tabIndex={-1} className={styles.toolbarTitle}>{title}</h3>
              )}
              <div className={styles.toolbarRight}>
                <span className={styles.demoLabel}>Demo data</span>
                <div className={styles.bellWrap}>
                  <button
                    type="button"
                    className={styles.bellButton}
                    aria-label="Notifications (13 alerts)"
                    aria-expanded={bellOpen}
                    onClick={() => setBellOpen((prev) => !prev)}
                  >
                    <Bell aria-hidden="true" size={15} />
                    <span className={styles.bellBadge} aria-hidden="true">13</span>
                  </button>
                  {bellOpen && (
                    <section className={styles.bellPopover} aria-label="Recent KEV alerts">
                      <div className={styles.bellPopoverHeader}>
                        <span>Active KEV alerts</span>
                        <button type="button" className={styles.quiet} onClick={() => setBellOpen(false)}>Close</button>
                      </div>
                      <ul>
                        {DEMO_CVES.slice(0, 3).map((cve) => (
                          <li key={cve.id}>
                            <button type="button" onClick={() => openIntelligence("CVEs", cve.id)}>
                              <strong>{cve.id} ({cve.severity})</strong>
                              <span>EPSS {cve.epss} · Patched in {cve.patchedIn}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              </div>
            </header>
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable region must be keyboard-focusable so keyboard users can scroll it. */}
            <div ref={workspace} className={styles.workspace} tabIndex={0} data-lenis-prevent>
              {view.step !== "overview" && (
                <button type="button" className={styles.quiet} onClick={goBack}>
                  <ArrowLeft aria-hidden="true" size={15} />
                  {view.step === "fix" ? "Back to affected image" : `Back to ${TITLES[view.area].toLowerCase()}`}
                </button>
              )}
              {view.step === "overview" && view.area === "dashboard" && (
                <div className={styles.dashboard}>
                  <ScanSummary
                    onOpenImages={() => open("images")}
                    onOpenStack={() => openIntelligence("Stack")}
                  />
                  <RiskSummary
                    onInspect={inspect}
                    onOpenCve={(cve) => openIntelligence("CVEs", cve)}
                  />
                  <LayerView />
                  <ImageInventory onInspect={inspect} onViewAll={() => open("images")} />
                </div>
              )}
              {view.step === "overview" && view.area === "images" && (
                <div className={styles.dashboard}>
                  <ImageInventory standalone onInspect={inspect} />
                </div>
              )}
              {view.step === "overview" && view.area === "intelligence" && (
                <div className={styles.dashboard}>
                  <DemoIntelligence
                    activeTab={intelTab}
                    onTabChange={setIntelTab}
                    initialQuery={cveQuery}
                    onInspectImageId={inspectById}
                  />
                </div>
              )}
              {view.step === "overview" && view.area === "compliance" && (
                <div className={styles.dashboard}>
                  <DemoCompliance />
                </div>
              )}
              {view.step === "image" && (
                <AffectedImage
                  image={view.image}
                  onCompare={() => setView({ area: view.area, step: "fix", image: view.image })}
                />
              )}
              {view.step === "fix" && <FixComparison image={view.image} onReset={() => open("dashboard")} />}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
