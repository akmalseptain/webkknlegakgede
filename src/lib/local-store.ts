import {
  type DayOfWeek,
  ONLINE_SPREADSHEET,
  type RwCode,
  TEAM_MEMBERS,
  type WasteCategoryId,
} from "@/data/kkn-data";
import {
  downloadBinaryFile,
  exportActiveSqliteBytes,
  hasCloudSyncEndpoint,
  initializeStaticSqlite,
  mergeAttendanceRowsIntoActiveSqlite,
  type MergeSummary,
  mergeSqliteFileBytes,
  runSqliteMutation,
  setCloudPushListener,
  type SqliteDbStatus,
  type SqliteTablesSnapshot,
  syncCloudEndpointSnapshot,
  syncStaticSqliteFromServer,
} from "./sqlite-db";

export { downloadBinaryFile, hasCloudSyncEndpoint };

export type ThemeMode = "light" | "dark";

export interface LocalScheduleDraft {
  id: string;
  title: string;
  rw: "RW 08" | "RW 09" | "RW 10" | "RW 11" | "Semua RW";
  dayTime: string;
  location: string;
  pic: string;
}

export interface CourseScheduleItem {
  id: string;
  memberId: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  courseName: string;
  mode: "Kampus" | "Daring";
}

export interface WasteWeighLog {
  id: string;
  dateIso: string;
  rw: RwCode;
  category: WasteCategoryId;
  weightKg: number;
  note: string;
}

export interface ResidentRecord {
  id: string;
  householdHead: string;
  rw: RwCode;
  rt: string;
  wasteProgramJoined: boolean;
  note: string;
}

export type AttendanceStatus = "Hadir" | "Izin" | "Berhalangan";

export interface AttendanceEntry {
  memberId: string;
  status: AttendanceStatus;
}

export interface AttendanceBackupRecord {
  id: string;
  dateIso: string;
  activity: string;
  recordedBy: string;
  updatedAtIso?: string;
  entries: AttendanceEntry[];
}

export interface ReportMaterialItem {
  id: string;
  title: string;
  category: string;
  rw: RwCode | "Semua RW";
  status: "Draf" | "Siap Disusun";
  summary: string;
}

const THEME_KEY = "kkn-theme";
const LEGACY_KEYS = {
  drafts: "kkn-schedule-drafts",
  courses: "kkn-kuliah-v1",
  weighLogs: "kkn-timbangan-v1",
  residents: "kkn-warga-v1",
  attendance: "kkn-presensi-v1",
  reports: "kkn-laporan-v1",
} as const;

const EMPTY_DRAFTS: LocalScheduleDraft[] = [];
const EMPTY_COURSES: CourseScheduleItem[] = [];
const EMPTY_WEIGH: WasteWeighLog[] = [];
const EMPTY_RESIDENTS: ResidentRecord[] = [];
const EMPTY_ATTENDANCE: AttendanceBackupRecord[] = [];
const EMPTY_REPORTS: ReportMaterialItem[] = [];

let draftsCache: LocalScheduleDraft[] = EMPTY_DRAFTS;
let coursesCache: CourseScheduleItem[] = EMPTY_COURSES;
let weighLogsCache: WasteWeighLog[] = EMPTY_WEIGH;
let residentsCache: ResidentRecord[] = EMPTY_RESIDENTS;
let attendanceCache: AttendanceBackupRecord[] = EMPTY_ATTENDANCE;
let reportMaterialsCache: ReportMaterialItem[] = EMPTY_REPORTS;

let sqliteStatus: SqliteDbStatus = "loading";
let sqliteNote = "Memuat database SQLite statis (kkn03.sqlite)...";

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

export function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getThemeSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

export function getThemeServerSnapshot(): ThemeMode {
  return "light";
}

export function toggleThemeMode(): ThemeMode {
  const current = getThemeSnapshot();
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage may be disabled in private browsing; DOM attribute still updates.
  }
  document.documentElement.setAttribute("data-theme", next);
  notifyListeners();
  return next;
}

function applySnapshot(snapshot: SqliteTablesSnapshot) {
  draftsCache = snapshot.drafts;
  coursesCache = snapshot.courses;
  weighLogsCache = snapshot.weighLogs;
  residentsCache = snapshot.residents;
  attendanceCache = snapshot.attendanceRecords;
  reportMaterialsCache = snapshot.reportMaterials;
}

function migrateLegacyLocalStorageIfPresent(): boolean {
  if (typeof window === "undefined") return false;
  let migrated = false;
  const readLegacy = <T>(key: string): T[] => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  };

  for (const item of readLegacy<LocalScheduleDraft>(LEGACY_KEYS.drafts)) {
    if (!draftsCache.some((d) => d.id === item.id)) {
      addScheduleDraft(item);
      migrated = true;
    }
  }
  for (const item of readLegacy<CourseScheduleItem>(LEGACY_KEYS.courses)) {
    if (!coursesCache.some((c) => c.id === item.id)) {
      addCourseSchedule(item);
      migrated = true;
    }
  }
  for (const item of readLegacy<WasteWeighLog>(LEGACY_KEYS.weighLogs)) {
    if (!weighLogsCache.some((w) => w.id === item.id)) {
      addWeighLog(item);
      migrated = true;
    }
  }
  for (const item of readLegacy<ResidentRecord>(LEGACY_KEYS.residents)) {
    if (!residentsCache.some((r) => r.id === item.id)) {
      addResidentRecord(item);
      migrated = true;
    }
  }
  for (const item of readLegacy<AttendanceBackupRecord>(
    LEGACY_KEYS.attendance,
  )) {
    if (!attendanceCache.some((a) => a.id === item.id)) {
      upsertAttendanceBackup(item);
      migrated = true;
    }
  }
  for (const item of readLegacy<ReportMaterialItem & { driveLink?: string }>(
    LEGACY_KEYS.reports,
  )) {
    if (!reportMaterialsCache.some((r) => r.id === item.id)) {
      addReportMaterial({
        id: item.id,
        title: item.title,
        category: item.category,
        rw: item.rw,
        status: item.status,
        summary: item.summary,
      });
      migrated = true;
    }
  }

  try {
    Object.values(LEGACY_KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore restricted storage cleanup errors.
  }
  return migrated;
}

let onlineSheetConnected = false;

async function fetchStaticAttendanceCsvRowsSafe(): Promise<
  AttendanceBackupRecord[]
> {
  try {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    const res = await fetch(`${basePath}/presensi-kkn03.csv`, {
      cache: "no-store",
    });
    if (!res.ok) return [];
    const text = await res.text();
    return parseAttendanceCsv(text);
  } catch {
    return [];
  }
}

async function fetchOnlineSheetCsvRowsSafe(): Promise<{
  reachable: boolean;
  rows: AttendanceBackupRecord[];
}> {
  const candidates = [
    ONLINE_SPREADSHEET.csvUrl,
    ONLINE_SPREADSHEET.fallbackCsvUrl,
  ];
  let anyReachable = false;
  for (const baseUrl of candidates) {
    try {
      const res = await fetch(`${baseUrl}&t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) continue;
      anyReachable = true;
      const text = await res.text();
      try {
        const rows = parseAttendanceCsv(text);
        return { reachable: true, rows };
      } catch {
        // Tab header differs (for example Timbangan tab at index 0); try next candidate.
      }
    } catch {
      // Network/transient failure on this candidate; try next candidate.
    }
  }
  return { reachable: anyReachable, rows: [] };
}

function getReadyModeNote(): string {
  if (hasCloudSyncEndpoint()) {
    return "Integrasi 2 Arah Web <-> Spreadsheet Online (presensi-kkn03) aktif: Simpan, Edit, & Hapus langsung tersimpan dan terlihat di semua perangkat.";
  }
  if (onlineSheetConnected) {
    return "Spreadsheet Online (presensi-kkn03) & SQLite Statis aktif: tabel 1 CSV menarik pembaruan dari spreadsheet bersama setiap 30 detik.";
  }
  return "Mode Statis Peramban (kkn03.sqlite & presensi-kkn03.csv): tersimpan otomatis di peramban ini dan terhubung ke Spreadsheet Online tim.";
}

export async function initPortalSqlite(): Promise<void> {
  if (typeof window === "undefined") return;
  if (sqliteStatus === "ready") return;
  sqliteStatus = "loading";
  sqliteNote =
    "Memuat SQLite statis (kkn03.sqlite) & Spreadsheet Online (presensi-kkn03)...";
  notifyListeners();

  setCloudPushListener((event, mergedSnapshot) => {
    if (mergedSnapshot) {
      applySnapshot(mergedSnapshot);
    }
    if (event === "syncing") {
      sqliteNote =
        "Mengirim pembaruan web ke Spreadsheet Online (presensi-kkn03)...";
    } else if (event === "synced") {
      sqliteNote =
        "Tersinkron ke Spreadsheet Online (presensi-kkn03): semua perangkat melihat versi terbaru.";
    } else if (event === "error") {
      sqliteNote =
        "Tersimpan di perangkat ini; pengiriman ke Spreadsheet Online tertunda (cek koneksi lalu tekan Sinkron DB Statis).";
    }
    notifyListeners();
  });

  try {
    let snapshot = await initializeStaticSqlite();
    const [staticCsvRows, onlineSheet] = await Promise.all([
      fetchStaticAttendanceCsvRowsSafe(),
      fetchOnlineSheetCsvRowsSafe(),
    ]);
    onlineSheetConnected = onlineSheet.reachable;
    const combinedRows = [...staticCsvRows, ...onlineSheet.rows];
    if (combinedRows.length > 0) {
      const merged = await mergeAttendanceRowsIntoActiveSqlite(combinedRows, {
        preserveNewerLocal: true,
        skipCloudPush: true,
      });
      snapshot = merged.snapshot;
    }
    applySnapshot(snapshot);
    migrateLegacyLocalStorageIfPresent();
    sqliteStatus = "ready";
    sqliteNote = getReadyModeNote();
  } catch {
    sqliteStatus = "error";
    sqliteNote =
      "Gagal memuat database SQLite statis (kkn03.sqlite). Periksa koneksi lalu muat ulang.";
  }
  notifyListeners();
}

export async function pollOnlineSpreadsheetUpdates(): Promise<MergeSummary> {
  if (typeof window === "undefined") return { added: 0, updated: 0 };
  if (sqliteStatus !== "ready") return { added: 0, updated: 0 };

  let totalAdded = 0;
  let totalUpdated = 0;

  if (hasCloudSyncEndpoint()) {
    const remoteRes = await syncCloudEndpointSnapshot();
    if (
      remoteRes &&
      (remoteRes.summary.added > 0 || remoteRes.summary.updated > 0)
    ) {
      applySnapshot(remoteRes.snapshot);
      totalAdded += remoteRes.summary.added;
      totalUpdated += remoteRes.summary.updated;
    }
  }

  const onlineSheet = await fetchOnlineSheetCsvRowsSafe();
  const wasConnected = onlineSheetConnected;
  if (onlineSheet.reachable) {
    onlineSheetConnected = true;
    if (onlineSheet.rows.length > 0) {
      const merged = await mergeAttendanceRowsIntoActiveSqlite(
        onlineSheet.rows,
        {
          preserveNewerLocal: true,
          skipCloudPush: true,
        },
      );
      if (merged.summary.added > 0 || merged.summary.updated > 0) {
        applySnapshot(merged.snapshot);
        totalAdded += merged.summary.added;
        totalUpdated += merged.summary.updated;
      }
    }
  }

  if (totalAdded > 0 || totalUpdated > 0) {
    sqliteNote = `Sinkron Spreadsheet Online: ${totalAdded} ditambah, ${totalUpdated} diperbarui.`;
    notifyListeners();
    return { added: totalAdded, updated: totalUpdated };
  }

  if (!wasConnected && onlineSheetConnected) {
    sqliteNote = getReadyModeNote();
    notifyListeners();
  }
  return { added: 0, updated: 0 };
}

export async function syncPortalSqlite(): Promise<MergeSummary> {
  sqliteStatus = "loading";
  sqliteNote =
    "Menyinkronkan dari Spreadsheet Online (presensi-kkn03) & kkn03.sqlite...";
  notifyListeners();

  try {
    const first = await syncStaticSqliteFromServer();
    let finalSnapshot = first.snapshot;
    let totalAdded = first.summary.added;
    let totalUpdated = first.summary.updated;

    const [staticCsvRows, onlineSheet] = await Promise.all([
      fetchStaticAttendanceCsvRowsSafe(),
      fetchOnlineSheetCsvRowsSafe(),
    ]);
    onlineSheetConnected = onlineSheet.reachable;
    const combinedRows = [...staticCsvRows, ...onlineSheet.rows];
    if (combinedRows.length > 0) {
      const csvRes = await mergeAttendanceRowsIntoActiveSqlite(combinedRows, {
        preserveNewerLocal: true,
        skipCloudPush: true,
      });
      finalSnapshot = csvRes.snapshot;
      totalAdded += csvRes.summary.added;
      totalUpdated += csvRes.summary.updated;
    }

    applySnapshot(finalSnapshot);
    sqliteStatus = "ready";
    sqliteNote =
      totalAdded > 0 || totalUpdated > 0
        ? `Sinkron selesai: ${totalAdded} ditambah, ${totalUpdated} diperbarui.`
        : getReadyModeNote();
    notifyListeners();
    return { added: totalAdded, updated: totalUpdated };
  } catch {
    sqliteStatus = "error";
    sqliteNote =
      "Gagal memuat file SQLite statis (kkn03.sqlite). Coba muat ulang kembali.";
    notifyListeners();
    throw new Error(sqliteNote);
  }
}

export async function mergePortalSqliteFile(
  bytes: Uint8Array,
): Promise<MergeSummary> {
  const { snapshot, summary } = await mergeSqliteFileBytes(bytes);
  applySnapshot(snapshot);
  sqliteStatus = "ready";
  sqliteNote = `Gabung SQLite berhasil: ${summary.added} baris ditambahkan, ${summary.updated} baris diperbarui tanpa menghapus data lama.`;
  notifyListeners();
  return summary;
}

export async function mergePortalUploadedFile(
  file: File,
): Promise<MergeSummary> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".csv") || file.type === "text/csv") {
    const text = await file.text();
    const rows = parseAttendanceCsv(text);
    const { snapshot, summary } =
      await mergeAttendanceRowsIntoActiveSqlite(rows);
    applySnapshot(snapshot);
    sqliteStatus = "ready";
    sqliteNote = `Gabung CSV berhasil: ${summary.added} sesi ditambahkan, ${summary.updated} sesi diperbarui tanpa menimpa data lama.`;
    notifyListeners();
    return summary;
  }
  const buffer = await file.arrayBuffer();
  return mergePortalSqliteFile(new Uint8Array(buffer));
}

export function exportPortalSqliteBytes(): Uint8Array | null {
  return exportActiveSqliteBytes();
}

export function getSqliteStatusSnapshot(): SqliteDbStatus {
  return sqliteStatus;
}

export function getSqliteStatusServerSnapshot(): SqliteDbStatus {
  return "loading";
}

export function getSqliteNoteSnapshot(): string {
  return sqliteNote;
}

export function getSqliteNoteServerSnapshot(): string {
  return "Memuat database SQLite statis (kkn03.sqlite)...";
}

export const getDraftsSnapshot = () => draftsCache;
export const getDraftsServerSnapshot = () => EMPTY_DRAFTS;

export function addScheduleDraft(item: LocalScheduleDraft) {
  draftsCache = [item, ...draftsCache.filter((d) => d.id !== item.id)];
  runSqliteMutation(
    (db) => {
      db.run(
        `INSERT INTO schedule_drafts (id, title, rw, day_time, location, pic)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title=excluded.title, rw=excluded.rw, day_time=excluded.day_time,
           location=excluded.location, pic=excluded.pic`,
        [item.id, item.title, item.rw, item.dayTime, item.location, item.pic],
      );
    },
    { upserted: { table: "drafts", id: item.id } },
  );
  notifyListeners();
}

export function removeScheduleDraft(id: string) {
  draftsCache = draftsCache.filter((item) => item.id !== id);
  runSqliteMutation(
    (db) => {
      db.run("DELETE FROM schedule_drafts WHERE id=?", [id]);
    },
    { deleted: { table: "drafts", id } },
  );
  notifyListeners();
}

export const getCoursesSnapshot = () => coursesCache;
export const getCoursesServerSnapshot = () => EMPTY_COURSES;

export function addCourseSchedule(item: CourseScheduleItem) {
  coursesCache = [item, ...coursesCache.filter((c) => c.id !== item.id)];
  runSqliteMutation(
    (db) => {
      db.run(
        `INSERT INTO courses (id, member_id, day, start_time, end_time, course_name, mode)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           member_id=excluded.member_id, day=excluded.day,
           start_time=excluded.start_time, end_time=excluded.end_time,
           course_name=excluded.course_name, mode=excluded.mode`,
        [
          item.id,
          item.memberId,
          item.day,
          item.startTime,
          item.endTime,
          item.courseName,
          item.mode,
        ],
      );
    },
    { upserted: { table: "courses", id: item.id } },
  );
  notifyListeners();
}

export function removeCourseSchedule(id: string) {
  coursesCache = coursesCache.filter((item) => item.id !== id);
  runSqliteMutation(
    (db) => {
      db.run("DELETE FROM courses WHERE id=?", [id]);
    },
    { deleted: { table: "courses", id } },
  );
  notifyListeners();
}

export const getWeighLogsSnapshot = () => weighLogsCache;
export const getWeighLogsServerSnapshot = () => EMPTY_WEIGH;

export function addWeighLog(item: WasteWeighLog) {
  weighLogsCache = [item, ...weighLogsCache.filter((w) => w.id !== item.id)];
  runSqliteMutation(
    (db) => {
      db.run(
        `INSERT INTO weigh_logs (id, date_iso, rw, category, weight_kg, note)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           date_iso=excluded.date_iso, rw=excluded.rw,
           category=excluded.category, weight_kg=excluded.weight_kg, note=excluded.note`,
        [
          item.id,
          item.dateIso,
          item.rw,
          item.category,
          item.weightKg,
          item.note,
        ],
      );
    },
    { upserted: { table: "weighLogs", id: item.id } },
  );
  notifyListeners();
}

export function removeWeighLog(id: string) {
  weighLogsCache = weighLogsCache.filter((item) => item.id !== id);
  runSqliteMutation(
    (db) => {
      db.run("DELETE FROM weigh_logs WHERE id=?", [id]);
    },
    { deleted: { table: "weighLogs", id } },
  );
  notifyListeners();
}

export const getResidentsSnapshot = () => residentsCache;
export const getResidentsServerSnapshot = () => EMPTY_RESIDENTS;

export function addResidentRecord(item: ResidentRecord) {
  residentsCache = [item, ...residentsCache.filter((r) => r.id !== item.id)];
  runSqliteMutation(
    (db) => {
      db.run(
        `INSERT INTO residents (id, household_head, rw, rt, waste_program_joined, note)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           household_head=excluded.household_head, rw=excluded.rw, rt=excluded.rt,
           waste_program_joined=excluded.waste_program_joined, note=excluded.note`,
        [
          item.id,
          item.householdHead,
          item.rw,
          item.rt,
          item.wasteProgramJoined ? 1 : 0,
          item.note,
        ],
      );
    },
    { upserted: { table: "residents", id: item.id } },
  );
  notifyListeners();
}

export function removeResidentRecord(id: string) {
  residentsCache = residentsCache.filter((item) => item.id !== id);
  runSqliteMutation(
    (db) => {
      db.run("DELETE FROM residents WHERE id=?", [id]);
    },
    { deleted: { table: "residents", id } },
  );
  notifyListeners();
}

function normalizeSessionKey(dateIso: string, activity: string): string {
  return `${dateIso.trim()}::${activity.trim().toLowerCase()}`;
}

export const getAttendanceSnapshot = () => attendanceCache;
export const getAttendanceServerSnapshot = () => EMPTY_ATTENDANCE;

export function upsertAttendanceBackup(record: AttendanceBackupRecord) {
  const stamped: AttendanceBackupRecord = {
    ...record,
    updatedAtIso: new Date().toISOString(),
  };
  const key = normalizeSessionKey(stamped.dateIso, stamped.activity);
  const next = [...attendanceCache];
  const idx = next.findIndex(
    (item) =>
      item.id === stamped.id ||
      normalizeSessionKey(item.dateIso, item.activity) === key,
  );
  let targetRecord: AttendanceBackupRecord;
  if (idx >= 0) {
    targetRecord = { ...stamped, id: next[idx].id };
    next[idx] = targetRecord;
  } else {
    targetRecord = stamped;
    next.unshift(targetRecord);
  }
  attendanceCache = next.sort((a, b) => b.dateIso.localeCompare(a.dateIso));

  runSqliteMutation(
    (db) => {
      db.run(
        `INSERT INTO attendance_sessions (id, date_iso, activity, recorded_by, updated_at_iso, entries_json)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           date_iso=excluded.date_iso,
           activity=excluded.activity,
           recorded_by=excluded.recorded_by,
           updated_at_iso=excluded.updated_at_iso,
           entries_json=excluded.entries_json`,
        [
          targetRecord.id,
          targetRecord.dateIso,
          targetRecord.activity,
          targetRecord.recordedBy,
          targetRecord.updatedAtIso ?? new Date().toISOString(),
          JSON.stringify(targetRecord.entries),
        ],
      );
    },
    { upserted: { table: "attendanceRecords", id: targetRecord.id } },
  );
  notifyListeners();
}

export function removeAttendanceBackup(id: string) {
  attendanceCache = attendanceCache.filter((item) => item.id !== id);
  runSqliteMutation(
    (db) => {
      db.run("DELETE FROM attendance_sessions WHERE id=?", [id]);
    },
    { deleted: { table: "attendanceRecords", id } },
  );
  notifyListeners();
}

function splitCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") {
        i++;
      }
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== "")) {
    rows.push(row);
  }
  return rows;
}

function normalizeStatus(raw: string | undefined): AttendanceStatus {
  const clean = (raw ?? "").trim().toLowerCase();
  if (clean === "izin") return "Izin";
  if (clean === "berhalangan" || clean === "sakit" || clean === "alpha") {
    return "Berhalangan";
  }
  return "Hadir";
}

export function parseAttendanceCsv(csvText: string): AttendanceBackupRecord[] {
  const rows = splitCsvLines(csvText.replace(/^\uFEFF/, ""));
  if (rows.length === 0) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf("tanggal");
  const activityIdx = headers.indexOf("kegiatan");
  if (dateIdx < 0 || activityIdx < 0) {
    throw new Error(
      "Format CSV presensi tidak valid: kolom 'tanggal' dan 'kegiatan' wajib ada.",
    );
  }
  const idIdx = headers.indexOf("id");
  const updatedIdx = headers.indexOf("update_terakhir");
  const recorderIdx = headers.indexOf("pencatat");
  const memberCols = TEAM_MEMBERS.map((member) => {
    const aliases = [member.name.toLowerCase(), member.id.toLowerCase()];
    if (member.id === "revan") aliases.push("revan", "refan");
    if (member.id === "peka") aliases.push("peka", "putri", "putri eka");
    let colIdx = -1;
    for (const candidate of aliases) {
      const idx = headers.indexOf(candidate);
      if (idx >= 0) {
        colIdx = idx;
        break;
      }
    }
    return {
      memberId: member.id,
      colIdx,
    };
  });

  const parsed: AttendanceBackupRecord[] = [];
  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const dateIso = cells[dateIdx] ?? "";
    const activity = cells[activityIdx] ?? "";
    if (!dateIso || !activity) continue;
    const rawId = idIdx >= 0 ? cells[idIdx] : "";
    const slug = activity
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const recordId = rawId || `presensi-${dateIso}-${slug || r}`;
    const recordedBy =
      (recorderIdx >= 0 ? cells[recorderIdx] : "") || "Sekretaris";
    const updatedAtIso =
      (updatedIdx >= 0 ? cells[updatedIdx] : "") || `${dateIso}T00:00:00.000Z`;

    parsed.push({
      id: recordId,
      dateIso,
      activity,
      recordedBy,
      updatedAtIso,
      entries: memberCols.map(({ memberId, colIdx }) => ({
        memberId,
        status: normalizeStatus(colIdx >= 0 ? cells[colIdx] : undefined),
      })),
    });
  }
  return parsed;
}

export function formatUpdatedTimestamp(
  updatedAtIso: string | undefined,
  fallbackDateIso: string,
): string {
  if (!updatedAtIso) return fallbackDateIso;
  const parsed = new Date(updatedAtIso);
  if (Number.isNaN(parsed.getTime())) return fallbackDateIso;
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const dd = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function serializeAttendanceCsv(
  records: AttendanceBackupRecord[],
): string {
  const sorted = [...records].sort((a, b) =>
    b.dateIso.localeCompare(a.dateIso),
  );
  return `${toCsvString(
    [
      "id",
      "tanggal",
      "update_terakhir",
      "kegiatan",
      "pencatat",
      ...TEAM_MEMBERS.map((member) => member.name),
    ],
    sorted.map((rec) => [
      rec.id,
      rec.dateIso,
      formatUpdatedTimestamp(rec.updatedAtIso, rec.dateIso),
      rec.activity,
      rec.recordedBy,
      ...TEAM_MEMBERS.map((member) => {
        const found = rec.entries.find((e) => e.memberId === member.id);
        return found?.status ?? "Hadir";
      }),
    ]),
  )}\n`;
}

export const getReportsSnapshot = () => reportMaterialsCache;
export const getReportsServerSnapshot = () => EMPTY_REPORTS;

export function addReportMaterial(item: ReportMaterialItem) {
  reportMaterialsCache = [
    item,
    ...reportMaterialsCache.filter((r) => r.id !== item.id),
  ];
  runSqliteMutation(
    (db) => {
      db.run(
        `INSERT INTO report_materials (id, title, category, rw, status, summary)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title=excluded.title, category=excluded.category,
           rw=excluded.rw, status=excluded.status, summary=excluded.summary`,
        [
          item.id,
          item.title,
          item.category,
          item.rw,
          item.status,
          item.summary,
        ],
      );
    },
    { upserted: { table: "reportMaterials", id: item.id } },
  );
  notifyListeners();
}

export function updateReportMaterials(
  updater: (current: ReportMaterialItem[]) => ReportMaterialItem[],
) {
  const next = updater(reportMaterialsCache);
  reportMaterialsCache = next;
  runSqliteMutation((db) => {
    db.run("DELETE FROM report_materials");
    for (const item of next) {
      db.run(
        `INSERT INTO report_materials (id, title, category, rw, status, summary)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          item.id,
          item.title,
          item.category,
          item.rw,
          item.status,
          item.summary,
        ],
      );
    }
  });
  notifyListeners();
}

export function removeReportMaterial(id: string) {
  reportMaterialsCache = reportMaterialsCache.filter((item) => item.id !== id);
  runSqliteMutation(
    (db) => {
      db.run("DELETE FROM report_materials WHERE id=?", [id]);
    },
    { deleted: { table: "reportMaterials", id } },
  );
  notifyListeners();
}

interface SavePickerHandle {
  createWritable(): Promise<{
    write(data: Blob | string): Promise<void>;
    close(): Promise<void>;
  }>;
}

const savedFileHandles: Record<string, SavePickerHandle> = {};

export async function overwriteLocalCsvFile(content: string): Promise<boolean> {
  const win = window as unknown as {
    showSaveFilePicker?: (opts?: unknown) => Promise<SavePickerHandle>;
  };
  if (typeof win.showSaveFilePicker !== "function") {
    downloadTextFile("presensi-kkn03.csv", content, "text/csv;charset=utf-8");
    return false;
  }
  try {
    let handle = savedFileHandles["presensi-kkn03.csv"];
    if (!handle) {
      handle = await win.showSaveFilePicker({
        suggestedName: "presensi-kkn03.csv",
        types: [
          {
            description: "File CSV Presensi KKN 03",
            accept: { "text/csv": [".csv"] },
          },
        ],
      });
      savedFileHandles["presensi-kkn03.csv"] = handle;
    }
    const writable = await handle.createWritable();
    await writable.write(content);
    await writable.close();
    return true;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return true;
    }
    delete savedFileHandles["presensi-kkn03.csv"];
    downloadTextFile("presensi-kkn03.csv", content, "text/csv;charset=utf-8");
    return false;
  }
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string,
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function toCsvString(
  headers: string[],
  rows: (string | number | boolean)[][],
): string {
  const escapeCell = (value: string | number | boolean): string => {
    const raw = String(value);
    if (/[",\n]/.test(raw)) {
      return `"${raw.replace(/"/g, '""')}"`;
    }
    return raw;
  };
  return [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");
}
