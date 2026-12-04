"use client";

import { useEffect, useRef, useState } from "react";
import {
  DRIVE_FOLDERS,
  type DriveFileEntry,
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
  RefreshIcon,
} from "./Icons";
import styles from "./KknPortal.module.css";

interface GalleryItem {
  id: string;
  src: string;
  title: string;
  rw: RwCode | "Semua RW";
  source: "drive" | "local";
  driveUrl?: string;
  isVideo?: boolean;
  previewUrl?: string;
}

type PhotoRwFilter = "Semua" | RwCode;

const PHOTO_FILTERS: PhotoRwFilter[] = [
  "Semua",
  "RW 08",
  "RW 09",
  "RW 10",
  "RW 11",
];

interface DocumentationHubProps {
  manifest: DriveManifest;
  onManifestUpdate: (next: DriveManifest) => void;
  onAnnounce: (message: string) => void;
}

export function DocumentationHub({
  manifest,
  onManifestUpdate,
  onAnnounce,
}: DocumentationHubProps) {
  const [rwFilter, setRwFilter] = useState<PhotoRwFilter>("Semua");
  const [uploadRw, setUploadRw] = useState<GalleryItem["rw"]>("RW 08");
  const [localPhotos, setLocalPhotos] = useState<GalleryItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxRef = useRef<HTMLDivElement>(null);
  const createdUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const driveGalleryItems: GalleryItem[] =
    manifest.folders.dokumentasi.items.map((item) => ({
      id: item.id,
      src: item.thumbnailUrl ?? item.url ?? "",
      title: item.name,
      rw: item.rw ?? "Semua RW",
      source: "drive",
      driveUrl: item.url,
      isVideo: item.mimeType?.startsWith("video/") ?? false,
      previewUrl: `https://drive.google.com/file/d/${item.id}/preview`,
    }));

  const combinedItems = [...driveGalleryItems, ...localPhotos];

  const visiblePhotos = combinedItems.filter(
    (photo) =>
      rwFilter === "Semua" || photo.rw === "Semua RW" || photo.rw === rwFilter,
  );

  useEffect(() => {
    if (lightboxIndex === null || !lightboxRef.current) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const release = trapModalFocus(lightboxRef.current, () =>
      setLightboxIndex(null),
    );
    return () => {
      release();
      previouslyFocused?.focus();
    };
  }, [lightboxIndex]);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SYNC_API_URL?.trim()) {
      void refreshDriveDocumentation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- jalan sekali saat dibuka
  }, []);

  async function refreshDriveDocumentation() {
    setSyncState("loading");
    setSyncError(null);
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    try {
      const response = await fetch(`${basePath}/drive-manifest.json`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Status HTTP ${response.status}`);
      }
      const nextManifest = (await response.json()) as DriveManifest;
      const syncUrl = process.env.NEXT_PUBLIC_SYNC_API_URL?.trim();
      if (syncUrl) {
        try {
          const live = await fetch(`${syncUrl}?action=media`, {
            cache: "no-store",
          });
          const data = (await live.json()) as { items?: DriveFileEntry[] };
          if (Array.isArray(data.items)) {
            nextManifest.folders.dokumentasi.items = data.items;
            nextManifest.lastCheckedIso = new Date().toISOString();
          }
        } catch {
          /* endpoint lama atau offline: tetap pakai manifest statis */
        }
      }
      onManifestUpdate(nextManifest);
      setSyncState("idle");
      onAnnounce(
        `Manifest folder DOKUMENTASI diperbarui: ${nextManifest.folders.dokumentasi.items.length} media ditemukan.`,
      );
    } catch {
      setSyncState("error");
      setSyncError(
        "Gagal memeriksa manifest folder DOKUMENTASI. Periksa koneksi jaringan lalu coba lagi.",
      );
      onAnnounce("Gagal memeriksa status folder DOKUMENTASI.");
    }
  }

  function handleFilePick(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const invalidFile = files.find((file) => !file.type.startsWith("image/"));
    if (invalidFile) {
      setUploadError(
        `Berkas "${invalidFile.name}" bukan gambar. Pilih berkas JPG, PNG, atau WebP.`,
      );
      event.target.value = "";
      return;
    }

    const added: GalleryItem[] = files.map((file, idx) => {
      const objectUrl = URL.createObjectURL(file);
      createdUrlsRef.current.push(objectUrl);
      return {
        id: `${Date.now()}-${idx}`,
        src: objectUrl,
        title: file.name.replace(/\.[^/.]+$/, ""),
        rw: uploadRw,
        source: "local",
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
              Dikelola oleh Akmal (PDD). Foto yang diunggah ke folder Google
              Drive DOKUMENTASI atau diuji lewat pratinjau lokal tampil di sini.
            </p>
          </div>

          <div className={styles.headerRowActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={refreshDriveDocumentation}
              disabled={syncState === "loading"}
            >
              <RefreshIcon />
              <span>
                {syncState === "loading"
                  ? "Memeriksa media..."
                  : "Periksa status Drive"}
              </span>
            </button>
            <a
              href={DRIVE_FOLDERS.dokumentasi.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.secondaryBtn}
            >
              <FolderIcon />
              <span>Folder DOKUMENTASI</span>
              <ExternalArrowIcon />
            </a>
          </div>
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

          <div className={styles.uploadToolbar}>
            <div className={styles.fieldGroup}>
              <label htmlFor="photo-rw-select" className={styles.fieldLabel}>
                Label RW untuk pratinjau lokal
              </label>
              <select
                id="photo-rw-select"
                value={uploadRw}
                onChange={(e) =>
                  setUploadRw(e.target.value as GalleryItem["rw"])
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
              <label
                htmlFor="local-photo-input"
                className={styles.uploadLabelBtn}
              >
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

          {syncState === "loading" && (
            <div
              className={styles.stateBox}
              role="status"
              aria-live="polite"
              style={{ marginBottom: "18px" }}
            >
              <p className={styles.stateTitle}>Memeriksa folder DOKUMENTASI</p>
              <p className={styles.stateDesc}>
                Membaca daftar foto dan berkas arsip terbaru dari Google Drive
                Kelompok 3.
              </p>
              <div className={styles.loadingBar} aria-hidden="true">
                <div className={styles.loadingBarInner} />
              </div>
            </div>
          )}

          {syncState === "error" && (
            <div
              className={`${styles.stateBox} ${styles.stateError}`}
              role="alert"
              style={{ marginBottom: "18px" }}
            >
              <p className={styles.stateTitle}>
                Status folder DOKUMENTASI gagal dimuat
              </p>
              <p className={styles.stateDesc}>{syncError}</p>
              <div className={styles.stateActions}>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={refreshDriveDocumentation}
                >
                  Coba muat ulang
                </button>
              </div>
            </div>
          )}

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

          {syncState !== "loading" && visiblePhotos.length === 0 ? (
            <div className={styles.stateBox}>
              <h3 className={styles.stateTitle}>
                Folder DOKUMENTASI belum memiliki foto
              </h3>
              <p className={styles.stateDesc}>
                Saat ini folder Google Drive DOKUMENTASI (pemeriksaan terakhir{" "}
                {manifest.lastCheckedIso.slice(0, 10)}) berisi 0 berkas media.
                Akmal (PDD) atau anggota tiap RW dapat mengunggah foto langsung
                ke Drive atau mencoba tata letak galeri lewat tombol pratinjau
                foto lokal di atas.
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
            visiblePhotos.length > 0 && (
              <div className={styles.galleryGrid}>
                {visiblePhotos.map((photo, index) => (
                  <article key={photo.id} className={styles.photoCard}>
                    {photo.src ? (
                      <button
                        type="button"
                        className={styles.photoTrigger}
                        onClick={() => setLightboxIndex(index)}
                        aria-label={`Perbesar foto ${photo.title}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- Browser blob URLs & external Drive thumbnails use img */}
                        <img
                          referrerPolicy="no-referrer"
                          src={photo.src.replace("sz=w1000", "sz=w480")}
                          loading="lazy"
                          decoding="async"
                          alt={`Dokumentasi ${photo.rw}: ${photo.title}`}
                          width={640}
                          height={480}
                          className={styles.photoImage}
                        />
                        {photo.isVideo && (
                          <span
                            className={styles.draftBadge}
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              left: 10,
                              bottom: 10,
                            }}
                          >
                            ▶ Video
                          </span>
                        )}
                      </button>
                    ) : null}
                    <div className={styles.photoBody}>
                      <div className={styles.draftTop}>
                        <span className={styles.roleTag}>{photo.rw}</span>
                        <span className={styles.draftBadge}>
                          {photo.source === "drive"
                            ? "Google Drive"
                            : "Pratinjau lokal"}
                        </span>
                      </div>
                      <p className={styles.draftTitle}>{photo.title}</p>
                      <div className={styles.photoFooter}>
                        {photo.src && (
                          <button
                            type="button"
                            className={styles.textActionBtn}
                            onClick={() => setLightboxIndex(index)}
                          >
                            Lihat penuh
                          </button>
                        )}
                        {photo.source === "drive" && photo.driveUrl ? (
                          <a
                            href={photo.driveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.textActionBtn}
                          >
                            Buka di Drive
                          </a>
                        ) : (
                          <button
                            type="button"
                            className={styles.dangerBtn}
                            onClick={() => removePhoto(photo.id)}
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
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

            {activePhoto.isVideo && activePhoto.previewUrl ? (
              <div className={styles.videoWrap}>
                <iframe
                  src={activePhoto.previewUrl}
                  title={`Pemutar video ${activePhoto.title}`}
                  allow="autoplay; fullscreen; encrypted-media"
                  allowFullScreen
                  loading="eager"
                  className={styles.videoFrame}
                />
                {activePhoto.driveUrl ? (
                  <a
                    href={activePhoto.driveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.textActionBtn}
                  >
                    Video tidak muncul? Putar di Google Drive
                  </a>
                ) : null}
              </div>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- Browser blob URL previews require native img */}
                <img
                  referrerPolicy="no-referrer"
                  src={activePhoto.src}
                  alt={`Pratinjau penuh ${activePhoto.rw}: ${activePhoto.title}`}
                  width={960}
                  height={720}
                  className={styles.lightboxImage}
                />
              </>
            )}

            <div className={styles.lightboxControls}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={visiblePhotos.length <= 1}
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + visiblePhotos.length) %
                      visiblePhotos.length,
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
