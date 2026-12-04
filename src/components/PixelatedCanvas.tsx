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
  className?: string;
}

const DEFAULT_COLORS: RgbColor[] = [
  [0, 160, 0],
  [0, 210, 0],
  [100, 255, 100],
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

function fract(x: number): number {
  return x - Math.floor(x);
}

function hashCell(x: number, y: number): number {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);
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
        precision mediump float;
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
        precision mediump float;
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

        float random(vec2 xy) {
          return fract(sin(dot(xy, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          vec2 st = fragCoord.xy;
          st.x -= abs(floor((mod(u_resolution.x, u_total_size) - u_dot_size) * 0.5));
          st.y -= abs(floor((mod(u_resolution.y, u_total_size) - u_dot_size) * 0.5));

          float opacity = step(0.0, st.x) * step(0.0, st.y);
          vec2 st2 = vec2(floor(st.x / u_total_size), floor(st.y / u_total_size));

          float frequency = 5.0;
          float show_offset = random(st2);
          float rand = random(st2 * floor((u_time / frequency) + show_offset + frequency) + 1.0);
          int opIdx = clamp(int(rand * 10.0), 0, 9);
          float baseOp = u_opacities[opIdx];

          opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.x / u_total_size));
          opacity *= 1.0 - step(u_dot_size / u_total_size, fract(st.y / u_total_size));

          int colorIdx = clamp(int(show_offset * 6.0), 0, 5);
          vec3 color = u_colors[colorIdx];

          if (u_is_rain > 0.5) {
            float colHash = random(vec2(st2.x, 7.13));
            float colHash2 = random(vec2(st2.x, 19.41));
            float fallSpeed = 7.5 + colHash * 12.5;
            float streakLen = 7.0 + colHash2 * 13.0;
            float rowsCount = ceil(u_resolution.y / u_total_size);
            float cycleRows = max(rowsCount + streakLen + 10.0, 52.0);
            float dropHead = mod((u_time * u_speed * fallSpeed) + (colHash * 160.0), cycleRows);
            float dist = mod(dropHead - st2.y + cycleRows, cycleRows);

            float trail = 0.0;
            if (dist < streakLen) {
              trail = pow(1.0 - (dist / streakLen), 1.65);
            }
            float headFlash = dist < 1.25 ? 1.0 : 0.0;

            // Second staggered raindrop wave in each column for denser natural rain
            float fallSpeed2 = 6.0 + colHash2 * 9.0;
            float dropHead2 = mod((u_time * u_speed * fallSpeed2) + (colHash2 * 220.0) + (cycleRows * 0.5), cycleRows);
            float dist2 = mod(dropHead2 - st2.y + cycleRows, cycleRows);
            float trail2 = 0.0;
            if (dist2 < (streakLen * 0.8)) {
              trail2 = pow(1.0 - (dist2 / (streakLen * 0.8)), 1.75) * 0.78;
            }
            float headFlash2 = dist2 < 1.15 ? 0.85 : 0.0;

            float combinedTrail = clamp(max(trail, trail2), 0.0, 1.0);
            float combinedHead = clamp(max(headFlash, headFlash2), 0.0, 1.0);
            float mist = baseOp * 0.14;
            float dropAlpha = combinedTrail * (0.45 + 0.55 * baseOp) + combinedHead * 0.35;

            opacity *= clamp(mist + dropAlpha, 0.0, 1.0) * u_max_alpha;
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
            const initDpr = Math.min(window.devicePixelRatio || 1, 2);
            gl.uniform1f(uTotalLoc, totalSize * initDpr);
            gl.uniform1f(uDotLoc, dotSize * initDpr);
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.floor(rect.width * dpr));
      const nextH = Math.max(1, Math.floor(rect.height * dpr));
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
        gl.uniform1f(uTotalLoc, totalSize * dpr);
        gl.uniform1f(uDotLoc, dotSize * dpr);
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const step = Math.max(4, totalSize * dpr);
      const size = Math.max(2, dotSize * dpr);
      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const cx = cols / 2;
      const cy = rows / 2;
      const freq = 5.0;

      for (let x = 0; x < cols; x++) {
        const colHash = hashCell(x, 7.13);
        const colHash2 = hashCell(x, 19.41);
        const fallSpeed = 7.5 + colHash * 12.5;
        const streakLen = 7.0 + colHash2 * 13.0;
        const cycleRows = Math.max(rows + streakLen + 10, 52);
        const dropHead =
          (timeSec * animationSpeed * fallSpeed + colHash * 160) % cycleRows;

        for (let y = 0; y < rows; y++) {
          const showOffset = hashCell(x, y);
          const tick = Math.floor(timeSec / freq + showOffset + freq);
          const rand = hashCell(x * tick + 1, y * tick + 1);
          const opIdx = Math.min(9, Math.max(0, Math.floor(rand * 10)));
          const baseOp = normalizedOpacities[opIdx];
          let alpha = baseOp * maxAlpha;
          let colorIdx = Math.min(5, Math.max(0, Math.floor(showOffset * 6)));

          if (variant === "rain") {
            const dist = (dropHead - y + cycleRows) % cycleRows;
            const trail =
              dist < streakLen ? Math.pow(1 - dist / streakLen, 1.65) : 0;
            const headFlash = dist < 1.25 ? 1 : 0;
            alpha =
              Math.min(
                1,
                baseOp * 0.14 + trail * (0.45 + 0.55 * baseOp) + headFlash * 0.35
              ) * maxAlpha;
            colorIdx = headFlash > 0.5 ? 5 : trail > 0.55 ? 4 : 1;
          } else {
            const dist = Math.hypot(cx - x, cy - y);
            const introOffset = dist * 0.01 + showOffset * 0.15;
            if (timeSec * animationSpeed < introOffset) continue;
          }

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

    if (reducedMotion || paused) {
      drawFrame(frozenTime);
    } else {
      let lastDraw = 0;
      const renderLoop = (now: number) => {
        if (!isVisible) return;
        if (now - lastDraw >= 33) {
          const elapsed = (now - startTime) / 1000;
          frozenTime = elapsed;
          drawFrame(elapsed);
          lastDraw = now;
        }
        rafId = window.requestAnimationFrame(renderLoop);
      };
      drawFrame(0.6);
      rafId = window.requestAnimationFrame(renderLoop);
    }

    const resizeObserver = new ResizeObserver(() => {
      syncSize();
      if (reducedMotion || paused) {
        drawFrame(frozenTime);
      }
    });
    resizeObserver.observe(parent);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisible = entry.isIntersecting;
        if (isVisible && !reducedMotion && !paused && active) {
          window.cancelAnimationFrame(rafId);
          let lastDraw = 0;
          const renderLoop = (now: number) => {
            if (!isVisible) return;
            if (now - lastDraw >= 33) {
              const elapsed = (now - startTime) / 1000;
              frozenTime = elapsed;
              drawFrame(elapsed);
              lastDraw = now;
            }
            rafId = window.requestAnimationFrame(renderLoop);
          };
          rafId = window.requestAnimationFrame(renderLoop);
        } else {
          window.cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(canvas);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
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
