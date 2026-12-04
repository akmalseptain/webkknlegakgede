"use client";

import styles from "./KknPortal.module.css";

const MANIFESTO_TEXT =
  "Kelompok 3 KKN Kelurahan Lebakgede menyatukan edukasi pilah sampah warga, penjadwalan anggota di RW 08 sampai RW 11, administrasi presensi dan pendataan warga, serta arsip dokumentasi terbuka di Google Drive.";

interface StaticCardProps {
  title: string;
  pillText: string;
  description: string;
  href: string;
  actionLabel: string;
}

function ManifestoCard({
  title,
  pillText,
  description,
  href,
  actionLabel,
}: StaticCardProps) {
  return (
    <article className={styles.revealCard}>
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
        </div>
      </div>
    </article>
  );
}

export function ProgramManifestoSection() {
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
        <ManifestoCard
          title="Edukasi Sampah & Jadwal Kuliah"
          pillText="EDUKASI WARGA · RW 08 - 11"
          description="Video dampak sampah dunia dan panduan pilah sampah untuk warga serta pantauan jadwal kuliah tiap anggota agar pendampingan lapangan selalu selaras."
          href="#edukasi"
          actionLabel="Buka Edukasi Sampah"
        />

        <ManifestoCard
          title="Operasional, Timbangan & Laporan"
          pillText="OPERASIONAL · KEBUTUHAN KKN"
          description="Catatan timbangan sampah, data warga, backup presensi 11 anggota, bahan penyusunan laporan, serta arsip dokumentasi Drive."
          href="#operasional"
          actionLabel="Buka Panel Operasional"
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
        <p className={styles.revealStatement}>{MANIFESTO_TEXT}</p>
      </div>
    </section>
  );
}
