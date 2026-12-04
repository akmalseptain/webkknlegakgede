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
  [16, 122, 54],
  [21, 148, 66],
  [34, 197, 94],
];

const DARK_RAIN_COLORS: RgbColor[] = [
  [0, 175, 0],
  [0, 225, 0],
  [148, 255, 148],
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
        animationSpeed={1.75}
        totalSize={12}
        dotSize={6}
        maxAlpha={isDark ? 0.56 : 0.42}
        paused={paused}
        skipIntersectionPause
        colors={isDark ? DARK_RAIN_COLORS : LIGHT_RAIN_COLORS}
        opacities={[0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.94, 1, 1]}
      />
    </div>
  );
}
