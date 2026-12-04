"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { UNIKOM_GRID_ROWS, UNIKOM_GRID_SIZE } from "@/data/unikom-ascii-model";
import { PauseIcon, PlayIcon, RefreshIcon } from "./Icons";
import styles from "./KknPortal.module.css";

const POOLS = ["1il!;:", "rtfjcvxz=+", "aeoun0{}[]<>", "08B$#&%Q"] as const;
const CHARS = ` .,:~+*^01|/\\-_#()x${POOLS.join("")}`;
const AT: Record<string, number> = {};
for (let i = 0; i < CHARS.length; i++) {
  AT[CHARS[i]] = i;
}

const FILL = POOLS.map((pool) => {
  const row = new Int32Array(12);
  for (let k = 0; k < 12; k++) {
    row[k] = AT[pool[k % pool.length]] ?? 0;
  }
  return row;
});

const GOLD_OUTER = 0;
const GOLD_INNER = 1;
const YELLOW_FIELD = 2;
const BLUE_CIRCLE = 3;
const ARROW_RED = 4;
const GLINT = 5;
const MOTIF_WHITE = 6;
const INK_DARK = 7;
const SPARK_GOLD = 8;
const REFL = 9;

const COLORS: readonly [number, number, number][] = [
  [255, 206, 42], // GOLD_OUTER
  [188, 146, 24], // GOLD_INNER
  [255, 247, 18], // YELLOW_FIELD
  [24, 162, 232], // BLUE_CIRCLE
  [234, 34, 46], // ARROW_RED
  [255, 255, 255], // GLINT
  [246, 251, 255], // MOTIF_WHITE
  [22, 26, 34], // INK_DARK
  [255, 222, 130], // SPARK_GOLD
  [80, 146, 198], // REFL
];

const MSG_TITLE = "UNIKOM · Universitas Komputer Indonesia";
const MSG_SIGN = "Kelompok 3 KKN Kelurahan Lebakgede";
const CW = 9;
const CH = 14;
const FONT_PX = 15;
const W = 1080;
const H = 960;
const COLS = (W / CW) | 0; // 120
const ROWS = (H / CH) | 0; // 68
const ASPECT = (COLS * CW) / (ROWS * CH);
const TRAIL = 0.5;
const TAU = Math.PI * 2;
const FLOOR = -1.16;

function smooth(x: number): number {
  const c = x < 0 ? 0 : x > 1 ? 1 : x;
  return c * c * (3 - 2 * c);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function norm3(a: [number, number, number]): [number, number, number] {
  const l = Math.hypot(a[0], a[1], a[2]) || 1e-9;
  return [a[0] / l, a[1] / l, a[2] / l];
}

function cross3(
  a: [number, number, number],
  b: [number, number, number]
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

interface UnikomPointModel {
  nh: number;
  hp: Float32Array;
  hn: Float32Array;
  htag: Int32Array;
  hpart: Int32Array;
  height: Float32Array;
}

const CHAR_SPEC: Record<string, { tag: number; part: number; z: number }> = {
  G: { tag: GOLD_OUTER, part: 10, z: 0.08 },
  D: { tag: GOLD_INNER, part: 11, z: 0.095 },
  Y: { tag: YELLOW_FIELD, part: 12, z: 0.088 },
  K: { tag: INK_DARK, part: 13, z: 0.096 },
  B: { tag: BLUE_CIRCLE, part: 14, z: 0.11 },
  W: { tag: MOTIF_WHITE, part: 15, z: 0.135 },
  R: { tag: ARROW_RED, part: 16, z: 0.155 },
};

function buildUnikomCrest(): UnikomPointModel {
  const n = UNIKOM_GRID_SIZE;
  const scale = 1.44;
  const pts: number[] = [];
  const nrms: number[] = [];
  const tags: number[] = [];
  const parts: number[] = [];

  const cellAt = (x: number, y: number): string => {
    if (x < 0 || y < 0 || x >= n || y >= n) return ".";
    return UNIKOM_GRID_ROWS[y]?.[x] ?? ".";
  };

  for (let y = 0; y < n; y++) {
    const wy = (0.5 - y / (n - 1)) * scale + 0.04;
    for (let x = 0; x < n; x++) {
      const ch = cellAt(x, y);
      if (ch === ".") continue;
      const spec = CHAR_SPEC[ch] ?? CHAR_SPEC.G;
      const wx = (x / (n - 1) - 0.5) * scale;

      let dx = 0;
      let dy = 0;
      if (cellAt(x + 1, y) === ".") dx += 0.32;
      if (cellAt(x - 1, y) === ".") dx -= 0.32;
      if (cellAt(x, y - 1) === ".") dy += 0.32;
      if (cellAt(x, y + 1) === ".") dy -= 0.32;

      const [fnx, fny, fnz] = norm3([dx, dy, 1.0]);
      pts.push(wx, wy, spec.z);
      nrms.push(fnx, fny, fnz);
      tags.push(spec.tag);
      parts.push(spec.part);

      pts.push(-wx, wy, -spec.z);
      nrms.push(-fnx, fny, -fnz);
      tags.push(spec.tag);
      parts.push(spec.part);

      const isPerimeter =
        cellAt(x + 1, y) === "." ||
        cellAt(x - 1, y) === "." ||
        cellAt(x, y + 1) === "." ||
        cellAt(x, y - 1) === ".";
      if (isPerimeter) {
        const [rnx, rny, rnz] = norm3([wx || 0.01, wy || 0.01, 0]);
        for (const zStep of [-0.045, 0, 0.045]) {
          pts.push(wx, wy, zStep);
          nrms.push(rnx, rny, rnz);
          tags.push(GOLD_INNER);
          parts.push(20);
        }
      }
    }
  }

  const nh = tags.length;
  const hp = new Float32Array(pts);
  const hn = new Float32Array(nrms);
  const htag = new Int32Array(tags);
  const hpart = new Int32Array(parts);
  const height = new Float32Array(nh);

  let ymin = 1e9;
  let ymax = -1e9;
  for (let i = 0; i < nh; i++) {
    const py = hp[i * 3 + 1];
    if (py < ymin) ymin = py;
    if (py > ymax) ymax = py;
  }
  const span = Math.max(1e-6, ymax - ymin);
  for (let i = 0; i < nh; i++) {
    height[i] = (hp[i * 3 + 1] - ymin) / span;
  }

  return { nh, hp, hn, htag, hpart, height };
}

interface MiniCell {
  gx: number;
  gy: number;
  rgb: readonly [number, number, number];
  glyph: string;
}

const MINI_DIM = 22;
const MINI_GLYPHS = ["@", "#", "$", "8", "B", "+"] as const;
let cachedMiniCells: MiniCell[] | null = null;

function getMiniEmblemCells(): MiniCell[] {
  if (cachedMiniCells) return cachedMiniCells;
  const cells: MiniCell[] = [];
  const step = UNIKOM_GRID_SIZE / MINI_DIM;
  for (let gy = 0; gy < MINI_DIM; gy++) {
    const sy = Math.min(UNIKOM_GRID_SIZE - 1, Math.floor((gy + 0.5) * step));
    const row = UNIKOM_GRID_ROWS[sy] ?? "";
    for (let gx = 0; gx < MINI_DIM; gx++) {
      const sx = Math.min(UNIKOM_GRID_SIZE - 1, Math.floor((gx + 0.5) * step));
      const ch = row[sx] ?? ".";
      if (ch === ".") continue;
      const spec = CHAR_SPEC[ch] ?? CHAR_SPEC.G;
      const rgb =
        spec.tag === INK_DARK
          ? ([160, 140, 22] as const)
          : (COLORS[spec.tag] ?? COLORS[GOLD_OUTER]);
      const glyph = MINI_GLYPHS[(gx * 3 + gy * 5) % MINI_GLYPHS.length];
      cells.push({ gx, gy, rgb, glyph });
    }
  }
  cachedMiniCells = cells;
  return cells;
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

export function UnikomAsciiEmblem({
  size = 72,
  paused = false,
  decorative = true,
  ariaLabel = "Logo ASCII animasi Universitas Komputer Indonesia (UNIKOM)",
  className = "",
}: {
  size?: number;
  paused?: boolean;
  decorative?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(size * dpr);
    if (canvas.width !== pxW || canvas.height !== pxW) {
      canvas.width = pxW;
      canvas.height = pxW;
    }

    const cells = getMiniEmblemCells();
    const pad = pxW * 0.08;
    const cellW = (pxW - pad * 2) / MINI_DIM;
    const fontPx = Math.max(3.5, cellW * 1.15);
    const start = performance.now();

    const drawBadge = (tSec: number) => {
      ctx.clearRect(0, 0, pxW, pxW);

      ctx.font = `700 ${fontPx.toFixed(1)}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const sweep = (tSec * 1.6) % 2.4;
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const normPos = (cell.gx + cell.gy) / (MINI_DIM * 2);
        const glint = Math.max(0, 1 - Math.abs(normPos - sweep) * 4.2);
        const pulse =
          0.85 + 0.15 * Math.sin(tSec * 3.4 + cell.gx * 0.4 - cell.gy * 0.3);
        const boost = Math.min(1.25, pulse + glint * 0.45);
        const [baseR, baseG, baseB] = cell.rgb;
        const r = Math.min(255, Math.round(baseR * boost + glint * 70));
        const g = Math.min(255, Math.round(baseG * boost + glint * 70));
        const b = Math.min(255, Math.round(baseB * boost + glint * 70));
        const cx = pad + (cell.gx + 0.5) * cellW;
        const cy = pad + (cell.gy + 0.5) * cellW;
        const charIdx =
          Math.floor(tSec * 3 + cell.gx + cell.gy * 2) % MINI_GLYPHS.length;
        const glyph = glint > 0.55 ? "*" : MINI_GLYPHS[charIdx];
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillText(glyph, cx, cy);
      }
    };

    drawBadge(0.6);
    if (paused || reducedMotion) return;

    let inView = true;
    let rafId = 0;
    let lastDraw = 0;
    const loop = (now: number) => {
      rafId = 0;
      if (!inView) return;
      if (now - lastDraw >= 50) {
        drawBadge((now - start) / 1000);
        lastDraw = now;
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const nextVisible = entries[0]?.isIntersecting ?? true;
              inView = nextVisible;
              if (nextVisible && !rafId) {
                rafId = window.requestAnimationFrame(loop);
              } else if (!nextVisible && rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: "120px 0px" }
          )
        : null;
    observer?.observe(canvas);

    return () => {
      observer?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [size, paused, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-hidden={decorative ? "true" : undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : ariaLabel}
      className={`${styles.asciiEmblemBadge} ${className}`.trim()}
      style={{ width: size, height: size }}
    />
  );
}

let cachedUnikomCrest: UnikomPointModel | null = null;

function getUnikomCrest(): UnikomPointModel {
  if (!cachedUnikomCrest) {
    cachedUnikomCrest = buildUnikomCrest();
  }
  return cachedUnikomCrest;
}

export function UnikomAsciiCanvas({
  globalPaused = false,
}: {
  globalPaused?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const screenCanvasRef = useRef<HTMLCanvasElement>(null);
  const [localPaused, setLocalPaused] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const effectivePaused = globalPaused || localPaused || reducedMotion;

  const timeRef = useRef<number>(3.2);
  const hasStartedRef = useRef<boolean>(false);
  const resetTrailFnRef = useRef<(() => void) | null>(null);

  const handleRestart = useCallback(() => {
    timeRef.current = 0;
    hasStartedRef.current = true;
    resetTrailFnRef.current?.();
    setLocalPaused(false);
    setResetSignal((n) => n + 1);
  }, []);

  const handleSavePng = useCallback(() => {
    const canvas = screenCanvasRef.current;
    if (!canvas) return;
    const anchor = document.createElement("a");
    anchor.download = `unikom-kkn03-ascii-${Math.floor(Date.now() / 1000)}.png`;
    anchor.href = canvas.toDataURL("image/png");
    anchor.click();
  }, []);

  useEffect(() => {
    const screenCanvas = screenCanvasRef.current;
    if (!screenCanvas) return;
    const model = getUnikomCrest();
    const screenCtx = screenCanvas.getContext("2d");
    if (!screenCtx) return;

    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      timeRef.current = effectivePaused ? 5.2 : 3.2;
    }

    const { nh, hp, hn, htag, hpart, height } = model;

    const trailCanvas = document.createElement("canvas");
    trailCanvas.width = W;
    trailCanvas.height = H;
    const trailCtx = trailCanvas.getContext("2d");

    const frameCanvas = document.createElement("canvas");
    frameCanvas.width = W;
    frameCanvas.height = H;
    const frameCtx = frameCanvas.getContext("2d");

    const blur1Canvas = document.createElement("canvas");
    blur1Canvas.width = W >> 2;
    blur1Canvas.height = H >> 2;
    const blur1Ctx = blur1Canvas.getContext("2d");

    const blur2Canvas = document.createElement("canvas");
    blur2Canvas.width = W >> 3;
    blur2Canvas.height = H >> 3;
    const blur2Ctx = blur2Canvas.getContext("2d");

    if (!trailCtx || !frameCtx || !blur1Ctx || !blur2Ctx) return;

    trailCtx.fillStyle = "#000";
    trailCtx.fillRect(0, 0, W, H);

    const resetTrail = () => {
      trailCtx.fillStyle = "#000";
      trailCtx.fillRect(0, 0, W, H);
    };
    resetTrailFnRef.current = resetTrail;

    const rngS = mulberry32(13);
    const spk = new Float32Array(700 * 5);
    for (let i = 0; i < spk.length; i++) spk[i] = rngS();

    const rngG = mulberry32(21);
    const glitter = new Float32Array(600 * 5);
    for (let i = 0; i < glitter.length; i++) glitter[i] = rngG();

    const eye: [number, number, number] = [0.0, 0.72, 4.15];
    const target: [number, number, number] = [0.0, -0.02, 0.0];
    const fwd = norm3([
      target[0] - eye[0],
      target[1] - eye[1],
      target[2] - eye[2],
    ]);
    const right = norm3(cross3(fwd, [0, 1, 0]));
    const up = cross3(right, fwd);
    const view: [number, number, number] = [-fwd[0], -fwd[1], -fwd[2]];

    const partGrid = new Int32Array(ROWS * COLS);
    const depthGrid = new Float32Array(ROWS * COLS);
    const lumGrid = new Float32Array(ROWS * COLS);
    const tagGrid = new Int32Array(ROWS * COLS);
    const charGrid = new Int32Array(ROWS * COLS);
    const hashGrid = new Int32Array(ROWS * COLS);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        hashGrid[r * COLS + c] = (r * 7919 + c * 104729) % 9973;
      }
    }

    const bp = new Float32Array(nh * 3);
    const bs = new Float32Array(nh);
    const bk = new Uint8Array(nh);
    const bkind = new Int32Array(nh);
    const outCh = new Int32Array(ROWS * COLS);
    const outLum = new Float32Array(ROWS * COLS);

    const outlineLetter = (gx: number, gy: number): number => {
      const ax = Math.abs(gx);
      const ay = Math.abs(gy);
      if (ax + ay === 0) return AT["+"];
      if (ax > 2 * ay) return AT["|"];
      if (ay > 2 * ax) return gy > 0 ? AT["_"] : AT["-"];
      return gx * gy > 0 ? AT["/"] : AT["\\"];
    };

    const rays = (cy: number, cx: number, reach: number, strength: number) => {
      const dirs1: [number, number, string][] = [
        [0, 1, "-"],
        [0, -1, "-"],
        [1, 0, "|"],
        [-1, 0, "|"],
      ];
      const dirs2: [number, number, string][] = [
        [1, 1, "\\"],
        [-1, -1, "\\"],
        [1, -1, "/"],
        [-1, 1, "/"],
      ];
      for (let dist = 1; dist <= reach; dist++) {
        const fade = (1 - dist / (reach + 1)) * strength;
        for (let d = 0; d < 4; d++) {
          const [dy, dx, ch] = dirs1[d];
          const yy = cy + dy * dist;
          const xx = cx + dx * dist * 2;
          if (yy >= 0 && yy < ROWS && xx >= 0 && xx < COLS) {
            const idx = yy * COLS + xx;
            if (lumGrid[idx] < fade) {
              charGrid[idx] = AT[ch];
              lumGrid[idx] = fade;
              tagGrid[idx] = GLINT;
            }
          }
        }
        if (dist <= reach >> 1) {
          const fade2 = fade * 0.7;
          for (let d = 0; d < 4; d++) {
            const [dy, dx, ch] = dirs2[d];
            const yy = cy + dy * dist;
            const xx = cx + dx * dist;
            if (yy >= 0 && yy < ROWS && xx >= 0 && xx < COLS) {
              const idx = yy * COLS + xx;
              if (lumGrid[idx] < fade2) {
                charGrid[idx] = AT[ch];
                lumGrid[idx] = fade2;
                tagGrid[idx] = GLINT;
              }
            }
          }
        }
      }
      if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
        const idx = cy * COLS + cx;
        charGrid[idx] = AT["*"];
        lumGrid[idx] = 1.0;
      }
    };

    const beat = (time: number): number => {
      const c = (time * 1.15) % 1.0;
      return (
        1 +
        0.035 * Math.exp(-Math.pow((c - 0.1) / 0.06, 2)) +
        0.02 * Math.exp(-Math.pow((c - 0.3) / 0.07, 2))
      );
    };

    const computeFrame = (time: number) => {
      const yaw = Math.sin(time * 0.58) * 0.46;
      const cy_ = Math.cos(yaw);
      const sy_ = Math.sin(yaw);
      const s = beat(time) * smooth((time + 0.35) / 1.15);
      const head = time < 3.1 ? ((time + 0.15) / 3.0) * 1.15 : 2.0;
      const key = norm3([-0.35, 0.85, 0.65]);
      const rim = norm3([Math.cos(time * 0.8), 0.4, Math.sin(time * 0.8)]);
      const hk = norm3([key[0] + view[0], key[1] + view[1], key[2] + view[2]]);
      const hr = norm3([rim[0] + view[0], rim[1] + view[1], rim[2] + view[2]]);

      partGrid.fill(-1);
      depthGrid.fill(99);
      lumGrid.fill(0);
      tagGrid.fill(0);
      charGrid.fill(0);
      const f = 2.95;
      const tips: number[] = [];

      const project = (
        px: number,
        py: number,
        pz: number
      ): [number, number, number] | null => {
        const rx = px - eye[0];
        const ry = py - eye[1];
        const rz = pz - eye[2];
        const z = rx * fwd[0] + ry * fwd[1] + rz * fwd[2];
        if (z <= 0.2) return null;
        const x = rx * right[0] + ry * right[1] + rz * right[2];
        const y = rx * up[0] + ry * up[1] + rz * up[2];
        const ix = ((0.5 + (x / z) * f * 0.5) * COLS) | 0;
        const iy = ((0.5 - (y / z) * f * 0.5 * ASPECT) * ROWS) | 0;
        if (ix < 0 || ix >= COLS || iy < 0 || iy >= ROWS) return null;
        return [ix, iy, z];
      };

      for (let i = 0; i < nh; i++) {
        const i3 = i * 3;
        const px = hp[i3] * s;
        const py = hp[i3 + 1] * s;
        const pz = hp[i3 + 2] * s;
        const rx = cy_ * px + sy_ * pz;
        const rz = -sy_ * px + cy_ * pz;
        bp[i3] = rx;
        bp[i3 + 1] = py;
        bp[i3 + 2] = rz;
        const k = smooth((head - height[i]) / 0.1);
        bk[i] = k >= 0.96 ? 1 : 0;
        if (!bk[i]) {
          if (Math.abs(head - height[i]) < 0.025) tips.push(i3);
          continue;
        }
        const nx0 = hn[i3];
        const ny = hn[i3 + 1];
        const nz0 = hn[i3 + 2];
        const nx = cy_ * nx0 + sy_ * nz0;
        const nz = -sy_ * nx0 + cy_ * nz0;
        if (nx * view[0] + ny * view[1] + nz * view[2] < -0.05) {
          continue;
        }
        const diff = Math.max(0, nx * key[0] + ny * key[1] + nz * key[2]);
        const a = Math.max(0, nx * hk[0] + ny * hk[1] + nz * hk[2]);
        const b = Math.max(0, nx * hr[0] + ny * hr[1] + nz * hr[2]);
        const spec = Math.pow(a, 24) + 0.65 * Math.pow(b, 18);
        const shade = 0.6 + 0.6 * diff + 0.35 * spec;
        bs[i] = shade;
        bkind[i] = htag[i] !== INK_DARK && spec > 0.96 ? GLINT : htag[i];
        const p = project(rx, py, rz);
        if (!p) continue;
        const g = p[1] * COLS + p[0];
        if (p[2] < depthGrid[g]) {
          depthGrid[g] = p[2];
          partGrid[g] = hpart[i];
          lumGrid[g] = shade;
          tagGrid[g] = bkind[i];
        }
      }

      let bodyCount = 0;
      const t4 = (time * 4) | 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          const partHere = partGrid[idx];
          if (partHere < 0) continue;
          const depthHere = depthGrid[idx];
          bodyCount++;
          let gx = 0;
          let gy = 0;
          let edge = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (!dx && !dy) continue;
              const nr = r + dy;
              const nc = c + dx;
              let isOut = false;
              if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) {
                isOut = true;
              } else {
                const nIdx = nr * COLS + nc;
                const nb = partGrid[nIdx];
                const nz = depthGrid[nIdx];
                if (nb < 0 || (nb !== partHere && nz > depthHere + 0.025)) {
                  isOut = true;
                }
              }
              if (isOut) {
                gx += dx;
                gy += dy;
                if (!dx || !dy) edge = 1;
              }
            }
          }
          const h = hashGrid[idx];
          const lum = lumGrid[idx];
          const tag = tagGrid[idx];
          let ch: number;
          if (tag === INK_DARK) {
            ch = AT["#"];
          } else if (tag === GLINT) {
            ch = AT["*"];
          } else if (edge) {
            ch = outlineLetter(gx, gy);
          } else {
            const lv = Math.max(0, Math.min(3, (lum * 3.2) | 0));
            ch = FILL[lv][(h + t4 + (h % 11)) % 12];
          }
          outCh[idx] = ch;
          outLum[idx] =
            tag === INK_DARK
              ? 0.65
              : edge
                ? Math.max(0.85, lum)
                : Math.max(0.45, Math.min(1, 0.45 + (0.55 * lum) / 0.9));
        }
      }

      for (let i = 0; i < ROWS * COLS; i++) {
        if (partGrid[i] >= 0) {
          charGrid[i] = outCh[i];
          lumGrid[i] = outLum[i];
        }
      }

      const brightRays: [number, number, number][] = [];
      const plot = (
        px: number,
        py: number,
        pz: number,
        shade: number,
        tag: number
      ) => {
        if (shade <= 0.02) return;
        const p = project(px, py, pz);
        if (!p) return;
        const g = p[1] * COLS + p[0];
        if (partGrid[g] >= 0) return;
        if (shade < lumGrid[g]) return;
        let ch: number;
        if (tag === REFL) {
          ch = FILL[Math.max(0, Math.min(1, (shade * 6) | 0))][(p[1] * 31 + p[0]) % 12];
        } else {
          ch = shade > 0.7 ? AT["*"] : shade > 0.35 ? AT["+"] : AT["."];
        }
        charGrid[g] = ch;
        lumGrid[g] = Math.min(1, shade);
        tagGrid[g] = tag;
        if (
          tag !== REFL &&
          shade > 0.9 &&
          (tag === GLINT || tag === BLUE_CIRCLE || tag === ARROW_RED) &&
          brightRays.length < 4
        ) {
          brightRays.push([p[1], p[0], shade]);
        }
      };

      for (let i = 0; i < nh; i += 3) {
        if (bk[i]) {
          plot(
            bp[i * 3],
            2 * FLOOR - bp[i * 3 + 1],
            bp[i * 3 + 2],
            0.18 * Math.min(1.2, bs[i]),
            REFL
          );
        }
      }

      if (tips.length && time < 3.6) {
        for (let i = 0; i < 650; i++) {
          const q = i * 5;
          const ti = tips[(spk[q] * tips.length) | 0];
          const age = (time * 1.7 + spk[q + 1]) % 1.0;
          const a = spk[q + 2] * TAU;
          const vr = 0.3 + 0.5 * spk[q + 3];
          const dt = age * 0.55;
          plot(
            bp[ti] + Math.cos(a) * vr * dt,
            bp[ti + 1] + (0.3 + 0.7 * spk[q + 4]) * dt - 0.7 * dt * dt,
            bp[ti + 2] + Math.sin(a) * vr * dt,
            Math.pow(1 - age, 1.4) * (0.6 + 0.4 * Math.sin(age * 25 + a)),
            spk[q + 3] > 0.6 ? GLINT : SPARK_GOLD
          );
        }
      }

      const rise = smooth((time - 1.4) / 1.4);
      if (rise > 0) {
        for (let i = 0; i < 700; i++) {
          const q = i * 5;
          const bi = ((spk[q] * nh) | 0) * 3;
          if (!bk[bi / 3]) continue;
          const age = (time * 0.35 + spk[q + 1]) % 1.0;
          plot(
            bp[bi] * (1 + 0.25 * age),
            bp[bi + 1] * (1 + 0.25 * age) + 0.45 * age,
            bp[bi + 2] * (1 + 0.25 * age),
            Math.pow(Math.sin(age * Math.PI), 1.3) * 0.85 * rise,
            spk[q + 3] > 0.5 ? GOLD_OUTER : BLUE_CIRCLE
          );
        }
      }

      for (let i = 0; i < 600; i++) {
        const q = i * 5;
        const g0 = glitter[q];
        const g1 = glitter[q + 1];
        const g2 = glitter[q + 2];
        const g3 = glitter[q + 3];
        const g4 = glitter[q + 4];
        const a = g0 * TAU + time * (0.05 + 0.08 * g1);
        const r = 0.78 + 1.45 * Math.pow(g2, 0.7);
        const y = -1.05 + 2.35 * g3 + 0.05 * Math.sin(time * 0.6 + g4 * TAU);
        const tw = Math.pow(
          Math.max(0, Math.sin(time * (1.2 + 2.5 * g1) + g4 * 40)),
          6
        );
        plot(
          Math.cos(a) * r,
          y,
          Math.sin(a) * r * 0.6 - 0.35,
          (0.1 + 0.8 * tw) * smooth((time - 0.5 - g3 * 2.5) / 1.5),
          g4 < 0.2 ? BLUE_CIRCLE : g4 < 0.45 ? SPARK_GOLD : GLINT
        );
      }

      const topGlints: [number, number][] = [];
      for (let i = 0; i < ROWS * COLS; i++) {
        if (partGrid[i] >= 0 && tagGrid[i] === GLINT) {
          topGlints.push([lumGrid[i] + (hashGrid[i] % 7) * 0.01, i]);
        }
      }
      topGlints.sort((a, b) => b[0] - a[0]);
      for (let n = 0; n < Math.min(3, topGlints.length); n++) {
        const idx = topGlints[n][1];
        rays(
          (idx / COLS) | 0,
          idx % COLS,
          (4 + 5 * (0.5 + 0.5 * Math.sin(time * 7 + n * 1.7))) | 0,
          0.95
        );
      }
      for (const [cy, cx, v] of brightRays) {
        rays(cy, cx, (2 + 3 * Math.min(v, 1.1)) | 0, 0.55);
      }

      return {
        bloom: s - 0.5,
        deg: (((yaw * 180) / Math.PI) % 360 + 360) % 360,
        count: bodyCount,
      };
    };

    const getPixelFontFamily = (): string => {
      if (typeof window === "undefined") return "monospace";
      const pixelVar = getComputedStyle(document.documentElement)
        .getPropertyValue("--font-pixel")
        .trim();
      return pixelVar || '"Pixelify Sans", monospace';
    };

    const drawGlowingBanners = (
      ctx: CanvasRenderingContext2D,
      time: number,
      pixelFont: string
    ) => {
      const pulseTop = 0.9 + 0.1 * Math.sin(time * 3.5);
      const pulseSub = 0.92 + 0.08 * Math.cos(time * 2.8);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.font = `700 54px ${pixelFont}`;
      ctx.fillStyle = `rgba(255, 206, 42, ${pulseTop.toFixed(2)})`;
      ctx.fillText("UNIKOM", W / 2, 54);

      ctx.font = `700 44px ${pixelFont}`;
      ctx.fillStyle = "rgb(238, 42, 54)";
      ctx.fillText("*", W / 2 - 140, 54);
      ctx.fillText("*", W / 2 + 140, 54);

      ctx.font = `600 34px ${pixelFont}`;
      ctx.fillStyle = `rgba(255, 232, 130, ${pulseSub.toFixed(2)})`;
      ctx.fillText("KKN 03 LEBAKGEDE", W / 2, 108);

      ctx.font = `700 32px ${pixelFont}`;
      ctx.fillStyle = `rgba(56, 189, 248, ${pulseSub.toFixed(2)})`;
      ctx.fillText("RW 08 - RW 11", W / 2, 782);
      ctx.restore();
    };

    const LUM_LEVELS = 5;
    const ATLAS_CELL_W = 12;
    const ATLAS_CELL_H = 18;
    const atlasCanvas = document.createElement("canvas");
    atlasCanvas.width = CHARS.length * ATLAS_CELL_W;
    atlasCanvas.height = COLORS.length * LUM_LEVELS * ATLAS_CELL_H;
    const atlasCtx = atlasCanvas.getContext("2d");
    if (atlasCtx) {
      atlasCtx.font = `${FONT_PX}px Consolas, Menlo, "DejaVu Sans Mono", "Courier New", monospace`;
      atlasCtx.textAlign = "center";
      atlasCtx.textBaseline = "middle";
      for (let colorIdx = 0; colorIdx < COLORS.length; colorIdx++) {
        const col = COLORS[colorIdx];
        for (let lvl = 0; lvl < LUM_LEVELS; lvl++) {
          const lum = 0.25 + (lvl / (LUM_LEVELS - 1)) * 0.75;
          const cr = Math.min(255, (col[0] * lum) | 0);
          const cg = Math.min(255, (col[1] * lum) | 0);
          const cb = Math.min(255, (col[2] * lum) | 0);
          atlasCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
          const rowY = (colorIdx * LUM_LEVELS + lvl) * ATLAS_CELL_H;
          for (let chIdx = 1; chIdx < CHARS.length; chIdx++) {
            atlasCtx.fillText(
              CHARS[chIdx],
              chIdx * ATLAS_CELL_W + ATLAS_CELL_W * 0.5,
              rowY + ATLAS_CELL_H * 0.5
            );
          }
        }
      }
    }

    const drawComposite = (currentTime: number, animateTrail: boolean) => {
      const info = computeFrame(currentTime);
      const pixelFont = getPixelFontFamily();

      frameCtx.clearRect(0, 0, W, H);
      if (atlasCtx) {
        const dxOff = (ATLAS_CELL_W - CW) * 0.5;
        const dyOff = (ATLAS_CELL_H - CH) * 0.5;
        for (let r = 0; r < ROWS; r++) {
          const y = r * CH - dyOff;
          const rowOff = r * COLS;
          for (let c = 0; c < COLS; c++) {
            const idx = rowOff + c;
            const chIdx = charGrid[idx];
            if (chIdx <= 0) continue;
            const lum = Math.max(0, Math.min(1, lumGrid[idx]));
            if (lum <= 0.01) continue;
            const colorIdx = Math.max(
              0,
              Math.min(COLORS.length - 1, tagGrid[idx])
            );
            const lvl = Math.max(
              0,
              Math.min(
                LUM_LEVELS - 1,
                Math.round(((lum - 0.25) / 0.75) * (LUM_LEVELS - 1))
              )
            );
            frameCtx.drawImage(
              atlasCanvas,
              chIdx * ATLAS_CELL_W,
              (colorIdx * LUM_LEVELS + lvl) * ATLAS_CELL_H,
              ATLAS_CELL_W,
              ATLAS_CELL_H,
              c * CW - dxOff,
              y,
              ATLAS_CELL_W,
              ATLAS_CELL_H
            );
          }
        }
      }

      drawGlowingBanners(frameCtx, currentTime, pixelFont);

      if (animateTrail) {
        trailCtx.globalCompositeOperation = "source-over";
        trailCtx.fillStyle = `rgba(0, 0, 0, ${1 - TRAIL})`;
        trailCtx.fillRect(0, 0, W, H);
        trailCtx.globalCompositeOperation = "lighten";
        trailCtx.drawImage(frameCanvas, 0, 0);
      } else {
        trailCtx.globalCompositeOperation = "source-over";
        trailCtx.fillStyle = "#000";
        trailCtx.fillRect(0, 0, W, H);
        trailCtx.drawImage(frameCanvas, 0, 0);
      }

      screenCtx.globalCompositeOperation = "source-over";
      screenCtx.fillStyle = "#000";
      screenCtx.fillRect(0, 0, W, H);
      screenCtx.drawImage(trailCanvas, 0, 0);

      blur1Ctx.clearRect(0, 0, blur1Canvas.width, blur1Canvas.height);
      blur1Ctx.drawImage(
        trailCanvas,
        0,
        0,
        blur1Canvas.width,
        blur1Canvas.height
      );

      blur2Ctx.clearRect(0, 0, blur2Canvas.width, blur2Canvas.height);
      blur2Ctx.drawImage(
        trailCanvas,
        0,
        0,
        blur2Canvas.width,
        blur2Canvas.height
      );

      screenCtx.globalCompositeOperation = "lighter";
      screenCtx.globalAlpha = 0.62;
      screenCtx.drawImage(blur1Canvas, 0, 0, W, H);
      screenCtx.globalAlpha = 0.34;
      screenCtx.drawImage(blur2Canvas, 0, 0, W, H);
      screenCtx.globalAlpha = 1.0;
      screenCtx.globalCompositeOperation = "source-over";

      const yHud = H - 52;
      screenCtx.font = `600 19px ${pixelFont}`;
      screenCtx.textBaseline = "top";
      screenCtx.fillStyle = "rgb(108, 198, 255)";
      screenCtx.fillText(MSG_TITLE, 52, yHud - 48);
      screenCtx.font = `500 18px ${pixelFont}`;
      screenCtx.fillStyle = "rgb(196, 204, 218)";
      screenCtx.fillText(MSG_SIGN, 52, yHud - 24);

      const bloomStr = (info.bloom * 100).toFixed(1).padStart(5, " ");
      const swayStr = info.deg.toFixed(2).padStart(6, "0");
      screenCtx.font = `400 17px ${pixelFont}`;
      screenCtx.fillStyle = "rgb(164, 174, 190)";
      screenCtx.fillText(`bloom ${bloomStr}%   spin ${swayStr}°`, 52, yHud);

      const countStr = info.count.toLocaleString("en-US").padStart(6, "0");
      screenCtx.fillText(`letters ${countStr}`, 52, yHud + 22);

      const stateLabel = effectivePaused
        ? `|| JEDA · t ${(currentTime % 100).toFixed(2).padStart(5, "0")}s`
        : `${(((currentTime * 2) | 0) % 2 === 0 ? "●" : " ")} t ${(currentTime % 100).toFixed(2).padStart(5, "0")}s`;
      screenCtx.font = `600 18px ${pixelFont}`;
      screenCtx.fillStyle = "rgb(255, 224, 72)";
      const tw = screenCtx.measureText(stateLabel).width;
      screenCtx.fillText(stateLabel, W - 52 - tw, 30);
    };

    drawComposite(timeRef.current, false);
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) {
          drawComposite(timeRef.current, false);
        }
      });
    }

    if (effectivePaused) {
      return () => {
        cancelled = true;
      };
    }

    let inView = true;
    let rafId = 0;
    let lastTime = performance.now();
    let lastDraw = 0;

    const loop = (now: number) => {
      rafId = 0;
      if (cancelled || !inView) return;
      if (now - lastDraw >= 50) {
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        lastDraw = now;
        timeRef.current += Math.min(dt, 1 / 12);
        drawComposite(timeRef.current, true);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              const nextVisible = entries[0]?.isIntersecting ?? true;
              inView = nextVisible;
              if (nextVisible && !rafId && !cancelled) {
                lastTime = performance.now();
                rafId = window.requestAnimationFrame(loop);
              } else if (!nextVisible && rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: "150px 0px" }
          )
        : null;
    observer?.observe(screenCanvas);

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [effectivePaused, resetSignal]);

  return (
    <div ref={wrapRef} className={styles.asciiStageWrap}>
      <canvas
        ref={screenCanvasRef}
        width={W}
        height={H}
        role="img"
        aria-label="Kanvas ASCII 3D Logo UNIKOM 2025 dan identitas KKN 03 Kelurahan Lebakgede"
        className={styles.asciiCanvas}
      />

      <div className={styles.asciiControlsBar}>
        <button
          type="button"
          className={styles.asciiCtrlBtn}
          onClick={() => setLocalPaused((prev) => !prev)}
          aria-pressed={localPaused}
          disabled={globalPaused || reducedMotion}
        >
          {localPaused ? <PlayIcon /> : <PauseIcon />}
          <span>
            {localPaused ? "Putar animasi UNIKOM" : "Jeda animasi UNIKOM"}
          </span>
        </button>

        <button
          type="button"
          className={styles.asciiCtrlBtn}
          onClick={handleRestart}
        >
          <RefreshIcon />
          <span>Ulang dari awal</span>
        </button>

        <button
          type="button"
          className={styles.asciiCtrlBtn}
          onClick={handleSavePng}
        >
          <span>Unduh PNG Logo UNIKOM</span>
        </button>
      </div>
    </div>
  );
}
