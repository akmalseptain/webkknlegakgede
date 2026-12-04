"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CrosshairIcon } from "./Icons";
import styles from "./KknPortal.module.css";
import { PixelatedCanvas } from "./PixelatedCanvas";

const MANIFESTO_TEXT =
  "Kelompok 3 KKN Kelurahan Lebakgede menyatukan pelaksanaan kelas belajar warga, pendampingan lapangan di RW 08 sampai RW 11, administrasi sekretaris dan bendahara, serta arsip dokumentasi terbuka di Google Drive.";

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

function ScrollRevealText() {
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const [progress, setProgress] = useState(0);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    if (reducedMotion) return;

    const handleScroll = () => {
      if (!paragraphRef.current) return;
      const rect = paragraphRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const startOffset = windowHeight * 0.9;
      const endOffset = windowHeight * 0.15;
      const totalDistance = Math.max(1, startOffset - endOffset);
      const currentPosition = startOffset - rect.top;
      const next = Math.max(0, Math.min(1, currentPosition / totalDistance));
      setProgress(next);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [reducedMotion]);

  const effectiveProgress = reducedMotion ? 1 : progress;
  const words = MANIFESTO_TEXT.split(" ");

  return (
    <p ref={paragraphRef} className={styles.revealStatement}>
      {words.map((word, index) => {
        const threshold = index / words.length;
        const isRevealed = effectiveProgress > threshold;
        return (
          <span
            key={`${word}-${index}`}
            className={
              isRevealed ? styles.revealWordActive : styles.revealWordMuted
            }
          >
            {word}
            {index < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </p>
  );
}

interface RevealCardProps {
  title: string;
  pillText: string;
  description: string;
  href: string;
  actionLabel: string;
  motionPaused: boolean;
  pixelColors: [number, number, number][];
}

function CanvasRevealCard({
  title,
  pillText,
  description,
  href,
  actionLabel,
  motionPaused,
  pixelColors,
}: RevealCardProps) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const active = hovered || pinned;

  function handleTogglePin() {
    if (pinned) {
      setPinned(false);
      setHovered(false);
    } else {
      setPinned(true);
    }
  }

  return (
    <article
      className={`${styles.revealCard} ${active ? styles.revealCardActive : ""}`}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setHovered(false);
      }}
    >
      <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerTL}`} />
      <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerTR}`} />
      <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerBL}`} />
      <CrosshairIcon className={`${styles.cornerCross} ${styles.cornerBR}`} />

      <div
        className={`${styles.revealPixelLayer} ${
          active ? styles.revealPixelLayerActive : ""
        }`}
        aria-hidden="true"
      >
        <PixelatedCanvas
          variant="rain"
          active={active}
          paused={motionPaused}
          animationSpeed={1.75}
          totalSize={7}
          dotSize={3}
          maxAlpha={1}
          colors={pixelColors}
          opacities={[0.28, 0.38, 0.48, 0.58, 0.68, 0.78, 0.86, 0.92, 1, 1]}
        />
        <div className={styles.revealRadialMask} />
      </div>

      <div className={styles.revealCardInner}>
        <div className={styles.revealCardHeader}>
          <span className={styles.glassPillTag}>{pillText}</span>
        </div>

        <div className={styles.revealCardBody}>
          <h3 className={styles.revealCardTitle}>{title}</h3>
          <p className={styles.revealCardDesc}>{description}</p>
        </div>

        <div className={styles.revealCardActions}>
          <a href={href} className={styles.revealCardLink}>
            {actionLabel}
          </a>
          <button
            type="button"
            className={styles.revealToggleBtn}
            aria-pressed={pinned}
            onClick={handleTogglePin}
          >
            {pinned ? "Matikan piksel" : "Sorot piksel"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProgramManifestoSection({
  motionPaused,
}: {
  motionPaused: boolean;
}) {
  return (
    <section
      id="program"
      className={styles.philosophySection}
      aria-labelledby="program-heading"
    >
      <div className={styles.philosophyTitleWrap}>
        <h2 id="program-heading" className={styles.philosophyBigTitle}>
          Empat Wilayah. Satu Tim.
        </h2>
      </div>

      <div className={styles.philosophyGrid}>
        <CanvasRevealCard
          title="Pembelajaran & Jadwal Kelas"
          pillText="JADWAL KELAS · Sekretaris"
          description="Dikelola Peka dan Khansa bersama penanggung jawab RW 08 hingga RW 11 agar jadwal kelas warga dan daftar hadir berjalan selaras."
          href="#jadwal"
          actionLabel="Buka Jadwal Kelas"
          motionPaused={motionPaused}
          pixelColors={[
            [0, 100, 0],
            [0, 180, 0],
            [80, 235, 80],
          ]}
        />

        <CanvasRevealCard
          title="Dokumentasi & Humas Wilayah"
          pillText="DOKUMENTASI · PDD & Humas"
          description="Dikelola Reza (PDD) bersama Ibrahim dan Ikram (Humas) untuk komunikasi tokoh warga dan pengarsipan dokumentasi di Drive."
          href="#dokumentasi"
          actionLabel="Buka Arsip Dokumentasi"
          motionPaused={motionPaused}
          pixelColors={[
            [0, 100, 0],
            [0, 150, 0],
            [100, 255, 100],
          ]}
        />
      </div>

      <div className={styles.philosophyDescWrap}>
        <p className={styles.microLabel}>Kelompok 3 KKN Lebakgede</p>
        <p className={styles.philosophyDescText}>
          Koordinasi pendidikan masyarakat dan administrasi berjalan serentak
          di RW 08, RW 09, RW 10, dan RW 11 Kelurahan Lebakgede.
        </p>
      </div>

      <div className={styles.scrollStatementWrap}>
        <ScrollRevealText />
      </div>
    </section>
  );
}
