"use client";

import { CrosshairIcon } from "./Icons";
import styles from "./KknPortal.module.css";
import { UnikomAsciiCanvas, UnikomAsciiEmblem } from "./UnikomAsciiCanvas";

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
          <div className={styles.unikomHeadingLockup}>
            <UnikomAsciiEmblem
              size={52}
              paused={motionPaused}
              decorative={false}
              ariaLabel="Logo ASCII animasi Universitas Komputer Indonesia (UNIKOM)"
            />
            <span className={styles.unikomLockupLabel}>
              Universitas Komputer Indonesia
            </span>
          </div>
          <h2 id="unikom-heading" className={styles.centeredSectionTitle}>
            Identitas Resmi UNIKOM.
            <br />
            Dari Kampus ke Warga Lebakgede.
          </h2>
          <p className={styles.centeredSectionLabel}>
            Visualisasi 3D ASCII emblem resmi UNIKOM 2025 beserta tanda wilayah
            KKN 03 RW 08 hingga RW 11
          </p>
        </div>

        <div className={styles.unikomStageFrame}>
          <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerTL}`} />
          <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerTR}`} />
          <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerBL}`} />
          <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerBR}`} />

          <UnikomAsciiCanvas globalPaused={motionPaused} />
        </div>
      </div>
    </section>
  );
}
