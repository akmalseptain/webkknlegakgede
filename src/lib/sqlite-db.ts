import type {
  AttendanceBackupRecord,
  AttendanceEntry,
  CourseScheduleItem,
  LocalScheduleDraft,
  ReportMaterialItem,
  ResidentRecord,
  WasteWeighLog,
} from "./local-store";
import type {
  SqlJsDatabase,
  SqlJsStatic,
} from "sql.js/dist/sql-wasm-browser.js";

export type SqliteDbStatus = "loading" | "ready" | "error";

export interface SqliteTablesSnapshot {
  courses: CourseScheduleItem[];
  drafts: LocalScheduleDraft[];
  weighLogs: WasteWeighLog[];
  residents: ResidentRecord[];
  attendanceRecords: AttendanceBackupRecord[];
  reportMaterials: ReportMaterialItem[];
}

export interface MergeSummary {
  added: number;
  updated: number;
}

const IDB_NAME = "kkn03-sqlite-storage";
const IDB_STORE = "databases";
const IDB_KEY = "kkn03-main";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  day TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  course_name TEXT NOT NULL,
  mode TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedule_drafts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  rw TEXT NOT NULL,
  day_time TEXT NOT NULL,
  location TEXT NOT NULL,
  pic TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS weigh_logs (
  id TEXT PRIMARY KEY,
  date_iso TEXT NOT NULL,
  rw TEXT NOT NULL,
  category TEXT NOT NULL,
  weight_kg REAL NOT NULL,
  note TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS residents (
  id TEXT PRIMARY KEY,
  household_head TEXT NOT NULL,
  rw TEXT NOT NULL,
  rt TEXT NOT NULL,
  waste_program_joined INTEGER NOT NULL,
  note TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS attendance_sessions (
  id TEXT PRIMARY KEY,
  date_iso TEXT NOT NULL,
  activity TEXT NOT NULL,
  recorded_by TEXT NOT NULL,
  updated_at_iso TEXT NOT NULL,
  entries_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS report_materials (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  rw TEXT NOT NULL,
  status TEXT NOT NULL,
  summary TEXT NOT NULL
);
`;

let sqlJsStaticPromise: Promise<SqlJsStatic> | null = null;
let activeDb: SqlJsDatabase | null = null;
let initPromise: Promise<SqliteTablesSnapshot> | null = null;
const pendingOps: ((db: SqlJsDatabase) => void)[] = [];

function getBasePath(): string {
  return process.env.NEXT_PUBLIC_BASE_PATH ?? "";
}

async function getSqlJs(): Promise<SqlJsStatic> {
  if (sqlJsStaticPromise) return sqlJsStaticPromise;
  sqlJsStaticPromise = (async () => {
    const mod = await import("sql.js/dist/sql-wasm-browser.js");
    type InitFn = typeof import("sql.js/dist/sql-wasm-browser.js").default;
    const raw = mod as unknown as {
      default?: InitFn | { default?: InitFn };
    };
    const initFn =
      typeof mod === "function"
        ? (mod as unknown as InitFn)
        : typeof raw.default === "function"
          ? raw.default
          : raw.default &&
              typeof raw.default === "object" &&
              typeof raw.default.default === "function"
            ? raw.default.default
            : null;
    if (!initFn) {
      throw new Error("Inisialisasi mesin SQLite WASM tidak ditemukan.");
    }
    const basePath = getBasePath();
    return initFn({
      locateFile: () => `${basePath}/sql-wasm-browser.wasm`,
    });
  })();
  return sqlJsStaticPromise;
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdbSnapshot(): Promise<Uint8Array | null> {
  const idb = await openIdb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result;
        if (val instanceof Uint8Array && val.byteLength > 0) {
          resolve(val);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdbSnapshot(bytes: Uint8Array): Promise<void> {
  const idb = await openIdb();
  if (!idb) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = idb.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      store.put(bytes, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function isValidSqliteBytes(bytes: Uint8Array): boolean {
  const magic = "SQLite format 3\0";
  if (bytes.byteLength < magic.length) return false;
  for (let i = 0; i < magic.length; i++) {
    if (bytes[i] !== magic.charCodeAt(i)) return false;
  }
  return true;
}

async function fetchStaticSqliteBytes(): Promise<Uint8Array> {
  const basePath = getBasePath();
  const response = await fetch(`${basePath}/kkn03.sqlite`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} saat memuat kkn03.sqlite`);
  }
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (!isValidSqliteBytes(bytes)) {
    throw new Error("Berkas kkn03.sqlite di server tidak valid.");
  }
  return bytes;
}

function ensureSchema(db: SqlJsDatabase) {
  db.run(SCHEMA_SQL);
}

function queryTableExists(db: SqlJsDatabase, name: string): boolean {
  const res = db.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
    [name]
  );
  return res.length > 0 && res[0].values.length > 0;
}

function parseEntriesJson(raw: string): AttendanceEntry[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      memberId: String((item as { memberId?: string }).memberId ?? ""),
      status: ((item as { status?: AttendanceEntry["status"] }).status ??
        "Hadir") as AttendanceEntry["status"],
    }));
  } catch {
    return [];
  }
}

export function readTablesFromDb(db: SqlJsDatabase): SqliteTablesSnapshot {
  ensureSchema(db);

  const coursesRes = db.exec(
    "SELECT id, member_id, day, start_time, end_time, course_name, mode FROM courses"
  );
  const courses: CourseScheduleItem[] = (coursesRes[0]?.values ?? []).map(
    (row) => ({
      id: String(row[0] ?? ""),
      memberId: String(row[1] ?? ""),
      day: String(row[2] ?? "Senin") as CourseScheduleItem["day"],
      startTime: String(row[3] ?? "08:00"),
      endTime: String(row[4] ?? "10:00"),
      courseName: String(row[5] ?? ""),
      mode: (row[6] === "Daring" ? "Daring" : "Kampus") as CourseScheduleItem["mode"],
    })
  );

  const draftsRes = db.exec(
    "SELECT id, title, rw, day_time, location, pic FROM schedule_drafts"
  );
  const drafts: LocalScheduleDraft[] = (draftsRes[0]?.values ?? []).map(
    (row) => ({
      id: String(row[0] ?? ""),
      title: String(row[1] ?? ""),
      rw: String(row[2] ?? "RW 08") as LocalScheduleDraft["rw"],
      dayTime: String(row[3] ?? ""),
      location: String(row[4] ?? ""),
      pic: String(row[5] ?? "Sekretaris"),
    })
  );

  const weighRes = db.exec(
    "SELECT id, date_iso, rw, category, weight_kg, note FROM weigh_logs ORDER BY date_iso DESC, id DESC"
  );
  const weighLogs: WasteWeighLog[] = (weighRes[0]?.values ?? []).map((row) => ({
    id: String(row[0] ?? ""),
    dateIso: String(row[1] ?? ""),
    rw: String(row[2] ?? "RW 08") as WasteWeighLog["rw"],
    category: String(row[3] ?? "anorganik") as WasteWeighLog["category"],
    weightKg: Number(row[4] ?? 0),
    note: String(row[5] ?? ""),
  }));

  const residentsRes = db.exec(
    "SELECT id, household_head, rw, rt, waste_program_joined, note FROM residents"
  );
  const residents: ResidentRecord[] = (residentsRes[0]?.values ?? []).map(
    (row) => ({
      id: String(row[0] ?? ""),
      householdHead: String(row[1] ?? ""),
      rw: String(row[2] ?? "RW 08") as ResidentRecord["rw"],
      rt: String(row[3] ?? ""),
      wasteProgramJoined: Number(row[4] ?? 0) === 1,
      note: String(row[5] ?? ""),
    })
  );

  const attendanceRes = db.exec(
    "SELECT id, date_iso, activity, recorded_by, updated_at_iso, entries_json FROM attendance_sessions ORDER BY date_iso DESC, updated_at_iso DESC"
  );
  const attendanceRecords: AttendanceBackupRecord[] = (
    attendanceRes[0]?.values ?? []
  ).map((row) => ({
    id: String(row[0] ?? ""),
    dateIso: String(row[1] ?? ""),
    activity: String(row[2] ?? ""),
    recordedBy: String(row[3] ?? "Sekretaris"),
    updatedAtIso: String(row[4] ?? ""),
    entries: parseEntriesJson(String(row[5] ?? "[]")),
  }));

  const reportsRes = db.exec(
    "SELECT id, title, category, rw, status, summary FROM report_materials"
  );
  const reportMaterials: ReportMaterialItem[] = (
    reportsRes[0]?.values ?? []
  ).map((row) => ({
    id: String(row[0] ?? ""),
    title: String(row[1] ?? ""),
    category: String(row[2] ?? ""),
    rw: String(row[3] ?? "Semua RW") as ReportMaterialItem["rw"],
    status: (row[4] === "Siap Disusun"
      ? "Siap Disusun"
      : "Draf") as ReportMaterialItem["status"],
    summary: String(row[5] ?? ""),
  }));

  return {
    courses,
    drafts,
    weighLogs,
    residents,
    attendanceRecords,
    reportMaterials,
  };
}

function normAttKey(dateIso: string, activity: string): string {
  return `${dateIso.trim()}::${activity.trim().toLowerCase()}`;
}

export function mergeDatabaseIntoActive(
  targetDb: SqlJsDatabase,
  sourceDb: SqlJsDatabase
): MergeSummary {
  ensureSchema(targetDb);
  let added = 0;
  let updated = 0;

  targetDb.run("BEGIN TRANSACTION");
  try {
    if (queryTableExists(sourceDb, "courses")) {
      const existingIds = new Set(
        (targetDb.exec("SELECT id FROM courses")[0]?.values ?? []).map((r) =>
          String(r[0])
        )
      );
      const rows =
        sourceDb.exec(
          "SELECT id, member_id, day, start_time, end_time, course_name, mode FROM courses"
        )[0]?.values ?? [];
      for (const row of rows) {
        const id = String(row[0] ?? "");
        if (!id) continue;
        targetDb.run(
          `INSERT INTO courses (id, member_id, day, start_time, end_time, course_name, mode)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             member_id=excluded.member_id, day=excluded.day,
             start_time=excluded.start_time, end_time=excluded.end_time,
             course_name=excluded.course_name, mode=excluded.mode`,
          [
            id,
            String(row[1] ?? ""),
            String(row[2] ?? "Senin"),
            String(row[3] ?? "08:00"),
            String(row[4] ?? "10:00"),
            String(row[5] ?? ""),
            String(row[6] ?? "Kampus"),
          ]
        );
        if (existingIds.has(id)) updated += 1;
        else added += 1;
      }
    }

    if (queryTableExists(sourceDb, "schedule_drafts")) {
      const existingIds = new Set(
        (targetDb.exec("SELECT id FROM schedule_drafts")[0]?.values ?? []).map(
          (r) => String(r[0])
        )
      );
      const rows =
        sourceDb.exec(
          "SELECT id, title, rw, day_time, location, pic FROM schedule_drafts"
        )[0]?.values ?? [];
      for (const row of rows) {
        const id = String(row[0] ?? "");
        if (!id) continue;
        targetDb.run(
          `INSERT INTO schedule_drafts (id, title, rw, day_time, location, pic)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title=excluded.title, rw=excluded.rw, day_time=excluded.day_time,
             location=excluded.location, pic=excluded.pic`,
          [
            id,
            String(row[1] ?? ""),
            String(row[2] ?? "RW 08"),
            String(row[3] ?? ""),
            String(row[4] ?? ""),
            String(row[5] ?? "Sekretaris"),
          ]
        );
        if (existingIds.has(id)) updated += 1;
        else added += 1;
      }
    }

    if (queryTableExists(sourceDb, "weigh_logs")) {
      const existingIds = new Set(
        (targetDb.exec("SELECT id FROM weigh_logs")[0]?.values ?? []).map((r) =>
          String(r[0])
        )
      );
      const rows =
        sourceDb.exec(
          "SELECT id, date_iso, rw, category, weight_kg, note FROM weigh_logs"
        )[0]?.values ?? [];
      for (const row of rows) {
        const id = String(row[0] ?? "");
        if (!id) continue;
        targetDb.run(
          `INSERT INTO weigh_logs (id, date_iso, rw, category, weight_kg, note)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             date_iso=excluded.date_iso, rw=excluded.rw, category=excluded.category,
             weight_kg=excluded.weight_kg, note=excluded.note`,
          [
            id,
            String(row[1] ?? ""),
            String(row[2] ?? "RW 08"),
            String(row[3] ?? "anorganik"),
            Number(row[4] ?? 0),
            String(row[5] ?? ""),
          ]
        );
        if (existingIds.has(id)) updated += 1;
        else added += 1;
      }
    }

    if (queryTableExists(sourceDb, "residents")) {
      const existingIds = new Set(
        (targetDb.exec("SELECT id FROM residents")[0]?.values ?? []).map((r) =>
          String(r[0])
        )
      );
      const rows =
        sourceDb.exec(
          "SELECT id, household_head, rw, rt, waste_program_joined, note FROM residents"
        )[0]?.values ?? [];
      for (const row of rows) {
        const id = String(row[0] ?? "");
        if (!id) continue;
        targetDb.run(
          `INSERT INTO residents (id, household_head, rw, rt, waste_program_joined, note)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             household_head=excluded.household_head, rw=excluded.rw, rt=excluded.rt,
             waste_program_joined=excluded.waste_program_joined, note=excluded.note`,
          [
            id,
            String(row[1] ?? ""),
            String(row[2] ?? "RW 08"),
            String(row[3] ?? ""),
            Number(row[4] ?? 0),
            String(row[5] ?? ""),
          ]
        );
        if (existingIds.has(id)) updated += 1;
        else added += 1;
      }
    }

    if (queryTableExists(sourceDb, "attendance_sessions")) {
      const existingRows =
        targetDb.exec(
          "SELECT id, date_iso, activity, recorded_by, entries_json FROM attendance_sessions"
        )[0]?.values ?? [];
      const byId = new Map<string, { recordedBy: string; entriesJson: string }>();
      const idByKey = new Map<string, string>();
      for (const row of existingRows) {
        const id = String(row[0] ?? "");
        const dateIso = String(row[1] ?? "");
        const activity = String(row[2] ?? "");
        byId.set(id, {
          recordedBy: String(row[3] ?? ""),
          entriesJson: String(row[4] ?? "[]"),
        });
        idByKey.set(normAttKey(dateIso, activity), id);
      }

      const incoming =
        sourceDb.exec(
          "SELECT id, date_iso, activity, recorded_by, updated_at_iso, entries_json FROM attendance_sessions"
        )[0]?.values ?? [];
      for (const row of incoming) {
        const rawId = String(row[0] ?? "");
        const dateIso = String(row[1] ?? "");
        const activity = String(row[2] ?? "");
        const recordedBy = String(row[3] ?? "Sekretaris");
        const updatedAtIso = String(row[4] ?? new Date().toISOString());
        const entriesJson = String(row[5] ?? "[]");
        if (!rawId || !dateIso || !activity) continue;

        const key = normAttKey(dateIso, activity);
        const targetId = byId.has(rawId)
          ? rawId
          : idByKey.get(key) ?? rawId;
        const prev = byId.get(targetId);

        if (prev) {
          if (prev.recordedBy !== recordedBy || prev.entriesJson !== entriesJson) {
            targetDb.run(
              `UPDATE attendance_sessions
               SET date_iso=?, activity=?, recorded_by=?, updated_at_iso=?, entries_json=?
               WHERE id=?`,
              [dateIso, activity, recordedBy, updatedAtIso, entriesJson, targetId]
            );
            updated += 1;
          }
        } else {
          targetDb.run(
            `INSERT INTO attendance_sessions (id, date_iso, activity, recorded_by, updated_at_iso, entries_json)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [targetId, dateIso, activity, recordedBy, updatedAtIso, entriesJson]
          );
          byId.set(targetId, { recordedBy, entriesJson });
          idByKey.set(key, targetId);
          added += 1;
        }
      }
    }

    if (queryTableExists(sourceDb, "report_materials")) {
      const existingIds = new Set(
        (targetDb.exec("SELECT id FROM report_materials")[0]?.values ?? []).map(
          (r) => String(r[0])
        )
      );
      const rows =
        sourceDb.exec(
          "SELECT id, title, category, rw, status, summary FROM report_materials"
        )[0]?.values ?? [];
      for (const row of rows) {
        const id = String(row[0] ?? "");
        if (!id) continue;
        targetDb.run(
          `INSERT INTO report_materials (id, title, category, rw, status, summary)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title=excluded.title, category=excluded.category,
             rw=excluded.rw, status=excluded.status, summary=excluded.summary`,
          [
            id,
            String(row[1] ?? ""),
            String(row[2] ?? ""),
            String(row[3] ?? "Semua RW"),
            String(row[4] ?? "Draf"),
            String(row[5] ?? ""),
          ]
        );
        if (existingIds.has(id)) updated += 1;
        else added += 1;
      }
    }

    targetDb.run("COMMIT");
  } catch (err) {
    targetDb.run("ROLLBACK");
    throw err;
  }

  return { added, updated };
}

export function hasCloudSyncEndpoint(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SYNC_API_URL?.trim());
}

function getCloudSyncUrl(): string {
  return process.env.NEXT_PUBLIC_SYNC_API_URL?.trim() ?? "";
}

export function mergeAttendanceRecordsIntoDb(
  targetDb: SqlJsDatabase,
  rows: AttendanceBackupRecord[],
  options?: { preserveNewerLocal?: boolean }
): MergeSummary {
  ensureSchema(targetDb);
  let added = 0;
  let updated = 0;
  const preserveNewerLocal = options?.preserveNewerLocal ?? false;

  const existingRows =
    targetDb.exec(
      "SELECT id, date_iso, activity, recorded_by, updated_at_iso, entries_json FROM attendance_sessions"
    )[0]?.values ?? [];
  const byId = new Map<
    string,
    { recordedBy: string; updatedAtIso: string; entriesJson: string }
  >();
  const idByKey = new Map<string, string>();

  for (const row of existingRows) {
    const id = String(row[0] ?? "");
    const dateIso = String(row[1] ?? "");
    const activity = String(row[2] ?? "");
    byId.set(id, {
      recordedBy: String(row[3] ?? ""),
      updatedAtIso: String(row[4] ?? ""),
      entriesJson: String(row[5] ?? "[]"),
    });
    idByKey.set(normAttKey(dateIso, activity), id);
  }

  targetDb.run("BEGIN TRANSACTION");
  try {
    for (const rec of rows) {
      if (!rec.id || !rec.dateIso || !rec.activity) continue;
      const entriesJson = JSON.stringify(rec.entries);
      const key = normAttKey(rec.dateIso, rec.activity);
      const targetId = byId.has(rec.id) ? rec.id : idByKey.get(key) ?? rec.id;
      const prev = byId.get(targetId);
      const updatedAtIso = rec.updatedAtIso || `${rec.dateIso}T00:00:00.000Z`;

      if (prev) {
        if (prev.recordedBy !== rec.recordedBy || prev.entriesJson !== entriesJson) {
          const prevMs = Date.parse(prev.updatedAtIso);
          const nextMs = Date.parse(updatedAtIso);
          if (
            preserveNewerLocal &&
            !Number.isNaN(prevMs) &&
            !Number.isNaN(nextMs) &&
            prevMs > nextMs
          ) {
            continue;
          }
          targetDb.run(
            `UPDATE attendance_sessions
             SET date_iso=?, activity=?, recorded_by=?, updated_at_iso=?, entries_json=?
             WHERE id=?`,
            [
              rec.dateIso,
              rec.activity,
              rec.recordedBy,
              updatedAtIso,
              entriesJson,
              targetId,
            ]
          );
          byId.set(targetId, {
            recordedBy: rec.recordedBy,
            updatedAtIso,
            entriesJson,
          });
          updated += 1;
        }
      } else {
        targetDb.run(
          `INSERT INTO attendance_sessions (id, date_iso, activity, recorded_by, updated_at_iso, entries_json)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            targetId,
            rec.dateIso,
            rec.activity,
            rec.recordedBy,
            updatedAtIso,
            entriesJson,
          ]
        );
        byId.set(targetId, {
          recordedBy: rec.recordedBy,
          updatedAtIso,
          entriesJson,
        });
        idByKey.set(key, targetId);
        added += 1;
      }
    }
    targetDb.run("COMMIT");
  } catch (err) {
    targetDb.run("ROLLBACK");
    throw err;
  }

  return { added, updated };
}

function mergeJsonSnapshotIntoDb(
  targetDb: SqlJsDatabase,
  remote: Partial<SqliteTablesSnapshot>
): MergeSummary {
  let added = 0;
  let updated = 0;

  if (Array.isArray(remote.attendanceRecords)) {
    const res = mergeAttendanceRecordsIntoDb(targetDb, remote.attendanceRecords);
    added += res.added;
    updated += res.updated;
  }

  targetDb.run("BEGIN TRANSACTION");
  try {
    if (Array.isArray(remote.courses)) {
      const existing = new Set(
        (targetDb.exec("SELECT id FROM courses")[0]?.values ?? []).map((r) =>
          String(r[0])
        )
      );
      for (const c of remote.courses) {
        if (!c?.id) continue;
        targetDb.run(
          `INSERT INTO courses (id, member_id, day, start_time, end_time, course_name, mode)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             member_id=excluded.member_id, day=excluded.day,
             start_time=excluded.start_time, end_time=excluded.end_time,
             course_name=excluded.course_name, mode=excluded.mode`,
          [c.id, c.memberId, c.day, c.startTime, c.endTime, c.courseName, c.mode]
        );
        if (existing.has(c.id)) updated += 1;
        else added += 1;
      }
    }
    if (Array.isArray(remote.weighLogs)) {
      const existing = new Set(
        (targetDb.exec("SELECT id FROM weigh_logs")[0]?.values ?? []).map((r) =>
          String(r[0])
        )
      );
      for (const w of remote.weighLogs) {
        if (!w?.id) continue;
        targetDb.run(
          `INSERT INTO weigh_logs (id, date_iso, rw, category, weight_kg, note)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             date_iso=excluded.date_iso, rw=excluded.rw, category=excluded.category,
             weight_kg=excluded.weight_kg, note=excluded.note`,
          [w.id, w.dateIso, w.rw, w.category, w.weightKg, w.note]
        );
        if (existing.has(w.id)) updated += 1;
        else added += 1;
      }
    }
    if (Array.isArray(remote.residents)) {
      const existing = new Set(
        (targetDb.exec("SELECT id FROM residents")[0]?.values ?? []).map((r) =>
          String(r[0])
        )
      );
      for (const r of remote.residents) {
        if (!r?.id) continue;
        targetDb.run(
          `INSERT INTO residents (id, household_head, rw, rt, waste_program_joined, note)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             household_head=excluded.household_head, rw=excluded.rw, rt=excluded.rt,
             waste_program_joined=excluded.waste_program_joined, note=excluded.note`,
          [r.id, r.householdHead, r.rw, r.rt, r.wasteProgramJoined ? 1 : 0, r.note]
        );
        if (existing.has(r.id)) updated += 1;
        else added += 1;
      }
    }
    if (Array.isArray(remote.reportMaterials)) {
      const existing = new Set(
        (targetDb.exec("SELECT id FROM report_materials")[0]?.values ?? []).map(
          (r) => String(r[0])
        )
      );
      for (const m of remote.reportMaterials) {
        if (!m?.id) continue;
        targetDb.run(
          `INSERT INTO report_materials (id, title, category, rw, status, summary)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title=excluded.title, category=excluded.category,
             rw=excluded.rw, status=excluded.status, summary=excluded.summary`,
          [m.id, m.title, m.category, m.rw, m.status, m.summary]
        );
        if (existing.has(m.id)) updated += 1;
        else added += 1;
      }
    }
    if (Array.isArray(remote.drafts)) {
      const existing = new Set(
        (targetDb.exec("SELECT id FROM schedule_drafts")[0]?.values ?? []).map(
          (r) => String(r[0])
        )
      );
      for (const d of remote.drafts) {
        if (!d?.id) continue;
        targetDb.run(
          `INSERT INTO schedule_drafts (id, title, rw, day_time, location, pic)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title=excluded.title, rw=excluded.rw, day_time=excluded.day_time,
             location=excluded.location, pic=excluded.pic`,
          [d.id, d.title, d.rw, d.dayTime, d.location, d.pic]
        );
        if (existing.has(d.id)) updated += 1;
        else added += 1;
      }
    }
    targetDb.run("COMMIT");
  } catch (err) {
    targetDb.run("ROLLBACK");
    throw err;
  }

  return { added, updated };
}

async function fetchRemoteCloudSnapshotSafe(): Promise<Partial<SqliteTablesSnapshot> | null> {
  const url = getCloudSyncUrl();
  if (!url) return null;
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}ts=${Date.now()}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as Partial<SqliteTablesSnapshot>;
  } catch {
    return null;
  }
}

async function pushCloudSnapshotSafe(db: SqlJsDatabase): Promise<void> {
  const url = getCloudSyncUrl();
  if (!url) return;
  try {
    const snapshot = readTablesFromDb(db);
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(snapshot),
    });
  } catch {
    // Keep local SQLite responsive offline if remote endpoint fails temporarily.
  }
}

export async function initializeStaticSqlite(): Promise<SqliteTablesSnapshot> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const [SQL, idbBytes, staticBytes, remoteSnapshot] = await Promise.all([
        getSqlJs(),
        readIdbSnapshot(),
        fetchStaticSqliteBytes(),
        fetchRemoteCloudSnapshotSafe(),
      ]);

      const staticDb = new SQL.Database(staticBytes);
      ensureSchema(staticDb);

      let db: SqlJsDatabase;
      if (idbBytes && isValidSqliteBytes(idbBytes)) {
        db = new SQL.Database(idbBytes);
        ensureSchema(db);
        mergeDatabaseIntoActive(db, staticDb);
        staticDb.close();
      } else {
        db = staticDb;
      }

      if (remoteSnapshot) {
        mergeJsonSnapshotIntoDb(db, remoteSnapshot);
      }

      while (pendingOps.length > 0) {
        const op = pendingOps.shift();
        op?.(db);
      }

      activeDb = db;
      await writeIdbSnapshot(db.export());
      return readTablesFromDb(db);
    } catch (err) {
      initPromise = null;
      throw err;
    }
  })();
  return initPromise;
}

export async function syncStaticSqliteFromServer(): Promise<{
  snapshot: SqliteTablesSnapshot;
  summary: MergeSummary;
}> {
  const [SQL, staticBytes, remoteSnapshot] = await Promise.all([
    getSqlJs(),
    fetchStaticSqliteBytes(),
    fetchRemoteCloudSnapshotSafe(),
  ]);
  const staticDb = new SQL.Database(staticBytes);
  ensureSchema(staticDb);

  if (!activeDb) {
    activeDb = staticDb;
    if (remoteSnapshot) {
      mergeJsonSnapshotIntoDb(activeDb, remoteSnapshot);
    }
    await writeIdbSnapshot(activeDb.export());
    return {
      snapshot: readTablesFromDb(activeDb),
      summary: { added: 0, updated: 0 },
    };
  }

  const sqlSummary = mergeDatabaseIntoActive(activeDb, staticDb);
  staticDb.close();
  const cloudSummary = remoteSnapshot
    ? mergeJsonSnapshotIntoDb(activeDb, remoteSnapshot)
    : { added: 0, updated: 0 };
  await writeIdbSnapshot(activeDb.export());
  return {
    snapshot: readTablesFromDb(activeDb),
    summary: {
      added: sqlSummary.added + cloudSummary.added,
      updated: sqlSummary.updated + cloudSummary.updated,
    },
  };
}

export async function mergeSqliteFileBytes(bytes: Uint8Array): Promise<{
  snapshot: SqliteTablesSnapshot;
  summary: MergeSummary;
}> {
  if (!isValidSqliteBytes(bytes)) {
    throw new Error(
      "File bukan database SQLite (.sqlite / .db) atau CSV yang valid."
    );
  }
  const SQL = await getSqlJs();
  let uploadedDb: SqlJsDatabase;
  try {
    uploadedDb = new SQL.Database(bytes);
    const tablesRes = uploadedDb.exec(
      "SELECT name FROM sqlite_master WHERE type='table'"
    );
    const names = new Set((tablesRes[0]?.values ?? []).map((r) => String(r[0])));
    const known = [
      "attendance_sessions",
      "courses",
      "weigh_logs",
      "residents",
      "report_materials",
      "schedule_drafts",
    ];
    if (!known.some((t) => names.has(t))) {
      uploadedDb.close();
      throw new Error(
        "File SQLite tidak memiliki tabel data KKN 03 yang dikenali."
      );
    }
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("File database SQLite gagal dibaca.");
  }

  if (!activeDb) {
    await initializeStaticSqlite();
  }
  if (!activeDb) {
    uploadedDb.close();
    throw new Error("Database SQLite lokal belum siap.");
  }

  const summary = mergeDatabaseIntoActive(activeDb, uploadedDb);
  uploadedDb.close();
  await writeIdbSnapshot(activeDb.export());
  void pushCloudSnapshotSafe(activeDb);
  return {
    snapshot: readTablesFromDb(activeDb),
    summary,
  };
}

export async function mergeAttendanceRowsIntoActiveSqlite(
  rows: AttendanceBackupRecord[],
  options?: { preserveNewerLocal?: boolean; skipCloudPush?: boolean }
): Promise<{
  snapshot: SqliteTablesSnapshot;
  summary: MergeSummary;
}> {
  if (!activeDb) {
    await initializeStaticSqlite();
  }
  if (!activeDb) {
    throw new Error("Database SQLite lokal belum siap.");
  }
  const summary = mergeAttendanceRecordsIntoDb(activeDb, rows, {
    preserveNewerLocal: options?.preserveNewerLocal,
  });
  await writeIdbSnapshot(activeDb.export());
  if (!options?.skipCloudPush && summary.added + summary.updated > 0) {
    void pushCloudSnapshotSafe(activeDb);
  }
  return {
    snapshot: readTablesFromDb(activeDb),
    summary,
  };
}

export function runSqliteMutation(mutator: (db: SqlJsDatabase) => void): void {
  if (!activeDb) {
    pendingOps.push(mutator);
    return;
  }
  try {
    mutator(activeDb);
    void writeIdbSnapshot(activeDb.export());
    void pushCloudSnapshotSafe(activeDb);
  } catch {
    // Keep UI state intact if browser blocks IndexedDB writes.
  }
}

export function exportActiveSqliteBytes(): Uint8Array | null {
  if (!activeDb) return null;
  return activeDb.export();
}

export function downloadBinaryFile(
  filename: string,
  bytes: Uint8Array,
  mimeType: string
) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
