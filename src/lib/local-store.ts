import {
  type DayOfWeek,
  type RwCode,
  TEAM_MEMBERS,
  type WasteCategoryId,
} from "@/data/kkn-data";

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
  driveLink: string;
}

const THEME_KEY = "kkn-theme";
const DRAFT_KEY = "kkn-schedule-drafts";
const COURSE_KEY = "kkn-kuliah-v1";
const WEIGH_KEY = "kkn-timbangan-v1";
const RESIDENT_KEY = "kkn-warga-v1";
const ATTENDANCE_KEY = "kkn-presensi-v1";
const REPORT_KEY = "kkn-laporan-v1";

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

function createListStore<T extends { id: string }>(storageKey: string) {
  let cached: T[] | null = null;
  const emptyList: T[] = [];

  const getSnapshot = (): T[] => {
    if (typeof window === "undefined") return emptyList;
    if (cached !== null) return cached;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        cached = emptyList;
        return cached;
      }
      const parsed = JSON.parse(raw);
      cached = Array.isArray(parsed) ? parsed : emptyList;
    } catch {
      cached = emptyList;
    }
    return cached;
  };

  const getServerSnapshot = (): T[] => emptyList;

  const addItem = (item: T) => {
    const next = [item, ...getSnapshot()];
    cached = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep in-memory state if storage quota fails.
    }
    notifyListeners();
  };

  const updateList = (updater: (current: T[]) => T[]) => {
    const next = updater(getSnapshot());
    cached = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep in-memory state if storage quota fails.
    }
    notifyListeners();
  };

  const removeItem = (id: string) => {
    const next = getSnapshot().filter((entry) => entry.id !== id);
    cached = next;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep in-memory state if storage fails.
    }
    notifyListeners();
  };

  return { getSnapshot, getServerSnapshot, addItem, updateList, removeItem };
}

const draftsStore = createListStore<LocalScheduleDraft>(DRAFT_KEY);
export const getDraftsSnapshot = draftsStore.getSnapshot;
export const getDraftsServerSnapshot = draftsStore.getServerSnapshot;
export const addScheduleDraft = draftsStore.addItem;
export const removeScheduleDraft = draftsStore.removeItem;

const coursesStore = createListStore<CourseScheduleItem>(COURSE_KEY);
export const getCoursesSnapshot = coursesStore.getSnapshot;
export const getCoursesServerSnapshot = coursesStore.getServerSnapshot;
export const addCourseSchedule = coursesStore.addItem;
export const removeCourseSchedule = coursesStore.removeItem;

const weighStore = createListStore<WasteWeighLog>(WEIGH_KEY);
export const getWeighLogsSnapshot = weighStore.getSnapshot;
export const getWeighLogsServerSnapshot = weighStore.getServerSnapshot;
export const addWeighLog = weighStore.addItem;
export const removeWeighLog = weighStore.removeItem;

const residentStore = createListStore<ResidentRecord>(RESIDENT_KEY);
export const getResidentsSnapshot = residentStore.getSnapshot;
export const getResidentsServerSnapshot = residentStore.getServerSnapshot;
export const addResidentRecord = residentStore.addItem;
export const removeResidentRecord = residentStore.removeItem;

const attendanceStore = createListStore<AttendanceBackupRecord>(ATTENDANCE_KEY);
export const getAttendanceSnapshot = attendanceStore.getSnapshot;
export const getAttendanceServerSnapshot = attendanceStore.getServerSnapshot;
export const addAttendanceBackup = attendanceStore.addItem;
export const updateAttendanceBackups = attendanceStore.updateList;
export const removeAttendanceBackup = attendanceStore.removeItem;

function normalizeSessionKey(dateIso: string, activity: string): string {
  return `${dateIso.trim()}::${activity.trim().toLowerCase()}`;
}

export function upsertAttendanceBackup(record: AttendanceBackupRecord) {
  const stamped: AttendanceBackupRecord = {
    ...record,
    updatedAtIso: new Date().toISOString(),
  };
  const key = normalizeSessionKey(stamped.dateIso, stamped.activity);
  attendanceStore.updateList((current) => {
    const idx = current.findIndex(
      (item) =>
        item.id === stamped.id ||
        normalizeSessionKey(item.dateIso, item.activity) === key
    );
    const next = [...current];
    if (idx >= 0) {
      next[idx] = { ...stamped, id: current[idx].id };
    } else {
      next.unshift(stamped);
    }
    return next.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  });
}

export function mergeAttendanceBackups(incoming: AttendanceBackupRecord[]): {
  added: number;
  updated: number;
} {
  let added = 0;
  let updated = 0;
  attendanceStore.updateList((current) => {
    const merged = [...current];
    for (const row of incoming) {
      const key = normalizeSessionKey(row.dateIso, row.activity);
      const existingIdx = merged.findIndex(
        (item) =>
          item.id === row.id ||
          normalizeSessionKey(item.dateIso, item.activity) === key
      );
      if (existingIdx >= 0) {
        const existing = merged[existingIdx];
        const changed =
          existing.recordedBy !== row.recordedBy ||
          JSON.stringify(existing.entries) !== JSON.stringify(row.entries);
        if (changed) {
          merged[existingIdx] = {
            ...row,
            id: existing.id,
          };
          updated += 1;
        }
      } else {
        merged.push(row);
        added += 1;
      }
    }
    return merged.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  });
  return { added, updated };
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
      "Format CSV presensi tidak valid: kolom 'tanggal' dan 'kegiatan' wajib ada."
    );
  }
  const idIdx = headers.indexOf("id");
  const recorderIdx = headers.indexOf("pencatat");
  const memberCols = TEAM_MEMBERS.map((member) => ({
    memberId: member.id,
    colIdx: headers.indexOf(member.name.toLowerCase()),
  }));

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

    parsed.push({
      id: recordId,
      dateIso,
      activity,
      recordedBy,
      entries: memberCols.map(({ memberId, colIdx }) => ({
        memberId,
        status: normalizeStatus(colIdx >= 0 ? cells[colIdx] : undefined),
      })),
    });
  }
  return parsed;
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

const reportStore = createListStore<ReportMaterialItem>(REPORT_KEY);
export const getReportsSnapshot = reportStore.getSnapshot;
export const getReportsServerSnapshot = reportStore.getServerSnapshot;
export const addReportMaterial = reportStore.addItem;
export const updateReportMaterials = reportStore.updateList;
export const removeReportMaterial = reportStore.removeItem;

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
