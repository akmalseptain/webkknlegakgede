/**
 * Google Apps Script Web App opsional untuk sinkronisasi otomatis lintas HP/laptop
 * KKN 03 Lebakgede (1 Google Sheet master + file CSV otomatis di Google Drive).
 *
 * Cara pasang sekali (tanpa pengguna perlu memasukkan link di website):
 * 1. Buka https://script.google.com/ -> Project Baru -> tempel skrip ini.
 * 2. Jalankan `setupDatabaseOnce()` sekali atau langsung Deploy -> Web App.
 * 3. Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Salin Web App URL lalu masukkan ke GitHub Repo Settings -> Secrets & variables
 *    -> Actions -> Variables -> buat variable `NEXT_PUBLIC_SYNC_API_URL`.
 */

const FOLDER_ID = "1bnzdh30yhlO-GFkNokiRafDSInzsqFjL"; // KEBUTUHAN KKN KEL 3
const SHEET_FILE_NAME = "KKN03_DATABASE_MASTER";
const CSV_FILE_NAME = "presensi-kkn03.csv";

function getOrCreateSpreadsheet_() {
  const folder = DriveApp.getFolderById(FOLDER_ID);
  const existing = folder.getFilesByName(SHEET_FILE_NAME);
  if (existing.hasNext()) {
    return SpreadsheetApp.openById(existing.next().getId());
  }
  const ss = SpreadsheetApp.create(SHEET_FILE_NAME);
  const file = DriveApp.getFileById(ss.getId());
  folder.addFile(file);
  DriveApp.getRootFolder().removeFile(file);
  return ss;
}

function readSnapshot_(ss) {
  let sheet = ss.getSheetByName("snapshot");
  if (!sheet) {
    sheet = ss.insertSheet("snapshot");
    sheet.getRange(1, 1).setValue(
      JSON.stringify({
        courses: [],
        drafts: [],
        weighLogs: [],
        residents: [],
        attendanceRecords: [],
        reportMaterials: [],
      })
    );
  }
  const raw = sheet.getRange(1, 1).getValue();
  return raw ? JSON.parse(raw) : {};
}

function updateAttendanceSheetAndCsv_(ss, attendanceRecords) {
  let sheet = ss.getSheetByName("presensi");
  if (!sheet) {
    sheet = ss.insertSheet("presensi");
  }
  sheet.clearContents();
  const members = [
    "Revan", "Abdul", "Akmal", "Gio", "Peka",
    "Khansa", "Najwa", "Ken", "Reza", "Ibrahim", "Ikram"
  ];
  const ids = [
    "revan", "abdul", "akmal", "gio", "peka",
    "khansa", "najwa", "ken", "reza", "ibrahim", "ikram"
  ];
  const headers = ["id", "tanggal", "update_terakhir", "kegiatan", "pencatat"].concat(members);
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
    for (let m = 0; m < ids.length; m++) {
      const found = (rec.entries || []).find(function (e) {
        return e.memberId === ids[m];
      });
      row.push(found ? found.status : "Hadir");
    }
    rows.push(row);
  }
  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);

  const csvContent = rows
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

function doGet() {
  const ss = getOrCreateSpreadsheet_();
  const snapshot = readSnapshot_(ss);
  return ContentService.createTextOutput(JSON.stringify(snapshot)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const incoming = JSON.parse(e.postData.contents || "{}");
    const ss = getOrCreateSpreadsheet_();
    const snapshot = {
      courses: Array.isArray(incoming.courses) ? incoming.courses : [],
      drafts: Array.isArray(incoming.drafts) ? incoming.drafts : [],
      weighLogs: Array.isArray(incoming.weighLogs) ? incoming.weighLogs : [],
      residents: Array.isArray(incoming.residents) ? incoming.residents : [],
      attendanceRecords: Array.isArray(incoming.attendanceRecords)
        ? incoming.attendanceRecords
        : [],
      reportMaterials: Array.isArray(incoming.reportMaterials)
        ? incoming.reportMaterials
        : [],
    };
    const snapSheet = ss.getSheetByName("snapshot") || ss.insertSheet("snapshot");
    snapSheet.getRange(1, 1).setValue(JSON.stringify(snapshot));
    updateAttendanceSheetAndCsv_(ss, snapshot.attendanceRecords);
    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, count: snapshot.attendanceRecords.length })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
