"use client";

import { useEffect, useRef, useState } from "react";
import {
  DRIVE_FOLDERS,
  type DriveManifest,
  type RwCode,
} from "@/data/kkn-data";
import { trapModalFocus } from "@/lib/focus-trap";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ExternalArrowIcon,
  FolderIcon,
} from "./Icons";
import styles from "./KknPortal.module.css";

interface LocalPhotoPreview {
  id: string;
  src: string;
  title: string;
  rw: RwCode | "Semua RW";
}

type PhotoRwFilter = "Semua" | RwCode;

const PHOTO_FILTERS: PhotoRwFilter[] = [
  "Semua",
  "RW 08",
  "RW 09",
  "RW 10",
  "RW 11",
];

export function DocumentationHub({
  manifest,
  onAnnounce,
}: {
  manifest: DriveManifest;
  onAnnounce: (message: string) => void;
}) {
  const [rwFilter, setRwFilter] = useState<PhotoRwFilter>("Semua");
  const [uploadRw, setUploadRw] = useState<LocalPhotoPreview["rw"]>("RW 08");
  const [localPhotos, setLocalPhotos] = useState<LocalPhotoPreview[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxRef = useRef<HTMLDivElement>(null);
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const visiblePhotos = localPhotos.filter(
    (photo) =>
      rwFilter === "Semua" ||
      photo.rw === "Semua RW" ||
      photo.rw === rwFilter
  );

  useEffect(() => {
    if (lightboxIndex === null || !lightboxRef.current) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const release = trapModalFocus(lightboxRef.current, () =>
      setLightboxIndex(null)
    );
    return () => {
      release();
      previouslyFocused?.focus();
    };
  }, [lightboxIndex]);

  function handleFilePick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const invalidFile = files.find((file) => !file.type.startsWith("image/"));
    if (invalidFile) {
      setUploadError(
        `Berkas "${invalidFile.name}" bukan gambar. Pilih berkas JPG, PNG, atau WebP.`
      );
      event.target.value = "";
      return;
    }

    const added: LocalPhotoPreview[] = files.map((file, idx) => {
      const objectUrl = URL.createObjectURL(file);
      createdUrlsRef.current.push(objectUrl);
      return {
        id: `${Date.now()}-${idx}`,
        src: objectUrl,
        title: file.name.replace(/\.[^/.]+$/, ""),
        rw: uploadRw,
      };
    });

    setUploadError(null);
    setLocalPhotos((prev) => [...added, ...prev]);
    onAnnounce(`${added.length} foto ditambahkan ke pratinjau lokal.`);
    event.target.value = "";
  }

  function removePhoto(id: string) {
    setLocalPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.src);
      return prev.filter((p) => p.id !== id);
    });
    setLightboxIndex(null);
  }

  const activePhoto =
    lightboxIndex !== null && visiblePhotos[lightboxIndex]
      ? visiblePhotos[lightboxIndex]
      : null;

  return (
    <section
      id="dokumentasi"
      className={styles.section}
      aria-labelledby="dokumentasi-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>
              Arsip PDD · Folder DOKUMENTASI
            </p>
            <h2 id="dokumentasi-heading" className={styles.sectionTitle}>
              Galeri Kegiatan Lapangan
            </h2>
            <p className={styles.sectionSubtitle}>
              Dikelola oleh Reza (PDD). Foto yang diunggah ke folder Google
              Drive DOKUMENTASI atau diuji di pratinjau lokal tampil di sini.
            </p>
          </div>

          <a
            href={DRIVE_FOLDERS.dokumentasi.url}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.secondaryBtn}
          >
            <FolderIcon />
            <span>Buka Folder DOKUMENTASI</span>
            <ExternalArrowIcon />
          </a>
        </div>

        <div className={styles.surfacePanel}>
          <div className={styles.statusBar}>
            <div
              className={styles.filterGroup}
              role="group"
              aria-label="Filter dokumentasi per RW"
            >
              {PHOTO_FILTERS.map((rwItem) => {
                const active = rwFilter === rwItem;
                return (
                  <button
                    key={rwItem}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRwFilter(rwItem)}
                    className={`${styles.filterChip} ${
                      active ? styles.filterChipActive : ""
                    }`}
                  >
                    {rwItem}
                  </button>
                );
              })}
            </div>

            <span className={styles.statusMeta}>
              Drive: {manifest.folders.dokumentasi.items.length} media · Lokal:{" "}
              {localPhotos.length}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              gap: "12px",
              marginBottom: "20px",
            }}
          >
            <div className={styles.fieldGroup}>
              <label htmlFor="photo-rw-select" className={styles.fieldLabel}>
                Label RW untuk pratinjau lokal
              </label>
              <select
                id="photo-rw-select"
                value={uploadRw}
                onChange={(e) =>
                  setUploadRw(e.target.value as LocalPhotoPreview["rw"])
                }
                className={styles.textInput}
              >
                <option value="RW 08">RW 08</option>
                <option value="RW 09">RW 09</option>
                <option value="RW 10">RW 10</option>
                <option value="RW 11">RW 11</option>
                <option value="Semua RW">Semua RW</option>
              </select>
            </div>

            <div>
              <label htmlFor="local-photo-input" className={styles.uploadLabelBtn}>
                Pratinjau foto dari perangkat
              </label>
              <input
                id="local-photo-input"
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilePick}
                className="sr-only"
              />
            </div>
          </div>

          {uploadError && (
            <div
              className={`${styles.stateBox} ${styles.stateError}`}
              role="alert"
              style={{ marginBottom: "18px" }}
            >
              <p className={styles.stateTitle}>Berkas tidak dapat dimuat</p>
              <p className={styles.stateDesc}>{uploadError}</p>
            </div>
          )}

          {visiblePhotos.length === 0 ? (
            <div className={styles.stateBox}>
              <h3 className={styles.stateTitle}>
                Folder DOKUMENTASI belum memiliki foto
              </h3>
              <p className={styles.stateDesc}>
                Saat ini folder Google Drive DOKUMENTASI berisi 0 berkas media.
                Reza (PDD) atau anggota tiap RW dapat mengunggah foto langsung ke
                Drive atau mencoba tata letak galeri lewat tombol pratinjau foto
                lokal di atas.
              </p>
              <div className={styles.stateActions}>
                <a
                  href={DRIVE_FOLDERS.dokumentasi.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.primaryBtn}
                >
                  <FolderIcon />
                  <span>Unggah Foto ke Google Drive</span>
                  <ExternalArrowIcon />
                </a>
              </div>
            </div>
          ) : (
            <div className={styles.galleryGrid}>
              {visiblePhotos.map((photo, index) => (
                <article key={photo.id} className={styles.photoCard}>
                  <button
                    type="button"
                    className={styles.photoTrigger}
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`Perbesar foto ${photo.title}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- Browser blob URL previews require native img */}
                    <img
                      src={photo.src}
                      alt={`Dokumentasi ${photo.rw}: ${photo.title}`}
                      width={640}
                      height={480}
                      className={styles.photoImage}
                    />
                  </button>
                  <div className={styles.photoBody}>
                    <div className={styles.draftTop}>
                      <span className={styles.roleTag}>{photo.rw}</span>
                      <span className={styles.draftBadge}>Pratinjau lokal</span>
                    </div>
                    <p className={styles.draftTitle}>{photo.title}</p>
                    <div className={styles.photoFooter}>
                      <button
                        type="button"
                        className={styles.textActionBtn}
                        onClick={() => setLightboxIndex(index)}
                      >
                        Lihat penuh
                      </button>
                      <button
                        type="button"
                        className={styles.dangerBtn}
                        onClick={() => removePhoto(photo.id)}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {activePhoto && lightboxIndex !== null && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-title"
            className={`${styles.modalDialog} ${styles.lightboxDialog}`}
          >
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.roleTag}>{activePhoto.rw}</span>
                <h3
                  id="lightbox-title"
                  className={styles.memberName}
                  style={{ marginTop: "6px" }}
                >
                  {activePhoto.title}
                </h3>
              </div>
              <button
                type="button"
                className={styles.iconCloseBtn}
                onClick={() => setLightboxIndex(null)}
                aria-label="Tutup pratinjau foto"
              >
                <CloseIcon />
              </button>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element -- Browser blob URL previews require native img */}
            <img
              src={activePhoto.src}
              alt={`Pratinjau penuh ${activePhoto.rw}: ${activePhoto.title}`}
              width={960}
              height={720}
              className={styles.lightboxImage}
            />

            <div className={styles.lightboxControls}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={visiblePhotos.length <= 1}
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + visiblePhotos.length) %
                      visiblePhotos.length
                  )
                }
              >
                <ChevronLeftIcon />
                <span>Sebelumnya</span>
              </button>

              <span className={styles.statusMeta}>
                {lightboxIndex + 1} / {visiblePhotos.length}
              </span>

              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={visiblePhotos.length <= 1}
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % visiblePhotos.length)
                }
              >
                <span>Berikutnya</span>
                <ChevronRightIcon />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
