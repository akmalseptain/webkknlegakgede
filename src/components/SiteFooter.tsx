import { DRIVE_FOLDERS } from "@/data/kkn-data";
import { ExternalArrowIcon, FolderIcon } from "./Icons";
import styles from "./KknPortal.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.container} ${styles.footerInner}`}>
        <div>
          <p className={styles.footerBrand}>Kelompok 3 KKN Lebakgede</p>
          <p className={styles.footerDesc}>
            Portal koordinasi kegiatan mahasiswa KKN untuk wilayah RW 08, RW 09,
            RW 10, dan RW 11 Kelurahan Lebakgede.
          </p>
          <a
            href={DRIVE_FOLDERS.root.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.footerDriveLink}
          >
            <FolderIcon />
            <span>Folder Google Drive KEBUTUHAN KKN KEL 3</span>
            <ExternalArrowIcon />
          </a>
        </div>

        <nav className={styles.footerNav} aria-label="Navigasi kaki halaman">
          <a href="#wilayah" className={styles.footerLink}>
            Wilayah RW
          </a>
          <a href="#tim" className={styles.footerLink}>
            Struktur Tim
          </a>
          <a href="#jadwal" className={styles.footerLink}>
            Jadwal Kelas
          </a>
          <a href="#dokumentasi" className={styles.footerLink}>
            Dokumentasi
          </a>
        </nav>
      </div>
    </footer>
  );
}
