import {
  DRIVE_FOLDERS,
  RW_ZONES,
  type RwCode,
  TEAM_MEMBERS,
} from "@/data/kkn-data";
import { ExternalArrowIcon, FolderIcon } from "./Icons";
import styles from "./KknPortal.module.css";

interface HeroSectionProps {
  selectedRw: RwCode;
  onSelectRw: (rw: RwCode) => void;
  onInspectPj: (memberId: string) => void;
}

export function HeroSection({
  selectedRw,
  onSelectRw,
  onInspectPj,
}: HeroSectionProps) {
  const activeZone =
    RW_ZONES.find((zone) => zone.code === selectedRw) ?? RW_ZONES[0];

  return (
    <section className={styles.heroSection} aria-labelledby="hero-heading">
      <div className={`${styles.container} ${styles.heroGrid}`}>
        <div>
          <p className={styles.heroKicker}>
            Kelompok 3 KKN · Kelurahan Lebakgede
          </p>
          <h1 id="hero-heading" className={styles.heroTitle}>
            Satu pusat koordinasi untuk empat wilayah RW di Lebakgede.
          </h1>
          <p className={styles.heroLead}>
            Portal kerja Kelompok 3 untuk menyelaraskan penanggung jawab RW 08
            hingga RW 11, pengurus inti, jadwal kelas, serta arsip dokumentasi
            yang terhubung ke Google Drive kebutuhan tim.
          </p>

          <div className={styles.heroActions}>
            <a href="#tim" className={styles.primaryBtn}>
              Lihat Struktur Tim
            </a>
            <a
              href={DRIVE_FOLDERS.root.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.secondaryBtn}
            >
              <FolderIcon />
              <span>Buka Drive Kebutuhan</span>
              <ExternalArrowIcon />
            </a>
          </div>

          <dl className={styles.heroFacts}>
            <div className={styles.heroFactItem}>
              <dt className={styles.heroFactLabel}>Anggota aktif</dt>
              <dd className={styles.heroFactValue}>{TEAM_MEMBERS.length}</dd>
            </div>
            <div className={styles.heroFactItem}>
              <dt className={styles.heroFactLabel}>Wilayah RW</dt>
              <dd className={styles.heroFactValue}>{RW_ZONES.length}</dd>
            </div>
            <div className={styles.heroFactItem}>
              <dt className={styles.heroFactLabel}>Folder Drive</dt>
              <dd className={styles.heroFactValue}>2</dd>
            </div>
          </dl>
        </div>

        <aside
          className={styles.heroSwitcher}
          aria-label="Pemilih cepat penanggung jawab RW"
        >
          <div className={styles.switcherHeader}>
            <h2 className={styles.switcherTitle}>Penanggung Jawab RW</h2>
            <span className={styles.switcherHint}>Pilih wilayah</span>
          </div>

          <div className={styles.rwButtonGrid}>
            {RW_ZONES.map((zone) => {
              const isSelected = zone.code === selectedRw;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => onSelectRw(zone.code)}
                  aria-pressed={isSelected}
                  className={`${styles.rwSwitchBtn} ${
                    isSelected ? styles.rwSwitchBtnActive : ""
                  }`}
                >
                  <span className={styles.rwSwitchCode}>{zone.code}</span>
                  <span className={styles.rwSwitchPj}>{zone.pjName}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.switcherPreview}>
            <div className={styles.previewTop}>
              <span className={styles.previewCode}>{activeZone.code}</span>
              <span className={styles.roleTag}>
                PJ: {activeZone.pjName}
                {activeZone.pjExtraRole ? ` (${activeZone.pjExtraRole})` : ""}
              </span>
            </div>
            <p className={styles.previewDesc}>{activeZone.focusNote}</p>
            <div className={styles.previewActions}>
              <button
                type="button"
                className={styles.textActionBtn}
                onClick={() => onInspectPj(activeZone.pjMemberId)}
              >
                Detail peran {activeZone.pjName}
              </button>
              <a href="#wilayah" className={styles.textActionBtn}>
                Lihat koordinasi {activeZone.shortLabel}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
