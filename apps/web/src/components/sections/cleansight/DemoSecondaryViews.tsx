import {
  ArrowRight,
  Bug,
  ChevronDown,
  ExternalLink,
  Focus,
  Layers,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import styles from "./CleanSightDemo.module.css";
import {
  COMPLIANCE_OVERVIEW,
  DEMO_CVES,
  DEMO_FRAMEWORKS,
  DEMO_IMAGES,
  DEMO_STACK_PACKAGES,
  INTELLIGENCE_OVERVIEW,
  SSDF_CONTROLS,
} from "./demo-data";
import { CveFlow } from "./CveFlow";
import { DemoSearchInput, DemoSelect, InfoDot } from "./DemoControls";

export type IntelligenceTab = "Overview" | "Exposure" | "Graph" | "CVEs" | "Stack" | "SBOM";

const INTEL_DISCOVERY_OPTIONS = [
  { value: "all", label: "All discoveries" },
  { value: "apk-test", label: "apk-test-Discovery" },
] as const;

const INTEL_SCAN_OPTIONS = [
  { value: "all", label: "All scans" },
  { value: "latest", label: "Latest scan" },
] as const;

const CVE_SEVERITY_OPTIONS = [
  { value: "all", label: "Any severity" },
  { value: "CRITICAL", label: "Critical" },
  { value: "HIGH", label: "High" },
] as const;

const CVE_SOURCE_OPTIONS = [
  { value: "all", label: "All sources" },
  { value: "CleanSight Scanner", label: "CleanSight Scanner" },
  { value: "Sysdig", label: "Sysdig" },
  { value: "NVD", label: "NVD" },
] as const;

const COMPLIANCE_DISCOVERY_OPTIONS = [
  { value: "apk", label: "apk-test-Discovery (Dec 2)" },
  { value: "all", label: "All discoveries" },
] as const;

const COMPLIANCE_FRAMEWORK_OPTIONS = [
  { value: "all", label: "All frameworks" },
  ...DEMO_FRAMEWORKS.map((fw) => ({ value: fw.slug, label: fw.name })),
] as const;

export function DemoIntelligence({
  activeTab,
  onTabChange,
  initialQuery = "",
  onInspectImageId,
}: {
  activeTab: IntelligenceTab;
  onTabChange: (tab: IntelligenceTab) => void;
  initialQuery?: string;
  onInspectImageId: (imageId: string) => void;
}): React.ReactElement {
  const [mode, setMode] = useState<"scanned" | "custom">("scanned");
  const [discovery, setDiscovery] = useState("all");
  const [scanScope, setScanScope] = useState("all");
  const [query, setQuery] = useState(initialQuery);
  const [severityFilter, setSeverityFilter] = useState("all");
  const [knownOnly, setKnownOnly] = useState(false);
  const [hasFixOnly, setHasFixOnly] = useState(false);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [highlightSeverity, setHighlightSeverity] = useState<string | null>(null);
  const [expandedCveId, setExpandedCveId] = useState<string | null>(null);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const filteredCves = DEMO_CVES.filter((cve) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      cve.id.toLowerCase().includes(q) ||
      cve.ecosystem.toLowerCase().includes(q) ||
      (cve.summary?.toLowerCase().includes(q) ?? false);
    const matchesSev = severityFilter === "all" || cve.severity === severityFilter;
    const matchesKev = !knownOnly || cve.kev;
    const matchesFix = !hasFixOnly || cve.patchedIn.length > 0;
    const matchesSource = sourceFilter === "all" || cve.source === sourceFilter;
    return matchesQuery && matchesSev && matchesKev && matchesFix && matchesSource;
  });

  const filteredStack = DEMO_STACK_PACKAGES.filter((pkg) => {
    const q = query.trim().toLowerCase();
    return (
      (!knownOnly || pkg.kev) &&
      (!q || `${pkg.name} ${pkg.version} ${pkg.ecosystem}`.toLowerCase().includes(q))
    );
  });

  return (
    <>
      <div className={styles.intelModeBar}>
        <div className={styles.modeToggle}>
          <button
            type="button"
            aria-pressed={mode === "scanned"}
            onClick={() => setMode("scanned")}
          >
            <Sparkles aria-hidden="true" size={12} />
            Your Scanned Images
            <InfoDot />
          </button>
          <button
            type="button"
            aria-pressed={mode === "custom"}
            onClick={() => {
              setMode("custom");
              onTabChange("Stack");
            }}
          >
            <Settings aria-hidden="true" size={12} />
            Configure your Own Stack
            <InfoDot />
          </button>
        </div>
        <div className={styles.scopeGroup}>
          <DemoSelect
            ariaLabel="Discovery filter"
            value={discovery}
            options={INTEL_DISCOVERY_OPTIONS}
            onChange={setDiscovery}
          />
          <DemoSelect
            ariaLabel="Scan filter"
            value={scanScope}
            options={INTEL_SCAN_OPTIONS}
            onChange={setScanScope}
          />
        </div>
      </div>

      {activeTab === "Overview" && (
        <>
          <dl className={styles.kpiCards5}>
            <div className={styles.kpiCard}>
              <dt className={styles.cardEyebrow}>Total findings <InfoDot /></dt>
              <dd>{INTELLIGENCE_OVERVIEW.totalFindings.toLocaleString()}</dd>
              <span className={styles.kpiCardSmall}>across {INTELLIGENCE_OVERVIEW.acrossImages} images</span>
            </div>
            <div className={styles.kpiCard}>
              <dt className={styles.cardEyebrow}>VEX affected <InfoDot /></dt>
              <dd>{INTELLIGENCE_OVERVIEW.vexAffected}</dd>
              <span className={styles.kpiCardSmall}>no VEX applied</span>
            </div>
            <div className={styles.kpiCard}>
              <dt className={styles.cardEyebrow}>KEV affected <InfoDot /></dt>
              <dd className={styles.danger}>{INTELLIGENCE_OVERVIEW.kevAffected}</dd>
              <span className={styles.kpiCardSmall}>actively exploited</span>
            </div>
            <div className={styles.kpiCard}>
              <dt className={styles.cardEyebrow}>Critical alerts <InfoDot /></dt>
              <dd className={styles.danger}>{INTELLIGENCE_OVERVIEW.criticalAlerts}</dd>
              <span className={styles.kpiCardSmall}>needs triage today</span>
            </div>
            <div className={styles.kpiCard}>
              <dt className={styles.cardEyebrow}>Affecting footprint <InfoDot /></dt>
              <dd>
                {INTELLIGENCE_OVERVIEW.affectingAssets}{" "}
                <span style={{ fontSize: "0.75rem", fontWeight: 500, color: "var(--demo-muted)" }}>assets</span>
              </dd>
              <span className={styles.kpiCardSmall}>{INTELLIGENCE_OVERVIEW.footprintMeta}</span>
            </div>
          </dl>

          <section className={styles.detailPanel} aria-label="CVE prioritization">
            <div className={styles.sankeyCardHeader}>
              <div className={styles.controlGroup} style={{ whiteSpace: "nowrap" }}>
                <h4 className={styles.cardTitle}>
                  <Focus aria-hidden="true" size={14} className={styles.accent} />
                  CVE prioritization
                  <InfoDot
                    label="About CVE prioritization"
                    text="Follow each finding from severity to exploit status, use, fix availability and cluster reach."
                    align="start"
                  />
                </h4>
                <span className={styles.muted} style={{ textTransform: "uppercase", fontSize: "0.625rem" }}>
                  All severities
                </span>
                <span className={styles.muted}>{INTELLIGENCE_OVERVIEW.totalFindings.toLocaleString()} total</span>
              </div>
              <div className={styles.severityChips}>
                {INTELLIGENCE_OVERVIEW.severities.map((sev) => (
                  <button
                    key={sev.label}
                    type="button"
                    className={styles.sevChip}
                    aria-pressed={highlightSeverity === sev.label}
                    style={{ color: sev.color }}
                    onClick={() =>
                      setHighlightSeverity((prev) => (prev === sev.label ? null : sev.label))
                    }
                  >
                    <span>{sev.label}</span>
                    <span>{sev.count.toLocaleString()}</span>
                  </button>
                ))}
              </div>
            </div>
            <p className={styles.muted} style={{ marginTop: "0.3rem" }}>
              CVEs flow left to right through severity, known exploit activity (KEV), image blast radius, fix availability, and cluster reach. Hover any bar or ribbon for counts.
            </p>

            <div className={styles.sankeyLayout}>
              <CveFlow highlightSeverity={highlightSeverity} />

              <dl className={styles.sankeyRightStats}>
                {INTELLIGENCE_OVERVIEW.rightStats.map((stat) => (
                  <div key={stat.label} className={styles.sankeyStatBox}>
                    <dt>
                      <span>{stat.label}</span>
                      <InfoDot label={`About ${stat.label.toLowerCase()}`} text={stat.hint} />
                    </dt>
                    <dd>{stat.value}</dd>
                    <small>{stat.sub}</small>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className={styles.detailPanel}>
            <div className={styles.cardTitleRow}>
              <div>
                <h4 className={styles.cardTitle}>Explore stack <InfoDot /></h4>
                <p className={styles.muted}>Critical &amp; high libraries</p>
              </div>
              <button
                type="button"
                className={styles.quiet}
                onClick={() => onTabChange("Stack")}
              >
                Manage stack <ArrowRight aria-hidden="true" size={13} />
              </button>
            </div>
          </section>
        </>
      )}

      {activeTab === "CVEs" && (
        <>
          <div className={styles.pageHeaderRow}>
            <div className={styles.pageHeaderMain}>
              <h4 className={styles.cardTitle}>
                <Shield aria-hidden="true" size={16} className={styles.accent} />
                CVEs
              </h4>
              <p className={styles.subtitle}>
                Prioritize vulnerabilities from your latest completed scan with CVSS, EPSS, KEV, and fix context.
              </p>
            </div>
            <div className={styles.pageHeaderActions}>
              <button
                type="button"
                className={styles.outlineButton}
                onClick={() => {
                  setQuery("");
                  setSeverityFilter("all");
                  setKnownOnly(false);
                  setHasFixOnly(false);
                  setSourceFilter("all");
                }}
              >
                <RefreshCw aria-hidden="true" size={12} /> Refresh
              </button>
            </div>
          </div>

          <div className={styles.filtersRow}>
            <div className={styles.filters}>
              <DemoSearchInput
                ariaLabel="Search CVEs"
                placeholder="Search CVE ID, GHSA, package…"
                value={query}
                onChange={setQuery}
              />
              <DemoSelect
                ariaLabel="Filter CVEs by severity"
                value={severityFilter}
                options={CVE_SEVERITY_OPTIONS}
                onChange={setSeverityFilter}
              />
              <button
                type="button"
                className={styles.outlineButton}
                aria-pressed={knownOnly}
                onClick={() => setKnownOnly((prev) => !prev)}
              >
                KEV only
              </button>
              <button
                type="button"
                className={styles.outlineButton}
                aria-pressed={hasFixOnly}
                onClick={() => setHasFixOnly((prev) => !prev)}
              >
                Has fix
              </button>
              <DemoSelect
                ariaLabel="Filter CVEs by source"
                prefix="Source:"
                value={sourceFilter}
                options={CVE_SOURCE_OPTIONS}
                onChange={setSourceFilter}
              />
            </div>
            <span className={styles.muted}>10,133 findings</span>
          </div>

          <div className={styles.cveList}>
            {filteredCves.map((cve) => {
              const expanded = expandedCveId === cve.id;
              return (
                <article key={cve.id} className={styles.cveCard}>
                  <p className={styles.cveDate}>{cve.published} · {cve.age}</p>
                  <h5 className={styles.cveId}>{cve.id}</h5>
                  <div className={styles.cveTags}>
                    <span
                      className={styles.priority}
                      data-risk={cve.severity === "CRITICAL" ? "Critical" : "High"}
                    >
                      {cve.severity}
                    </span>
                    {cve.kev && <span className={styles.kevPill}>KEV</span>}
                    <span className={styles.cveTagNeutral}>{cve.ecosystem}</span>
                    <span className={styles.cveTagNeutral}>{cve.source}</span>
                    <span className={styles.cveTagPatched}>Patched in {cve.patchedIn}</span>
                  </div>
                  <div className={styles.cveBodyRow}>
                    <div className={styles.cveBugIcon} data-sev={cve.severity} aria-hidden="true">
                      <Bug size={18} />
                    </div>
                    <div>
                      <p className={styles.cveSummary}>
                        {cve.summary
                          ? expanded
                            ? cve.summary
                            : `${cve.summary.slice(0, 210)}${cve.summary.length > 210 ? "…" : ""}`
                          : "No advisory summary available from Tricorder for this CVE yet."}
                      </p>
                      <div className={styles.cveLinks}>
                        {cve.summary && cve.summary.length > 210 && (
                          <button
                            type="button"
                            onClick={() => setExpandedCveId(expanded ? null : cve.id)}
                          >
                            {expanded ? "Show less" : "Read more"}
                          </button>
                        )}
                        <a
                          href={`https://nvd.nist.gov/vuln/detail/${cve.id}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink aria-hidden="true" size={11} /> NVD advisory
                        </a>
                        <button
                          type="button"
                          onClick={() => onInspectImageId(cve.linkedImageId)}
                        >
                          Full detail <ArrowRight aria-hidden="true" size={11} />
                        </button>
                      </div>
                    </div>
                    <dl className={styles.cveScores}>
                      <div>
                        <dd>{cve.epss}</dd>
                        <dt>EPSS <InfoDot /></dt>
                      </div>
                      <div>
                        <dd>
                          <span
                            className={styles.riskBox}
                            data-warn={cve.riskScore < 90}
                          >
                            {cve.riskScore}
                          </span>
                        </dd>
                        <dt>RISK <InfoDot /></dt>
                      </div>
                      <div>
                        <dd>{cve.cvss}</dd>
                        <dt>CVSS <InfoDot /></dt>
                      </div>
                    </dl>
                  </div>
                </article>
              );
            })}
            {filteredCves.length === 0 && (
              <p className={styles.muted}>No CVEs match these filters.</p>
            )}
          </div>
        </>
      )}

      {activeTab === "Stack" && (
        <>
          <div className={styles.pageHeaderRow}>
            <div className={styles.pageHeaderMain}>
              <div className={styles.pageTitleWithBadge}>
                <Layers aria-hidden="true" size={16} className={styles.accent} />
                <h4>Stack</h4>
                <span className={styles.countPill}>700 packages</span>
              </div>
              <p className={styles.subtitle}>
                Packages with CVEs from your selected scan, populated automatically when the scan completes and threat intelligence lands. Click a card for full package and CVE detail.
              </p>
            </div>
            <div className={styles.pageHeaderActions}>
              <button
                type="button"
                className={styles.outlineButton}
                onClick={() => {
                  setQuery("");
                  setKnownOnly(false);
                }}
              >
                <RefreshCw aria-hidden="true" size={12} /> Refresh
              </button>
            </div>
          </div>

          <div className={styles.filters}>
            <DemoSearchInput
              ariaLabel="Search libraries"
              placeholder="Search libraries…"
              value={query}
              onChange={setQuery}
            />
            <button
              type="button"
              className={styles.outlineButton}
              aria-pressed={knownOnly}
              onClick={() => setKnownOnly((prev) => !prev)}
            >
              KEV only
            </button>
          </div>

          <p className={styles.muted}>700 packages · sorted by CVE count, highest first</p>

          <div className={styles.stackGrid}>
            {filteredStack.map((pkg) => {
              const total = Math.max(pkg.crit + pkg.high + pkg.med + pkg.low, 1);
              return (
                <button
                  key={`${pkg.rank}-${pkg.name}-${pkg.version}`}
                  type="button"
                  className={styles.stackCard}
                  onClick={() => onInspectImageId(pkg.linkedImageId)}
                >
                  <div>
                    <div className={styles.stackCardTop}>
                      <strong>{pkg.name}</strong>
                      <span className={styles.stackRank}>#{pkg.rank}</span>
                    </div>
                    <p className={styles.stackMeta}>{pkg.version}</p>
                    <p className={styles.stackMeta}>{pkg.ecosystem}</p>
                  </div>
                  <div>
                    <div className={styles.stackBottom}>
                      <span className={styles.stackCveCount}>
                        {pkg.cves} <span>{pkg.cves === 1 ? "CVE" : "CVEs"}</span>
                      </span>
                      <span className={styles.stackBreakdown}>
                        <span>C{pkg.crit}</span>
                        <span style={{ color: pkg.high > 0 ? "#f3c13a" : undefined }}>H{pkg.high}</span>
                        <span style={{ color: pkg.med > 0 ? "#f08a38" : undefined }}>M{pkg.med}</span>
                        <span>L{pkg.low}</span>
                        {pkg.riskScore !== null && (
                          <span className={styles.riskPill}>risk {pkg.riskScore}</span>
                        )}
                      </span>
                    </div>
                    <div className={styles.bar} style={{ marginTop: "0.4rem", blockSize: "0.22rem" }} aria-hidden="true">
                      {pkg.crit > 0 && <span style={{ flexGrow: pkg.crit / total, backgroundColor: "#e5535b" }} />}
                      {pkg.high > 0 && <span style={{ flexGrow: pkg.high / total, backgroundColor: "#f3c13a" }} />}
                      {pkg.med > 0 && <span style={{ flexGrow: pkg.med / total, backgroundColor: "#f08a38" }} />}
                      {pkg.low > 0 && <span style={{ flexGrow: pkg.low / total, backgroundColor: "#2cc690" }} />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          {filteredStack.length === 0 && (
            <p className={styles.muted}>No packages match these filters.</p>
          )}
        </>
      )}

      {(activeTab === "Exposure" || activeTab === "Graph" || activeTab === "SBOM") && (
        <section className={styles.detailPanel}>
          <div className={styles.cardTitleRow}>
            <div>
              <h4 className={styles.cardTitle}>
                {activeTab === "Exposure"
                  ? "Cluster & namespace exposure"
                  : activeTab === "Graph"
                    ? "Dependency & blast radius graph"
                    : "CycloneDX SBOM components"}
              </h4>
              <p className={styles.muted}>
                {activeTab === "Exposure"
                  ? "Runtime blast radius across 2 clusters and 11 active namespaces."
                  : activeTab === "Graph"
                    ? "Trace how vulnerable packages propagate into running container workloads."
                    : "Inspect verified software bill of materials components across scanned images."}
              </p>
            </div>
            <button
              type="button"
              className={styles.quiet}
              onClick={() => onTabChange("Overview")}
            >
              Back to Overview <ArrowRight aria-hidden="true" size={13} />
            </button>
          </div>
          <div className={styles.tableScroll} style={{ marginTop: "0.75rem" }}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Image</th>
                  <th scope="col">Workload</th>
                  <th scope="col">Key package</th>
                  <th scope="col">Findings</th>
                  <th scope="col">Remediation</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_IMAGES.map((img) => (
                  <tr key={img.id}>
                    <th scope="row">
                      <button
                        type="button"
                        className={styles.inspect}
                        onClick={() => onInspectImageId(img.id)}
                      >
                        <strong>{img.name}:{img.version}</strong>
                      </button>
                    </th>
                    <td className={styles.muted}>{img.workload}</td>
                    <td>{img.finding.packageName} {img.finding.installedVersion}</td>
                    <td>{img.current.findings}</td>
                    <td className={styles.success}>{img.remediationTarget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}

export function DemoCompliance(): React.ReactElement {
  const [subTab, setSubTab] = useState<"Overview" | "Controls" | "Evidence" | "Frameworks">("Overview");
  const [discovery, setDiscovery] = useState("apk");
  const [scanScope, setScanScope] = useState("all");
  const [selectedSlug, setSelectedSlug] = useState<string>("ssdf");
  const [frameworkScope, setFrameworkScope] = useState<string>("all");
  const [controlFilter, setControlFilter] = useState<"all" | "failing" | "passing">("all");
  const [expandedControlId, setExpandedControlId] = useState<string | null>(null);

  const selectedFramework =
    DEMO_FRAMEWORKS.find((fw) => fw.slug === selectedSlug) ?? DEMO_FRAMEWORKS[0];
  if (!selectedFramework) return <></>;
  const scoredFrameworks = DEMO_FRAMEWORKS.filter((fw) => fw.score !== null);

  const visibleControls = SSDF_CONTROLS.filter((c) => {
    if (controlFilter === "failing") return c.failed !== null && c.failed > 0;
    if (controlFilter === "passing") return c.failed === 0;
    return true;
  });

  return (
    <>
      <div>
        <p className={styles.subtitle}>
          Control level results for your scanned images, mapped to the frameworks you have enabled.
        </p>
        <p className={styles.muted} style={{ marginTop: "0.2rem" }}>
          <InfoDot /> Hover over, tab to, or tap any item for a plain English explanation.
        </p>
      </div>

      <div className={styles.scope}>
        <div className={styles.scopeGroup}>
          <span className={styles.scopeLabel}>Viewing</span>
          <DemoSelect
            ariaLabel="Compliance discovery filter"
            value={discovery}
            options={COMPLIANCE_DISCOVERY_OPTIONS}
            onChange={setDiscovery}
          />
          <DemoSelect
            ariaLabel="Compliance scan filter"
            value={scanScope}
            options={INTEL_SCAN_OPTIONS}
            onChange={setScanScope}
          />
          <DemoSelect
            ariaLabel="Compliance framework filter"
            value={subTab === "Controls" ? selectedSlug : frameworkScope}
            options={COMPLIANCE_FRAMEWORK_OPTIONS}
            onChange={(next) => {
              setFrameworkScope(next);
              if (next !== "all") {
                setSelectedSlug(next);
                setSubTab("Controls");
              } else {
                setSubTab("Overview");
              }
            }}
          />
        </div>
        <span className={styles.muted}>Last evaluated: {COMPLIANCE_OVERVIEW.lastEvaluated}</span>
      </div>

      <dl className={styles.kpiCards4}>
        <div className={styles.kpiCard}>
          <dt className={styles.cardEyebrow}>Overall compliance <InfoDot /></dt>
          <dd>{COMPLIANCE_OVERVIEW.overallScore}%</dd>
          <span className={styles.kpiCardSmall}>
            {COMPLIANCE_OVERVIEW.passingChecks.toLocaleString()} of {COMPLIANCE_OVERVIEW.totalChecks.toLocaleString()} control checks pass
          </span>
        </div>
        <div className={styles.kpiCard}>
          <dt className={styles.cardEyebrow}>Frameworks enabled <InfoDot /></dt>
          <dd>{COMPLIANCE_OVERVIEW.frameworksEnabled}</dd>
          <span className={styles.kpiCardSmall}>of {COMPLIANCE_OVERVIEW.frameworksAvailable} available</span>
        </div>
        <div className={styles.kpiCard}>
          <dt className={styles.cardEyebrow}>Images assessed <InfoDot /></dt>
          <dd>{COMPLIANCE_OVERVIEW.imagesAssessed}</dd>
          <span className={styles.kpiCardSmall}>across {COMPLIANCE_OVERVIEW.clustersAssessed} clusters</span>
        </div>
        <div className={styles.kpiCard}>
          <dt className={styles.cardEyebrow}>Failing controls <InfoDot /></dt>
          <dd>{COMPLIANCE_OVERVIEW.failingControls}</dd>
          <span className={styles.kpiCardSmall}>across {COMPLIANCE_OVERVIEW.failingFrameworks} frameworks</span>
        </div>
      </dl>

      <div className={styles.underlineTabs} role="tablist" aria-label="Compliance views">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "Overview"}
          className={styles.underlineTab}
          onClick={() => setSubTab("Overview")}
        >
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "Controls"}
          className={styles.underlineTab}
          onClick={() => setSubTab("Controls")}
        >
          Controls
          <span className={styles.failingCountPill}>{COMPLIANCE_OVERVIEW.failingControls} failing</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "Evidence"}
          className={styles.underlineTab}
          onClick={() => setSubTab("Evidence")}
        >
          Evidence
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "Frameworks"}
          className={styles.underlineTab}
          onClick={() => setSubTab("Frameworks")}
        >
          Frameworks
        </button>
      </div>

      {subTab === "Overview" && (
        <div className={styles.complianceGrid}>
          <section aria-label="Framework posture" className={styles.detailPanel}>
            <div className={styles.cardTitleRow}>
              <div>
                <h4 className={styles.cardTitle}>Framework posture <InfoDot /></h4>
                <p className={styles.muted}>Lowest score first. Select a framework to see its controls.</p>
              </div>
              <div className={styles.legendRow}>
                <span><span className={styles.legendDot} style={{ backgroundColor: "var(--demo-success)" }} />Passing</span>
                <span><span className={styles.legendDot} style={{ backgroundColor: "var(--demo-danger)" }} />Failing</span>
              </div>
            </div>
            <div className={styles.tableScroll}>
              <table className={styles.postureTable}>
                <thead>
                  <tr>
                    <th scope="col">Framework <InfoDot /></th>
                    <th scope="col">Posture <InfoDot /></th>
                    <th scope="col">Score <InfoDot /></th>
                    <th scope="col">Last 30 days <InfoDot /></th>
                    <th scope="col">Coverage <InfoDot /></th>
                    <th scope="col">Last eval</th>
                  </tr>
                </thead>
                <tbody>
                  {scoredFrameworks.map((fw) => {
                    const score = fw.score ?? 0;
                    return (
                      <tr key={fw.slug}>
                        <td>
                          <button
                            type="button"
                            className={styles.inspect}
                            onClick={() => {
                              setSelectedSlug(fw.slug);
                              setSubTab("Controls");
                            }}
                          >
                            <span>
                              <strong style={{ color: "#ffffff" }}>{fw.name}</strong>
                              <span className={styles.version}>{fw.shortName} · {fw.version}</span>
                            </span>
                          </button>
                        </td>
                        <td style={{ minWidth: "6rem" }}>
                          <div className={styles.bar} aria-hidden="true">
                            <span style={{ flexGrow: score, backgroundColor: "#2cc690" }} />
                            <span style={{ flexGrow: 100 - score, backgroundColor: "#e5535b" }} />
                          </div>
                        </td>
                        <td className={score < 70 ? styles.danger : styles.success} style={{ fontWeight: 600 }}>
                          {score}%
                        </td>
                        <td className={styles.muted}>-</td>
                        <td>{fw.coverage}%</td>
                        <td className={styles.muted}>{fw.lastEval}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.detailPanel} aria-label="Compliance trend">
            <h4 className={styles.cardTitle}>Compliance trend <InfoDot /></h4>
            <p className={styles.muted}>Overall score, last 12 weeks</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginTop: "0.45rem" }}>
              <strong style={{ font: "700 1.5rem/1.1 var(--font-display)", color: "#ffffff" }}>
                {COMPLIANCE_OVERVIEW.overallScore}%
              </strong>
              <span className={styles.danger} style={{ fontSize: "var(--cs-fs-xs)" }}>
                {COMPLIANCE_OVERVIEW.trendDelta}
              </span>
            </div>
            <svg
              className={styles.trendSvg}
              viewBox="0 0 280 155"
              role="img"
              aria-label="Compliance score trend over the last 12 weeks ending at 48%"
            >
              <line x1="28" y1="16" x2="268" y2="16" stroke="#1b1d24" />
              <line x1="28" y1="48" x2="268" y2="48" stroke="#1b1d24" />
              <line x1="28" y1="92" x2="268" y2="92" stroke="#1b1d24" />
              <line x1="28" y1="126" x2="268" y2="126" stroke="#1b1d24" />

              <text x="2" y="19" fill="#6f7482" fontSize="8">75%</text>
              <text x="2" y="51" fill="#6f7482" fontSize="8">60%</text>
              <text x="2" y="95" fill="#6f7482" fontSize="8">40%</text>
              <text x="2" y="129" fill="#6f7482" fontSize="8">30%</text>

              <polyline
                points="210,32 236,112 262,82"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
              />
              <circle cx="210" cy="32" r="3.2" fill="#38bdf8" />
              <circle cx="236" cy="112" r="3.2" fill="#38bdf8" />
              <circle cx="262" cy="82" r="3.8" fill="#38bdf8" />

              <text x="26" y="146" fill="#6f7482" fontSize="8">Sep 21</text>
              <text x="72" y="146" fill="#6f7482" fontSize="8">Oct 5</text>
              <text x="114" y="146" fill="#6f7482" fontSize="8">Oct 19</text>
              <text x="158" y="146" fill="#6f7482" fontSize="8">Nov 2</text>
              <text x="198" y="146" fill="#6f7482" fontSize="8">Nov 16</text>
              <text x="240" y="146" fill="#6f7482" fontSize="8">Nov 30</text>
            </svg>
          </section>
        </div>
      )}

      {subTab === "Controls" && (
        <div className={styles.controlsLayout}>
          <aside className={styles.frameworkSidebar} aria-label="Compliance frameworks list">
            <h4 className={styles.cardEyebrow}>Frameworks <InfoDot /></h4>
            <div className={styles.frameworkSidebarList}>
              {DEMO_FRAMEWORKS.map((fw) => (
                <button
                  key={fw.slug}
                  type="button"
                  aria-pressed={fw.slug === selectedFramework.slug}
                  onClick={() => setSelectedSlug(fw.slug)}
                >
                  <span>{fw.name}</span>
                  <span
                    className={
                      fw.score === null
                        ? styles.muted
                        : fw.score < 70
                          ? styles.danger
                          : styles.success
                    }
                    style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
                  >
                    {fw.score === null ? "-" : `${fw.score}%`}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.outlineButton}
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => setSubTab("Frameworks")}
            >
              Manage frameworks
            </button>
          </aside>

          <div className={styles.dashboard}>
            <section className={styles.detailPanel}>
              <div className={styles.cardTitleRow}>
                <div>
                  <h4 style={{ font: "600 1.0625rem/1.2 var(--font-display)", color: "#ffffff" }}>
                    {selectedFramework.name}
                  </h4>
                  <span className={styles.muted}>{selectedFramework.shortName}</span>
                </div>
                <div className={styles.scopeGroup}>
                  <span className={styles.muted}>Last 30 days: -</span>
                  <span className={styles.countPill}>Version: {selectedFramework.version}</span>
                </div>
              </div>
              <dl className={styles.controlsStats4}>
                <div className={styles.controlsStatBox}>
                  <dt>Score</dt>
                  <dd className={selectedFramework.score !== null && selectedFramework.score < 70 ? styles.danger : styles.success}>
                    {selectedFramework.score === null ? "-" : `${selectedFramework.score}%`}
                  </dd>
                </div>
                <div className={styles.controlsStatBox}>
                  <dt>Passing</dt>
                  <dd className={styles.success}>{selectedFramework.passing}</dd>
                </div>
                <div className={styles.controlsStatBox}>
                  <dt>Failing</dt>
                  <dd className={styles.danger}>{selectedFramework.failing}</dd>
                </div>
                <div className={styles.controlsStatBox}>
                  <dt>Coverage</dt>
                  <dd style={{ color: "#ffffff" }}>
                    {selectedFramework.coverage === null ? "-" : `${selectedFramework.coverage}%`}
                  </dd>
                </div>
              </dl>
            </section>

            <section className={styles.inventory} aria-label="Control checks">
              <div className={styles.inventoryHeader}>
                <div className={styles.filters}>
                  <button
                    type="button"
                    className={styles.outlineButton}
                    aria-pressed={controlFilter === "all"}
                    onClick={() => setControlFilter("all")}
                  >
                    All 9
                  </button>
                  <button
                    type="button"
                    className={styles.outlineButton}
                    aria-pressed={controlFilter === "failing"}
                    onClick={() => setControlFilter("failing")}
                  >
                    Failing 7
                  </button>
                  <button
                    type="button"
                    className={styles.outlineButton}
                    aria-pressed={controlFilter === "passing"}
                    onClick={() => setControlFilter("passing")}
                  >
                    Passing 1
                  </button>
                </div>
              </div>
              <div className={styles.tableScroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Control <InfoDot /></th>
                      <th scope="col">Title <InfoDot /></th>
                      <th scope="col">Severity <InfoDot /></th>
                      <th scope="col">Failed <InfoDot /></th>
                      <th scope="col">Pass rate <InfoDot /></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleControls.map((ctrl) => {
                      const isExpanded = expandedControlId === ctrl.id;
                      return (
                        <tr key={ctrl.id}>
                          <th scope="row">
                            <button
                              type="button"
                              className={styles.inspect}
                              style={{ color: "var(--demo-accent)", fontWeight: 600 }}
                              aria-expanded={isExpanded}
                              onClick={() => setExpandedControlId(isExpanded ? null : ctrl.id)}
                            >
                              {ctrl.id}
                            </button>
                          </th>
                          <td>
                            {ctrl.title}
                            {isExpanded && (
                              <p className={styles.controlDetailRow} style={{ marginTop: "0.45rem", padding: "0.45rem", borderRadius: "0.3rem" }}>
                                {ctrl.detail}
                              </p>
                            )}
                          </td>
                          <td>
                            <span className={styles.priority} data-risk={ctrl.severity}>
                              {ctrl.severity}
                            </span>
                          </td>
                          <td className={ctrl.failed && ctrl.failed > 0 ? styles.danger : styles.muted}>
                            {ctrl.failed === null ? "Not checked" : `${ctrl.failed} of ${ctrl.total}`}
                          </td>
                          <td>
                            <button
                              type="button"
                              className={styles.inspect}
                              aria-expanded={isExpanded}
                              aria-label={`Toggle details for ${ctrl.id}`}
                              onClick={() => setExpandedControlId(isExpanded ? null : ctrl.id)}
                            >
                              <span className={styles.kpiTrack} style={{ width: "3.2rem" }} aria-hidden="true">
                                <span
                                  className={styles.kpiFill}
                                  style={{
                                    width: `${ctrl.passRate ?? 0}%`,
                                    background: ctrl.passRate === 100 ? "var(--demo-success)" : "var(--demo-accent)",
                                  }}
                                />
                              </span>
                              <span className={styles.muted}>
                                {ctrl.passRate === null ? "-" : `${ctrl.passRate}%`}
                              </span>
                              <ChevronDown aria-hidden="true" size={12} className={styles.muted} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {(subTab === "Evidence" || subTab === "Frameworks") && (
        <section className={styles.detailPanel}>
          <div className={styles.cardTitleRow}>
            <div>
              <h4 className={styles.cardTitle}>
                {subTab === "Evidence" ? "Cryptographic evidence & attestations" : "Enabled compliance frameworks"}
              </h4>
              <p className={styles.muted}>
                {subTab === "Evidence"
                  ? "Signed CycloneDX SBOMs, Cosign signatures, and SLSA provenance evaluated across 45 images."
                  : "11 of 12 compliance frameworks active for automated continuous posture checks."}
              </p>
            </div>
            <button
              type="button"
              className={styles.quiet}
              onClick={() => setSubTab("Controls")}
            >
              View controls <ArrowRight aria-hidden="true" size={13} />
            </button>
          </div>
          <div className={styles.tableScroll} style={{ marginTop: "0.75rem" }}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Framework</th>
                  <th scope="col">Version</th>
                  <th scope="col">Passing</th>
                  <th scope="col">Failing</th>
                  <th scope="col">Score</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_FRAMEWORKS.map((fw) => (
                  <tr key={fw.slug}>
                    <th scope="row">{fw.name}</th>
                    <td className={styles.muted}>{fw.version}</td>
                    <td className={styles.success}>{fw.passing}</td>
                    <td className={styles.danger}>{fw.failing}</td>
                    <td>{fw.score === null ? "Pending" : `${fw.score}%`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
