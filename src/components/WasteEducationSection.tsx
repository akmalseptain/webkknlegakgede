"use client";

import { useState } from "react";
import { WASTE_CATEGORIES, type WasteCategoryId } from "@/data/kkn-data";
import { GlobalWasteVideo } from "./GlobalWasteVideo";
import styles from "./KknPortal.module.css";

interface WasteEducationSectionProps {
  onAnnounce: (message: string) => void;
}

export function WasteEducationSection({
  onAnnounce,
}: WasteEducationSectionProps) {
  const [selectedGuideId, setSelectedGuideId] =
    useState<WasteCategoryId>("organik");

  const activeCategory =
    WASTE_CATEGORIES.find((cat) => cat.id === selectedGuideId) ??
    WASTE_CATEGORIES[0];

  return (
    <section
      id="edukasi"
      className={styles.sectionAlt}
      aria-labelledby="edukasi-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>
              Modul 01 · Edukasi Sampah Warga
            </p>
            <h2 id="edukasi-heading" className={styles.sectionTitle}>
              Pembelajaran Interaktif Pilah Sampah
            </h2>
            <p className={styles.sectionSubtitle}>
              Panduan praktis 4 kategori sampah rumah tangga beserta video
              dampak sampah dunia untuk pendampingan warga RW 08 hingga RW 11
              Kelurahan Lebakgede.
            </p>
          </div>
        </div>

        <div className={styles.wasteEduGrid}>
          {/* Guide 4 Kategori */}
          <div className={styles.surfacePanel}>
            <h3 className={styles.panelHeading}>
              Panduan 4 Kategori Sampah Rumah Tangga
            </h3>
            <p className={styles.panelLead}>
              Pilih jenis sampah untuk melihat contoh benda serta cara
              penanganan yang aman di rumah.
            </p>

            <div
              role="tablist"
              aria-label="Pilih kategori panduan sampah"
              className={styles.categoryTabRow}
            >
              {WASTE_CATEGORIES.map((category) => {
                const isSelected = category.id === selectedGuideId;
                return (
                  <button
                    key={category.id}
                    type="button"
                    role="tab"
                    id={`guide-tab-${category.id}`}
                    aria-selected={isSelected}
                    aria-controls={`guide-panel-${category.id}`}
                    onClick={() => setSelectedGuideId(category.id)}
                    className={`${styles.filterChip} ${
                      isSelected ? styles.filterChipActive : ""
                    }`}
                  >
                    {category.shortLabel}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              id={`guide-panel-${activeCategory.id}`}
              aria-labelledby={`guide-tab-${activeCategory.id}`}
              className={styles.wasteGuideCard}
            >
              <h4 className={styles.wasteGuideTitle}>{activeCategory.label}</h4>

              <div className={styles.wasteGuideBlock}>
                <p className={styles.wasteFieldLabel}>Contoh di Rumah</p>
                <ul className={styles.wasteExamplesList}>
                  {activeCategory.examples.map((example) => (
                    <li key={example}>{example}</li>
                  ))}
                </ul>
              </div>

              <div className={styles.wasteGuideBlock}>
                <p className={styles.wasteFieldLabel}>Langkah Penanganan</p>
                <p className={styles.wasteBodyText}>
                  {activeCategory.homeHandling}
                </p>
              </div>

              <div className={styles.wasteImpactBanner}>
                <p className={styles.wasteFieldLabel}>Manfaat bagi Warga</p>
                <p className={styles.wasteBodyText}>
                  {activeCategory.impactNote}
                </p>
              </div>
            </div>
          </div>

          <div className={styles.surfacePanel}>
            <h3 className={styles.panelHeading}>
              Dokumenter: Ironi Sampah Global
            </h3>
            <p className={styles.panelLead}>
              Sisi gelap klaim daur ulang dunia dari kanal YouTube{" "}
              <strong style={{ fontWeight: 600 }}>Kendati Demikian</strong> dan{" "}
              <strong style={{ fontWeight: 600 }}>DW Indonesia</strong>. Pilih
              judul di bawah lalu tekan putar.
            </p>
            <GlobalWasteVideo onAnnounce={onAnnounce} />
          </div>
        </div>
      </div>
    </section>
  );
}
