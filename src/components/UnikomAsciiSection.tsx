"use client";

import Image from "next/image";
import { CrosshairIcon } from "./Icons";
import styles from "./KknPortal.module.css";
import { UnikomAsciiCanvas } from "./UnikomAsciiCanvas";

export function UnikomAsciiSection({
  motionPaused,
}: {
  motionPaused: boolean;
}) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  return (
    <section
      id="unikom"
      aria-labelledby="unikom-heading"
      className={styles.evasionSection}
    >
      <div className={styles.evasionContainer}>
        <div className={styles.centeredSectionIntro}>
          <div className={styles.unikomHeadingLockup}>
            <Image
              src={`${basePath}/unikom-logo-2025.png`}
              alt="Logo resmi Universitas Komputer Indonesia (UNIKOM)"
              width={48}
              height={48}
              loading="eager"
              className={styles.unikomLockupImg}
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
