"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

export type RgbColor = [number, number, number];

interface PixelatedCanvasProps {
  colors?: RgbColor[];
  opacities?: number[];
  totalSize?: number;
  dotSize?: number;
  animationSpeed?: number;
  maxAlpha?: number;
  variant?: "matrix" | "rain";
  paused?: boolean;
  active?: boolean;
  skipIntersectionPause?: boolean;
  className?: string;
}

const DEFAULT_COLORS: RgbColor[] = [
  [0, 175, 0],
  [0, 220, 0],
  [120, 255, 120],
];

const DEFAULT_OPACITIES = [
  0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.0,
];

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

function hash12(x: number, y: number): number {
  let px = (x * 0.1031) % 1;
  let py = (y * 0.1031) % 1;
  let pz = (x * 0.1031) % 1;
  if (px < 0) px += 1;
  if (py < 0) py += 1;
  if (pz < 0) pz += 1;
  const d = px * (py + 33.33) + py * (pz + 33.33) + pz * (px + 33.33);
  px += d;
  py += d;
  pz += d;
  return (((px + py) * pz) % 1 + 1) % 1;
}

function normalizeColorPalette(colors: RgbColor[]): RgbColor[] {
  if (colors.length === 0) return Array(6).fill(DEFAULT_COLORS[0]);
  if (colors.length === 1) return Array(6).fill(colors[0]);
  if (colors.length === 2) {
    return [colors[0], colors[0], colors[0], colors[1], colors[1], colors[1]];
  }
  return [colors[0], colors[0], colors[1], colors[1], colors[2], colors[2]];
}

export function PixelatedCanvas({
  colors = DEFAULT_COLORS,
  opacities = DEFAULT_OPACITIES,
  totalSize = 8,
  dotSize = 4,
  animationSpeed = 1.6,
  maxAlpha = 1.0,
  variant = "matrix",
  paused = false,
  active = true,
  skipIntersectionPause = false,
  className = "",
}: PixelatedCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const palette = normalizeColorPalette(colors);
    const normalizedOpacities =
      opacities.length >= 10
        ? opacities.slice(0, 10)
        : [...opacities, ...DEFAULT_OPACITIES.slice(opacities.length)];

    let rafId = 0;
    let isVisible = true;
    const startTime = performance.now();
    let frozenTime = 4.2;
    let width = 0;
    let height = 0;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
      premultipliedAlpha: true,
    });

    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uTotalLoc: WebGLUniformLocation | null = null;
    let uDotLoc: WebGLUniformLocation | null = null;

    if (gl) {
      const vertexSrc = `#version 300 es
        precision highp float;
        in vec2 a_position;
        uniform vec2 u_resolution;
        out vec2 fragCoord;
        void main() {
          gl_Position = vec4(a_position, 0.0, 1.0);
          fragCoord = (a_position + vec2(1.0)) * 0.5 * u_resolution;
          fragCoord.y = u_resolution.y - fragCoord.y;
        }
      `;

      const fragmentSrc = `#version 300 es
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        in vec2 fragCoord;
        uniform float u_time;
        uniform float u_opacities[10];
        uniform vec3 u_colors[6];
        uniform float u_total_size;
        uniform float u_dot_size;
        uniform vec2 u_resolution;
        uniform float u_speed;
        uniform float u_max_alpha;
        uniform float u_is_rain;
        out vec4 fragColor;

        // Safe overflow-free hash (works identically across desktop & mobile GPUs)
        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
          vec2 st = fragCoord.xy;
          st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));
          st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));

          float opacity = step(0.0, st.x) * step(0.0, st.y);
          vec2 st2 = vec2(floor(st.x / u_total_size), floor(st.y / u_total_size));

          float frequency = 4.0;
          float show_offset = hash12(st2);
          float rand = hash12(st2 + floor((u_time / frequency) + show_offset * 3.0));
          int opIdx = clamp(int(rand * 10.0), 0, 9);
          float baseOp = u_opacities[opIdx];

          opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
          opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

          int colorIdx = clamp(int(show_offset * 6.0), 0, 5);
          vec3 color = u_colors[colorIdx];

          if (u_is_rain > 0.5) {
            float colHash = hash12(vec2(st2.x, 7.13));
            float colHash2 = hash12(vec2(st2.x, 19.41));
            float colHash3 = hash12(vec2(st2.x, 41.73));
            float rowsCount = ceil(u_resolution.y / u_total_size);
            float streakLen = 10.0 + colHash2 * 16.0;
            float cycleRows = max(rowsCount + streakLen + 8.0, 56.0);

            float speed1 = 9.0 + colHash * 14.0;
            float head1 = mod((u_time * u_speed * speed1) + (colHash * 180.0), cycleRows);
            float dist1 = mod(head1 - st2.y + cycleRows, cycleRows);
            float trail1 = dist1 < streakLen ? pow(1.0 - (dist1 / streakLen), 1.45) : 0.0;
            float headFlash1 = dist1 < 1.35 ? 1.0 : 0.0;

            float speed2 = 7.5 + colHash2 * 11.0;
            float streak2 = streakLen * 0.85;
            float head2 = mod((u_time * u_speed * speed2) + (colHash2 * 240.0) + (cycleRows * 0.36), cycleRows);
            float dist2 = mod(head2 - st2.y + cycleRows, cycleRows);
            float trail2 = dist2 < streak2 ? pow(1.0 - (dist2 / streak2), 1.55) * 0.9 : 0.0;
            float headFlash2 = dist2 < 1.2 ? 0.92 : 0.0;

            float speed3 = 11.0 + colHash3 * 12.0;
            float streak3 = streakLen * 0.72;
            float head3 = mod((u_time * u_speed * speed3) + (colHash3 * 310.0) + (cycleRows * 0.71), cycleRows);
            float dist3 = mod(head3 - st2.y + cycleRows, cycleRows);
            float trail3 = dist3 < streak3 ? pow(1.0 - (dist3 / streak3), 1.65) * 0.8 : 0.0;
            float headFlash3 = dist3 < 1.1 ? 0.85 : 0.0;

            float combinedTrail = clamp(max(trail1, max(trail2, trail3)), 0.0, 1.0);
            float combinedHead = clamp(max(headFlash1, max(headFlash2, headFlash3)), 0.0, 1.0);
            float dropAlpha = combinedTrail * (0.6 + 0.4 * baseOp) + combinedHead * 0.5;

            opacity *= clamp(0.015 + dropAlpha, 0.0, 1.0) * u_max_alpha;
            color = mix(u_colors[0], u_colors[4], combinedTrail);
            if (combinedHead > 0.5) {
              color = u_colors[5];
            }
          } else {
            opacity *= baseOp * u_max_alpha;
            float intro_offset = distance(u_resolution / 2.0 / u_total_size, st2) * 0.01 + (show_offset * 0.15);
            opacity *= step(intro_offset, u_time * u_speed);
            opacity *= clamp((1.0 - step(intro_offset + 0.1, u_time * u_speed)) * 1.25, 1.0, 1.25);
          }

          fragColor = vec4(color, opacity);
          fragColor.rgb *= fragColor.a;
        }
      `;

      const compileShader = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compileShader(gl.VERTEX_SHADER, vertexSrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fragmentSrc);

      if (vs && fs) {
        program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.useProgram(program);
            buffer = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
              gl.STATIC_DRAW
            );
            const posLoc = gl.getAttribLocation(program, "a_position");
            gl.enableVertexAttribArray(posLoc);
            gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

            uTimeLoc = gl.getUniformLocation(program, "u_time");
            uResLoc = gl.getUniformLocation(program, "u_resolution");
            const uColorsLoc = gl.getUniformLocation(program, "u_colors");
            const uOpLoc = gl.getUniformLocation(program, "u_opacities");
            uTotalLoc = gl.getUniformLocation(program, "u_total_size");
            uDotLoc = gl.getUniformLocation(program, "u_dot_size");
            const uSpeedLoc = gl.getUniformLocation(program, "u_speed");
            const uMaxAlphaLoc = gl.getUniformLocation(program, "u_max_alpha");
            const uIsRainLoc = gl.getUniformLocation(program, "u_is_rain");

            const flatColors = new Float32Array(
              palette.flatMap(([r, g, b]) => [r / 255, g / 255, b / 255])
            );
            gl.uniform3fv(uColorsLoc, flatColors);
            gl.uniform1fv(uOpLoc, new Float32Array(normalizedOpacities));
            let subDivisor = 1;
            for (const d of [6, 5, 4, 3, 2]) {
              if (totalSize % d === 0 && dotSize % d === 0) {
                subDivisor = d;
                break;
              }
            }
            const initScale =
              subDivisor > 1
                ? 1 / subDivisor
                : Math.min(window.devicePixelRatio || 1, 1.5);
            gl.uniform1f(uTotalLoc, totalSize * initScale);
            gl.uniform1f(uDotLoc, dotSize * initScale);
            gl.uniform1f(uSpeedLoc, animationSpeed);
            gl.uniform1f(uMaxAlphaLoc, maxAlpha);
            gl.uniform1f(uIsRainLoc, variant === "rain" ? 1.0 : 0.0);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          } else {
            gl.deleteProgram(program);
            program = null;
          }
        }
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    }

    const ctx2d = !program ? canvas.getContext("2d") : null;

    const syncSize = () => {
      const rect = parent.getBoundingClientRect();
      let subDivisor = 1;
      if (gl && program) {
        for (const d of [6, 5, 4, 3, 2]) {
          if (totalSize % d === 0 && dotSize % d === 0) {
            subDivisor = d;
            break;
          }
        }
      }
      const scale =
        subDivisor > 1
          ? 1 / subDivisor
          : skipIntersectionPause
            ? 1
            : Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = Math.max(1, Math.ceil(rect.width * scale));
      const nextH = Math.max(1, Math.ceil(rect.height * scale));
      canvas.style.imageRendering = subDivisor > 1 ? "pixelated" : "";
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      width = nextW;
      height = nextH;
      if (gl && program) {
        gl.useProgram(program);
        gl.viewport(0, 0, width, height);
        gl.uniform2f(uResLoc, width, height);
        gl.uniform1f(uTotalLoc, totalSize * scale);
        gl.uniform1f(uDotLoc, dotSize * scale);
      }
    };

    const drawFrame = (timeSec: number) => {
      if (width === 0 || height === 0) return;
      if (gl && program) {
        gl.useProgram(program);
        gl.uniform1f(uTimeLoc, timeSec);
        gl.uniform2f(uResLoc, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        return;
      }

      if (!ctx2d) return;
      ctx2d.clearRect(0, 0, width, height);
      const dpr = skipIntersectionPause
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2);
      const step = Math.max(4, totalSize * dpr);
      const size = Math.max(2, dotSize * dpr);
      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const cx = cols / 2;
      const cy = rows / 2;
      const freq = 4.0;

      for (let x = 0; x < cols; x++) {
        const colHash = hash12(x, 7.13);
        const colHash2 = hash12(x, 19.41);
        const colHash3 = hash12(x, 41.73);
        const streakLen = 10.0 + colHash2 * 16.0;
        const cycleRows = Math.max(rows + streakLen + 8, 56);
        const head1 = (timeSec * animationSpeed * (9 + colHash * 14) + colHash * 180) % cycleRows;
        const head2 =
          (timeSec * animationSpeed * (7.5 + colHash2 * 11) + colHash2 * 240 + cycleRows * 0.36) %
          cycleRows;
        const head3 =
          (timeSec * animationSpeed * (11 + colHash3 * 12) + colHash3 * 310 + cycleRows * 0.71) %
          cycleRows;

        for (let y = 0; y < rows; y++) {
          const showOffset = hash12(x, y);
          const tick = Math.floor(timeSec / freq + showOffset * 3.0);
          const rand = hash12(x + tick, y + tick);
          const opIdx = Math.min(9, Math.max(0, Math.floor(rand * 10)));
          const baseOp = normalizedOpacities[opIdx];
          let alpha = baseOp * maxAlpha;
          let colorIdx = Math.min(5, Math.max(0, Math.floor(showOffset * 6)));

          if (variant === "rain") {
            const d1 = (head1 - y + cycleRows) % cycleRows;
            const d2 = (head2 - y + cycleRows) % cycleRows;
            const d3 = (head3 - y + cycleRows) % cycleRows;
            const t1 = d1 < streakLen ? Math.pow(1 - d1 / streakLen, 1.45) : 0;
            const t2 =
              d2 < streakLen * 0.85 ? Math.pow(1 - d2 / (streakLen * 0.85), 1.55) * 0.9 : 0;
            const t3 =
              d3 < streakLen * 0.72 ? Math.pow(1 - d3 / (streakLen * 0.72), 1.65) * 0.8 : 0;
            const combinedTrail = Math.min(1, Math.max(t1, t2, t3));
            const combinedHead = Math.max(d1 < 1.35 ? 1 : 0, d2 < 1.2 ? 0.92 : 0, d3 < 1.1 ? 0.85 : 0);
            alpha =
              Math.min(1, 0.015 + combinedTrail * (0.6 + 0.4 * baseOp) + combinedHead * 0.5) *
              maxAlpha;
            colorIdx = combinedHead > 0.5 ? 5 : combinedTrail > 0.55 ? 4 : 1;
          } else {
            const dist = Math.hypot(cx - x, cy - y);
            const introOffset = dist * 0.01 + showOffset * 0.15;
            if (timeSec * animationSpeed < introOffset) continue;
          }

          if (alpha <= 0.01) continue;
          const [r, g, b] = palette[colorIdx];
          ctx2d.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx2d.fillRect(x * step, y * step, size, size);
        }
      }
    };

    syncSize();

    if (!active) {
      if (gl && program) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      } else if (ctx2d) {
        ctx2d.clearRect(0, 0, width, height);
      }
      return;
    }

    const startLoop = () => {
      window.cancelAnimationFrame(rafId);
      let lastDraw = 0;
      const renderLoop = (now: number) => {
        if (!skipIntersectionPause && !isVisible) return;
        if (now - lastDraw >= 58) {
          const elapsed = (now - startTime) / 1000;
          frozenTime = elapsed;
          drawFrame(elapsed);
          lastDraw = now;
        }
        rafId = window.requestAnimationFrame(renderLoop);
      };
      rafId = window.requestAnimationFrame(renderLoop);
    };

    if (reducedMotion || paused) {
      drawFrame(frozenTime);
    } else {
      drawFrame(0.9);
      startLoop();
    }

    const resizeObserver = new ResizeObserver(() => {
      syncSize();
      if (reducedMotion || paused) {
        drawFrame(frozenTime);
      }
    });
    resizeObserver.observe(parent);

    const intersectionObserver = skipIntersectionPause
      ? null
      : new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (!entry) return;
            isVisible = entry.isIntersecting;
            if (isVisible && !reducedMotion && !paused && active) {
              startLoop();
            } else {
              window.cancelAnimationFrame(rafId);
            }
          },
          { threshold: 0.01 }
        );
    if (intersectionObserver) {
      intersectionObserver.observe(canvas);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      if (gl) {
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [
    colors,
    opacities,
    totalSize,
    dotSize,
    animationSpeed,
    maxAlpha,
    variant,
    paused,
    active,
    skipIntersectionPause,
    reducedMotion,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        pointerEvents: "none",
      }}
    />
  );
}
