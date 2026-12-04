import {
  type DayOfWeek,
  type RwCode,
  TEAM_MEMBERS,
  type WasteCategoryId,
} from "@/data/kkn-data";
import {
  downloadBinaryFile,
  exportActiveSqliteBytes,
  initializeStaticSqlite,
  type MergeSummary,
  mergeSqliteFileBytes,
  runSqliteMutation,
  type SqliteDbStatus,
  type SqliteTablesSnapshot,
  syncStaticSqliteFromServer,
} from "./sqlite-db";

export { downloadBinaryFile };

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
let sqliteNote =
  "Memuat database SQLite statis (kkn03.sqlite)...";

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
  for (const item of readLegacy<AttendanceBackupRecord>(LEGACY_KEYS.attendance)) {
    if (!attendanceCache.some((a) => a.id === item.id)) {
      upsertAttendanceBackup(item);
      migrated = true;
    }
  }
  for (const item of readLegacy<ReportMaterialItem & { driveLink?: string }>(
    LEGACY_KEYS.reports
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

export async function initPortalSqlite(): Promise<void> {
  if (typeof window === "undefined") return;
  if (sqliteStatus === "ready") return;
  sqliteStatus = "loading";
  sqliteNote = "Memuat database SQLite statis (kkn03.sqlite)...";
  notifyListeners();

  try {
    const snapshot = await initializeStaticSqlite();
    applySnapshot(snapshot);
    migrateLegacyLocalStorageIfPresent();
    sqliteStatus = "ready";
    sqliteNote =
      "Database SQLite Statis Aktif (kkn03.sqlite). Tersimpan otomatis di peramban tanpa perlu memasukkan tautan atau token.";
  } catch {
    sqliteStatus = "error";
    sqliteNote =
      "Gagal memuat database SQLite statis (kkn03.sqlite). Periksa koneksi lalu muat ulang.";
  }
  notifyListeners();
}

export async function syncPortalSqlite(): Promise<MergeSummary> {
  sqliteStatus = "loading";
  sqliteNote = "Menyinkronkan dari database statis kkn03.sqlite...";
  notifyListeners();

  try {
    const { snapshot, summary } = await syncStaticSqliteFromServer();
    applySnapshot(snapshot);
    sqliteStatus = "ready";
    sqliteNote =
      summary.added > 0 || summary.updated > 0
        ? `Sinkron SQLite selesai: ${summary.added} ditambah, ${summary.updated} diperbarui dari kkn03.sqlite.`
        : "Database SQLite statis (kkn03.sqlite) sudah mutakhir di peramban.";
    notifyListeners();
    return summary;
  } catch {
    sqliteStatus = "error";
    sqliteNote =
      "Gagal memuat file SQLite statis (kkn03.sqlite). Coba muat ulang kembali.";
    notifyListeners();
    throw new Error(sqliteNote);
  }
}

export async function mergePortalSqliteFile(
  bytes: Uint8Array
): Promise<MergeSummary> {
  const { snapshot, summary } = await mergeSqliteFileBytes(bytes);
  applySnapshot(snapshot);
  sqliteStatus = "ready";
  sqliteNote = `Gabung SQLite berhasil: ${summary.added} baris ditambahkan, ${summary.updated} baris diperbarui tanpa menghapus data lama.`;
  notifyListeners();
  return summary;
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
  runSqliteMutation((db) => {
    db.run(
      `INSERT INTO schedule_drafts (id, title, rw, day_time, location, pic)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title=excluded.title, rw=excluded.rw, day_time=excluded.day_time,
         location=excluded.location, pic=excluded.pic`,
      [item.id, item.title, item.rw, item.dayTime, item.location, item.pic]
    );
  });
  notifyListeners();
}

export function removeScheduleDraft(id: string) {
  draftsCache = draftsCache.filter((item) => item.id !== id);
  runSqliteMutation((db) => {
    db.run("DELETE FROM schedule_drafts WHERE id=?", [id]);
  });
  notifyListeners();
}

export const getCoursesSnapshot = () => coursesCache;
export const getCoursesServerSnapshot = () => EMPTY_COURSES;

export function addCourseSchedule(item: CourseScheduleItem) {
  coursesCache = [item, ...coursesCache.filter((c) => c.id !== item.id)];
  runSqliteMutation((db) => {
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
      ]
    );
  });
  notifyListeners();
}

export function removeCourseSchedule(id: string) {
  coursesCache = coursesCache.filter((item) => item.id !== id);
  runSqliteMutation((db) => {
    db.run("DELETE FROM courses WHERE id=?", [id]);
  });
  notifyListeners();
}

export const getWeighLogsSnapshot = () => weighLogsCache;
export const getWeighLogsServerSnapshot = () => EMPTY_WEIGH;

export function addWeighLog(item: WasteWeighLog) {
  weighLogsCache = [item, ...weighLogsCache.filter((w) => w.id !== item.id)];
  runSqliteMutation((db) => {
    db.run(
      `INSERT INTO weigh_logs (id, date_iso, rw, category, weight_kg, note)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         date_iso=excluded.date_iso, rw=excluded.rw,
         category=excluded.category, weight_kg=excluded.weight_kg, note=excluded.note`,
      [item.id, item.dateIso, item.rw, item.category, item.weightKg, item.note]
    );
  });
  notifyListeners();
}

export function removeWeighLog(id: string) {
  weighLogsCache = weighLogsCache.filter((item) => item.id !== id);
  runSqliteMutation((db) => {
    db.run("DELETE FROM weigh_logs WHERE id=?", [id]);
  });
  notifyListeners();
}

export const getResidentsSnapshot = () => residentsCache;
export const getResidentsServerSnapshot = () => EMPTY_RESIDENTS;

export function addResidentRecord(item: ResidentRecord) {
  residentsCache = [item, ...residentsCache.filter((r) => r.id !== item.id)];
  runSqliteMutation((db) => {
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
      ]
    );
  });
  notifyListeners();
}

export function removeResidentRecord(id: string) {
  residentsCache = residentsCache.filter((item) => item.id !== id);
  runSqliteMutation((db) => {
    db.run("DELETE FROM residents WHERE id=?", [id]);
  });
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
      normalizeSessionKey(item.dateIso, item.activity) === key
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

  runSqliteMutation((db) => {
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
      ]
    );
  });
  notifyListeners();
}

export function removeAttendanceBackup(id: string) {
  attendanceCache = attendanceCache.filter((item) => item.id !== id);
  runSqliteMutation((db) => {
    db.run("DELETE FROM attendance_sessions WHERE id=?", [id]);
  });
  notifyListeners();
}

export function serializeAttendanceCsv(
  records: AttendanceBackupRecord[]
): string {
  const sorted = [...records].sort((a, b) =>
    b.dateIso.localeCompare(a.dateIso)
  );
  return `${toCsvString(
    [
      "id",
      "tanggal",
      "kegiatan",
      "pencatat",
      ...TEAM_MEMBERS.map((member) => member.name),
    ],
    sorted.map((rec) => [
      rec.id,
      rec.dateIso,
      rec.activity,
      rec.recordedBy,
      ...TEAM_MEMBERS.map((member) => {
        const found = rec.entries.find((e) => e.memberId === member.id);
        return found?.status ?? "Hadir";
      }),
    ])
  )}\n`;
}

export const getReportsSnapshot = () => reportMaterialsCache;
export const getReportsServerSnapshot = () => EMPTY_REPORTS;

export function addReportMaterial(item: ReportMaterialItem) {
  reportMaterialsCache = [
    item,
    ...reportMaterialsCache.filter((r) => r.id !== item.id),
  ];
  runSqliteMutation((db) => {
    db.run(
      `INSERT INTO report_materials (id, title, category, rw, status, summary)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title=excluded.title, category=excluded.category,
         rw=excluded.rw, status=excluded.status, summary=excluded.summary`,
      [item.id, item.title, item.category, item.rw, item.status, item.summary]
    );
  });
  notifyListeners();
}

export function updateReportMaterials(
  updater: (current: ReportMaterialItem[]) => ReportMaterialItem[]
) {
  const next = updater(reportMaterialsCache);
  reportMaterialsCache = next;
  runSqliteMutation((db) => {
    db.run("DELETE FROM report_materials");
    for (const item of next) {
      db.run(
        `INSERT INTO report_materials (id, title, category, rw, status, summary)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [item.id, item.title, item.category, item.rw, item.status, item.summary]
      );
    }
  });
  notifyListeners();
}

export function removeReportMaterial(id: string) {
  reportMaterialsCache = reportMaterialsCache.filter((item) => item.id !== id);
  runSqliteMutation((db) => {
    db.run("DELETE FROM report_materials WHERE id=?", [id]);
  });
  notifyListeners();
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType: string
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
  rows: (string | number | boolean)[][]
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
