"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ONLINE_SPREADSHEET,
  REPORT_CATEGORIES,
  type RwCode,
  RW_ZONES,
  TEAM_MEMBERS,
  WASTE_CATEGORIES,
  type WasteCategoryId,
} from "@/data/kkn-data";
import {
  addReportMaterial,
  addResidentRecord,
  addWeighLog,
  type AttendanceBackupRecord,
  type AttendanceStatus,
  downloadBinaryFile,
  downloadTextFile,
  exportPortalSqliteBytes,
  formatUpdatedTimestamp,
  getAttendanceServerSnapshot,
  getAttendanceSnapshot,
  getReportsServerSnapshot,
  getReportsSnapshot,
  getResidentsServerSnapshot,
  getResidentsSnapshot,
  getSqliteNoteServerSnapshot,
  getSqliteNoteSnapshot,
  getSqliteStatusServerSnapshot,
  getSqliteStatusSnapshot,
  getWeighLogsServerSnapshot,
  getWeighLogsSnapshot,
  hasCloudSyncEndpoint,
  initPortalSqlite,
  mergePortalUploadedFile,
  overwriteLocalCsvFile,
  removeAttendanceBackup,
  removeReportMaterial,
  removeResidentRecord,
  removeWeighLog,
  type ReportMaterialItem,
  type ResidentRecord,
  serializeAttendanceCsv,
  subscribeStore,
  syncPortalSqlite,
  toCsvString,
  updateReportMaterials,
  upsertAttendanceBackup,
  type WasteWeighLog,
  pollOnlineSpreadsheetUpdates,
} from "@/lib/local-store";
import { ExternalArrowIcon, RefreshIcon } from "./Icons";
import styles from "./KknPortal.module.css";

type OpsTabId = "timbangan" | "warga" | "presensi" | "laporan";

const OPS_TABS: { id: OpsTabId; label: string; moduleTag: string }[] = [
  { id: "timbangan", label: "Timbangan Sampah", moduleTag: "Modul 07" },
  { id: "warga", label: "Data Warga", moduleTag: "Modul 06" },
  { id: "presensi", label: "Backup Presensi", moduleTag: "Modul 04" },
  { id: "laporan", label: "Bahan Buat Laporan", moduleTag: "Modul 03" },
];

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function FieldOperationsHub({
  onAnnounce,
}: {
  onAnnounce: (message: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<OpsTabId>("timbangan");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Store & static SQLite subscriptions
  const weighLogs = useSyncExternalStore(
    subscribeStore,
    getWeighLogsSnapshot,
    getWeighLogsServerSnapshot,
  );
  const residents = useSyncExternalStore(
    subscribeStore,
    getResidentsSnapshot,
    getResidentsServerSnapshot,
  );
  const attendanceRecords = useSyncExternalStore(
    subscribeStore,
    getAttendanceSnapshot,
    getAttendanceServerSnapshot,
  );
  const reportMaterials = useSyncExternalStore(
    subscribeStore,
    getReportsSnapshot,
    getReportsServerSnapshot,
  );
  const sqliteStatus = useSyncExternalStore(
    subscribeStore,
    getSqliteStatusSnapshot,
    getSqliteStatusServerSnapshot,
  );
  const sqliteNote = useSyncExternalStore(
    subscribeStore,
    getSqliteNoteSnapshot,
    getSqliteNoteServerSnapshot,
  );

  const [sqliteActionError, setSqliteActionError] = useState<string | null>(
    null,
  );
  const [appsScriptCopyFeedback, setAppsScriptCopyFeedback] = useState<
    string | null
  >(null);
  const sqliteUploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncIfVisible = () => {
      if (document.visibilityState === "visible") {
        void pollOnlineSpreadsheetUpdates();
      }
    };
    const intervalId = window.setInterval(syncIfVisible, 30000);
    document.addEventListener("visibilitychange", syncIfVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", syncIfVisible);
    };
  }, []);

  // Module 7: Timbangan sampah form state
  const [weighDate, setWeighDate] = useState(todayIsoDate);
  const [weighRw, setWeighRw] = useState<RwCode>("RW 08");
  const [weighCategory, setWeighCategory] =
    useState<WasteCategoryId>("anorganik");
  const [weighKgInput, setWeighKgInput] = useState("");
  const [weighNote, setWeighNote] = useState("");
  const [weighRwFilter, setWeighRwFilter] = useState<"Semua" | RwCode>("Semua");
  const [weighError, setWeighError] = useState<string | null>(null);

  // Module 6: Data warga form state
  const [residentName, setResidentName] = useState("");
  const [residentRw, setResidentRw] = useState<RwCode>("RW 08");
  const [residentRt, setResidentRt] = useState("");
  const [residentJoined, setResidentJoined] = useState(true);
  const [residentNote, setResidentNote] = useState("");
  const [residentSearch, setResidentSearch] = useState("");
  const [residentRwFilter, setResidentRwFilter] = useState<"Semua" | RwCode>(
    "Semua",
  );
  const [residentError, setResidentError] = useState<string | null>(null);

  // Module 4: Backup Presensi form state
  const [editingAttendanceId, setEditingAttendanceId] = useState<string | null>(
    null,
  );
  const [presensiDate, setPresensiDate] = useState(todayIsoDate);
  const [presensiActivity, setPresensiActivity] = useState("");
  const [presensiRecorder, setPresensiRecorder] = useState("Putri");
  const [presensiStatuses, setPresensiStatuses] = useState<
    Record<string, AttendanceStatus>
  >(() =>
    Object.fromEntries(TEAM_MEMBERS.map((member) => [member.id, "Hadir"])),
  );
  const [presensiError, setPresensiError] = useState<string | null>(null);
  const [showRawCsv, setShowRawCsv] = useState(false);
  const [recapSortByRate, setRecapSortByRate] = useState(false);

  // Module 3: Bahan buat laporan form state
  const [reportTitle, setReportTitle] = useState("");
  const [reportCategory, setReportCategory] = useState<string>(
    REPORT_CATEGORIES[0],
  );
  const [reportRw, setReportRw] = useState<RwCode | "Semua RW">("Semua RW");
  const [reportSummary, setReportSummary] = useState("");
  const [reportError, setReportError] = useState<string | null>(null);

  function handleTabKeydown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % OPS_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + OPS_TABS.length) % OPS_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = OPS_TABS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    setActiveTab(OPS_TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  // --- Module 7 handlers ---
  const filteredWeighLogs = weighLogs.filter(
    (log) => weighRwFilter === "Semua" || log.rw === weighRwFilter,
  );
  const totalWeighKg = filteredWeighLogs.reduce(
    (sum, log) => sum + log.weightKg,
    0,
  );
  const categoryTotals = WASTE_CATEGORIES.map((category) => ({
    ...category,
    totalKg: filteredWeighLogs
      .filter((log) => log.category === category.id)
      .reduce((sum, log) => sum + log.weightKg, 0),
  }));

  function handleAddWeigh(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericWeight = Number.parseFloat(weighKgInput.replace(",", "."));
    if (
      !weighDate.trim() ||
      Number.isNaN(numericWeight) ||
      numericWeight <= 0
    ) {
      setWeighError(
        "Tanggal penimbangan dan berat sampah (> 0 kg) wajib diisi dengan angka valid.",
      );
      return;
    }

    const entry: WasteWeighLog = {
      id: `timbang-${Date.now()}`,
      dateIso: weighDate.trim(),
      rw: weighRw,
      category: weighCategory,
      weightKg: Math.round(numericWeight * 100) / 100,
      note: weighNote.trim(),
    };

    addWeighLog(entry);
    setWeighKgInput("");
    setWeighNote("");
    setWeighError(null);
    onAnnounce(
      `Timbangan ${entry.weightKg} kg kategori ${entry.category} untuk ${entry.rw} disimpan.`,
    );
  }

  function handleExportWeighCsv() {
    const csv = toCsvString(
      ["Tanggal", "RW", "Kategori", "Berat (kg)", "Catatan"],
      weighLogs.map((log) => [
        log.dateIso,
        log.rw,
        log.category,
        log.weightKg,
        log.note || "-",
      ]),
    );
    downloadTextFile(
      "timbangan-sampah-kkn03.csv",
      csv,
      "text/csv;charset=utf-8",
    );
    onAnnounce("Data timbangan sampah diunduh dalam format CSV.");
  }

  // --- Module 6 handlers ---
  const filteredResidents = residents.filter((item) => {
    const matchesRw =
      residentRwFilter === "Semua" || item.rw === residentRwFilter;
    const query = residentSearch.trim().toLowerCase();
    const matchesQuery =
      !query ||
      item.householdHead.toLowerCase().includes(query) ||
      item.rt.toLowerCase().includes(query) ||
      item.note.toLowerCase().includes(query);
    return matchesRw && matchesQuery;
  });

  function handleAddResident(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!residentName.trim() || !residentRt.trim()) {
      setResidentError(
        "Nama perwakilan warga/KK serta nomor RT wajib diisi sebelum menyimpan.",
      );
      return;
    }

    const record: ResidentRecord = {
      id: `warga-${Date.now()}`,
      householdHead: residentName.trim(),
      rw: residentRw,
      rt: residentRt.trim(),
      wasteProgramJoined: residentJoined,
      note: residentNote.trim(),
    };

    addResidentRecord(record);
    setResidentName("");
    setResidentRt("");
    setResidentNote("");
    setResidentError(null);
    onAnnounce(
      `Data warga ${record.householdHead} (${record.rw} / RT ${record.rt}) disimpan.`,
    );
  }

  function handleExportResidentsCsv() {
    const csv = toCsvString(
      ["Nama / Perwakilan KK", "RW", "RT", "Program Pilah Sampah", "Catatan"],
      residents.map((item) => [
        item.householdHead,
        item.rw,
        item.rt,
        item.wasteProgramJoined ? "Ikut" : "Terdata",
        item.note || "-",
      ]),
    );
    downloadTextFile("data-warga-kkn03.csv", csv, "text/csv;charset=utf-8");
    onAnnounce("Data warga diunduh dalam format CSV.");
  }

  // --- Static SQLite DB handlers ---
  async function handleSyncStaticSqlite() {
    setSqliteActionError(null);
    try {
      const summary = await syncPortalSqlite();
      onAnnounce(
        `Database SQLite disinkronkan (${summary.added} ditambah, ${summary.updated} diperbarui).`,
      );
    } catch (err) {
      setSqliteActionError(
        err instanceof Error
          ? err.message
          : "Gagal menyinkronkan database SQLite statis.",
      );
      onAnnounce("Gagal menyinkronkan database SQLite statis.");
    }
  }

  async function handleRetryInitSqlite() {
    setSqliteActionError(null);
    await initPortalSqlite();
    onAnnounce("Memuat ulang database SQLite statis.");
  }

  async function handleMergeSqliteFile(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    setSqliteActionError(null);
    try {
      const summary = await mergePortalUploadedFile(file);
      onAnnounce(
        `Gabung file selesai: ${summary.added} baris baru, ${summary.updated} diperbarui.`,
      );
    } catch (err) {
      setSqliteActionError(
        err instanceof Error
          ? err.message
          : "Berkas bukan database SQLite (.sqlite) atau CSV yang valid.",
      );
      onAnnounce("Gagal menggabungkan file SQLite atau CSV.");
    } finally {
      if (sqliteUploadInputRef.current) {
        sqliteUploadInputRef.current.value = "";
      }
    }
  }

  function handleDownloadSqlite() {
    const bytes = exportPortalSqliteBytes();
    if (!bytes) {
      setSqliteActionError("Database SQLite belum siap untuk diunduh.");
      return;
    }
    setSqliteActionError(null);
    downloadBinaryFile("kkn03.sqlite", bytes, "application/x-sqlite3");
    onAnnounce("File database SQLite statis kkn03.sqlite berhasil diunduh.");
  }

  async function handleCopyAppsScript() {
    setAppsScriptCopyFeedback(null);
    try {
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const res = await fetch(`${basePath}/kkn03-sync.gs`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("File kkn03-sync.gs tidak ditemukan.");
      }
      const scriptText = await res.text();
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        try {
          await navigator.clipboard.writeText(scriptText);
          setAppsScriptCopyFeedback(
            "Kode Apps Script disalin ke clipboard. Tempel di Ekstensi -> Apps Script lalu Deploy -> Web App (Anyone).",
          );
          onAnnounce("Kode Apps Script disalin ke clipboard.");
          return;
        } catch {
          // Fall back to direct .gs file download when clipboard permission is restricted.
        }
      }
      downloadTextFile("kkn03-sync.gs", scriptText, "text/plain;charset=utf-8");
      setAppsScriptCopyFeedback(
        "File kkn03-sync.gs diunduh. Buka file lalu tempel isinya ke Ekstensi -> Apps Script.",
      );
      onAnnounce("File kkn03-sync.gs diunduh.");
    } catch {
      setAppsScriptCopyFeedback(
        "Gagal mengambil kkn03-sync.gs; gunakan file apps-script/kkn03-sync.gs dari repositori.",
      );
    }
  }

  // --- Module 4 handlers (Backup Presensi in SQLite Statis) ---
  function handleMarkAllPresent() {
    setPresensiStatuses(
      Object.fromEntries(TEAM_MEMBERS.map((member) => [member.id, "Hadir"])),
    );
  }

  function handleStartEditAttendance(record: AttendanceBackupRecord) {
    setEditingAttendanceId(record.id);
    setPresensiDate(record.dateIso);
    setPresensiActivity(record.activity);
    setPresensiRecorder(record.recordedBy);
    setPresensiStatuses(
      Object.fromEntries(
        TEAM_MEMBERS.map((member) => {
          const match = record.entries.find((e) => e.memberId === member.id);
          return [member.id, match?.status ?? "Hadir"];
        }),
      ),
    );
    setPresensiError(null);
    onAnnounce(
      `Menyunting sesi presensi "${record.activity}" (${record.dateIso}).`,
    );
  }

  function handleCancelEditAttendance() {
    setEditingAttendanceId(null);
    setPresensiActivity("");
    setPresensiError(null);
  }

  function handleSaveAttendance(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!presensiDate.trim() || !presensiActivity.trim()) {
      setPresensiError(
        "Tanggal kegiatan dan nama agenda wajib diisi sebelum menyimpan presensi.",
      );
      return;
    }

    const slug = presensiActivity
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const record: AttendanceBackupRecord = {
      id:
        editingAttendanceId ??
        `presensi-${presensiDate.trim()}-${slug || Date.now()}`,
      dateIso: presensiDate.trim(),
      activity: presensiActivity.trim(),
      recordedBy: presensiRecorder.trim() || "Sekretaris",
      entries: TEAM_MEMBERS.map((member) => ({
        memberId: member.id,
        status: presensiStatuses[member.id] ?? "Hadir",
      })),
    };

    const wasEditing = Boolean(editingAttendanceId);
    upsertAttendanceBackup(record);
    setEditingAttendanceId(null);
    setPresensiActivity("");
    setPresensiError(null);
    onAnnounce(
      wasEditing
        ? `Sesi presensi "${record.activity}" diperbarui di database SQLite.`
        : `Sesi presensi "${record.activity}" (${record.dateIso}) disimpan ke database SQLite.`,
    );
  }

  function handleExportAttendanceCsv() {
    const csv = serializeAttendanceCsv(attendanceRecords);
    downloadTextFile("presensi-kkn03.csv", csv, "text/csv;charset=utf-8");
    onAnnounce(
      "Salinan lengkap presensi-kkn03.csv diunduh dari database SQLite.",
    );
  }

  async function handleOverwriteLocalCsv() {
    const csv = serializeAttendanceCsv(attendanceRecords);
    const usedPicker = await overwriteLocalCsvFile(csv);
    onAnnounce(
      usedPicker
        ? "File lokal presensi-kkn03.csv berhasil ditimpa tanpa membuat file baru."
        : "File presensi-kkn03.csv diunduh.",
    );
  }

  const attendanceMemberRecap = TEAM_MEMBERS.map((member, index) => {
    let hadir = 0;
    let izin = 0;
    let berhalangan = 0;
    for (const rec of attendanceRecords) {
      const status =
        rec.entries.find((e) => e.memberId === member.id)?.status ?? "Hadir";
      if (status === "Izin") izin += 1;
      else if (status === "Berhalangan") berhalangan += 1;
      else hadir += 1;
    }
    const total = hadir + izin + berhalangan;
    const rate = total > 0 ? Math.round((hadir / total) * 1000) / 10 : 0;
    return {
      no: index + 1,
      id: member.id,
      name: member.name,
      role: member.primaryRole,
      hadir,
      izin,
      berhalangan,
      total,
      rate,
    };
  });

  const sortedRecapRows = recapSortByRate
    ? [...attendanceMemberRecap].sort(
        (a, b) => b.rate - a.rate || b.hadir - a.hadir || a.no - b.no,
      )
    : attendanceMemberRecap;

  const totalHadirAll = attendanceMemberRecap.reduce((s, r) => s + r.hadir, 0);
  const totalIzinAll = attendanceMemberRecap.reduce((s, r) => s + r.izin, 0);
  const totalAbsentAll = attendanceMemberRecap.reduce(
    (s, r) => s + r.berhalangan,
    0,
  );
  const totalEntriesAll = totalHadirAll + totalIzinAll + totalAbsentAll;
  const overallPresenceRate =
    totalEntriesAll > 0
      ? Math.round((totalHadirAll / totalEntriesAll) * 1000) / 10
      : 0;

  function handleExportAttendanceRecapCsv() {
    const csv = toCsvString(
      [
        "No",
        "Nama",
        "Peran",
        "Hadir",
        "Izin",
        "Berhalangan",
        "Total Sesi",
        "Kehadiran (%)",
      ],
      [
        ...attendanceMemberRecap.map((row) => [
          row.no,
          row.name,
          row.role,
          row.hadir,
          row.izin,
          row.berhalangan,
          row.total,
          row.rate,
        ]),
        [
          "",
          "TOTAL TIM",
          `${TEAM_MEMBERS.length} Anggota`,
          totalHadirAll,
          totalIzinAll,
          totalAbsentAll,
          attendanceRecords.length,
          overallPresenceRate,
        ],
      ],
    );
    downloadTextFile("rekap-absensi-kkn03.csv", csv, "text/csv;charset=utf-8");
    onAnnounce("Rekap absensi 11 anggota diunduh sebagai CSV.");
  }

  // --- Module 3 handlers ---
  function handleAddReportMaterial(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reportTitle.trim() || !reportSummary.trim()) {
      setReportError(
        "Judul bahan dan ringkasan isi laporan wajib diisi sebelum disimpan.",
      );
      return;
    }

    const item: ReportMaterialItem = {
      id: `laporan-${Date.now()}`,
      title: reportTitle.trim(),
      category: reportCategory,
      rw: reportRw,
      status: "Draf",
      summary: reportSummary.trim(),
    };

    addReportMaterial(item);
    setReportTitle("");
    setReportSummary("");
    setReportError(null);
    onAnnounce(`Bahan laporan "${item.title}" disimpan ke SQLite.`);
  }

  function handleToggleReportStatus(id: string) {
    updateReportMaterials((list) =>
      list.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === "Draf" ? "Siap Disusun" : "Draf",
            }
          : item,
      ),
    );
  }

  function handleExportReportsMarkdown() {
    const lines = [
      "# Kompilasi Bahan Laporan KKN Kelompok 3 Lebakgede",
      "",
      `- Total Bahan Tersimpan: ${reportMaterials.length}`,
      `- Total Catatan Timbangan: ${weighLogs.length} (${totalWeighKg.toFixed(1)} kg)`,
      `- Total Data Warga Terdaftar: ${residents.length}`,
      `- Total Catatan Backup Presensi: ${attendanceRecords.length}`,
      "",
      ...reportMaterials.flatMap((item, idx) => [
        `## ${idx + 1}. ${item.title}`,
        `- Kategori: ${item.category} | Wilayah: ${item.rw} | Status: ${item.status}`,
        "",
        item.summary,
        "",
      ]),
    ];

    downloadTextFile(
      "bahan-laporan-kkn03-lebakgede.md",
      lines.join("\n"),
      "text/markdown;charset=utf-8",
    );
    onAnnounce("Kompilasi bahan laporan diunduh dalam format Markdown.");
  }

  return (
    <section
      id="operasional"
      className={styles.section}
      aria-labelledby="operasional-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>
              Modul 03, 04, 06, 07 · Pencatatan Lapangan
            </p>
            <h2 id="operasional-heading" className={styles.sectionTitle}>
              Panel Operasional &amp; Laporan KKN
            </h2>
            <p className={styles.sectionSubtitle}>
              Pusat pencatatan data timbangan sampah, data partisipasi warga,
              backup presensi 11 anggota, dan bahan penyusunan laporan dalam
              database SQLite statis (kkn03.sqlite) tanpa perlu memasukkan
              tautan atau token apa pun.
            </p>
          </div>
        </div>

        {/* Unified Static SQLite Database Status & File Tools */}
        <div className={styles.surfacePanel} style={{ marginBottom: 24 }}>
          <div className={styles.panelHeaderSplit}>
            <div>
              <h3 className={styles.panelHeading}>
                Database SQLite Statis (kkn03.sqlite)
              </h3>
              <p className={styles.panelLead}>
                {sqliteStatus === "ready"
                  ? `${sqliteNote} (Timbangan: ${weighLogs.length} · Warga: ${residents.length} · Presensi: ${attendanceRecords.length} · Laporan: ${reportMaterials.length})`
                  : sqliteNote}
              </p>
            </div>

            <div className={styles.actionRowWrap}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleSyncStaticSqlite}
                disabled={sqliteStatus === "loading"}
              >
                <RefreshIcon />
                <span>
                  {sqliteStatus === "loading"
                    ? "Memuat SQLite..."
                    : "Sinkron DB Statis"}
                </span>
              </button>

              <input
                ref={sqliteUploadInputRef}
                id="sqlite-merge-input"
                type="file"
                accept=".sqlite,.db,.csv,text/csv,application/x-sqlite3,application/vnd.sqlite3"
                onChange={handleMergeSqliteFile}
                className="sr-only"
              />
              <label
                htmlFor="sqlite-merge-input"
                className={styles.secondaryBtn}
              >
                Gabung .sqlite / .csv
              </label>

              <a
                href={ONLINE_SPREADSHEET.editUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryBtn}
                style={{ textDecoration: "none" }}
              >
                <span>Buka Spreadsheet Online</span>
                <ExternalArrowIcon />
              </a>

              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleDownloadSqlite}
                disabled={sqliteStatus !== "ready"}
              >
                Unduh File .sqlite
              </button>
            </div>
          </div>

          {sqliteStatus === "error" && (
            <div role="alert" className={styles.errorCard}>
              <p className={styles.errorTitle}>
                Database SQLite statis gagal dimuat
              </p>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleRetryInitSqlite}
              >
                Muat ulang SQLite
              </button>
            </div>
          )}

          {sqliteActionError && (
            <p role="alert" className={styles.errorText}>
              {sqliteActionError}
            </p>
          )}

          <details className={styles.syncSetupDetails}>
            <summary className={styles.syncSetupSummary}>
              {hasCloudSyncEndpoint()
                ? "Perbarui Kode Apps Script & Tab Rekap Spreadsheet (Admin)"
                : "Aktifkan Update Otomatis Web ke Spreadsheet Online (Setup 1x Admin)"}
            </summary>
            <div className={styles.syncSetupBody}>
              <ol className={styles.syncSetupSteps}>
                <li>
                  Buka Spreadsheet Online presensi-kkn03 lalu pilih menu{" "}
                  <strong>Ekstensi &rarr; Apps Script</strong>.
                </li>
                <li>
                  Tekan <strong>Salin Kode Apps Script</strong> di bawah, tempel
                  ke editor menggantikan kode lama, lalu klik{" "}
                  {hasCloudSyncEndpoint() ? (
                    <>
                      <strong>
                        Deploy &rarr; Manage deployments &rarr; Edit (ikon
                        pensil) &rarr; Version: New version &rarr; Deploy
                      </strong>{" "}
                      agar URL <code>/exec</code> tetap sama.
                    </>
                  ) : (
                    <>
                      <strong>
                        Deploy &rarr; New deployment &rarr; Web app
                      </strong>{" "}
                      (<code>Execute as: Me</code>,{" "}
                      <code>Who has access: Anyone</code>).
                    </>
                  )}
                </li>
                <li>
                  Skrip terbaru otomatis membaca tab{" "}
                  <code>presensi-kkn03.csv</code> berdasarkan nama (aman walau
                  urutan tab digeser), menjaga kolom catatan kanan tetap utuh,
                  serta membuat tab <code>Rekap_Absensi</code> otomatis.
                </li>
              </ol>
              <div className={styles.actionRowWrap}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={handleCopyAppsScript}
                >
                  Salin Kode Apps Script
                </button>
                <a
                  href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/kkn03-sync.gs`}
                  download="kkn03-sync.gs"
                  className={styles.secondaryBtn}
                  style={{ textDecoration: "none" }}
                >
                  Unduh File kkn03-sync.gs
                </a>
              </div>
              {appsScriptCopyFeedback && (
                <p className={styles.syncSetupFeedback}>
                  {appsScriptCopyFeedback}
                </p>
              )}
            </div>
          </details>
        </div>

        {/* Accessible 4-Tab Bar */}
        <div
          role="tablist"
          aria-label="Pilih modul kerja lapangan KKN"
          className={styles.opsTabList}
        >
          {OPS_TABS.map((tab, index) => {
            const isSelected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`ops-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`ops-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeydown(e, index)}
                className={`${styles.opsTabBtn} ${
                  isSelected ? styles.opsTabBtnActive : ""
                }`}
              >
                <span className={styles.opsTabTag}>{tab.moduleTag}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: TIMBANGAN SAMPAH (MODULE 7) */}
        {activeTab === "timbangan" && (
          <div
            role="tabpanel"
            id="ops-panel-timbangan"
            aria-labelledby="ops-tab-timbangan"
            className={styles.opsPanelBody}
          >
            <div className={styles.opsMetricsRow}>
              <div className={styles.metricSummaryCard}>
                <span className={styles.scoreLabel}>Total Berat Tercatat</span>
                <strong className={styles.metricValue}>
                  {totalWeighKg.toFixed(1)} kg
                </strong>
                <span className={styles.draftMeta}>
                  Dari {filteredWeighLogs.length} pencatatan aktif
                </span>
              </div>

              {categoryTotals.map((cat) => (
                <div key={cat.id} className={styles.metricCategoryCard}>
                  <span className={styles.scoreLabel}>{cat.shortLabel}</span>
                  <strong className={styles.metricSubValue}>
                    {cat.totalKg.toFixed(1)} kg
                  </strong>
                </div>
              ))}
            </div>

            <div className={styles.opsTwoColGrid}>
              <div className={styles.surfacePanel}>
                <h3 className={styles.panelHeading}>
                  Catat Timbangan Sampah Baru
                </h3>
                <form
                  onSubmit={handleAddWeigh}
                  className={styles.draftFormCompact}
                  noValidate
                >
                  <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="weigh-date" className={styles.fieldLabel}>
                        Tanggal
                      </label>
                      <input
                        id="weigh-date"
                        type="date"
                        value={weighDate}
                        onChange={(e) => setWeighDate(e.target.value)}
                        className={styles.fieldInput}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="weigh-rw" className={styles.fieldLabel}>
                        Wilayah RW
                      </label>
                      <select
                        id="weigh-rw"
                        value={weighRw}
                        onChange={(e) => setWeighRw(e.target.value as RwCode)}
                        className={styles.fieldInput}
                      >
                        {RW_ZONES.map((zone) => (
                          <option key={zone.id} value={zone.code}>
                            {zone.code} ({zone.pjName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="weigh-cat" className={styles.fieldLabel}>
                        Kategori Sampah
                      </label>
                      <select
                        id="weigh-cat"
                        value={weighCategory}
                        onChange={(e) =>
                          setWeighCategory(e.target.value as WasteCategoryId)
                        }
                        className={styles.fieldInput}
                      >
                        {WASTE_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="weigh-kg" className={styles.fieldLabel}>
                        Berat (kg)
                      </label>
                      <input
                        id="weigh-kg"
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={weighKgInput}
                        onChange={(e) => setWeighKgInput(e.target.value)}
                        placeholder="Contoh: 3.5"
                        className={styles.fieldInput}
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="weigh-note" className={styles.fieldLabel}>
                      Catatan / Lokasi Penimbangan
                    </label>
                    <input
                      id="weigh-note"
                      type="text"
                      value={weighNote}
                      onChange={(e) => setWeighNote(e.target.value)}
                      placeholder="Contoh: Botol bersih bank sampah RT 02"
                      className={styles.fieldInput}
                    />
                  </div>

                  {weighError && (
                    <p role="alert" className={styles.errorText}>
                      {weighError}
                    </p>
                  )}

                  <div className={styles.formActions}>
                    <button type="submit" className={styles.primaryBtn}>
                      Simpan Catatan Timbangan
                    </button>
                  </div>
                </form>
              </div>

              <div className={styles.surfacePanel}>
                <div className={styles.panelHeaderSplit}>
                  <div>
                    <h3 className={styles.panelHeading}>
                      Riwayat Timbangan Sampah
                    </h3>
                    <p className={styles.panelLead}>
                      Tersimpan di browser ini dan siap diekspor ke CSV.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={weighLogs.length === 0}
                    onClick={handleExportWeighCsv}
                  >
                    Unduh CSV
                  </button>
                </div>

                <div
                  className={styles.filterGroup}
                  role="group"
                  aria-label="Filter riwayat timbangan RW"
                >
                  {(["Semua", "RW 08", "RW 09", "RW 10", "RW 11"] as const).map(
                    (rwItem) => (
                      <button
                        key={rwItem}
                        type="button"
                        aria-pressed={weighRwFilter === rwItem}
                        onClick={() => setWeighRwFilter(rwItem)}
                        className={`${styles.filterChip} ${
                          weighRwFilter === rwItem
                            ? styles.filterChipActive
                            : ""
                        }`}
                      >
                        {rwItem}
                      </button>
                    ),
                  )}
                </div>

                {filteredWeighLogs.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <h4 className={styles.emptyTitle}>
                      Belum ada catatan timbangan sampah
                    </h4>
                    <p className={styles.emptyDesc}>
                      Catat hasil penimbangan sampah warga (kg) menggunakan
                      formulir di sebelah kiri untuk mulai merekam progres
                      lapangan secara jujur.
                    </p>
                  </div>
                ) : (
                  <div className={styles.tableScrollWrap}>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>RW</th>
                          <th>Kategori</th>
                          <th>Berat</th>
                          <th>Catatan</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredWeighLogs.map((log) => (
                          <tr key={log.id}>
                            <td>{log.dateIso}</td>
                            <td>{log.rw}</td>
                            <td>{log.category}</td>
                            <td>{log.weightKg.toFixed(1)} kg</td>
                            <td>{log.note || "-"}</td>
                            <td>
                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={() => removeWeighLog(log.id)}
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DATA WARGA (MODULE 6) */}
        {activeTab === "warga" && (
          <div
            role="tabpanel"
            id="ops-panel-warga"
            aria-labelledby="ops-tab-warga"
            className={styles.opsPanelBody}
          >
            <div className={styles.opsTwoColGrid}>
              <div className={styles.surfacePanel}>
                <h3 className={styles.panelHeading}>
                  Tambah Data Warga Terdampak
                </h3>
                <p className={styles.panelLead}>
                  Simpan inisial/nama perwakilan KK dan partisipasi edukasi
                  secara aman di perangkat petugas.
                </p>

                <form
                  onSubmit={handleAddResident}
                  className={styles.draftFormCompact}
                  noValidate
                >
                  <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="res-name" className={styles.fieldLabel}>
                        Nama / Perwakilan KK
                      </label>
                      <input
                        id="res-name"
                        type="text"
                        value={residentName}
                        onChange={(e) => setResidentName(e.target.value)}
                        placeholder="Contoh: Ibu Rina"
                        className={styles.fieldInput}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="res-rw" className={styles.fieldLabel}>
                        Wilayah RW
                      </label>
                      <select
                        id="res-rw"
                        value={residentRw}
                        onChange={(e) =>
                          setResidentRw(e.target.value as RwCode)
                        }
                        className={styles.fieldInput}
                      >
                        {RW_ZONES.map((zone) => (
                          <option key={zone.id} value={zone.code}>
                            {zone.code} ({zone.pjName})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="res-rt" className={styles.fieldLabel}>
                        Nomor RT
                      </label>
                      <input
                        id="res-rt"
                        type="text"
                        value={residentRt}
                        onChange={(e) => setResidentRt(e.target.value)}
                        placeholder="Contoh: RT 03"
                        className={styles.fieldInput}
                      />
                    </div>
                  </div>

                  <div className={styles.checkboxRow}>
                    <input
                      id="res-joined"
                      type="checkbox"
                      checked={residentJoined}
                      onChange={(e) => setResidentJoined(e.target.checked)}
                      className={styles.checkboxInput}
                    />
                    <label
                      htmlFor="res-joined"
                      className={styles.checkboxLabel}
                    >
                      Sudah mengikuti sosialisasi pilah sampah rumah tangga
                    </label>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="res-note" className={styles.fieldLabel}>
                      Catatan Tindak Lanjut
                    </label>
                    <input
                      id="res-note"
                      type="text"
                      value={residentNote}
                      onChange={(e) => setResidentNote(e.target.value)}
                      placeholder="Contoh: Meminta stiker tempat sampah terpilah"
                      className={styles.fieldInput}
                    />
                  </div>

                  {residentError && (
                    <p role="alert" className={styles.errorText}>
                      {residentError}
                    </p>
                  )}

                  <div className={styles.formActions}>
                    <button type="submit" className={styles.primaryBtn}>
                      Simpan Data Warga
                    </button>
                  </div>
                </form>
              </div>

              <div className={styles.surfacePanel}>
                <div className={styles.panelHeaderSplit}>
                  <div>
                    <h3 className={styles.panelHeading}>
                      Daftar Warga ({residents.length} Terdata)
                    </h3>
                    <p className={styles.panelLead}>
                      Cari berdasarkan nama, nomor RT, atau saring per RW.
                    </p>
                  </div>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={residents.length === 0}
                    onClick={handleExportResidentsCsv}
                  >
                    Unduh CSV
                  </button>
                </div>

                <div className={styles.searchFilterRow}>
                  <div className={styles.fieldGroup}>
                    <label htmlFor="res-search" className={styles.fieldLabel}>
                      Cari Nama atau RT
                    </label>
                    <input
                      id="res-search"
                      type="search"
                      value={residentSearch}
                      onChange={(e) => setResidentSearch(e.target.value)}
                      placeholder="Ketik nama warga atau RT..."
                      className={styles.fieldInput}
                    />
                  </div>

                  <div
                    className={styles.filterGroup}
                    role="group"
                    aria-label="Filter warga berdasarkan RW"
                  >
                    {(
                      ["Semua", "RW 08", "RW 09", "RW 10", "RW 11"] as const
                    ).map((rwItem) => (
                      <button
                        key={rwItem}
                        type="button"
                        aria-pressed={residentRwFilter === rwItem}
                        onClick={() => setResidentRwFilter(rwItem)}
                        className={`${styles.filterChip} ${
                          residentRwFilter === rwItem
                            ? styles.filterChipActive
                            : ""
                        }`}
                      >
                        {rwItem}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredResidents.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <h4 className={styles.emptyTitle}>
                      Belum ada data warga tercatat
                    </h4>
                    <p className={styles.emptyDesc}>
                      Tambahkan pendataan warga hasil kunjungan RW 08 sampai RW
                      11 melalui formulir di sebelah kiri.
                    </p>
                  </div>
                ) : (
                  <div className={styles.tableScrollWrap}>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>Nama / KK</th>
                          <th>Wilayah</th>
                          <th>Status Pilah Sampah</th>
                          <th>Catatan</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredResidents.map((item) => (
                          <tr key={item.id}>
                            <td>{item.householdHead}</td>
                            <td>
                              {item.rw} / {item.rt}
                            </td>
                            <td>
                              <span
                                className={
                                  item.wasteProgramJoined
                                    ? styles.statusBadgeSuccess
                                    : styles.statusBadgeMuted
                                }
                              >
                                {item.wasteProgramJoined
                                  ? "Ikut Pilah Sampah"
                                  : "Terdata"}
                              </span>
                            </td>
                            <td>{item.note || "-"}</td>
                            <td>
                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={() => removeResidentRecord(item.id)}
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BACKUP PRESENSI (MODULE 4 · SQLITE STATIS) */}
        {activeTab === "presensi" && (
          <div
            role="tabpanel"
            id="ops-panel-presensi"
            aria-labelledby="ops-tab-presensi"
            className={styles.opsPanelBody}
          >
            <div className={styles.opsTwoColGrid}>
              <div className={styles.surfacePanel}>
                <div className={styles.panelHeaderSplit}>
                  <div>
                    <h3 className={styles.panelHeading}>
                      {editingAttendanceId
                        ? "Perbarui Sesi Presensi"
                        : "Formulir Presensi Harian"}
                    </h3>
                    <p className={styles.panelLead}>
                      {editingAttendanceId
                        ? "Menyimpan akan memperbarui baris sesi yang dipilih di dalam database SQLite statis, bukan mengganti seluruh data."
                        : "Catat kehadiran ke-11 anggota; jika tanggal & agenda sama, baris otomatis diperbarui."}
                    </p>
                  </div>
                  <div className={styles.actionRowWrap}>
                    {editingAttendanceId && (
                      <button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={handleCancelEditAttendance}
                      >
                        Batal Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      onClick={handleMarkAllPresent}
                    >
                      Tandai Semua Hadir
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveAttendance}
                  className={styles.draftFormCompact}
                  noValidate
                >
                  <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="att-date" className={styles.fieldLabel}>
                        Tanggal
                      </label>
                      <input
                        id="att-date"
                        type="date"
                        value={presensiDate}
                        onChange={(e) => setPresensiDate(e.target.value)}
                        className={styles.fieldInput}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="att-recorder"
                        className={styles.fieldLabel}
                      >
                        Pencatat Presensi
                      </label>
                      <select
                        id="att-recorder"
                        value={presensiRecorder}
                        onChange={(e) => setPresensiRecorder(e.target.value)}
                        className={styles.fieldInput}
                      >
                        {TEAM_MEMBERS.map((member) => (
                          <option key={member.id} value={member.name}>
                            {member.name} ({member.primaryRole})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="att-activity" className={styles.fieldLabel}>
                      Nama Kegiatan / Sesi
                    </label>
                    <input
                      id="att-activity"
                      type="text"
                      value={presensiActivity}
                      onChange={(e) => setPresensiActivity(e.target.value)}
                      placeholder="Contoh: Edukasi Pilah Sampah & Posko RW 09"
                      className={styles.fieldInput}
                    />
                  </div>

                  <div className={styles.attendanceChecklist}>
                    {TEAM_MEMBERS.map((member) => {
                      const selectId = `att-status-${member.id}`;
                      return (
                        <div
                          key={member.id}
                          className={styles.attendanceMemberRow}
                        >
                          <label htmlFor={selectId} className={styles.attLabel}>
                            <strong>{member.name}</strong>
                            <span>{member.primaryRole}</span>
                          </label>
                          <select
                            id={selectId}
                            value={presensiStatuses[member.id] ?? "Hadir"}
                            onChange={(e) =>
                              setPresensiStatuses((prev) => ({
                                ...prev,
                                [member.id]: e.target.value as AttendanceStatus,
                              }))
                            }
                            className={styles.attSelect}
                          >
                            <option value="Hadir">Hadir</option>
                            <option value="Izin">Izin</option>
                            <option value="Berhalangan">Berhalangan</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>

                  {presensiError && (
                    <p role="alert" className={styles.errorText}>
                      {presensiError}
                    </p>
                  )}

                  <div className={styles.formActions}>
                    <button type="submit" className={styles.primaryBtn}>
                      {editingAttendanceId
                        ? "Perbarui Baris Sesi Ini"
                        : "Simpan Backup Presensi"}
                    </button>
                  </div>
                </form>
              </div>

              <div className={styles.surfacePanel}>
                <div className={styles.panelHeaderSplit}>
                  <div>
                    <h3 className={styles.panelHeading}>
                      Arsip Presensi Terpadu ({attendanceRecords.length} Sesi)
                    </h3>
                    <p className={styles.panelLead}>
                      Tersimpan otomatis ke database SQLite statis
                      (kkn03.sqlite) dan ditampilkan utuh ke 1 tabel CSV di
                      bawah tanpa perlu memasukkan tautan atau token.
                    </p>
                  </div>
                  <div className={styles.actionRowWrap}>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      disabled={attendanceRecords.length === 0}
                      onClick={handleExportAttendanceCsv}
                    >
                      Unduh CSV Presensi
                    </button>
                  </div>
                </div>

                {attendanceRecords.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <h4 className={styles.emptyTitle}>
                      Belum ada arsip backup presensi
                    </h4>
                    <p className={styles.emptyDesc}>
                      Catat kehadiran 11 anggota di sebelah kiri atau gunakan
                      Gabung .sqlite / .csv pada panel database di atas.
                    </p>
                  </div>
                ) : (
                  <div className={styles.attendanceHistoryList}>
                    {attendanceRecords.map((rec) => {
                      const hadirCount = rec.entries.filter(
                        (e) => e.status === "Hadir",
                      ).length;
                      const izinNames = rec.entries
                        .filter((e) => e.status === "Izin")
                        .map(
                          (e) =>
                            TEAM_MEMBERS.find((m) => m.id === e.memberId)
                              ?.name ?? e.memberId,
                        );
                      const absentNames = rec.entries
                        .filter((e) => e.status === "Berhalangan")
                        .map(
                          (e) =>
                            TEAM_MEMBERS.find((m) => m.id === e.memberId)
                              ?.name ?? e.memberId,
                        );

                      return (
                        <article key={rec.id} className={styles.draftCard}>
                          <div className={styles.draftCardTop}>
                            <span className={styles.rwPill}>{rec.dateIso}</span>
                            <div className={styles.actionRowWrap}>
                              <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={() => handleStartEditAttendance(rec)}
                              >
                                Edit / Perbarui
                              </button>
                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={() => removeAttendanceBackup(rec.id)}
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                          <h4 className={styles.draftTitle}>{rec.activity}</h4>
                          <p className={styles.draftMeta}>
                            Dicatat oleh {rec.recordedBy} · Diperbarui{" "}
                            {formatUpdatedTimestamp(
                              rec.updatedAtIso,
                              rec.dateIso,
                            )}{" "}
                            · Hadir {hadirCount} · Izin {izinNames.length} ·
                            Berhalangan {absentNames.length}
                          </p>
                          {(izinNames.length > 0 || absentNames.length > 0) && (
                            <p className={styles.wasteBodyText}>
                              {izinNames.length > 0
                                ? `Izin: ${izinNames.join(", ")}. `
                                : ""}
                              {absentNames.length > 0
                                ? `Berhalangan: ${absentNames.join(", ")}.`
                                : ""}
                            </p>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Rekap Simpel & Bar Grafik Kehadiran 11 Anggota */}
            <div className={styles.surfacePanel} style={{ marginTop: 20 }}>
              <div className={styles.panelHeaderSplit}>
                <div>
                  <h3 className={styles.panelHeading}>
                    Rekap Simpel &amp; Bar Grafik Kehadiran (
                    {attendanceRecords.length} Sesi)
                  </h3>
                  <p className={styles.panelLead}>
                    Persentase kehadiran, izin, dan berhalangan untuk ke-11
                    anggota dari seluruh sesi presensi yang tersinkron.
                  </p>
                </div>

                <div className={styles.actionRowWrap}>
                  <button
                    type="button"
                    aria-pressed={recapSortByRate}
                    className={`${styles.filterChip} ${
                      recapSortByRate ? styles.filterChipActive : ""
                    }`}
                    onClick={() => setRecapSortByRate((prev) => !prev)}
                  >
                    {recapSortByRate
                      ? "Urutan: Kehadiran Tertinggi"
                      : "Urutan: Bawaan Tim"}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={attendanceRecords.length === 0}
                    onClick={handleExportAttendanceRecapCsv}
                  >
                    Unduh Rekap (.csv)
                  </button>
                </div>
              </div>

              <div className={styles.attRecapKpiGrid}>
                <div className={styles.attRecapKpiCard}>
                  <span className={styles.attRecapKpiLabel}>Total Sesi</span>
                  <strong className={styles.attRecapKpiVal}>
                    {attendanceRecords.length}
                  </strong>
                </div>
                <div className={styles.attRecapKpiCard}>
                  <span className={styles.attRecapKpiLabel}>Total Hadir</span>
                  <strong
                    className={`${styles.attRecapKpiVal} ${styles.attValGreen}`}
                  >
                    {totalHadirAll}
                  </strong>
                </div>
                <div className={styles.attRecapKpiCard}>
                  <span className={styles.attRecapKpiLabel}>
                    Izin / Berhalangan
                  </span>
                  <strong className={styles.attRecapKpiVal}>
                    {totalIzinAll} / {totalAbsentAll}
                  </strong>
                </div>
                <div className={styles.attRecapKpiCard}>
                  <span className={styles.attRecapKpiLabel}>
                    Rata-rata Kehadiran
                  </span>
                  <strong className={styles.attRecapKpiVal}>
                    {overallPresenceRate}%
                  </strong>
                </div>
              </div>

              <div
                className={styles.attLegendRow}
                aria-label="Keterangan warna grafik"
              >
                <span className={styles.attLegendItem}>
                  <span
                    className={`${styles.attLegendDot} ${styles.attSegHadir}`}
                  />
                  <span>Hadir</span>
                </span>
                <span className={styles.attLegendItem}>
                  <span
                    className={`${styles.attLegendDot} ${styles.attSegIzin}`}
                  />
                  <span>Izin</span>
                </span>
                <span className={styles.attLegendItem}>
                  <span
                    className={`${styles.attLegendDot} ${styles.attSegAbsent}`}
                  />
                  <span>Berhalangan</span>
                </span>
              </div>

              <div
                className={styles.attBarList}
                role="list"
                aria-label="Grafik batang kehadiran 11 anggota KKN 03"
              >
                {sortedRecapRows.map((row) => {
                  const hadirPct =
                    row.total > 0 ? (row.hadir / row.total) * 100 : 0;
                  const izinPct =
                    row.total > 0 ? (row.izin / row.total) * 100 : 0;
                  const absentPct =
                    row.total > 0 ? (row.berhalangan / row.total) * 100 : 0;

                  return (
                    <div
                      key={`recap-${row.id}`}
                      role="listitem"
                      className={styles.attBarRow}
                    >
                      <div className={styles.attBarHeader}>
                        <div className={styles.attBarMember}>
                          <strong className={styles.attBarName}>
                            {row.name}
                          </strong>
                          <span className={styles.attBarRole}>{row.role}</span>
                        </div>
                        <div className={styles.attBarNumbers}>
                          <strong className={styles.attBarPct}>
                            {row.rate}%
                          </strong>
                          <span className={styles.attBarCounts}>
                            H {row.hadir} · I {row.izin} · B {row.berhalangan}
                          </span>
                        </div>
                      </div>

                      <div
                        role="img"
                        aria-label={`${row.name}: ${row.hadir} Hadir, ${row.izin} Izin, ${row.berhalangan} Berhalangan dari ${row.total} sesi (${row.rate}%)`}
                        className={styles.attBarTrack}
                      >
                        {row.total > 0 ? (
                          <>
                            {row.hadir > 0 && (
                              <span
                                className={`${styles.attBarSeg} ${styles.attSegHadir}`}
                                style={{ width: `${hadirPct}%` }}
                              />
                            )}
                            {row.izin > 0 && (
                              <span
                                className={`${styles.attBarSeg} ${styles.attSegIzin}`}
                                style={{ width: `${izinPct}%` }}
                              />
                            )}
                            {row.berhalangan > 0 && (
                              <span
                                className={`${styles.attBarSeg} ${styles.attSegAbsent}`}
                                style={{ width: `${absentPct}%` }}
                              />
                            )}
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Full 16-Column Live 1-CSV Preview Table */}
            <div className={styles.surfacePanel} style={{ marginTop: 20 }}>
              <div className={styles.panelHeaderSplit}>
                <div>
                  <h3 className={styles.panelHeading}>
                    Tabel Lengkap 1 File CSV: presensi-kkn03.csv (
                    {attendanceRecords.length} Baris)
                  </h3>
                  <p className={styles.panelLead}>
                    Seluruh kolom tanggal, waktu update, agenda, pencatat, serta
                    status ke-11 anggota ditarik otomatis dari spreadsheet
                    online bersama (presensi-kkn03) setiap 30 detik agar semua
                    HP selalu melihat baris terbaru tanpa membuat file baru.
                  </p>
                </div>

                <div className={styles.actionRowWrap}>
                  <a
                    href={ONLINE_SPREADSHEET.editUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.secondaryBtn}
                    style={{ textDecoration: "none" }}
                  >
                    <span>Edit di Spreadsheet Online</span>
                    <ExternalArrowIcon />
                  </a>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    aria-expanded={showRawCsv}
                    onClick={() => setShowRawCsv((prev) => !prev)}
                  >
                    {showRawCsv ? "Tutup Teks CSV" : "Lihat Teks CSV"}
                  </button>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={attendanceRecords.length === 0}
                    onClick={handleOverwriteLocalCsv}
                  >
                    Timpa 1 File CSV Lokal
                  </button>
                </div>
              </div>

              <div className={styles.tableScrollWrap}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Update Terakhir</th>
                      <th>Kegiatan</th>
                      <th>Pencatat</th>
                      {TEAM_MEMBERS.map((member) => (
                        <th key={member.id}>{member.name}</th>
                      ))}
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceRecords.length === 0 ? (
                      <tr>
                        <td colSpan={4 + TEAM_MEMBERS.length + 1}>
                          Belum ada baris sesi di tabel presensi-kkn03.csv.
                          Simpan sesi lewat formulir di atas untuk langsung
                          mengisi tabel ini.
                        </td>
                      </tr>
                    ) : (
                      attendanceRecords.map((rec) => (
                        <tr key={`csv-${rec.id}`}>
                          <td>{rec.dateIso}</td>
                          <td>
                            {formatUpdatedTimestamp(
                              rec.updatedAtIso,
                              rec.dateIso,
                            )}
                          </td>
                          <td>{rec.activity}</td>
                          <td>{rec.recordedBy}</td>
                          {TEAM_MEMBERS.map((member) => {
                            const status =
                              rec.entries.find((e) => e.memberId === member.id)
                                ?.status ?? "Hadir";
                            const badgeClass =
                              status === "Hadir"
                                ? styles.statusBadgeSuccess
                                : status === "Izin"
                                  ? styles.statusBadgeAmber
                                  : styles.statusBadgeError;
                            return (
                              <td key={`${rec.id}-${member.id}`}>
                                <span className={badgeClass}>{status}</span>
                              </td>
                            );
                          })}
                          <td>
                            <button
                              type="button"
                              className={styles.secondaryBtn}
                              onClick={() => handleStartEditAttendance(rec)}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {showRawCsv && (
                <pre
                  aria-label="Isi teks mentah file presensi-kkn03.csv"
                  className={styles.csvRawPre}
                >
                  {serializeAttendanceCsv(attendanceRecords)}
                </pre>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: BAHAN BUAT LAPORAN (MODULE 3) */}
        {activeTab === "laporan" && (
          <div
            role="tabpanel"
            id="ops-panel-laporan"
            aria-labelledby="ops-tab-laporan"
            className={styles.opsPanelBody}
          >
            <div className={styles.opsTwoColGrid}>
              <div className={styles.surfacePanel}>
                <h3 className={styles.panelHeading}>
                  Tambah Bahan Penyusunan Laporan
                </h3>
                <p className={styles.panelLead}>
                  Kumpulkan ringkasan capaian per kegiatan atau berita acara RW
                  untuk diolah ke laporan akhir KKN.
                </p>

                <form
                  onSubmit={handleAddReportMaterial}
                  className={styles.draftFormCompact}
                  noValidate
                >
                  <div className={styles.fieldGroup}>
                    <label htmlFor="rep-title" className={styles.fieldLabel}>
                      Judul Bahan Laporan
                    </label>
                    <input
                      id="rep-title"
                      type="text"
                      value={reportTitle}
                      onChange={(e) => setReportTitle(e.target.value)}
                      placeholder="Contoh: Hasil Sosialisasi Pemilahan RW 09"
                      className={styles.fieldInput}
                    />
                  </div>

                  <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="rep-cat" className={styles.fieldLabel}>
                        Bagian Laporan
                      </label>
                      <select
                        id="rep-cat"
                        value={reportCategory}
                        onChange={(e) => setReportCategory(e.target.value)}
                        className={styles.fieldInput}
                      >
                        {REPORT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="rep-rw" className={styles.fieldLabel}>
                        Wilayah RW
                      </label>
                      <select
                        id="rep-rw"
                        value={reportRw}
                        onChange={(e) =>
                          setReportRw(e.target.value as RwCode | "Semua RW")
                        }
                        className={styles.fieldInput}
                      >
                        <option value="Semua RW">Semua RW</option>
                        {RW_ZONES.map((zone) => (
                          <option key={zone.id} value={zone.code}>
                            {zone.code} ({zone.pjName})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="rep-summary" className={styles.fieldLabel}>
                      Ringkasan Data &amp; Narasi Laporan
                    </label>
                    <textarea
                      id="rep-summary"
                      rows={4}
                      value={reportSummary}
                      onChange={(e) => setReportSummary(e.target.value)}
                      placeholder="Tuliskan pokok bahasan, kendala di lapangan, atau angka riil yang akan dimasukkan ke bab laporan..."
                      className={styles.fieldTextarea}
                    />
                  </div>

                  {reportError && (
                    <p role="alert" className={styles.errorText}>
                      {reportError}
                    </p>
                  )}

                  <div className={styles.formActions}>
                    <button type="submit" className={styles.primaryBtn}>
                      Simpan Bahan Laporan
                    </button>
                  </div>
                </form>
              </div>

              <div className={styles.surfacePanel}>
                <div className={styles.panelHeaderSplit}>
                  <div>
                    <h3 className={styles.panelHeading}>
                      Daftar Bahan Laporan ({reportMaterials.length})
                    </h3>
                    <p className={styles.panelLead}>
                      Ekspor ke Markdown (.md) untuk langsung disalin ke dokumen
                      laporan resmi KKN 03.
                    </p>
                  </div>
                  <div className={styles.actionRowWrap}>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={handleExportReportsMarkdown}
                    >
                      Unduh Markdown (.md)
                    </button>
                  </div>
                </div>

                {reportMaterials.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <h4 className={styles.emptyTitle}>
                      Belum ada draf bahan laporan tersimpan
                    </h4>
                    <p className={styles.emptyDesc}>
                      Catat poin narasi, catatan RW, maupun lampiran data nyata
                      agar penyusunan laporan akhir Kelompok 3 lebih cepat.
                      Rekapitulasi dari Timbangan Sampah ({weighLogs.length}),
                      Data Warga ({residents.length}), dan Presensi (
                      {attendanceRecords.length}) ikut otomatis disertakan saat
                      ekspor Markdown.
                    </p>
                  </div>
                ) : (
                  <div className={styles.attendanceHistoryList}>
                    {reportMaterials.map((item) => (
                      <article key={item.id} className={styles.draftCard}>
                        <div className={styles.draftCardTop}>
                          <span className={styles.rwPill}>{item.rw}</span>
                          <div className={styles.actionRowWrap}>
                            <button
                              type="button"
                              className={styles.filterChip}
                              onClick={() => handleToggleReportStatus(item.id)}
                            >
                              {item.status}
                            </button>
                            <button
                              type="button"
                              className={styles.deleteBtn}
                              onClick={() => removeReportMaterial(item.id)}
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                        <h4 className={styles.draftTitle}>{item.title}</h4>
                        <p className={styles.draftMeta}>{item.category}</p>
                        <p className={styles.wasteBodyText}>{item.summary}</p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
