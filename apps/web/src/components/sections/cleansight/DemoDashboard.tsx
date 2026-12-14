import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  Cloud,
  Cpu,
  Download,
  Layers,
  Maximize2,
  RefreshCw,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { useState } from "react";
import styles from "./CleanSightDemo.module.css";
import {
  DASHBOARD_OVERVIEW,
  DASHBOARD_SEVERITY_BREAKDOWN,
  DEMO_ECOSYSTEMS,
  DEMO_IMAGES,
  DEMO_LAYERS,
  DEMO_SEVERITIES,
  IMAGES_OVERVIEW,
  type DemoImage,
} from "./demo-data";
import { DemoCheckbox, DemoSearchInput, DemoSelect, InfoDot } from "./DemoControls";

const REPORT = [
  "Image,Registry,Findings,Fixable,Known exploited,Remediation target,Findings with CleanStart",
  ...DEMO_IMAGES.map(({ name, version, registry, current, remediationTarget, recommended }) =>
    [
      `${name}:${version}`,
      registry,
      current.findings,
      current.fixable,
      current.knownExploited,
      remediationTarget,
      recommended.findings,
    ].join(","),
  ),
].join("\n");

const DISCOVERY_OPTIONS = [
  { value: "all", label: "All discoveries" },
  { value: "apk-test", label: "apk-test-Discovery (Dec 2)" },
  { value: "prod-eks", label: "prod-eks-us-east" },
] as const;

const SCAN_OPTIONS = [
  { value: "all", label: "All scans" },
  { value: "latest", label: "Latest scan (Dec 7)" },
] as const;

const SEVERITY_OPTIONS = [
  { value: "all", label: "All severities" },
  { value: "Critical", label: "Critical" },
  { value: "High", label: "High" },
  { value: "Medium", label: "Medium" },
] as const;

const IMAGE_STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "vulnerable", label: "Vulnerable" },
  { value: "kev", label: "KEV affected" },
] as const;

const IMAGE_SORT_OPTIONS = [
  { value: "risk", label: "Sort: Risk" },
  { value: "findings", label: "Sort: Findings" },
  { value: "name", label: "Sort: Name" },
] as const;

const SHOW_OPTIONS = [
  { value: "3", label: "3" },
  { value: "5", label: "5" },
  { value: "6", label: "All" },
] as const;

function sbomHref(image: DemoImage): string {
  const bom = {
    bomFormat: "CycloneDX",
    specVersion: "1.6",
    version: 1,
    metadata: { component: { type: "container", name: image.name, version: image.version } },
    components: [
      { type: "library", name: image.finding.packageName, version: image.finding.installedVersion },
    ],
  };
  return `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(bom, null, 2))}`;
}

export function ScanSummary({
  onOpenImages,
  onOpenStack,
}: {
  onOpenImages: () => void;
  onOpenStack: () => void;
}): React.ReactElement {
  const [discovery, setDiscovery] = useState("all");
  const [scanScope, setScanScope] = useState("all");
  const multiplier = discovery === "all" ? 1 : 0.42;
  const findings = Math.round(DASHBOARD_OVERVIEW.totalFindings * multiplier);
  const images = discovery === "all" ? DASHBOARD_OVERVIEW.imagesScanned : 61;
  const kev = discovery === "all" ? DASHBOARD_OVERVIEW.kevCount : 14;
  const removed = Math.round(DASHBOARD_OVERVIEW.eliminatedFindings * multiplier);

  return (
    <>
      <p className={styles.subtitle}>
        Exposure, actively exploited CVEs and remediation targets across every scan in scope.
      </p>
      <div className={styles.scope}>
        <div className={styles.scopeGroup}>
          <span className={styles.scopeLabel}>Viewing</span>
          <DemoSelect
            ariaLabel="Filter by discovery"
            value={discovery}
            options={DISCOVERY_OPTIONS}
            onChange={setDiscovery}
          />
          <DemoSelect
            ariaLabel="Filter by scan"
            value={scanScope}
            options={SCAN_OPTIONS}
            onChange={setScanScope}
          />
          <span className={styles.scopePill}>
            <span className={styles.scopeDot} aria-hidden="true" />
            {scanScope === "all" ? "ALL SCANS" : "LATEST SCAN"}
          </span>
        </div>
        <a
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(REPORT)}`}
          download="cleansight-executive-security-report.csv"
          className={styles.outlineButton}
        >
          <Download aria-hidden="true" size={13} /> Download Executive Security Report
        </a>
      </div>
      <p className={styles.scanHeadline}>
        <strong>{findings.toLocaleString()}</strong> findings in <strong>{images}</strong> images.{" "}
        <strong className={styles.danger}>{kev} are actively exploited.</strong>{" "}
        CleanStart hardened images remove <strong>{removed.toLocaleString()} ({DASHBOARD_OVERVIEW.reductionPct}%)</strong>.
      </p>
      <div className={styles.kpiStrip}>
        <div className={styles.kpiCell}>
          <div className={styles.kpiTop}>
            <span className={styles.cardEyebrow}>Clusters <InfoDot /></span>
            <ArrowUpRight aria-hidden="true" size={13} className={styles.kpiArrow} />
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{DASHBOARD_OVERVIEW.clusters}</span>
          </div>
        </div>
        <button
          type="button"
          className={`${styles.kpiCell} ${styles.kpiCellButton}`}
          onClick={onOpenImages}
        >
          <div className={styles.kpiTop}>
            <span className={styles.cardEyebrow}>Discovered images <InfoDot /></span>
            <ArrowUpRight aria-hidden="true" size={13} className={styles.kpiArrow} />
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{DASHBOARD_OVERVIEW.discoveredImages}</span>
          </div>
        </button>
        <button
          type="button"
          className={`${styles.kpiCell} ${styles.kpiCellButton}`}
          onClick={onOpenImages}
        >
          <div className={styles.kpiTop}>
            <span className={styles.cardEyebrow}>Images scanned <InfoDot /></span>
            <ArrowUpRight aria-hidden="true" size={13} className={styles.kpiArrow} />
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{images}</span>
            <div className={styles.kpiProgressWrap}>
              <span className={styles.kpiTrack} aria-hidden="true">
                <span className={styles.kpiFill} style={{ width: `${DASHBOARD_OVERVIEW.scanCoveragePct}%` }} />
              </span>
              <span className={styles.kpiSub}>{DASHBOARD_OVERVIEW.scanCoveragePct}% covered</span>
            </div>
          </div>
        </button>
        <button
          type="button"
          className={`${styles.kpiCell} ${styles.kpiCellButton}`}
          onClick={onOpenStack}
        >
          <div className={styles.kpiTop}>
            <span className={styles.cardEyebrow}>Vulnerable packages <InfoDot /></span>
            <ArrowUpRight aria-hidden="true" size={13} className={styles.kpiArrow} />
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{DASHBOARD_OVERVIEW.vulnerablePackages}</span>
          </div>
        </button>
      </div>
    </>
  );
}

export function RiskSummary({
  onInspect,
  onOpenCve,
}: {
  onInspect: (image: DemoImage) => void;
  onOpenCve: (cveQuery: string) => void;
}): React.ReactElement {
  const remainingPct = Math.round(
    (DASHBOARD_OVERVIEW.withCleanStartFindings / DASHBOARD_OVERVIEW.totalFindings) * 100,
  );
  const kevImages = DEMO_IMAGES.slice(0, 3);

  return (
    <section aria-labelledby="demo-risk-summary">
      <h4 id="demo-risk-summary" className={styles.panelLabel}>Risk summary</h4>
      <div className={styles.riskGrid}>
        <section className={styles.detailPanel}>
          <h5 className={styles.cardEyebrow}>Exposure</h5>
          <strong className={styles.riskNumber}>{DASHBOARD_OVERVIEW.totalFindings.toLocaleString()}</strong>
          <p className={styles.riskSub}>
            findings across <strong>{DASHBOARD_OVERVIEW.imagesScanned} images</strong> and{" "}
            <strong>{DASHBOARD_OVERVIEW.vulnerablePackages} packages</strong>
          </p>
          <div className={styles.bar} aria-hidden="true">
            {DASHBOARD_SEVERITY_BREAKDOWN.map(({ label, color, count }) => (
              <span key={label} style={{ flexGrow: count, backgroundColor: color }} />
            ))}
          </div>
          <dl className={styles.severityList}>
            {DASHBOARD_SEVERITY_BREAKDOWN.map(({ label, color, count, pct }) => (
              <div key={label}>
                <dt><span style={{ backgroundColor: color }} />{label}</dt>
                <dd>
                  <span>{count.toLocaleString()}</span>
                  <span className={styles.severityPct}>{pct}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.detailPanel}>
          <h5 className={styles.cardEyebrow}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/footer/cleanstart-mark.svg" alt="" width={12} height={14} aria-hidden="true" />
            CleanStart remediation
          </h5>
          <strong className={`${styles.riskNumber} ${styles.success}`}>
            <ArrowDown aria-hidden="true" size={20} /> {DASHBOARD_OVERVIEW.reductionPct}%
          </strong>
          <p className={styles.riskSub}>
            {DASHBOARD_OVERVIEW.eliminatedFindings.toLocaleString()} CVEs eliminated with CleanStart images
          </p>
          <dl className={styles.remediationBars}>
            <div>
              <dt>Today</dt>
              <dd>
                <span className={styles.bar} aria-hidden="true"><span /></span>
                {DASHBOARD_OVERVIEW.totalFindings.toLocaleString()}
              </dd>
            </div>
            <div>
              <dt>With CleanStart</dt>
              <dd className={styles.success}>
                <span className={styles.bar} aria-hidden="true">
                  <span style={{ width: `${remainingPct}%` }} />
                </span>
                {DASHBOARD_OVERVIEW.withCleanStartFindings.toLocaleString()}
              </dd>
            </div>
          </dl>
          <dl className={styles.miniStatBox}>
            <div>
              <dt>Critical CVEs</dt>
              <dd>{DASHBOARD_OVERVIEW.criticalCvesFrom} &rarr; {DASHBOARD_OVERVIEW.criticalCvesTo}</dd>
            </div>
            <div>
              <dt>Matched</dt>
              <dd>{DASHBOARD_OVERVIEW.matchedImages} of {DASHBOARD_OVERVIEW.totalCandidateImages}</dd>
            </div>
            <div>
              <dt>Requested</dt>
              <dd>{DASHBOARD_OVERVIEW.requestedImages}</dd>
            </div>
          </dl>
          <p className={styles.cardFooterNote}>Drop-in replacements · near-zero CVEs · signed SBOM</p>
          <a className={styles.quiet} href="#cleansight-impacted">
            Compare images <ArrowRight aria-hidden="true" size={13} />
          </a>
        </section>

        <section className={styles.detailPanel}>
          <h5 className={styles.cardEyebrow}>Actively exploited <InfoDot /></h5>
          <strong className={styles.kevSummary}>{DASHBOARD_OVERVIEW.kevCount} actively exploited CVEs (KEV)</strong>
          <p className={styles.riskSub}>
            {DASHBOARD_OVERVIEW.kevClusters} cluster · {DASHBOARD_OVERVIEW.kevImages} image affected
          </p>
          <div className={styles.kevBadgeRow}>
            {DASHBOARD_OVERVIEW.kevBadges.map((cve) => (
              <button
                key={cve}
                type="button"
                className={styles.kevChip}
                onClick={() => onOpenCve(cve)}
              >
                {cve}
              </button>
            ))}
            <button
              type="button"
              className={styles.kevMoreChip}
              onClick={() => onOpenCve("")}
            >
              +{DASHBOARD_OVERVIEW.kevOverflowCount} more
            </button>
          </div>
          <ul className={styles.kevImageList}>
            {kevImages.map((image) => (
              <li key={image.id}>
                <div>
                  <span className={styles.kevImageName}>
                    <span className={styles.kevImageDot} aria-hidden="true" />
                    {image.name}
                    <span>{image.version} · {image.current.findings.toLocaleString()} CVEs</span>
                  </span>
                  <span className={styles.kevImageFix}>
                    Fix: {image.remediationTarget} &rarr; {image.recommended.findings} CVEs after remediation
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.kevViewLink}
                  onClick={() => onInspect(image)}
                >
                  View CVEs
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}

export function LayerView(): React.ReactElement {
  const [order, setOrder] = useState<"stack" | "risk">("stack");
  const [mode, setMode] = useState<"layers" | "ecosystems">("layers");
  const [expanded, setExpanded] = useState(false);

  const groups = mode === "layers" ? DEMO_LAYERS : DEMO_ECOSYSTEMS;
  const rows = groups.map((group) => ({
    ...group,
    total: group.counts.reduce<number>((sum, count) => sum + count, 0),
  }));
  const highest = Math.max(...rows.map((row) => row.total));
  if (order === "risk") rows.sort((a, b) => b.total - a.total);

  return (
    <section className={styles.detailPanel} aria-labelledby="demo-layer-title">
      <div className={styles.controlRow}>
        <fieldset className={styles.segmented} aria-label="Vulnerability breakdown">
          <button type="button" aria-pressed={mode === "layers"} onClick={() => setMode("layers")}>Image layers</button>
          <button type="button" aria-pressed={mode === "ecosystems"} onClick={() => setMode("ecosystems")}>Ecosystems</button>
        </fieldset>
        <div className={styles.controlGroup}>
          <fieldset className={styles.segmented} aria-label="Breakdown order">
            <button type="button" aria-pressed={order === "stack"} onClick={() => setOrder("stack")}>Stack order</button>
            <button type="button" aria-pressed={order === "risk"} onClick={() => setOrder("risk")}>By risk</button>
          </fieldset>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label={expanded ? "Collapse layer breakdown" : "Expand layer breakdown"}
            aria-pressed={expanded}
            onClick={() => setExpanded((prev) => !prev)}
          >
            <Maximize2 aria-hidden="true" size={12} />
          </button>
        </div>
      </div>
      <h4 id="demo-layer-title" className={styles.cardTitle}>
        <Layers aria-hidden="true" size={14} className={styles.muted} />
        {mode === "layers" ? "Image layer vulnerabilities" : "Ecosystem vulnerabilities"}
        <InfoDot />
      </h4>
      <p className={styles.muted}>
        {rows.length} {mode === "layers" ? "image layers" : "ecosystems"} with CVEs · KEV in Base OS (2)
      </p>
      <ul className={styles.layerRows}>
        {rows.map((row) => (
          <li key={row.name} style={expanded ? { paddingBlock: "0.65rem" } : undefined}>
            <span className={styles.layerName}>
              <code>{row.command}</code>
              <span>{row.name}</span>
              {row.kev > 0 && <span className={styles.kevPill}>{row.kev} KEV</span>}
            </span>
            <div className={styles.layerTrack}>
              <div
                className={styles.bar}
                style={{ width: `${Math.max((row.total / highest) * 100, 3)}%` }}
                role="img"
                aria-label={DEMO_SEVERITIES.map(({ label }, index) => `${row.counts[index] ?? 0} ${label}`).join(", ")}
              >
                {DEMO_SEVERITIES.map(({ label, color }, index) => {
                  const val = row.counts[index] ?? 0;
                  if (val === 0) return null;
                  return <span key={label} style={{ flexGrow: val, backgroundColor: color }} />;
                })}
              </div>
            </div>
            <strong className={styles.layerCount}>{row.total.toLocaleString()}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ImageInventory({
  standalone = false,
  onInspect,
  onViewAll,
}: {
  standalone?: boolean;
  onInspect: (image: DemoImage) => void;
  onViewAll?: () => void;
}): React.ReactElement {
  const [discovery, setDiscovery] = useState("all");
  const [scanScope, setScanScope] = useState("all");
  const [query, setQuery] = useState("");
  const [risk, setRisk] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("risk");
  const [mode, setMode] = useState<"images" | "packages">("images");
  const [knownExploited, setKnownExploited] = useState(false);
  const [showLimit, setShowLimit] = useState("5");
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [showResources, setShowResources] = useState(true);
  const [showRemediation, setShowRemediation] = useState(true);
  const [showSbom, setShowSbom] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [vexAppliedIds, setVexAppliedIds] = useState<string[]>([]);

  const search = query.trim().toLowerCase();
  const filtered = DEMO_IMAGES.filter((image) =>
    (risk === "all" || image.risk === risk) &&
    (statusFilter !== "kev" || image.current.knownExploited > 0) &&
    (!knownExploited || image.current.knownExploited > 0) &&
    `${image.name} ${image.version} ${image.registry} ${image.finding.packageName}`.toLowerCase().includes(search),
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "findings") return b.current.findings - a.current.findings;
    if (sortBy === "name") return a.name.localeCompare(b.name);
    return 0;
  });

  const rows = standalone ? sorted : sorted.slice(0, Number(showLimit));

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(r.id));
  const someSelected = rows.some((r) => selectedIds.includes(r.id)) && !allSelected;

  const toggleAll = (checked: boolean): void => {
    setSelectedIds(checked ? rows.map((r) => r.id) : []);
  };

  const toggleRow = (id: string, checked: boolean): void => {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, id])) : prev.filter((item) => item !== id),
    );
  };

  const applyVexToSelected = (): void => {
    const targets = selectedIds.length > 0 ? selectedIds : rows.slice(0, 1).map((r) => r.id);
    setVexAppliedIds((prev) => Array.from(new Set([...prev, ...targets])));
  };

  if (standalone) {
    return (
      <>
        <div className={styles.pageHeaderRow}>
          <div className={styles.pageHeaderMain}>
            <p className={styles.subtitle}>
              Every image running in your clusters, with its vulnerabilities, SBOM and blast radius. Highest risk first.
            </p>
            <p className={styles.muted}>
              Last scan 6 days ago · 2 registries connected · Sources: NVD, CISA KEV
            </p>
          </div>
          <div className={styles.pageHeaderActions}>
            <span className={styles.countPill}>{IMAGES_OVERVIEW.scannedBadge} scanned</span>
            <DemoSelect
              ariaLabel="Discovery filter"
              value={discovery}
              options={DISCOVERY_OPTIONS}
              onChange={setDiscovery}
            />
            <DemoSelect
              ariaLabel="Scan filter"
              value={scanScope}
              options={SCAN_OPTIONS}
              onChange={setScanScope}
            />
          </div>
        </div>

        <dl className={styles.kpiCards4}>
          <div className={styles.kpiCard}>
            <dt className={styles.cardEyebrow}>Total images</dt>
            <dd>{IMAGES_OVERVIEW.totalImages}</dd>
            <span className={styles.kpiCardSmall}>{IMAGES_OVERVIEW.registries} registries</span>
          </div>
          <div className={styles.kpiCard}>
            <dt className={styles.cardEyebrow}>Vulnerable images</dt>
            <dd>{IMAGES_OVERVIEW.vulnerableImages}</dd>
            <span className={styles.kpiCardSmall}>
              {IMAGES_OVERVIEW.vulnerableImages} of {IMAGES_OVERVIEW.totalImages} · {IMAGES_OVERVIEW.cleanImages} clean
            </span>
          </div>
          <div className={styles.kpiCard}>
            <dt className={styles.cardEyebrow}>Critical / high risk</dt>
            <dd className={styles.danger}>{IMAGES_OVERVIEW.criticalHighImages}</dd>
            <span className={styles.kpiCardSmall}>
              {IMAGES_OVERVIEW.criticalCvesAcrossImages} critical CVEs across these images
            </span>
          </div>
          <div className={styles.kpiCard}>
            <dt className={styles.cardEyebrow}>KEV affected</dt>
            <dd className={styles.danger}>{IMAGES_OVERVIEW.kevAffectedImages}</dd>
            <span className={styles.kpiCardSmall}>Images with a CVE in the CISA KEV catalog</span>
          </div>
        </dl>

        <section className={styles.inventory} aria-label="Container images table">
          <div className={styles.inventoryHeader}>
            <div className={styles.filtersRow}>
              <div className={styles.filters}>
                <DemoSearchInput
                  ariaLabel="Search by image name"
                  placeholder="Search image, repository or…"
                  value={query}
                  onChange={setQuery}
                />
                <DemoSelect
                  ariaLabel="Filter by status"
                  value={statusFilter}
                  options={IMAGE_STATUS_OPTIONS}
                  onChange={setStatusFilter}
                />
                <DemoSelect
                  ariaLabel="Filter by severity"
                  value={risk}
                  options={SEVERITY_OPTIONS}
                  onChange={setRisk}
                />
                <button
                  type="button"
                  className={styles.outlineButton}
                  aria-pressed={knownExploited}
                  onClick={() => setKnownExploited(!knownExploited)}
                >
                  Any KEV {knownExploited ? "(KEV only)" : ""}
                </button>
                <DemoSelect
                  ariaLabel="Sort images"
                  value={sortBy}
                  options={IMAGE_SORT_OPTIONS}
                  onChange={setSortBy}
                />
              </div>
              <div className={styles.filters}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  aria-label="Reset filters"
                  onClick={() => {
                    setQuery("");
                    setRisk("all");
                    setStatusFilter("all");
                    setSortBy("risk");
                    setKnownExploited(false);
                  }}
                >
                  <RefreshCw aria-hidden="true" size={12} />
                </button>
                <a
                  href={`data:text/csv;charset=utf-8,${encodeURIComponent(REPORT)}`}
                  download="cleansight-sboms-report.csv"
                  className={styles.outlineButton}
                >
                  <Download aria-hidden="true" size={12} /> SBOMs
                </a>
                <button type="button" className={styles.outlineButton} onClick={applyVexToSelected}>
                  <Shield aria-hidden="true" size={12} /> Apply VEX
                </button>
                <a
                  href={`data:text/csv;charset=utf-8,${encodeURIComponent(REPORT)}`}
                  download="cleansight-images-report.csv"
                  className={styles.outlineButton}
                >
                  <Download aria-hidden="true" size={12} /> Download report
                </a>
              </div>
            </div>
          </div>

          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={styles.checkboxCell}>
                    <DemoCheckbox
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleAll}
                      ariaLabel="Select all visible images"
                    />
                  </th>
                  <th scope="col">Image</th>
                  <th scope="col">Risk</th>
                  <th scope="col">Vulnerabilities</th>
                  <th scope="col">VEX</th>
                  <th scope="col">Affected resources</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((image) => {
                  const hasVex = vexAppliedIds.includes(image.id);
                  return (
                    <tr key={image.id}>
                      <td className={styles.checkboxCell}>
                        <DemoCheckbox
                          checked={selectedIds.includes(image.id)}
                          onChange={(checked) => toggleRow(image.id, checked)}
                          ariaLabel={`Select ${image.name}`}
                        />
                      </td>
                      <th scope="row">
                        <button
                          type="button"
                          className={styles.inspect}
                          onClick={() => onInspect(image)}
                          aria-label={`Inspect ${image.name}:${image.version}`}
                        >
                          <span>
                            <span className={styles.imageCellTop}>
                              <strong>{image.name}</strong>
                              <span className={styles.tagPill}>{image.version}</span>
                              {image.current.knownExploited > 0 && (
                                <span className={styles.kevPill}>KEV</span>
                              )}
                            </span>
                            <span className={styles.version}>{image.registry} {image.digest}</span>
                          </span>
                        </button>
                      </th>
                      <td>
                        <span className={styles.priority} data-risk={image.risk}>{image.risk}</span>
                      </td>
                      <td>
                        <div className={styles.vulnInline}>
                          <span className={styles.vulnInlineTop}>
                            <strong>{image.current.findings.toLocaleString()}</strong> findings · {image.current.fixable} fixable
                          </span>
                          <div className={styles.bar} aria-hidden="true">
                            {image.current.crit > 0 && <span style={{ flexGrow: image.current.crit, backgroundColor: "#e5535b" }} />}
                            {image.current.high > 0 && <span style={{ flexGrow: image.current.high, backgroundColor: "#f3c13a" }} />}
                            {image.current.med > 0 && <span style={{ flexGrow: image.current.med, backgroundColor: "#f08a38" }} />}
                            {image.current.low > 0 && <span style={{ flexGrow: image.current.low, backgroundColor: "#2cc690" }} />}
                          </div>
                          <div className={styles.vulnBreakdown}>
                            <span className={styles.danger}>Crit {image.current.crit}</span>
                            <span style={{ color: "#f3c13a" }}>High {image.current.high}</span>
                            <span style={{ color: "#f08a38" }}>Med {image.current.med}</span>
                            <span className={styles.muted}>Low {image.current.low}</span>
                          </div>
                        </div>
                      </td>
                      <td className={hasVex ? styles.success : styles.muted}>
                        {hasVex ? "VEX: Not affected" : "No VEX applied"}
                      </td>
                      <td>
                        {image.resources ? (
                          <div className={styles.resourceBadges}>
                            <span><Box size={11} aria-hidden="true" /> containers {image.resources.containers}</span>
                            <span><Cloud size={11} aria-hidden="true" /> clusters {image.resources.clusters}</span>
                            <span><Cpu size={11} aria-hidden="true" /> instances {image.resources.instances}</span>
                          </div>
                        ) : (
                          <span className={styles.muted}>Not tracked</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className={styles.muted}>No images match these filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className={styles.tableFooter}>
            <p aria-live="polite">Showing {rows.length} of {IMAGES_OVERVIEW.totalImages} scanned images</p>
          </div>
        </section>
      </>
    );
  }

  return (
    <section id="cleansight-impacted" className={styles.inventory}>
      <div className={styles.inventoryHeader}>
        <div className={styles.inventoryTop}>
          <div>
            <fieldset className={styles.segmented} aria-label="Impacted inventory">
              <button type="button" aria-pressed={mode === "images"} onClick={() => setMode("images")}>Images</button>
              <button type="button" aria-pressed={mode === "packages"} onClick={() => setMode("packages")}>Packages</button>
            </fieldset>
            <h4 style={{ marginTop: "0.55rem" }}>Top impacted {mode}</h4>
            <p className={styles.muted}>Highest CVE count first, KEV-listed images on top.</p>
          </div>
          <div className={styles.scopeGroup}>
            <DemoSelect
              ariaLabel="Rows to show"
              prefix="Show:"
              value={showLimit}
              options={SHOW_OPTIONS}
              onChange={setShowLimit}
            />
          </div>
        </div>
        <div className={styles.filtersRow}>
          <div className={styles.filters}>
            <DemoSearchInput
              ariaLabel={mode === "images" ? "Search by image name" : "Search by package name"}
              placeholder={mode === "images" ? "Search by image name…" : "Search by package name…"}
              value={query}
              onChange={setQuery}
            />
            <DemoSelect
              ariaLabel="Filter by severity"
              value={risk}
              options={SEVERITY_OPTIONS}
              onChange={setRisk}
            />
          </div>
          <div className={styles.columnsWrap}>
            <button
              type="button"
              className={styles.outlineButton}
              aria-expanded={columnsOpen}
              onClick={() => setColumnsOpen((prev) => !prev)}
            >
              <SlidersHorizontal aria-hidden="true" size={12} /> Columns
            </button>
            {columnsOpen && (
              <section className={styles.columnsPopover} aria-label="Visible columns">
                <p className={styles.columnsPopoverTitle}>Toggle columns</p>
                {[
                  { label: "Remediation", checked: showRemediation, toggle: () => setShowRemediation((v) => !v) },
                  { label: "Affected resources", checked: showResources, toggle: () => setShowResources((v) => !v) },
                  { label: "SBOM", checked: showSbom, toggle: () => setShowSbom((v) => !v) },
                ].map((col) => (
                  <button
                    key={col.label}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={col.checked}
                    className={styles.columnsOption}
                    onClick={col.toggle}
                  >
                    <span
                      className={styles.checkboxRoot}
                      data-checked={col.checked ? "" : undefined}
                      aria-hidden="true"
                    >
                      {col.checked && (
                        <span className={styles.checkboxIndicator}>
                          <Check aria-hidden="true" size={10} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span>{col.label}</span>
                  </button>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.table} aria-label={`Impacted ${mode}`}>
          <thead>
            <tr>
              <th scope="col">{mode === "images" ? "Image" : "Package"}</th>
              <th scope="col">Severity</th>
              <th scope="col">Vulnerabilities</th>
              {showRemediation && <th scope="col">Remediation</th>}
              {showResources && <th scope="col">Affected resources</th>}
              <th scope="col">CVEs</th>
              {showSbom && <th scope="col">SBOM</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((image) => (
              <tr key={image.id}>
                <th scope="row">
                  <button
                    type="button"
                    className={styles.inspect}
                    onClick={() => onInspect(image)}
                    aria-label={`Inspect ${image.name}:${image.version}`}
                  >
                    <span>
                      <span className={styles.imageCellTop}>
                        <strong>{mode === "images" ? image.name : image.finding.packageName}</strong>
                        {image.current.knownExploited > 0 && (
                          <span className={styles.kevPill}>KEV-AFFECTED</span>
                        )}
                      </span>
                      <span className={styles.version}>
                        {mode === "images" ? image.version : image.finding.installedVersion}
                      </span>
                    </span>
                  </button>
                </th>
                <td>
                  <span className={styles.priority} data-risk={image.risk}>
                    {image.risk.toUpperCase()}
                  </span>
                </td>
                <td>
                  <strong>{image.current.findings}</strong>
                  <span className={styles.version}>CVE detected</span>
                </td>
                {showRemediation && (
                  <td>
                    <strong>{image.remediationTarget}</strong>
                    <span className={styles.version} style={{ color: "var(--demo-success)" }}>
                      After Remediation: {image.recommended.findings} CVEs left
                    </span>
                  </td>
                )}
                {showResources && (
                  <td>
                    {image.resources ? (
                      <div className={styles.resourceBadges}>
                        <span><Box size={11} aria-hidden="true" /> {image.resources.containers}</span>
                        <span><Cloud size={11} aria-hidden="true" /> {image.resources.clusters}</span>
                        <span><Cpu size={11} aria-hidden="true" /> {image.resources.instances}</span>
                      </div>
                    ) : (
                      <span className={styles.muted}>Not tracked</span>
                    )}
                  </td>
                )}
                <td>
                  <button
                    type="button"
                    className={styles.shieldBtn}
                    onClick={() => onInspect(image)}
                    aria-label={`View CVEs for ${image.name}`}
                  >
                    <ShieldAlert aria-hidden="true" size={13} />
                  </button>
                </td>
                {showSbom && (
                  <td>
                    <div className={styles.sbomActions}>
                      <button
                        type="button"
                        className={styles.sbomIconBtn}
                        onClick={() => onInspect(image)}
                        aria-label={`Inspect SBOM for ${image.name}`}
                      >
                        <Layers aria-hidden="true" size={12} />
                      </button>
                      <a
                        className={styles.sbomIconBtn}
                        href={sbomHref(image)}
                        download={`${image.name}.cdx.json`}
                        aria-label={`Download demo SBOM for ${image.name}`}
                      >
                        <Download aria-hidden="true" size={12} />
                      </a>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className={styles.muted}>No images match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className={styles.tableFooter}>
        <p aria-live="polite">Showing {rows.length} of {filtered.length} records</p>
        {onViewAll && (
          <button type="button" className={styles.quiet} onClick={onViewAll}>
            View all images <ArrowRight aria-hidden="true" size={13} />
          </button>
        )}
      </div>
    </section>
  );
}
