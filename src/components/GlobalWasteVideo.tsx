"use client";

import { useState } from "react";
import { ExternalArrowIcon } from "./Icons";
import styles from "./KknPortal.module.css";

interface DocumentaryVideo {
  id: string;
  shortLabel: string;
  channel: string;
  episodeBadge: string;
  title: string;
  ironySummary: string;
}

const DOCUMENTARIES: DocumentaryVideo[] = [
  {
    id: "jF-bfst-x8E",
    shortLabel: "Sampah Dunia di RI",
    channel: "Kendati Demikian",
    episodeBadge: "IRONIS #01 · KENDATI DEMIKIAN",
    title:
      "Sisi Gelap Industri Plastik: Sampah Dunia yang Berakhir di Indonesia",
    ironySummary:
      "Negara maju sibuk memamerkan label daur ulang agar terlihat rapi dan hijau, lalu kontainer sampah plastiknya malah berlabuh dan menumpuk di Indonesia.",
  },
  {
    id: "VYUAY8l2rFk",
    shortLabel: "Ekspor Ilegal Global",
    channel: "DW Indonesia",
    episodeBadge: "IRONIS #02 · DW INDONESIA",
    title: "Jaringan Kriminalitas Global di Balik Ekspor Impor Sampah Plastik",
    ironySummary:
      "Plastik yang sudah dipilah warga tidak selalu didaur ulang. Sebagian justru berputar di jalur ekspor gelap antarnegara lalu dibakar terbuka.",
  },
  {
    id: "sMOT11ZHTq8",
    shortLabel: "Bom Mikroplastik",
    channel: "DW Indonesia",
    episodeBadge: "IRONIS #03 · DW INDONESIA",
    title: "Bom Waktu itu Bernama Mikroplastik",
    ironySummary:
      "Kita membuang plastik sekali pakai supaya rumah terasa bersih, lalu partikelnya terurai menjadi mikroplastik dan pulang kembali lewat air dan makanan kita sendiri.",
  },
];

export function GlobalWasteVideo({
  onAnnounce,
}: {
  onAnnounce: (message: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(DOCUMENTARIES[0].id);

  const activeDoc =
    DOCUMENTARIES.find((item) => item.id === selectedId) ?? DOCUMENTARIES[0];

  function handleSelectVideo(item: DocumentaryVideo) {
    setSelectedId(item.id);
    onAnnounce(`Memuat dokumenter YouTube: ${item.title}.`);
  }

  return (
    <div className={styles.ytDocWrap}>
      <div
        role="tablist"
        aria-label="Pilih dokumenter YouTube dampak sampah global"
        className={styles.categoryTabRow}
      >
        {DOCUMENTARIES.map((item) => {
          const isSelected = item.id === activeDoc.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`doc-tab-${item.id}`}
              aria-selected={isSelected}
              aria-controls="doc-player-panel"
              onClick={() => handleSelectVideo(item)}
              className={`${styles.filterChip} ${
                isSelected ? styles.filterChipActive : ""
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="doc-player-panel"
        aria-labelledby={`doc-tab-${activeDoc.id}`}
        className={styles.ytDocPanel}
      >
        <div className={styles.ytDocFrameBox}>
          <iframe
            key={activeDoc.id}
            src={`https://www.youtube.com/embed/${activeDoc.id}?rel=0`}
            title={`Dokumenter YouTube: ${activeDoc.title}`}
            allow="accelerometer; autoplay; clipboard-write; compute-pressure; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className={styles.ytDocIframe}
          />
        </div>

        <div className={styles.ytDocMeta}>
          <p className={styles.wasteFieldLabel}>{activeDoc.episodeBadge}</p>
          <h4 className={styles.wasteGuideTitle}>{activeDoc.title}</h4>
          <p className={styles.wasteBodyText}>{activeDoc.ironySummary}</p>
          <div className={styles.ytDocFooter}>
            <span className={styles.videoSource}>
              Kanal YouTube: {activeDoc.channel}
            </span>
            <a
              href={`https://www.youtube.com/watch?v=${activeDoc.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.textActionBtn}
            >
              <span>Tonton di YouTube</span>
              <ExternalArrowIcon />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
