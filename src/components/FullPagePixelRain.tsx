"use client";

import { useSyncExternalStore } from "react";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeStore,
} from "@/lib/local-store";
import styles from "./KknPortal.module.css";
import { PixelatedCanvas, type RgbColor } from "./PixelatedCanvas";

const LIGHT_RAIN_COLORS: RgbColor[] = [
  [22, 163, 74],
  [16, 185, 129],
  [34, 197, 94],
];

const DARK_RAIN_COLORS: RgbColor[] = [
  [0, 155, 0],
  [0, 210, 0],
  [100, 255, 100],
];

export function FullPagePixelRain({ paused }: { paused: boolean }) {
  const theme = useSyncExternalStore(
    subscribeStore,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const isDark = theme === "dark";

  return (
    <div className={styles.fullPageRainLayer} aria-hidden="true">
      <PixelatedCanvas
        variant="rain"
        animationSpeed={1.25}
        totalSize={9}
        dotSize={4}
        maxAlpha={isDark ? 0.28 : 0.24}
        paused={paused}
        colors={isDark ? DARK_RAIN_COLORS : LIGHT_RAIN_COLORS}
        opacities={[0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.92, 1, 1]}
      />
    </div>
  );
}
