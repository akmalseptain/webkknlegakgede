import Image from "next/image";
import { DRIVE_FOLDERS } from "@/data/kkn-data";
import { PauseIcon, PlayIcon } from "./Icons";
import styles from "./KknPortal.module.css";
import { PixelatedCanvas } from "./PixelatedCanvas";

interface HeroSectionProps {
  motionPaused: boolean;
  onToggleMotion: () => void;
}

export function HeroSection({
  motionPaused,
  onToggleMotion,
}: HeroSectionProps) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  return (
    <section className={styles.heroOuter} aria-labelledby="hero-heading">
      <div className={styles.heroCanvasStage}>
        <PixelatedCanvas
          variant="rain"
          animationSpeed={1.55}
          totalSize={8}
          dotSize={4}
          maxAlpha={1}
          paused={motionPaused}
          colors={[
            [0, 180, 0],
            [0, 220, 0],
            [100, 255, 100],
          ]}
          opacities={[0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.92, 1, 1]}
        />

        {/* Targeted glow accent #1 (R-13) + readability gradient matching HeroWithCanvasReveal */}
        <div className={styles.heroGlowOverlay} aria-hidden="true" />
        <div className={styles.heroContrastScrim} aria-hidden="true" />

        <div className={styles.heroSpacer} aria-hidden="true" />

        <div className={styles.heroCenterBlock}>
          <div className={styles.heroUnikomRow}>
            <Image
              src={`${basePath}/unikom-logo-2025.png`}
              alt="Logo Universitas Komputer Indonesia (UNIKOM)"
              width={52}
              height={52}
              preload
              loading="eager"
              fetchPriority="high"
              className={styles.heroUnikomImg}
            />
            <span className={styles.heroUnikomLabel}>
              Universitas Komputer Indonesia · KKN Kelompok 3
            </span>
          </div>

          <h1 id="hero-heading" className={styles.heroCenterTitle}>
            Ruang Belajar &amp; Koordinasi Lebakgede
          </h1>
          <p className={styles.heroCenterLead}>
            Portal edukasi Kelompok 3 KKN Kelurahan Lebakgede untuk jadwal kelas
            warga, koordinasi RW 08 hingga RW 11, struktur pengurus, serta arsip
            Google Drive.
          </p>

          <div className={styles.heroActionGroup}>
            <a href="#jadwal" className={styles.heroGreenBtn}>
              Lihat Jadwal Kelas
            </a>
            <a
              href={DRIVE_FOLDERS.root.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.heroOutlineBtn}
            >
              Drive Kebutuhan
            </a>
            <button
              type="button"
              onClick={onToggleMotion}
              aria-pressed={motionPaused}
              className={styles.heroMotionBtn}
            >
              {motionPaused ? <PlayIcon /> : <PauseIcon />}
              <span>{motionPaused ? "Putar piksel" : "Jeda piksel"}</span>
            </button>
          </div>
        </div>

        <div className={styles.heroWordmarkRow}>
          <p className={styles.heroDisplayWordmark} aria-hidden="true">
            LEBAKGEDE
          </p>
        </div>
      </div>

      {/* Evasion Tagline Section */}
      <div className={styles.taglineSection}>
        <p className={styles.taglineText}>
          Terjadwal, terkoordinasi,
          <br />
          dan terbuka bagi warga RW 08 sampai RW 11.
        </p>
      </div>
    </section>
  );
}
