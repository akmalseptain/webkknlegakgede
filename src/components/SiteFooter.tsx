import Image from "next/image";
import { DRIVE_FOLDERS } from "@/data/kkn-data";
import styles from "./KknPortal.module.css";

export function SiteFooter() {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrandCol}>
            <a href="#main-content" className={styles.footerLogo}>
              <Image
                src={`${basePath}/unikom-logo-2025.png`}
                alt=""
                width={34}
                height={34}
                className={styles.brandLogoImg}
              />
              <span>UNIKOM · KKN 03</span>
            </a>
            <p className={styles.footerDesc}>
              Portal edukasi dan koordinasi lapangan Mahasiswa Universitas
              Komputer Indonesia (UNIKOM) Kelompok 3 KKN Kelurahan Lebakgede
              untuk wilayah RW 08, RW 09, RW 10, dan RW 11.
            </p>
          </div>

          <div>
            <h3 className={styles.footerColHeading}>Navigasi</h3>
            <ul className={styles.footerLinkList}>
              <li>
                <a href="#unikom" className={styles.footerLink}>
                  Identitas UNIKOM
                </a>
              </li>
              <li>
                <a href="#program" className={styles.footerLink}>
                  Program Edukasi
                </a>
              </li>
              <li>
                <a href="#wilayah" className={styles.footerLink}>
                  Wilayah RW 08 - 11
                </a>
              </li>
              <li>
                <a href="#tim" className={styles.footerLink}>
                  Struktur Tim
                </a>
              </li>
              <li>
                <a href="#jadwal" className={styles.footerLink}>
                  Jadwal Kelas
                </a>
              </li>
              <li>
                <a href="#dokumentasi" className={styles.footerLink}>
                  Dokumentasi
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className={styles.footerColHeading}>Google Drive</h3>
            <ul className={styles.footerLinkList}>
              <li>
                <a
                  href={DRIVE_FOLDERS.root.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerLink}
                >
                  KEBUTUHAN KKN KEL 3
                </a>
              </li>
              <li>
                <a
                  href={DRIVE_FOLDERS.jadwalKelas.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerLink}
                >
                  JADWAL KELAS
                </a>
              </li>
              <li>
                <a
                  href={DRIVE_FOLDERS.dokumentasi.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.footerLink}
                >
                  DOKUMENTASI
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <p className={styles.footerCopyright}>
          Kelompok 3 KKN Kelurahan Lebakgede · RW 08 sampai RW 11
        </p>
      </div>
    </footer>
  );
}
