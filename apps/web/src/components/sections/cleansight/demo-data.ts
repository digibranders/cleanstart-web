export interface DemoImage {
  id: string;
  name: string;
  version: string;
  registry: string;
  digest: string;
  risk: "Critical" | "High" | "Medium" | "Low";
  workload: string;
  resources: {
    containers: number;
    clusters: number;
    instances: number;
  } | null;
  finding: {
    packageName: string;
    installedVersion: string;
    fixedVersion: string;
  };
  remediationTarget: string;
  current: {
    findings: number;
    fixable: number;
    knownExploited: number;
    crit: number;
    high: number;
    med: number;
    low: number;
  };
  recommended: {
    reference: string;
    findings: number;
    knownExploited: number;
  };
}

export interface DemoCve {
  id: string;
  published: string;
  age: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  kev: boolean;
  ecosystem: string;
  source: "CleanSight Scanner" | "Sysdig" | "NVD";
  patchedIn: string;
  summary: string | null;
  epss: string;
  riskScore: number;
  cvss: string;
  linkedImageId: string;
}

export interface DemoStackPackage {
  rank: number;
  name: string;
  version: string;
  ecosystem: string;
  cves: number;
  crit: number;
  high: number;
  med: number;
  low: number;
  riskScore: number | null;
  kev: boolean;
  linkedImageId: string;
}

export interface DemoFramework {
  slug: string;
  name: string;
  shortName: string;
  version: string;
  passing: number;
  failing: number;
  score: number | null;
  coverage: number | null;
  lastEval: string;
}

export interface DemoControl {
  id: string;
  title: string;
  severity: "High" | "Medium" | "Low";
  failed: number | null;
  total: number;
  passRate: number | null;
  detail: string;
}

export const DEMO_IMAGES: readonly DemoImage[] = [
  {
    id: "cluster-shield",
    name: "cluster-shield",
    version: "1.22.0",
    registry: "quay.io/sysdig/cluster-shield",
    digest: "sha256:015bea",
    risk: "Critical",
    workload: "kube-system / runtime-agent",
    resources: { containers: 1, clusters: 1, instances: 1 },
    finding: {
      packageName: "stdlib (go)",
      installedVersion: "1.22.4",
      fixedVersion: "go:1.23.11",
    },
    remediationTarget: "go:1.23.11",
    current: {
      findings: 1223,
      fixable: 768,
      knownExploited: 4,
      crit: 3,
      high: 194,
      med: 705,
      low: 321,
    },
    recommended: {
      reference: "cleanstart/cluster-shield:1.22.0",
      findings: 0,
      knownExploited: 0,
    },
  },
  {
    id: "threat-intelligence",
    name: "threat-intelligence",
    version: "latest",
    registry: "clnstrt-images.cleanstart.com/cleansight-release",
    digest: "sha256:884c12",
    risk: "Critical",
    workload: "security-prod / intel-sync",
    resources: { containers: 2, clusters: 1, instances: 2 },
    finding: {
      packageName: "golang.org/x/net",
      installedVersion: "0.17.0",
      fixedVersion: "go:1.26.0",
    },
    remediationTarget: "go:1.26.0",
    current: {
      findings: 291,
      fixable: 64,
      knownExploited: 3,
      crit: 18,
      high: 86,
      med: 106,
      low: 81,
    },
    recommended: {
      reference: "cleanstart/threat-intelligence:latest",
      findings: 0,
      knownExploited: 0,
    },
  },
  {
    id: "exposures",
    name: "exposures",
    version: "latest",
    registry: "clnstrt-images.cleanstart.com/cleansight/exposures",
    digest: "sha256:41f90e",
    risk: "Critical",
    workload: "Unassigned / discovery",
    resources: null,
    finding: {
      packageName: "cryptography",
      installedVersion: "41.0.3",
      fixedVersion: "python:3.9.25",
    },
    remediationTarget: "python:3.9.25",
    current: {
      findings: 212,
      fixable: 208,
      knownExploited: 2,
      crit: 14,
      high: 71,
      med: 89,
      low: 38,
    },
    recommended: {
      reference: "cleanstart/exposures:latest",
      findings: 0,
      knownExploited: 0,
    },
  },
  {
    id: "edge-gateway",
    name: "edge-gateway",
    version: "1.8.2",
    registry: "registry.cleanstart.com/platform/edge-gateway",
    digest: "sha256:7c22a9",
    risk: "Critical",
    workload: "edge-prod / gateway",
    resources: { containers: 3, clusters: 2, instances: 4 },
    finding: {
      packageName: "libxml2",
      installedVersion: "2.12.9",
      fixedVersion: "2.12.10",
    },
    remediationTarget: "libxml2:2.12.10",
    current: {
      findings: 48,
      fixable: 45,
      knownExploited: 2,
      crit: 5,
      high: 16,
      med: 19,
      low: 8,
    },
    recommended: {
      reference: "cleanstart/edge-gateway:1.8.2",
      findings: 3,
      knownExploited: 0,
    },
  },
  {
    id: "job-runner",
    name: "job-runner",
    version: "3.4.0",
    registry: "registry.cleanstart.com/batch/job-runner",
    digest: "sha256:9d11e4",
    risk: "High",
    workload: "batch-prod / worker",
    resources: { containers: 2, clusters: 1, instances: 3 },
    finding: {
      packageName: "libcurl",
      installedVersion: "8.9.0",
      fixedVersion: "8.9.1",
    },
    remediationTarget: "libcurl:8.9.1",
    current: {
      findings: 36,
      fixable: 30,
      knownExploited: 1,
      crit: 0,
      high: 14,
      med: 15,
      low: 7,
    },
    recommended: {
      reference: "cleanstart/job-runner:3.4.0",
      findings: 6,
      knownExploited: 0,
    },
  },
  {
    id: "report-api",
    name: "report-api",
    version: "2.6.1",
    registry: "registry.cleanstart.com/analytics/report-api",
    digest: "sha256:3a82b1",
    risk: "Medium",
    workload: "batch-prod / reporting",
    resources: { containers: 1, clusters: 1, instances: 1 },
    finding: {
      packageName: "libexpat",
      installedVersion: "2.6.2",
      fixedVersion: "2.6.3",
    },
    remediationTarget: "libexpat:2.6.3",
    current: {
      findings: 24,
      fixable: 15,
      knownExploited: 0,
      crit: 0,
      high: 6,
      med: 11,
      low: 7,
    },
    recommended: {
      reference: "cleanstart/report-api:2.6.1",
      findings: 9,
      knownExploited: 0,
    },
  },
];

export const DASHBOARD_OVERVIEW = {
  clusters: 2,
  discoveredImages: 585,
  imagesScanned: 146,
  scanCoveragePct: 25,
  vulnerablePackages: 599,
  totalFindings: 11670,
  withCleanStartFindings: 6654,
  eliminatedFindings: 5016,
  reductionPct: 63.3,
  kevCount: 35,
  kevClusters: 1,
  kevImages: 1,
  criticalCvesFrom: 72,
  criticalCvesTo: 14,
  matchedImages: 97,
  totalCandidateImages: 119,
  requestedImages: 2,
  kevBadges: ["CVE-2023-44487", "CVE-2021-44228", "CVE-2026-111497", "CVE-2021-45046"],
  kevOverflowCount: 31,
} as const;

export const IMAGES_OVERVIEW = {
  scannedBadge: 152,
  totalImages: 152,
  registries: 6,
  vulnerableImages: 125,
  cleanImages: 27,
  criticalHighImages: 117,
  criticalCvesAcrossImages: 489,
  kevAffectedImages: 28,
} as const;

export const DEMO_SEVERITIES = [
  { label: "Critical", color: "#e5535b" },
  { label: "High", color: "#f3c13a" },
  { label: "Medium", color: "#f08a38" },
  { label: "Low", color: "#2cc690" },
  { label: "Unknown", color: "#5e6472" },
] as const;

export const DASHBOARD_SEVERITY_BREAKDOWN = [
  { label: "Critical", color: "#e5535b", count: 495, pct: "4.2%" },
  { label: "High", color: "#f3c13a", count: 4629, pct: "39.7%" },
  { label: "Medium", color: "#f08a38", count: 4842, pct: "41.5%" },
  { label: "Low", color: "#2cc690", count: 1567, pct: "13.4%" },
  { label: "Unknown", color: "#5e6472", count: 137, pct: "1.2%" },
] as const;

export const DEMO_LAYERS = [
  { command: "FROM", name: "Base OS", kev: 2, counts: [48, 920, 1410, 951, 0] },
  { command: "RUN", name: "Language Runtime", kev: 0, counts: [94, 1520, 1290, 228, 0] },
  { command: "RUN", name: "System Libraries", kev: 2, counts: [12, 140, 185, 158, 0] },
  { command: "RUN", name: "App Dependencies", kev: 30, counts: [275, 1980, 1340, 282, 0] },
  { command: "RUN", name: "Build Tooling", kev: 0, counts: [14, 42, 76, 45, 0] },
  { command: "RUN", name: "Shell & Utilities", kev: 0, counts: [12, 108, 127, 120, 0] },
  { command: "COPY", name: "Config & Data", kev: 0, counts: [6, 31, 48, 40, 0] },
] as const;

export const DEMO_ECOSYSTEMS = [
  { command: "DEB", name: "Debian / Ubuntu dpkg", kev: 4, counts: [62, 1120, 1540, 980, 0] },
  { command: "GO", name: "Go Modules", kev: 12, counts: [142, 1680, 1410, 310, 0] },
  { command: "NPM", name: "Node.js Packages", kev: 14, counts: [195, 1140, 980, 180, 0] },
  { command: "JAR", name: "Java / Maven", kev: 4, counts: [68, 420, 510, 65, 0] },
  { command: "PYPI", name: "Python Wheels", kev: 1, counts: [28, 269, 402, 32, 0] },
] as const;

export const INTELLIGENCE_OVERVIEW = {
  totalFindings: 10133,
  acrossImages: 124,
  vexAffected: 0,
  kevAffected: 20,
  criticalAlerts: 358,
  affectingAssets: 137,
  footprintMeta: "124 img · 11 ns · 2 cl",
  severities: [
    { label: "CRITICAL", count: 358, color: "#e5535b" },
    { label: "HIGH", count: 3919, color: "#f3c13a" },
    { label: "MEDIUM", count: 4385, color: "#f08a38" },
    { label: "LOW", count: 1334, color: "#2cc690" },
    { label: "NEGLIGIBLE", count: 137, color: "#5e6472" },
  ],
  rightStats: [
    { label: "IMAGES", value: "585", sub: "124 with CVEs", hint: "Container images discovered, and how many carry at least one CVE." },
    { label: "NAMESPACES", value: "11", sub: "11 with CVEs", hint: "Kubernetes namespaces in scope, and how many run an affected image." },
    { label: "CLUSTERS", value: "2", sub: "2 with CVEs", hint: "Connected clusters, and how many run an affected image." },
  ],
} as const;

export const DEMO_CVES: readonly DemoCve[] = [
  {
    id: "CVE-2021-44228",
    published: "Dec 10, 2021",
    age: "5y ago",
    severity: "CRITICAL",
    kev: true,
    ecosystem: "JAR",
    source: "CleanSight Scanner",
    patchedIn: "2.15.0, 2.3.1, 2.12.2",
    summary:
      "Apache Log4j2 2.0-beta9 through 2.15.0 (excluding security releases 2.12.2, 2.12.3, and 2.3.1) JNDI features used in configuration, log messages, and parameters do not protect against attacker controlled LDAP and other JNDI related endpoints. An attacker who can control log messages or log message parameters can execute arbitrary code loaded from LDAP servers when message lookup substitution is enabled.",
    epss: "100%",
    riskScore: 100,
    cvss: "10.0",
    linkedImageId: "cluster-shield",
  },
  {
    id: "CVE-2023-44487",
    published: "Oct 10, 2023",
    age: "3y ago",
    severity: "HIGH",
    kev: true,
    ecosystem: "REDHAT",
    source: "Sysdig",
    patchedIn: "0:1.43.0-5.el9_3.1",
    summary:
      "The HTTP/2 protocol allows a denial of service (server resource consumption) because request cancellation can reset many streams quickly, as exploited in the wild in August through October 2023 (Rapid Reset Attack).",
    epss: "100%",
    riskScore: 75,
    cvss: "7.5",
    linkedImageId: "threat-intelligence",
  },
  {
    id: "CVE-2024-21626",
    published: "Jan 31, 2024",
    age: "2y ago",
    severity: "CRITICAL",
    kev: true,
    ecosystem: "GOLANG",
    source: "CleanSight Scanner",
    patchedIn: "1.1.12",
    summary:
      "runc through 1.1.11 leaks internal file descriptors to container processes via /proc/self/fd, allowing container breakout when an attacker controls the working directory or process execution path.",
    epss: "97%",
    riskScore: 96,
    cvss: "8.6",
    linkedImageId: "edge-gateway",
  },
  {
    id: "CVE-2023-38545",
    published: "Oct 11, 2023",
    age: "3y ago",
    severity: "HIGH",
    kev: false,
    ecosystem: "DEBIAN",
    source: "NVD",
    patchedIn: "8.4.0-1",
    summary:
      "A heap-based buffer overflow in libcurl SOCKS5 proxy hostname resolution allows remote attackers to overwrite heap memory when a hostname exceeds 255 bytes during slow handshake.",
    epss: "84%",
    riskScore: 72,
    cvss: "7.5",
    linkedImageId: "job-runner",
  },
];

export const DEMO_STACK_PACKAGES: readonly DemoStackPackage[] = [
  {
    rank: 1,
    name: "@protobufjs/utf8",
    version: "1.1.0",
    ecosystem: "NODE-PKG",
    cves: 1,
    crit: 0,
    high: 0,
    med: 1,
    low: 0,
    riskScore: 0,
    kev: false,
    linkedImageId: "exposures",
  },
  {
    rank: 2,
    name: "@sigstore/core",
    version: "1.1.0",
    ecosystem: "NODE-PKG",
    cves: 1,
    crit: 0,
    high: 0,
    med: 1,
    low: 0,
    riskScore: 0,
    kev: false,
    linkedImageId: "exposures",
  },
  {
    rank: 3,
    name: "apt",
    version: "2.2.4",
    ecosystem: "DEBIAN",
    cves: 2,
    crit: 0,
    high: 1,
    med: 0,
    low: 1,
    riskScore: 1,
    kev: false,
    linkedImageId: "edge-gateway",
  },
  {
    rank: 4,
    name: "apt",
    version: "2.6.1",
    ecosystem: "DEBIAN",
    cves: 2,
    crit: 0,
    high: 1,
    med: 0,
    low: 1,
    riskScore: 1,
    kev: false,
    linkedImageId: "edge-gateway",
  },
  {
    rank: 5,
    name: "apt",
    version: "2.4.14",
    ecosystem: "UBUNTU",
    cves: 1,
    crit: 0,
    high: 1,
    med: 0,
    low: 0,
    riskScore: null,
    kev: false,
    linkedImageId: "job-runner",
  },
  {
    rank: 6,
    name: "apt",
    version: "2.6.2",
    ecosystem: "DEBIAN",
    cves: 1,
    crit: 0,
    high: 0,
    med: 0,
    low: 1,
    riskScore: 37,
    kev: true,
    linkedImageId: "cluster-shield",
  },
  {
    rank: 7,
    name: "axios",
    version: "0.19.0",
    ecosystem: "NODE-PKG",
    cves: 25,
    crit: 0,
    high: 11,
    med: 13,
    low: 1,
    riskScore: 11,
    kev: true,
    linkedImageId: "threat-intelligence",
  },
  {
    rank: 8,
    name: "bash",
    version: "5.1-2+deb11u1",
    ecosystem: "DEBIAN",
    cves: 2,
    crit: 0,
    high: 1,
    med: 0,
    low: 1,
    riskScore: 0,
    kev: false,
    linkedImageId: "edge-gateway",
  },
  {
    rank: 9,
    name: "bash",
    version: "5.2.15-2+b13",
    ecosystem: "DEBIAN",
    cves: 1,
    crit: 0,
    high: 0,
    med: 0,
    low: 1,
    riskScore: null,
    kev: false,
    linkedImageId: "report-api",
  },
  {
    rank: 10,
    name: "bash",
    version: "5.2.15-2+b7",
    ecosystem: "DEBIAN",
    cves: 1,
    crit: 0,
    high: 0,
    med: 0,
    low: 1,
    riskScore: null,
    kev: false,
    linkedImageId: "report-api",
  },
  {
    rank: 11,
    name: "bash",
    version: "5.2.37-2+b9",
    ecosystem: "DEBIAN",
    cves: 1,
    crit: 0,
    high: 0,
    med: 0,
    low: 1,
    riskScore: null,
    kev: false,
    linkedImageId: "report-api",
  },
  {
    rank: 12,
    name: "bind9-libs",
    version: "1:9.18.39-0ubuntu0.22.04.4",
    ecosystem: "UBUNTU",
    cves: 5,
    crit: 0,
    high: 0,
    med: 5,
    low: 0,
    riskScore: null,
    kev: true,
    linkedImageId: "cluster-shield",
  },
];

export const COMPLIANCE_OVERVIEW = {
  overallScore: 48,
  passingChecks: 2181,
  totalChecks: 4569,
  frameworksEnabled: 11,
  frameworksAvailable: 12,
  imagesAssessed: 45,
  clustersAssessed: 2,
  failingControls: 80,
  failingFrameworks: 9,
  trendDelta: "-20 pts in 12 weeks",
  lastEvaluated: "Dec 7, 2026, 03:53 PM",
} as const;

export const DEMO_FRAMEWORKS: readonly DemoFramework[] = [
  {
    slug: "ssdf",
    name: "NIST SSDF (SP 800-218)",
    shortName: "SSDF",
    version: "v1.1",
    passing: 1,
    failing: 7,
    score: 22,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "cert-in",
    name: "CERT-In",
    shortName: "CERT-In",
    version: "v2.0 (9 July 2025)",
    passing: 3,
    failing: 5,
    score: 38,
    coverage: 95,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "nist-800-190",
    name: "NIST SP 800-190",
    shortName: "800-190",
    version: "2017",
    passing: 4,
    failing: 6,
    score: 39,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "fips-140",
    name: "FIPS 140",
    shortName: "FIPS",
    version: "FIPS 140-3",
    passing: 5,
    failing: 7,
    score: 42,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "nist-800-53",
    name: "NIST SP 800-53",
    shortName: "800-53",
    version: "Rev 5 (Release 5.1)",
    passing: 6,
    failing: 8,
    score: 43,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "cis",
    name: "CIS Benchmark",
    shortName: "CIS",
    version: "v1.9.0",
    passing: 5,
    failing: 6,
    score: 45,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "disa-stig",
    name: "DISA STIG",
    shortName: "STIG",
    version: "Container Hardening",
    passing: 6,
    failing: 5,
    score: 55,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "eu-cra",
    name: "EU CRA",
    shortName: "CRA",
    version: "Regulation (EU) 2024",
    passing: 7,
    failing: 4,
    score: 64,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "pci-dss",
    name: "PCI DSS",
    shortName: "PCI",
    version: "v4.0.1",
    passing: 10,
    failing: 2,
    score: 83,
    coverage: 100,
    lastEval: "Dec 7, 2026",
  },
  {
    slug: "im8",
    name: "IM8",
    shortName: "IM8",
    version: "2024",
    passing: 0,
    failing: 0,
    score: null,
    coverage: null,
    lastEval: "Pending",
  },
  {
    slug: "nist-800-171",
    name: "NIST SP 800-171 Rev 3",
    shortName: "800-171",
    version: "Rev 3",
    passing: 0,
    failing: 0,
    score: null,
    coverage: null,
    lastEval: "Pending",
  },
];

export const SSDF_CONTROLS: readonly DemoControl[] = [
  {
    id: "PS.2.1",
    title: "Make software integrity verification information available to software acquirers",
    severity: "High",
    failed: 42,
    total: 43,
    passRate: 2,
    detail: "42 of 43 scanned container images lack verifiable Cosign or SLSA provenance attestations.",
  },
  {
    id: "PS.3.1",
    title: "Securely archive the necessary files and supporting data (e.g., integrity verification information, provenance data) to be retained for each software release",
    severity: "Medium",
    failed: 43,
    total: 43,
    passRate: 0,
    detail: "Release SBOM and signature artifacts are not persisted in the connected registry.",
  },
  {
    id: "PS.3.2",
    title: "Collect, safeguard, maintain, and share provenance data for all components of each software release (e.g., in a software bill of materials [SBOM])",
    severity: "Medium",
    failed: 43,
    total: 43,
    passRate: 0,
    detail: "Missing CycloneDX or SPDX SBOM attachment across 43 production images.",
  },
  {
    id: "PW.4.1",
    title: "Acquire and maintain well-secured software components (e.g., software libraries, modules, middleware, third-party services) from commercial, open-source, and other third-party developers",
    severity: "Medium",
    failed: null,
    total: 43,
    passRate: null,
    detail: "Awaiting policy rule mapping for third-party upstream repositories.",
  },
  {
    id: "RV.1.1",
    title: "Gather information from software acquirers, users, and public sources about potential vulnerabilities in released software",
    severity: "High",
    failed: 0,
    total: 43,
    passRate: 100,
    detail: "Continuous NVD, CISA KEV, and EPSS ingestion is active across all 43 images.",
  },
];
