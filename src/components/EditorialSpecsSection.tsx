import { type DriveManifest, RW_ZONES, TEAM_MEMBERS } from "@/data/kkn-data";
import styles from "./KknPortal.module.css";

export function EditorialSpecsSection({
  manifest,
}: {
  manifest: DriveManifest;
}) {
  const totalDriveItems =
    manifest.folders.jadwalKelas.items.length +
    manifest.folders.dokumentasi.items.length;

  const specs = [
    { label: "Wilayah", value: "RW 08 - 11" },
    { label: "Anggota", value: `${TEAM_MEMBERS.length}` },
    { label: "Penanggung Jawab", value: `${RW_ZONES.length} PJ RW` },
    { label: "Berkas Drive", value: `${totalDriveItems}` },
  ];

  return (
    <section className={styles.specsSection} aria-label="Ringkasan data kelompok">
      <div className={styles.specsGrid}>
        {specs.map((spec) => (
          <div key={spec.label} className={styles.specsCell}>
            <p className={styles.specsLabel}>{spec.label}</p>
            <p className={styles.specsValue}>{spec.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
