import { useRef, useState } from "react";
import { INTELLIGENCE_OVERVIEW } from "./demo-data";
import styles from "./CleanSightDemo.module.css";

interface FlowNode {
  id: string;
  label: string;
  count: number;
  note: string;
  color: string;
  x: number;
  y: number;
  height: number;
  labelY: number;
  textColor?: string;
}

interface FlowRibbon {
  from: string;
  to: string;
  d: string;
  fill: string;
  opacity: number;
  /** Severity ribbons describe their severity; every other ribbon describes the path. */
  count?: number;
  note?: string;
}

interface Tip {
  key: string;
  left: number;
  top: number;
  width: number;
  above: boolean;
}

const NODES: readonly FlowNode[] = [
  { id: "critical", label: "Critical", count: 358, note: "Findings rated critical severity.", color: "#e5535b", x: 4, y: 12, height: 9, labelY: 19 },
  { id: "high", label: "High", count: 3919, note: "Findings rated high severity.", color: "#f3c13a", x: 4, y: 24, height: 69, labelY: 61 },
  { id: "medium", label: "Medium", count: 4385, note: "Findings rated medium severity.", color: "#f08a38", x: 4, y: 96, height: 81, labelY: 139 },
  { id: "low", label: "Low", count: 1334, note: "Findings rated low severity.", color: "#2cc690", x: 4, y: 180, height: 28, labelY: 197 },
  { id: "negligible", label: "Negligible", count: 137, note: "Findings rated negligible severity.", color: "#6b7280", x: 4, y: 211, height: 6, labelY: 217, textColor: "#a1a6b3" },
  { id: "kev", label: "Has Exploit", count: 20, note: "Listed in CISA KEV as actively exploited.", color: "#dc2626", x: 136, y: 12, height: 7, labelY: 19, textColor: "#fca5a5" },
  { id: "no-kev", label: "No Exploit", count: 10113, note: "Not listed in CISA KEV.", color: "#6b7280", x: 136, y: 22, height: 194, labelY: 121 },
  { id: "in-use", label: "In Use", count: 10133, note: "Present on at least one scanned image.", color: "#06b6d4", x: 268, y: 12, height: 205, labelY: 117 },
  { id: "fix", label: "Has Fix", count: 7482, note: "A vendor patch or CleanStart hardened image removes these.", color: "#34d399", x: 400, y: 12, height: 156, labelY: 92 },
  { id: "no-fix", label: "Without fix", count: 2651, note: "No published fix yet. Monitor with VEX or harden the base image.", color: "#64748b", x: 400, y: 174, height: 43, labelY: 198, textColor: "#d1d5db" },
  { id: "multi", label: "Multi-cluster", count: 4610, note: "Running in more than one cluster.", color: "#8b5cf6", x: 532, y: 12, height: 84, labelY: 57 },
  { id: "single", label: "Single cluster", count: 3350, note: "Running in one cluster only.", color: "#0ea5e9", x: 532, y: 102, height: 64, labelY: 137 },
  { id: "no-data", label: "No cluster data", count: 2173, note: "Found on images not yet seen in a cluster.", color: "#64748b", x: 532, y: 172, height: 45, labelY: 198, textColor: "#d1d5db" },
];

const RIBBONS: readonly FlowRibbon[] = [
  { from: "critical", to: "kev", fill: "#7f1d1d", opacity: 0.78, d: "M 14 12 C 62 12 88 12 136 12 L 136 19 C 88 19 62 21 14 21 Z" },
  { from: "high", to: "no-kev", fill: "#78350f", opacity: 0.65, d: "M 14 24 C 62 24 88 26 136 26 L 136 92 C 88 92 62 93 14 93 Z" },
  { from: "medium", to: "no-kev", fill: "#7c2d12", opacity: 0.65, d: "M 14 96 C 62 96 88 92 136 92 L 136 177 C 88 177 62 177 14 177 Z" },
  { from: "low", to: "no-kev", fill: "#14532d", opacity: 0.72, d: "M 14 180 C 62 180 88 177 136 177 L 136 208 C 88 208 62 208 14 208 Z" },
  { from: "negligible", to: "no-kev", fill: "#334155", opacity: 0.65, d: "M 14 211 C 62 211 88 208 136 208 L 136 216 C 88 216 62 217 14 217 Z" },
  { from: "kev", to: "in-use", fill: "#991b1b", opacity: 0.78, count: 20, note: "Actively exploited and present on scanned images.", d: "M 146 12 C 194 12 220 12 268 12 L 268 19 C 220 19 194 19 146 19 Z" },
  { from: "no-kev", to: "in-use", fill: "#2b303a", opacity: 0.65, count: 10113, note: "Not in CISA KEV, present on at least one scanned image.", d: "M 146 22 C 194 22 220 21 268 21 L 268 217 C 220 217 194 216 146 216 Z" },
  { from: "in-use", to: "fix", fill: "url(#cs-sankey-inuse)", opacity: 0.85, count: 7482, note: "A patch or hardened image is available.", d: "M 278 12 C 326 12 352 12 400 12 L 400 168 C 352 168 326 176 278 176 Z" },
  { from: "in-use", to: "no-fix", fill: "#1f252f", opacity: 0.78, count: 2651, note: "No published fix yet.", d: "M 278 176 C 326 176 352 174 400 174 L 400 217 C 352 217 326 217 278 217 Z" },
  { from: "fix", to: "multi", fill: "url(#cs-sankey-fix-multi)", opacity: 0.82, count: 4610, note: "Fixable and running in more than one cluster.", d: "M 410 12 C 458 12 484 12 532 12 L 532 96 C 484 96 458 96 410 96 Z" },
  { from: "fix", to: "single", fill: "url(#cs-sankey-fix-single)", opacity: 0.8, count: 2240, note: "Fixable and running in one cluster.", d: "M 410 96 C 458 96 484 102 532 102 L 532 146 C 484 146 458 140 410 140 Z" },
  { from: "fix", to: "no-data", fill: "url(#cs-sankey-fix-none)", opacity: 0.72, count: 632, note: "Fixable, with no cluster sighting yet.", d: "M 410 140 C 458 140 484 172 532 172 L 532 200 C 484 200 458 168 410 168 Z" },
  { from: "no-fix", to: "single", fill: "#263140", opacity: 0.78, count: 1110, note: "No fix yet, running in one cluster.", d: "M 410 174 C 458 174 484 146 532 146 L 532 166 C 484 166 458 192 410 192 Z" },
  { from: "no-fix", to: "no-data", fill: "#1d222b", opacity: 0.82, count: 1541, note: "No fix yet, with no cluster sighting.", d: "M 410 192 C 458 192 484 200 532 200 L 532 217 C 484 217 458 217 410 217 Z" },
];

const TIP_WIDTH = 240;
const TIP_GAP = 12;

function nodeById(id: string): FlowNode {
  const node = NODES.find((item) => item.id === id);
  if (!node) throw new Error(`Unknown CVE flow node: ${id}`);
  return node;
}

function describe(key: string): { title: string; count: number; note: string; color: string } {
  const node = NODES.find((item) => item.id === key);
  if (node) return { title: node.label, count: node.count, note: node.note, color: node.color };
  const ribbon = RIBBONS.find((item) => `${item.from}:${item.to}` === key);
  if (!ribbon) throw new Error(`Unknown CVE flow segment: ${key}`);
  const source = nodeById(ribbon.from);
  if (ribbon.count === undefined) return describe(source.id);
  const target = nodeById(ribbon.to);
  return {
    title: `${source.label} → ${target.label}`,
    count: ribbon.count,
    note: ribbon.note ?? target.note,
    color: target.color,
  };
}

export function CveFlow({ highlightSeverity }: { highlightSeverity: string | null }): React.ReactElement {
  const [tip, setTip] = useState<Tip | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const show = (key: string, clientX: number, clientY: number): void => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const x = clientX - box.left;
    const y = clientY - box.top;
    const width = Math.min(TIP_WIDTH, box.width);
    const beside = x > box.width / 2 ? x - TIP_GAP - width : x + TIP_GAP;
    const above = y > box.height / 2;
    setTip({
      key,
      width,
      above,
      left: Math.max(0, Math.min(beside, box.width - width)),
      top: above ? y - TIP_GAP : y + TIP_GAP,
    });
  };

  const hide = (): void => setTip(null);

  const events = (key: string): React.DOMAttributes<SVGElement> => ({
    onPointerMove: (event) => show(key, event.clientX, event.clientY),
    onPointerDown: (event) => show(key, event.clientX, event.clientY),
    onPointerLeave: (event) => {
      if (event.pointerType === "mouse") hide();
    },
  });

  const emphasis = (ribbon: FlowRibbon): number => {
    if (tip) {
      const active = [`${ribbon.from}:${ribbon.to}`, ribbon.from, ribbon.to].includes(tip.key);
      return active ? 1 : ribbon.opacity * 0.3;
    }
    const isSeverityRibbon = ribbon.count === undefined;
    const dimmed = isSeverityRibbon && highlightSeverity && highlightSeverity !== ribbon.from.toUpperCase();
    return dimmed ? 0.2 : ribbon.opacity;
  };

  const info = tip ? describe(tip.key) : null;

  return (
    <div ref={wrap} className={styles.sankeyWrap}>
      <div className={styles.sankeyCanvas}>
        <svg
          className={styles.sankeySvg}
          viewBox="0 0 650 226"
          // biome-ignore lint/a11y/useSemanticElements: an SVG cannot be a fieldset; role="group" labels the chart for screen readers.
          role="group"
          aria-label="CVE prioritization Sankey flow from Severity through KEV, In Use, Fix availability, and Cluster reach"
        >
          <defs>
            <linearGradient id="cs-sankey-inuse" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="cs-sankey-fix-multi" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="cs-sankey-fix-single" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="cs-sankey-fix-none" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.62" />
            </linearGradient>
          </defs>

          {RIBBONS.map((ribbon) => (
            <path
              key={`${ribbon.from}:${ribbon.to}`}
              className={styles.sankeyShape}
              d={ribbon.d}
              fill={ribbon.fill}
              fillOpacity={emphasis(ribbon)}
              {...events(`${ribbon.from}:${ribbon.to}`)}
            />
          ))}

          {NODES.map((node) => (
            // biome-ignore lint/a11y/noInteractiveElementToNoninteractiveRole: keyboard-focusable node that exposes its tooltip text as an image label.
            <g
              key={node.id}
              className={styles.sankeyNode}
              tabIndex={0}
              role="img"
              aria-label={`${node.label}: ${node.count.toLocaleString("en-US")} CVEs. ${node.note}`}
              onFocus={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                show(node.id, box.left + box.width / 2, box.top + box.height / 2);
              }}
              onBlur={hide}
              {...events(node.id)}
            >
              <rect x={node.x} y={node.y} width="10" height={node.height} rx="2" fill={node.color} />
              <text x={node.x + 15} y={node.labelY} fill={node.textColor ?? "#f3f5f8"} fontSize="9.5" fontWeight="600">
                {node.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      {tip && info && (
        <div
          className={styles.sankeyTooltip}
          data-above={tip.above}
          aria-hidden="true"
          style={{ left: tip.left, top: tip.top, width: tip.width }}
        >
          <p className={styles.sankeyTipTitle}>
            <span style={{ background: info.color }} />
            {info.title}
          </p>
          <p className={styles.sankeyTipCount}>
            <strong>{info.count.toLocaleString("en-US")}</strong> CVEs ·{" "}
            {((info.count / INTELLIGENCE_OVERVIEW.totalFindings) * 100).toFixed(1)}% of total
          </p>
          <p className={styles.sankeyTipNote}>{info.note}</p>
        </div>
      )}
    </div>
  );
}
