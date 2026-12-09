"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";

import { copyText } from "@/lib/clipboard";
import { digestRows } from "./cta-art";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const HEX = "0123456789abcdef";

const randomDigest = (): string =>
  `sha256:${Array.from({ length: 64 }, () => HEX[Math.floor(Math.random() * 16)]).join("")}`;

/**
 * Grain strip: rows of image digests drift sideways. Every so often one is
 * recomputed, settles and lights up; five times as often under the pointer.
 * The text is swapped on the DOM directly, so nothing re-renders.
 */
export function CtaDigestWall(): React.ReactElement {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wall = ref.current;
    const card = wall?.closest<HTMLElement>(".article-cta");
    if (!wall || !card || window.matchMedia(REDUCED_MOTION).matches) return;
    const rows = [...wall.children];
    const ticks = new Set<number>();
    let timer = 0;

    const recompute = (): void => {
      const row = rows[Math.floor(Math.random() * rows.length)];
      const i = Math.floor(Math.random() * 3);
      // Each row holds its digests twice so the drift loops without a seam.
      const pair = [row?.children[i], row?.children[i + 3]].filter((el): el is Element => Boolean(el));
      const final = randomDigest();
      let n = 0;
      for (const el of pair) el.classList.add("is-busy");
      const tick = window.setInterval(() => {
        n += 1;
        const done = n > 14;
        const text = done
          ? final
          : `sha256:${Array.from({ length: 64 }, (_, k) =>
              k < n * 4.6 ? final[7 + k] : HEX[Math.floor(Math.random() * 16)],
            ).join("")}`;
        for (const el of pair) el.textContent = text;
        if (!done) return;
        window.clearInterval(tick);
        ticks.delete(tick);
        for (const el of pair) {
          el.classList.replace("is-busy", "is-lit");
          window.setTimeout(() => el.classList.remove("is-lit"), 1400);
        }
      }, 55);
      ticks.add(tick);
    };

    const every = (ms: number): void => {
      window.clearInterval(timer);
      timer = window.setInterval(recompute, ms);
    };
    const observer = new IntersectionObserver(([entry]) => {
      const visible = Boolean(entry?.isIntersecting);
      card.classList.toggle("is-live", visible);
      window.clearInterval(timer);
      if (visible) every(1500);
    });
    const speedUp = (): void => every(300);
    const slowDown = (): void => every(1500);
    observer.observe(card);
    card.addEventListener("pointerenter", speedUp);
    card.addEventListener("pointerleave", slowDown);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      for (const tick of ticks) window.clearInterval(tick);
      card.removeEventListener("pointerenter", speedUp);
      card.removeEventListener("pointerleave", slowDown);
    };
  }, []);

  return (
    <span ref={ref} className="article-cta__art article-cta__wall" aria-hidden="true">
      {digestRows().map((row, r) => (
        <span
          key={row[0]}
          className="article-cta__row"
          style={{ "--d": `${46 + ((r * 7) % 5) * 9}s` } as React.CSSProperties}
        >
          {[...row, ...row].map((digest, i) => (
            <span key={i}>{digest}</span>
          ))}
        </span>
      ))}
    </span>
  );
}

interface Pointer {
  x: number;
  y: number;
}

interface Scene {
  resize: (width: number, height: number) => void;
  draw: (ctx: CanvasRenderingContext2D, now: number, pointer: Pointer | null, fast: boolean) => void;
  /** The frame shown when motion is reduced. */
  stillAt: number;
}

/** A grid of 0 1 > _ characters. A write head runs along every row and the cells it just wrote glow. */
export function bitsScene(font: string): Scene {
  const CELL = 15;
  const ROW = 18;
  const SET = "0011>>__    ";
  const pick = (): string => SET[Math.floor(Math.random() * SET.length)] ?? " ";
  let w = 0;
  let h = 0;
  let cols = 0;
  let last = 0;
  let rows: Array<{ cells: string[]; head: number; speed: number }> = [];
  return {
    stillAt: 0,
    resize(width, height) {
      w = width;
      h = height;
      cols = Math.max(1, Math.ceil(w / CELL));
      rows = Array.from({ length: Math.ceil(h / ROW) }, () => ({
        cells: Array.from({ length: cols }, pick),
        head: Math.random() * cols,
        speed: 3 + Math.random() * 6,
      }));
    },
    draw(ctx, now, pointer, fast) {
      // The clock restarts each time the card comes back on screen, so `now` can step backwards.
      const dt = last ? Math.max(0, Math.min((now - last) / 1000, 0.1)) : 0;
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `500 11px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      rows.forEach((row, j) => {
        const before = Math.floor(row.head);
        row.head = (row.head + row.speed * (fast ? 3.5 : 1) * dt) % cols;
        for (let i = before; i !== Math.floor(row.head); i = (i + 1) % cols) row.cells[(i + 1) % cols] = pick();
        const y = j * ROW + ROW / 2;
        row.cells.forEach((cell, i) => {
          if (cell === " ") return;
          const x = i * CELL + CELL / 2;
          let glow = Math.exp(-((row.head - i + cols) % cols) / 4);
          if (pointer) glow = Math.max(glow, Math.exp(-((Math.hypot(x - pointer.x, y - pointer.y) / 52) ** 2)));
          ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * glow})`;
          ctx.fillText(cell, x, y);
        });
      });
    },
  };
}

/** A sonar ring sweeps out over a dot matrix from behind the button. Some dots stay lit as findings. */
function scanScene(): Scene {
  const STEP = 14;
  const SPEED = 95;
  const TAIL = 300;
  let w = 0;
  let h = 0;
  let dots: Array<{ x: number; y: number; hit: boolean }> = [];
  return {
    stillAt: 1900,
    resize(width, height) {
      w = width;
      h = height;
      dots = [];
      for (let y = STEP / 2, j = 0; y < h; y += STEP, j++) {
        for (let x = w - STEP / 2, i = 0; x > 0; x -= STEP, i++) {
          dots.push({ x, y, hit: Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1 > 0.86 });
        }
      }
    },
    draw(ctx, now, pointer) {
      const ox = w - 96;
      const oy = h / 2;
      const radius = ((now / 1000) * SPEED) % (Math.hypot(ox, oy) + TAIL);
      ctx.clearRect(0, 0, w, h);
      for (const dot of dots) {
        const behind = radius - Math.hypot(dot.x - ox, dot.y - oy);
        let k = Math.exp(-((behind / 22) ** 2));
        if (dot.hit && behind > 0) k = Math.max(k, 1 - behind / TAIL);
        if (pointer) k = Math.max(k, Math.exp(-((Math.hypot(dot.x - pointer.x, dot.y - pointer.y) / 46) ** 2)));
        k = Math.max(0, Math.min(1, k));
        ctx.fillStyle = `rgba(${Math.round(255 - 211 * k)},${Math.round(255 - 62 * k)},${Math.round(255 - 20 * k)},${0.26 + 0.74 * k})`;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 1.4 + 1.9 * k, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}

/** The animated backdrop of the Bit stream and Scan cards. It only runs while the card is on screen. */
export function CtaCanvas({ kind }: { kind: "bits" | "scan" }): React.ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const card = canvas?.closest<HTMLElement>(".article-cta");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !card || !ctx) return;
    const still = window.matchMedia(REDUCED_MOTION).matches;
    const scene = kind === "bits" ? bitsScene(getComputedStyle(canvas).fontFamily) : scanScene();
    let frame = 0;
    let start = 0;
    let pointer: Pointer | null = null;
    let fast = false;

    const resize = (): void => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = box.width * dpr;
      canvas.height = box.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene.resize(box.width, box.height);
      if (still) scene.draw(ctx, scene.stillAt, null, false);
    };
    const loop = (now: number): void => {
      scene.draw(ctx, now - start, pointer, fast);
      frame = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent): void => {
      const box = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
      fast = true;
    };
    const leave = (): void => {
      pointer = null;
      fast = false;
    };

    resize();
    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    if (still) return () => resizer.disconnect();

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry?.isIntersecting) return;
      start = performance.now();
      frame = requestAnimationFrame(loop);
    });
    observer.observe(card);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      observer.disconnect();
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, [kind]);

  return (
    <span className="article-cta__art article-cta__canvas" aria-hidden="true">
      <canvas ref={ref} />
    </span>
  );
}

interface CtaPullProps {
  heading: string;
  /** Catalog image names, already checked on the server. Never empty. */
  images: string[];
  /** The card's link, drawn in the footer. */
  children: React.ReactNode;
}

const PREFIX = "docker pull cleanstart/";

/** Pull command: pick an image, watch the command retype, copy it. */
export function CtaPull({ heading, images, children }: CtaPullProps): React.ReactElement {
  const [image, setImage] = useState(images[0] ?? "");
  const command = `${PREFIX}${image}:latest`;
  const [shown, setShown] = useState(command.length);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (shown >= command.length) return;
    const timer = window.setTimeout(() => setShown((n) => n + 1), 38);
    return () => window.clearTimeout(timer);
  }, [shown, command.length]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const choose = (name: string): void => {
    setImage(name);
    setShown(window.matchMedia(REDUCED_MOTION).matches ? Number.MAX_SAFE_INTEGER : PREFIX.length);
  };

  return (
    <div className="article-cta article-cta--pull">
      <div className="article-cta__pull-top">
        <p className="article-cta__heading">{heading}</p>
        {images.length > 1 ? (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a legend and default chrome for four toggle chips
          <div className="article-cta__chips" role="group" aria-label="Choose an image">
            {images.map((name) => (
              <button key={name} type="button" aria-pressed={name === image} onClick={() => choose(name)}>
                {name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="article-cta__line">
        <code className="article-cta__cmd" aria-label={command}>
          <span className="article-cta__sigil" aria-hidden="true">
            $
          </span>
          <span aria-hidden="true">{command.slice(0, shown)}</span>
          <span className="article-cta__caret" aria-hidden="true" />
        </code>
        <button
          type="button"
          className="article-cta__copy"
          onClick={async () => setCopied(await copyText(command))}
        >
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <p className="article-cta__pull-foot">
        <span>Public images pull straight from Docker Hub.</span>
        {children}
      </p>
    </div>
  );
}
