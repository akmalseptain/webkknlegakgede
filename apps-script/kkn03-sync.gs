/**
 * Google Apps Script Web App untuk sinkronisasi otomatis dua arah lintas semua HP
 * KKN 03 Lebakgede ke Spreadsheet Online `presensi-kkn03` dan file Drive CSV.
 *
 * Spreadsheet sudah dibuat di folder KEBUTUHAN KKN KEL 3:
 * https://docs.google.com/spreadsheets/d/1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU/edit
 *
 * Cara pasang sekali (dari Spreadsheet Online di atas):
 * 1. Buka Spreadsheet -> menu Ekstensi -> Apps Script -> tempel seluruh kode ini.
 * 2. Simpan, lalu klik Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 3. Salin URL Web App (`https://script.google.com/macros/s/.../exec`), lalu simpan ke
 *    GitHub Repo Settings -> Secrets and variables -> Actions -> Variables -> `NEXT_PUBLIC_SYNC_API_URL`.
 */

const FOLDER_ID = "1bnzdh30yhlO-GFkNokiRafDSInzsqFjL";
const SPREADSHEET_ID = "1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU";
const CSV_FILE_NAME = "presensi-kkn03.csv";
const ATTENDANCE_SHEET_NAME = "presensi-kkn03.csv";
const REKAP_SHEET_NAME = "Rekap_Absensi";

const MEMBER_NAMES = [
  "Refan",
  "Abdul",
  "Akmal",
  "Gio",
  "Putri",
  "Khansa",
  "Najwa",
  "Ken",
  "Reza",
  "Ibrahim",
  "Ikram",
];

const MEMBER_ROLES = [
  "Ketua / PJ RW 09",
  "Wakil Ketua / PJ RW 10",
  "PDD / PJ RW 08",
  "PJ RW 11",
  "Sekretaris",
  "Sekretaris",
  "Bendahara",
  "Bendahara",
  "Anggota",
  "Anggota",
  "Humas",
];

const MEMBER_IDS = [
  "revan",
  "abdul",
  "akmal",
  "gio",
  "peka",
  "khansa",
  "najwa",
  "ken",
  "reza",
  "ibrahim",
  "ikram",
];

function getSpreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function emptySnapshot_() {
  return {
    courses: [],
    drafts: [],
    weighLogs: [],
    residents: [],
    attendanceRecords: [],
    reportMaterials: [],
    tombstones: {},
  };
}

function readSnapshot_(ss) {
  let sheet = ss.getSheetByName("snapshot");
  if (!sheet) {
    sheet = ss.insertSheet("snapshot");
    sheet.getRange(1, 1).setValue(JSON.stringify(emptySnapshot_()));
    return emptySnapshot_();
  }
  const lastRow = Math.max(sheet.getLastRow(), 1);
  const values = sheet.getRange(1, 1, lastRow, 1).getValues();
  const raw = values
    .map(function (r) {
      return String(r[0] || "");
    })
    .join("");
  if (!raw) return emptySnapshot_();
  try {
    const parsed = JSON.parse(raw);
    return {
      courses: Array.isArray(parsed.courses) ? parsed.courses : [],
      drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
      weighLogs: Array.isArray(parsed.weighLogs) ? parsed.weighLogs : [],
      residents: Array.isArray(parsed.residents) ? parsed.residents : [],
      attendanceRecords: Array.isArray(parsed.attendanceRecords)
        ? parsed.attendanceRecords
        : [],
      reportMaterials: Array.isArray(parsed.reportMaterials)
        ? parsed.reportMaterials
        : [],
      tombstones:
        parsed.tombstones && typeof parsed.tombstones === "object"
          ? parsed.tombstones
          : {},
    };
  } catch (err) {
    return emptySnapshot_();
  }
}

function writeSnapshotChunks_(ss, snapshot) {
  let snapSheet = ss.getSheetByName("snapshot");
  if (!snapSheet) {
    snapSheet = ss.insertSheet("snapshot");
  }
  const json = JSON.stringify(snapshot);
  const chunkSize = 45000;
  const rows = [];
  for (let i = 0; i < json.length; i += chunkSize) {
    rows.push([json.slice(i, i + chunkSize)]);
  }
  if (rows.length === 0) {
    rows.push([JSON.stringify(emptySnapshot_())]);
  }
  snapSheet.clearContents();
  snapSheet.getRange(1, 1, rows.length, 1).setValues(rows);
}

function normalizeStatus_(raw) {
  const clean = String(raw == null ? "" : raw).trim().toLowerCase();
  if (clean === "izin") return "Izin";
  if (clean === "berhalangan" || clean === "sakit" || clean === "alpha") {
    return "Berhalangan";
  }
  return "Hadir";
}

function normalizeDateString_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(val == null ? "" : val).trim();
}

function normalizeTimestampString_(val, fallbackDateIso) {
  if (val instanceof Date) {
    return val.toISOString();
  }
  const s = String(val == null ? "" : val).trim();
  return s || fallbackDateIso + "T00:00:00.000Z";
}

function normAttKey_(dateIso, activity) {
  return (
    String(dateIso || "").trim() +
    "::" +
    String(activity || "").trim().toLowerCase()
  );
}

function getAttendanceSheet_(ss) {
  const byName =
    ss.getSheetByName(ATTENDANCE_SHEET_NAME) ||
    ss.getSheetByName("Presensi") ||
    ss.getSheetByName("presensi");
  if (byName) return byName;

  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    const s = sheets[i];
    if (s.getLastRow() < 1 || s.getLastColumn() < 4) continue;
    const hdr = s
      .getRange(1, 1, 1, s.getLastColumn())
      .getValues()[0]
      .map(function (h) {
        return String(h || "").trim().toLowerCase();
      });
    if (hdr.indexOf("tanggal") >= 0 && hdr.indexOf("kegiatan") >= 0) {
      return s;
    }
  }
  return ss.insertSheet(ATTENDANCE_SHEET_NAME, 0);
}

function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sheet = e.range.getSheet();
    const ss = sheet.getParent();
    const attSheet = getAttendanceSheet_(ss);
    if (sheet.getSheetId() !== attSheet.getSheetId()) return;
    const row = e.range.getRow();
    const col = e.range.getColumn();
    if (row < 2 || col < 2 || col > 5 + MEMBER_NAMES.length || col === 3) {
      return;
    }
    const nowIso = new Date().toISOString();
    sheet.getRange(row, 3).setValue(nowIso);
    const idCell = sheet.getRange(row, 1);
    if (!String(idCell.getValue() || "").trim()) {
      idCell.setValue("presensi-sheet-" + row + "-" + Date.now());
    }
    updateRekapSheet_(ss, readAttendanceFromSheet_(ss));
  } catch (err) {
    // Simple trigger stays silent on non-data edits.
  }
}

function readAttendanceFromSheet_(ss) {
  const sheet = getAttendanceSheet_(ss);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 4) return [];

  const values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = values[0].map(function (h) {
    return String(h || "").trim().toLowerCase();
  });
  const idIdx = headers.indexOf("id");
  const dateIdx = headers.indexOf("tanggal");
  const updatedIdx = headers.indexOf("update_terakhir");
  const activityIdx = headers.indexOf("kegiatan");
  const recorderIdx = headers.indexOf("pencatat");
  if (dateIdx < 0 || activityIdx < 0) return [];

  const memberCols = MEMBER_NAMES.map(function (name, idx) {
    const aliases = [name.toLowerCase(), MEMBER_IDS[idx].toLowerCase()];
    if (MEMBER_IDS[idx] === "revan") aliases.push("revan", "refan");
    if (MEMBER_IDS[idx] === "peka") aliases.push("peka", "putri", "putri eka");
    let colIdx = -1;
    for (let a = 0; a < aliases.length; a++) {
      const foundIdx = headers.indexOf(aliases[a]);
      if (foundIdx >= 0) {
        colIdx = foundIdx;
        break;
      }
    }
    return {
      memberId: MEMBER_IDS[idx],
      colIdx: colIdx,
    };
  });

  const list = [];
  for (let r = 1; r < values.length; r++) {
    const cells = values[r];
    const dateIso = normalizeDateString_(cells[dateIdx]);
    const activity = String(cells[activityIdx] || "").trim();
    if (!dateIso || !activity) continue;
    const rawId = idIdx >= 0 ? String(cells[idIdx] || "").trim() : "";
    const slug = activity
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const id = rawId || "presensi-" + dateIso + "-" + (slug || r);
    const recordedBy =
      (recorderIdx >= 0 ? String(cells[recorderIdx] || "").trim() : "") ||
      "Sekretaris";
    const updatedAtIso = normalizeTimestampString_(
      updatedIdx >= 0 ? cells[updatedIdx] : "",
      dateIso
    );
    const entries = memberCols.map(function (col) {
      return {
        memberId: col.memberId,
        status: normalizeStatus_(col.colIdx >= 0 ? cells[col.colIdx] : ""),
      };
    });
    list.push({
      id: id,
      dateIso: dateIso,
      updatedAtIso: updatedAtIso,
      activity: activity,
      recordedBy: recordedBy,
      entries: entries,
    });
  }
  return list;
}

function mergeGenericList_(existingList, incomingList, tombstoneMap) {
  const byId = {};
  const order = [];
  const putAll = function (arr) {
    for (let i = 0; i < arr.length; i++) {
      const item = arr[i];
      if (!item || !item.id) continue;
      if (tombstoneMap[item.id]) continue;
      if (!byId[item.id]) {
        order.push(item.id);
      }
      byId[item.id] = item;
    }
  };
  putAll(existingList || []);
  putAll(incomingList || []);
  return order.map(function (id) {
    return byId[id];
  });
}

function mergeAttendanceList_(existingList, incomingList, sheetList, tombstoneMap) {
  const byId = {};
  const idByKey = {};
  const order = [];

  const applyList = function (arr, preferIncomingOnTie) {
    for (let i = 0; i < arr.length; i++) {
      const rec = arr[i];
      if (!rec || !rec.id || !rec.dateIso || !rec.activity) continue;
      if (tombstoneMap[rec.id]) continue;
      const key = normAttKey_(rec.dateIso, rec.activity);
      const targetId = byId[rec.id] ? rec.id : idByKey[key] || rec.id;
      if (tombstoneMap[targetId]) continue;

      const prev = byId[targetId];
      const nextTs = Date.parse(rec.updatedAtIso || "") || 0;
      const prevTs = prev ? Date.parse(prev.updatedAtIso || "") || 0 : -1;

      if (!prev) {
        order.push(targetId);
        byId[targetId] = Object.assign({}, rec, { id: targetId });
        idByKey[key] = targetId;
      } else if (nextTs > prevTs || (nextTs === prevTs && preferIncomingOnTie)) {
        byId[targetId] = Object.assign({}, rec, { id: targetId });
        idByKey[key] = targetId;
      }
    }
  };

  applyList(existingList || [], true);
  applyList(sheetList || [], true);
  applyList(incomingList || [], true);

  return order
    .map(function (id) {
      return byId[id];
    })
    .sort(function (a, b) {
      return String(b.dateIso || "").localeCompare(String(a.dateIso || ""));
    });
}

function writeTableSheet_(ss, sheetName, headers, rows) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  sheet.clearContents();
  const data = [headers].concat(rows);
  sheet.getRange(1, 1, data.length, headers.length).setValues(data);
}

function updateRekapSheet_(ss, attendanceRecords) {
  let rekap = ss.getSheetByName(REKAP_SHEET_NAME);
  if (!rekap) {
    rekap = ss.insertSheet(REKAP_SHEET_NAME);
  }
  const headers = [
    "No",
    "Nama",
    "Peran",
    "Hadir",
    "Izin",
    "Berhalangan",
    "Total Sesi",
    "Kehadiran (%)",
  ];
  const counts = {};
  for (let m = 0; m < MEMBER_IDS.length; m++) {
    counts[MEMBER_IDS[m]] = { hadir: 0, izin: 0, berhalangan: 0 };
  }
  const list = Array.isArray(attendanceRecords) ? attendanceRecords : [];
  for (let i = 0; i < list.length; i++) {
    const entries = list[i].entries || [];
    for (let m = 0; m < MEMBER_IDS.length; m++) {
      const id = MEMBER_IDS[m];
      const found = entries.find(function (e) {
        return e.memberId === id;
      });
      const st = found ? found.status : "Hadir";
      if (st === "Izin") counts[id].izin += 1;
      else if (st === "Berhalangan") counts[id].berhalangan += 1;
      else counts[id].hadir += 1;
    }
  }
  const rows = [headers];
  let sumHadir = 0;
  let sumIzin = 0;
  let sumAbsent = 0;
  for (let m = 0; m < MEMBER_NAMES.length; m++) {
    const c = counts[MEMBER_IDS[m]];
    const total = c.hadir + c.izin + c.berhalangan;
    const rate = total > 0 ? Math.round((c.hadir / total) * 1000) / 10 : 0;
    sumHadir += c.hadir;
    sumIzin += c.izin;
    sumAbsent += c.berhalangan;
    rows.push([
      m + 1,
      MEMBER_NAMES[m],
      MEMBER_ROLES[m] || "Anggota",
      c.hadir,
      c.izin,
      c.berhalangan,
      total,
      rate,
    ]);
  }
  const totalAll = sumHadir + sumIzin + sumAbsent;
  const teamRate = totalAll > 0 ? Math.round((sumHadir / totalAll) * 1000) / 10 : 0;
  const totalRow = MEMBER_NAMES.length + 2;
  rows.push([
    "",
    "TOTAL TIM",
    MEMBER_NAMES.length + " Anggota",
    sumHadir,
    sumIzin,
    sumAbsent,
    list.length,
    teamRate,
  ]);
  rekap.getRange(1, 1, Math.max(rekap.getLastRow(), rows.length), headers.length).clearContent();
  rekap.getRange(1, 1, rows.length, headers.length).setValues(rows);
  rekap.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  rekap.getRange(totalRow, 1, 1, headers.length).setFontWeight("bold");
}

function updateAttendanceSheetAndCsv_(ss, attendanceRecords) {
  const sheet = getAttendanceSheet_(ss);
  const headers = [
    "id",
    "tanggal",
    "update_terakhir",
    "kegiatan",
    "pencatat",
  ].concat(MEMBER_NAMES);
  const rows = [headers];
  const list = Array.isArray(attendanceRecords) ? attendanceRecords : [];
  for (let i = 0; i < list.length; i++) {
    const rec = list[i];
    const row = [
      rec.id || "",
      rec.dateIso || "",
      rec.updatedAtIso || "",
      rec.activity || "",
      rec.recordedBy || "Sekretaris",
    ];
    for (let m = 0; m < MEMBER_IDS.length; m++) {
      const found = (rec.entries || []).find(function (e) {
        return e.memberId === MEMBER_IDS[m];
      });
      row.push(found ? found.status : "Hadir");
    }
    rows.push(row);
  }
  const clearRows = Math.max(sheet.getLastRow(), rows.length);
  sheet.getRange(1, 1, clearRows, headers.length).clearContent();
  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);
  updateRekapSheet_(ss, list);

  const csvContent =
    rows
      .map(function (r) {
        return r
          .map(function (v) {
            const s = String(v == null ? "" : v);
            return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
          })
          .join(",");
      })
      .join("\n") + "\n";

  const folder = DriveApp.getFolderById(FOLDER_ID);
  const files = folder.getFilesByName(CSV_FILE_NAME);
  if (files.hasNext()) {
    files.next().setContent(csvContent);
  } else {
    folder.createFile(CSV_FILE_NAME, csvContent, MimeType.CSV);
  }
}

function updateModuleTabs_(ss, snapshot) {
  writeTableSheet_(
    ss,
    "Timbangan",
    ["id", "tanggal", "rw", "kategori", "berat_kg", "catatan"],
    snapshot.weighLogs.map(function (w) {
      return [w.id, w.dateIso, w.rw, w.category, w.weightKg, w.note || ""];
    })
  );
  writeTableSheet_(
    ss,
    "Data_Warga",
    ["id", "nama_kk", "rw", "rt", "program_pilah", "catatan"],
    snapshot.residents.map(function (r) {
      return [
        r.id,
        r.householdHead,
        r.rw,
        r.rt,
        r.wasteProgramJoined ? "Ikut" : "Terdata",
        r.note || "",
      ];
    })
  );
  writeTableSheet_(
    ss,
    "Jadwal_Kuliah",
    ["id", "anggota", "hari", "mulai", "selesai", "mata_kuliah", "mode"],
    snapshot.courses.map(function (c) {
      return [
        c.id,
        c.memberId,
        c.day,
        c.startTime,
        c.endTime,
        c.courseName,
        c.mode,
      ];
    })
  );
  writeTableSheet_(
    ss,
    "Bahan_Laporan",
    ["id", "judul", "kategori", "rw", "status", "ringkasan"],
    snapshot.reportMaterials.map(function (m) {
      return [m.id, m.title, m.category, m.rw, m.status, m.summary || ""];
    })
  );
  writeTableSheet_(
    ss,
    "Draf_Jadwal",
    ["id", "agenda", "rw", "hari_jam", "lokasi", "pj"],
    snapshot.drafts.map(function (d) {
      return [d.id, d.title, d.rw, d.dayTime, d.location, d.pic];
    })
  );
}

const MEDIA_FOLDER_ID = "1KKKq_G4Xd3jeMJHCQxQZwkQMyY43Xn4w";
const JADWAL_FOLDER_ID = "1Zvxu7g97rHWDNPtM0hU35Moe90nRKAeG";

function collectMedia_(folder, items, depth) {
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    const type = f.getMimeType();
    if (type.indexOf("image/") !== 0 && type.indexOf("video/") !== 0) continue;
    const id = f.getId();
    items.push({
      id: id,
      name: f.getName(),
      mimeType: type,
      modifiedTime: f.getLastUpdated().toISOString(),
      rw: "Semua RW",
      url: "https://drive.google.com/file/d/" + id + "/view",
      thumbnailUrl: "https://drive.google.com/thumbnail?id=" + id + "&sz=w1000",
    });
  }
  if (depth >= 5) return;
  const subs = folder.getFolders();
  while (subs.hasNext()) collectMedia_(subs.next(), items, depth + 1);
}

function inferProdiFromFileName_(name) {
  const lower = String(name || "").toLowerCase();
  if (lower.indexOf("teknik komputer") >= 0) return "Teknik Komputer";
  if (lower.indexOf("ilmu komunikasi") >= 0 || lower.indexOf("ilkom") >= 0) {
    return "Ilmu Komunikasi";
  }
  if (lower.indexOf("sastra inggris") >= 0 || lower.indexOf("sasing") >= 0) {
    return "Sastra Inggris";
  }
  if (lower.indexOf("sistem informasi") >= 0) return "Sistem Informasi";
  return "";
}

function collectJadwal_(folder, items, depth, prodiLabel) {
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    const type = f.getMimeType();
    if (type === "application/vnd.google-apps.folder") continue;
    const id = f.getId();
    const name = f.getName();
    items.push({
      id: id,
      name: name,
      mimeType: type,
      modifiedTime: f.getLastUpdated().toISOString(),
      rw: "Semua RW",
      prodi: prodiLabel || inferProdiFromFileName_(name),
      url: "https://drive.google.com/file/d/" + id + "/view",
      thumbnailUrl: "https://drive.google.com/thumbnail?id=" + id + "&sz=w1000",
    });
  }
  if (depth >= 5) return;
  const subs = folder.getFolders();
  while (subs.hasNext()) {
    const sub = subs.next();
    collectJadwal_(sub, items, depth + 1, sub.getName());
  }
}

function listMedia_() {
  const items = [];
  collectMedia_(DriveApp.getFolderById(MEDIA_FOLDER_ID), items, 0);
  items.sort(function (a, b) {
    return a.modifiedTime < b.modifiedTime ? 1 : -1;
  });
  return items;
}

function listJadwal_() {
  const items = [];
  collectJadwal_(DriveApp.getFolderById(JADWAL_FOLDER_ID), items, 0, "");
  items.sort(function (a, b) {
    return a.modifiedTime < b.modifiedTime ? 1 : -1;
  });
  return items;
}

function doGet(e) {
  const action = e && e.parameter ? e.parameter.action : "";
  if (action === "media") {
    return ContentService.createTextOutput(
      JSON.stringify({ items: listMedia_() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
  if (action === "jadwal") {
    return ContentService.createTextOutput(
      JSON.stringify({ items: listJadwal_() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
  if (action === "drive") {
    return ContentService.createTextOutput(
      JSON.stringify({
        dokumentasi: listMedia_(),
        jadwalKelas: listJadwal_(),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }
  const ss = getSpreadsheet_();
  const snapshot = readSnapshot_(ss);
  const sheetAttendance = readAttendanceFromSheet_(ss);
  const tombstones = snapshot.tombstones || {};
  snapshot.attendanceRecords = mergeAttendanceList_(
    snapshot.attendanceRecords,
    [],
    sheetAttendance,
    tombstones.attendanceRecords || {}
  );
  const rekapSheet = ss.getSheetByName(REKAP_SHEET_NAME);
  const rekapNeedsFix =
    !rekapSheet ||
    String(rekapSheet.getRange(2, 4).getDisplayValue() || "").indexOf("#") === 0;
  if (sheetAttendance.length === 0 && snapshot.attendanceRecords.length > 0) {
    updateAttendanceSheetAndCsv_(ss, snapshot.attendanceRecords);
    SpreadsheetApp.flush();
  } else if (rekapNeedsFix) {
    updateRekapSheet_(ss, snapshot.attendanceRecords);
    SpreadsheetApp.flush();
  }
  return ContentService.createTextOutput(JSON.stringify(snapshot)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const rawBody =
      e && e.postData && typeof e.postData.contents === "string"
        ? e.postData.contents
        : "{}";
    const incoming = JSON.parse(rawBody || "{}");
    const ss = getSpreadsheet_();
    const existing = readSnapshot_(ss);
    const sheetAttendance = readAttendanceFromSheet_(ss);

    const tombstones = Object.assign({}, existing.tombstones || {});
    const incomingDeleted = incoming.deletedIds || {};
    const tableNames = [
      "courses",
      "drafts",
      "weighLogs",
      "residents",
      "attendanceRecords",
      "reportMaterials",
    ];
    for (let t = 0; t < tableNames.length; t++) {
      const table = tableNames[t];
      const map = Object.assign({}, tombstones[table] || {});
      const delIds = Array.isArray(incomingDeleted[table])
        ? incomingDeleted[table]
        : [];
      for (let d = 0; d < delIds.length; d++) {
        if (delIds[d]) {
          map[String(delIds[d])] = new Date().toISOString();
        }
      }
      const incList = Array.isArray(incoming[table]) ? incoming[table] : [];
      for (let k = 0; k < incList.length; k++) {
        if (incList[k] && incList[k].id && map[incList[k].id]) {
          delete map[incList[k].id];
        }
      }
      tombstones[table] = map;
    }

    const merged = {
      courses: mergeGenericList_(
        existing.courses,
        incoming.courses,
        tombstones.courses || {}
      ),
      drafts: mergeGenericList_(
        existing.drafts,
        incoming.drafts,
        tombstones.drafts || {}
      ),
      weighLogs: mergeGenericList_(
        existing.weighLogs,
        incoming.weighLogs,
        tombstones.weighLogs || {}
      ),
      residents: mergeGenericList_(
        existing.residents,
        incoming.residents,
        tombstones.residents || {}
      ),
      attendanceRecords: mergeAttendanceList_(
        existing.attendanceRecords,
        incoming.attendanceRecords,
        sheetAttendance,
        tombstones.attendanceRecords || {}
      ),
      reportMaterials: mergeGenericList_(
        existing.reportMaterials,
        incoming.reportMaterials,
        tombstones.reportMaterials || {}
      ),
      tombstones: tombstones,
    };

    writeSnapshotChunks_(ss, merged);
    updateAttendanceSheetAndCsv_(ss, merged.attendanceRecords);
    updateModuleTabs_(ss, merged);
    SpreadsheetApp.flush();

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        count: merged.attendanceRecords.length,
        snapshot: merged,
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
