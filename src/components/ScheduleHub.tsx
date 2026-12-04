"use client";

import { useState, useSyncExternalStore } from "react";
import {
  DRIVE_FOLDERS,
  type DriveManifest,
  type RwCode,
} from "@/data/kkn-data";
import {
  addScheduleDraft,
  getDraftsServerSnapshot,
  getDraftsSnapshot,
  type LocalScheduleDraft,
  removeScheduleDraft,
  subscribeStore,
} from "@/lib/local-store";
import { ExternalArrowIcon, FolderIcon, RefreshIcon } from "./Icons";
import styles from "./KknPortal.module.css";

type RwFilter = "Semua" | RwCode;

const RW_FILTERS: RwFilter[] = ["Semua", "RW 08", "RW 09", "RW 10", "RW 11"];

interface ScheduleHubProps {
  manifest: DriveManifest;
  onManifestUpdate: (next: DriveManifest) => void;
  activeRwFilter: RwFilter;
  onChangeRwFilter: (rw: RwFilter) => void;
  onAnnounce: (message: string) => void;
}

export function ScheduleHub({
  manifest,
  onManifestUpdate,
  activeRwFilter,
  onChangeRwFilter,
  onAnnounce,
}: ScheduleHubProps) {
  const [syncState, setSyncState] = useState<"idle" | "loading" | "error">(
    "idle"
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const drafts = useSyncExternalStore(
    subscribeStore,
    getDraftsSnapshot,
    getDraftsServerSnapshot
  );

  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [rw, setRw] = useState<LocalScheduleDraft["rw"]>("RW 08");
  const [dayTime, setDayTime] = useState("");
  const [location, setLocation] = useState("");
  const [pic, setPic] = useState("Akmal");
  const [formError, setFormError] = useState<string | null>(null);

  const driveItems = manifest.folders.jadwalKelas.items.filter(
    (item) =>
      activeRwFilter === "Semua" ||
      !item.rw ||
      item.rw === "Semua RW" ||
      item.rw === activeRwFilter
  );

  const visibleDrafts = drafts.filter(
    (item) =>
      activeRwFilter === "Semua" ||
      item.rw === "Semua RW" ||
      item.rw === activeRwFilter
  );

  async function refreshDriveManifest() {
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
      onManifestUpdate(nextManifest);
      setSyncState("idle");
      onAnnounce(
        `Manifest folder JADWAL KELAS diperbarui: ${nextManifest.folders.jadwalKelas.items.length} file ditemukan.`
      );
    } catch {
      setSyncState("error");
      setSyncError(
        "Gagal memeriksa manifest Drive lokal. Periksa koneksi jaringan lalu coba lagi."
      );
      onAnnounce("Gagal memeriksa status folder JADWAL KELAS.");
    }
  }

  function handleAddDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !dayTime.trim() || !location.trim()) {
      setFormError(
        "Nama kegiatan, waktu pelaksanaan, dan lokasi wajib diisi sebelum menyimpan draf."
      );
      return;
    }

    const newDraft: LocalScheduleDraft = {
      id: `${Date.now()}`,
      title: title.trim(),
      rw,
      dayTime: dayTime.trim(),
      location: location.trim(),
      pic: pic.trim() || "Sekretaris",
    };

    addScheduleDraft(newDraft);
    setTitle("");
    setDayTime("");
    setLocation("");
    setFormError(null);
    setComposerOpen(false);
    onAnnounce(`Draf jadwal "${newDraft.title}" disimpan di browser ini.`);
  }

  function exportDraftsJson() {
    const blob = new Blob([JSON.stringify(drafts, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "draf-jadwal-kelas-kkn03.json";
    link.click();
    URL.revokeObjectURL(url);
    onAnnounce("File JSON draf jadwal kelas diunduh.");
  }

  return (
    <section
      id="jadwal"
      className={styles.sectionAlt}
      aria-labelledby="jadwal-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>
              Sinkronisasi Folder JADWAL KELAS
            </p>
            <h2 id="jadwal-heading" className={styles.sectionTitle}>
              Jadwal Kelas dan Agenda Lapangan
            </h2>
            <p className={styles.sectionSubtitle}>
              Terhubung dengan folder Google Drive JADWAL KELAS yang dikelola
              oleh Sekretaris (Peka dan Khansa) untuk pembelajaran warga RW 08
              hingga RW 11.
            </p>
          </div>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={refreshDriveManifest}
            disabled={syncState === "loading"}
          >
            <RefreshIcon />
            <span>
              {syncState === "loading"
                ? "Memeriksa manifest..."
                : "Periksa status Drive"}
            </span>
          </button>
        </div>

        <div className={styles.workspaceGrid}>
          <div className={styles.surfacePanel}>
            <div className={styles.statusBar}>
              <div
                className={styles.filterGroup}
                role="group"
                aria-label="Filter jadwal berdasarkan RW"
              >
                {RW_FILTERS.map((rwItem) => {
                  const active = activeRwFilter === rwItem;
                  return (
                    <button
                      key={rwItem}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeRwFilter(rwItem)}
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
                Drive: {manifest.folders.jadwalKelas.items.length} file
              </span>
            </div>

            {syncState === "loading" && (
              <div className={styles.stateBox} role="status" aria-live="polite">
                <p className={styles.stateTitle}>
                  Memeriksa folder JADWAL KELAS
                </p>
                <p className={styles.stateDesc}>
                  Membaca daftar file terbaru dari manifest sinkronisasi Google
                  Drive Kelompok 3.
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
                style={{ marginBottom: "16px" }}
              >
                <p className={styles.stateTitle}>
                  Pembaruan status Drive gagal dimuat
                </p>
                <p className={styles.stateDesc}>{syncError}</p>
                <div className={styles.stateActions}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={refreshDriveManifest}
                  >
                    Coba muat ulang
                  </button>
                </div>
              </div>
            )}

            {syncState !== "loading" &&
              driveItems.length === 0 &&
              visibleDrafts.length === 0 && (
                <div className={styles.stateBox}>
                  <h3 className={styles.stateTitle}>
                    Belum ada berkas di folder JADWAL KELAS
                  </h3>
                  <p className={styles.stateDesc}>
                    Folder Google Drive JADWAL KELAS (pemeriksaan terakhir{" "}
                    {manifest.lastCheckedIso.slice(0, 10)}) saat ini berisi 0
                    file. Unggah jadwal resmi ke Drive atau catat draf lokal
                    terlebih dahulu di panel samping.
                  </p>
                  <div className={styles.stateActions}>
                    <a
                      href={DRIVE_FOLDERS.jadwalKelas.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.primaryBtn}
                    >
                      <FolderIcon />
                      <span>Unggah ke Google Drive</span>
                      <ExternalArrowIcon />
                    </a>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={() => setComposerOpen(true)}
                    >
                      Buat draf lokal
                    </button>
                  </div>
                </div>
              )}

            {syncState !== "loading" &&
              (driveItems.length > 0 || visibleDrafts.length > 0) && (
                <div className={styles.draftList}>
                  {driveItems.map((file) => (
                    <article key={file.id} className={styles.draftItem}>
                      <div className={styles.draftTop}>
                        <h3 className={styles.draftTitle}>{file.name}</h3>
                        <span className={styles.roleTag}>
                          {file.rw ?? "Google Drive"}
                        </span>
                      </div>
                      {file.url && (
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.textActionBtn}
                        >
                          Buka file Drive
                        </a>
                      )}
                    </article>
                  ))}

                  {visibleDrafts.map((draft) => (
                    <article key={draft.id} className={styles.draftItem}>
                      <div className={styles.draftTop}>
                        <h3 className={styles.draftTitle}>{draft.title}</h3>
                        <span className={styles.draftBadge}>
                          Draf lokal, belum di Drive
                        </span>
                      </div>
                      <p className={styles.draftMeta}>
                        {draft.rw} · {draft.dayTime} · {draft.location} · PJ:{" "}
                        {draft.pic}
                      </p>
                      <div className={styles.stateActions}>
                        <button
                          type="button"
                          className={styles.dangerBtn}
                          onClick={() => {
                            removeScheduleDraft(draft.id);
                            onAnnounce(`Draf "${draft.title}" dihapus.`);
                          }}
                        >
                          Hapus draf
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
          </div>

          <aside
            className={styles.surfacePanel}
            aria-label="Catatan dan penyusun draf jadwal lokal"
          >
            <h3 className={styles.switcherTitle}>
              Catatan Sekretaris &amp; Draf Lokal
            </h3>
            <p className={styles.previewDesc}>
              Sambil menunggu berkas final diunggah ke folder JADWAL KELAS,
              Peka, Khansa, dan PJ RW dapat menyusun draf jadwal di browser ini
              lalu mengekspornya ke JSON.
            </p>

            <div className={styles.previewActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setComposerOpen((prev) => !prev)}
                aria-expanded={composerOpen}
              >
                {composerOpen ? "Tutup formulir draf" : "Buat draf jadwal"}
              </button>

              {drafts.length > 0 && (
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={exportDraftsJson}
                >
                  Unduh JSON ({drafts.length})
                </button>
              )}
            </div>

            {composerOpen && (
              <form
                onSubmit={handleAddDraft}
                className={styles.formStack}
                style={{ marginTop: "18px" }}
                noValidate
              >
                {formError && (
                  <p className={styles.fieldError} role="alert">
                    {formError}
                  </p>
                )}

                <div className={styles.fieldGroup}>
                  <label htmlFor="draft-title" className={styles.fieldLabel}>
                    Nama kelas atau kegiatan
                  </label>
                  <input
                    id="draft-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Bimbingan belajar warga RW 08"
                    className={styles.textInput}
                    required
                  />
                </div>

                <div className={styles.formRowTwo}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="draft-rw" className={styles.fieldLabel}>
                      Wilayah RW
                    </label>
                    <select
                      id="draft-rw"
                      value={rw}
                      onChange={(e) =>
                        setRw(e.target.value as LocalScheduleDraft["rw"])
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

                  <div className={styles.fieldGroup}>
                    <label htmlFor="draft-pic" className={styles.fieldLabel}>
                      Penanggung jawab
                    </label>
                    <input
                      id="draft-pic"
                      type="text"
                      value={pic}
                      onChange={(e) => setPic(e.target.value)}
                      placeholder="Nama anggota"
                      className={styles.textInput}
                    />
                  </div>
                </div>

                <div className={styles.formRowTwo}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="draft-time" className={styles.fieldLabel}>
                      Hari dan jam
                    </label>
                    <input
                      id="draft-time"
                      type="text"
                      value={dayTime}
                      onChange={(e) => setDayTime(e.target.value)}
                      placeholder="Contoh: Senin, 15.30 WIB"
                      className={styles.textInput}
                      required
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="draft-location"
                      className={styles.fieldLabel}
                    >
                      Lokasi kegiatan
                    </label>
                    <input
                      id="draft-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Contoh: Balai RW 08"
                      className={styles.textInput}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className={styles.primaryBtn}>
                  Simpan draf lokal
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
