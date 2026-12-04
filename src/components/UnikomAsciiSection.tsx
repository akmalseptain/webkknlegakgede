"use client";

import styles from "./KknPortal.module.css";
import { UnikomAsciiCanvas } from "./UnikomAsciiCanvas";

export function UnikomAsciiSection({
  motionPaused,
}: {
  motionPaused: boolean;
}) {
  return (
    <section
      id="unikom"
      aria-labelledby="unikom-heading"
      className={styles.evasionSection}
    >
      <div className={styles.evasionContainer}>
        <div className={styles.centeredSectionIntro}>
          <h2 id="unikom-heading" className={styles.centeredSectionTitle}>
            Identitas Kampus UNIKOM.
            <br />
            Dari Kampus ke Warga Lebakgede.
          </h2>
          <p className={styles.centeredSectionLabel}>
            Visualisasi animasi 3D ASCII emblem resmi UNIKOM 2025 beserta tanda
            wilayah KKN Kelompok 3 RW 08 hingga RW 11
          </p>
        </div>

        <div className={styles.unikomStageFrame}>
          <UnikomAsciiCanvas globalPaused={motionPaused} />
        </div>
      </div>
    </section>
  );
}
