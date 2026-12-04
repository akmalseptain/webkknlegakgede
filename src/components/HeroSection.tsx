import { DRIVE_FOLDERS } from "@/data/kkn-data";
import { PauseIcon, PlayIcon } from "./Icons";
import styles from "./KknPortal.module.css";
import { PixelatedCanvas } from "./PixelatedCanvas";
import { UnikomAsciiEmblem } from "./UnikomAsciiCanvas";

interface HeroSectionProps {
  motionPaused: boolean;
  onToggleMotion: () => void;
}

export function HeroSection({
  motionPaused,
  onToggleMotion,
}: HeroSectionProps) {
  return (
    <section className={styles.heroOuter} aria-labelledby="hero-heading">
      <div className={styles.heroCanvasStage}>
        <PixelatedCanvas
          variant="rain"
          animationSpeed={1.9}
          totalSize={9}
          dotSize={5}
          maxAlpha={1}
          paused={motionPaused}
          colors={[
            [0, 175, 0],
            [0, 225, 0],
            [140, 255, 140],
          ]}
          opacities={[0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.96, 1, 1]}
        />

        {/* Targeted glow accent #1 (R-13) + readability gradient matching HeroWithCanvasReveal */}
        <div className={styles.heroGlowOverlay} aria-hidden="true" />
        <div className={styles.heroContrastScrim} aria-hidden="true" />

        <div className={styles.heroSpacer} aria-hidden="true" />

        <div className={styles.heroCenterBlock}>
          <div className={styles.heroUnikomRow}>
            <UnikomAsciiEmblem
              size={64}
              paused={motionPaused}
              decorative={false}
              ariaLabel="Logo ASCII animasi Universitas Komputer Indonesia (UNIKOM)"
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
