"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  DAYS_OF_WEEK,
  type DayOfWeek,
  DRIVE_FOLDERS,
  type DriveFileEntry,
  type DriveManifest,
  PRODI_SCHEDULES,
  type ProdiId,
  type RwCode,
  TEAM_MEMBERS,
} from "@/data/kkn-data";
import { trapModalFocus } from "@/lib/focus-trap";
import {
  addCourseSchedule,
  addScheduleDraft,
  type CourseScheduleItem,
  downloadTextFile,
  getCoursesServerSnapshot,
  getCoursesSnapshot,
  getDraftsServerSnapshot,
  getDraftsSnapshot,
  type LocalScheduleDraft,
  removeCourseSchedule,
  removeScheduleDraft,
  subscribeStore,
  toCsvString,
} from "@/lib/local-store";
import { CloseIcon, ExternalArrowIcon, FolderIcon, RefreshIcon } from "./Icons";
import styles from "./KknPortal.module.css";

type RwFilter = "Semua" | RwCode;

const RW_FILTERS: RwFilter[] = ["Semua", "RW 08", "RW 09", "RW 10", "RW 11"];

function inferProdiLabel(item: DriveFileEntry): string {
  if (item.prodi?.trim()) return item.prodi.trim();
  const lower = item.name.toLowerCase();
  if (lower.includes("teknik komputer")) return "Teknik Komputer";
  if (lower.includes("ilmu komunikasi") || lower.includes("ilkom")) {
    return "Ilmu Komunikasi";
  }
  if (lower.includes("sastra inggris") || lower.includes("sasing")) {
    return "Sastra Inggris";
  }
  if (lower.includes("sistem informasi")) return "Sistem Informasi";
  return "";
}

interface CourseScheduleSectionProps {
  manifest: DriveManifest;
  onManifestUpdate: (next: DriveManifest) => void;
  activeRwFilter: RwFilter;
  onChangeRwFilter: (rw: RwFilter) => void;
  onAnnounce: (message: string) => void;
}

export function CourseScheduleSection({
  manifest,
  onManifestUpdate,
  activeRwFilter,
  onChangeRwFilter,
  onAnnounce,
}: CourseScheduleSectionProps) {
  const courses = useSyncExternalStore(
    subscribeStore,
    getCoursesSnapshot,
    getCoursesServerSnapshot,
  );

  const drafts = useSyncExternalStore(
    subscribeStore,
    getDraftsSnapshot,
    getDraftsServerSnapshot,
  );

  const [activeProdiId, setActiveProdiId] =
    useState<ProdiId>("teknik-komputer");
  const [prodiFormOpen, setProdiFormOpen] = useState(false);
  const [prodiDay, setProdiDay] = useState<DayOfWeek>("Senin");
  const [prodiCourseName, setProdiCourseName] = useState("");
  const [prodiStartTime, setProdiStartTime] = useState("08:00");
  const [prodiEndTime, setProdiEndTime] = useState("10:30");
  const [prodiMode, setProdiMode] =
    useState<CourseScheduleItem["mode"]>("Kampus");
  const [prodiFormError, setProdiFormError] = useState<string | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    TEAM_MEMBERS[0].id,
  );
  const [showAllMembers, setShowAllMembers] = useState(false);

  // Add course form state
  const [courseDay, setCourseDay] = useState<DayOfWeek>("Senin");
  const [courseName, setCourseName] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("10:30");
  const [mode, setMode] = useState<CourseScheduleItem["mode"]>("Kampus");
  const [courseFormError, setCourseFormError] = useState<string | null>(null);

  // Drive JADWAL KELAS sync + optional local agenda draft composer
  const [syncState, setSyncState] = useState<"idle" | "loading" | "error">(
    "idle",
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<DriveFileEntry | null>(null);
  const previewModalRef = useRef<HTMLDivElement>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftRw, setDraftRw] = useState<LocalScheduleDraft["rw"]>("RW 08");
  const [draftDayTime, setDraftDayTime] = useState("");
  const [draftLocation, setDraftLocation] = useState("");
  const [draftPic, setDraftPic] = useState("Akmal");
  const [draftFormError, setDraftFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!previewFile || !previewModalRef.current) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const release = trapModalFocus(previewModalRef.current, () =>
      setPreviewFile(null),
    );
    return () => {
      release();
      previouslyFocused?.focus();
    };
  }, [previewFile]);

  const activeProdi =
    PRODI_SCHEDULES.find((prodi) => prodi.id === activeProdiId) ??
    PRODI_SCHEDULES[0];

  const activeProdiCustomCourses = courses
    .filter((item) => item.memberId === `prodi:${activeProdi.id}`)
    .sort((a, b) => {
      const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });

  const activeProdiDriveFiles = manifest.folders.jadwalKelas.items.filter(
    (item) =>
      inferProdiLabel(item).toLowerCase() === activeProdi.name.toLowerCase(),
  );

  const activeProdiTotalCourses =
    activeProdi.courses.length + activeProdiCustomCourses.length;

  const activeProdiTotalSks = activeProdi.courses.reduce(
    (sum, course) => sum + (course.sks ?? 0),
    0,
  );

  const memberCoursesOnly = courses.filter((item) =>
    TEAM_MEMBERS.some((member) => member.id === item.memberId),
  );

  const activeMember =
    TEAM_MEMBERS.find((member) => member.id === selectedMemberId) ??
    TEAM_MEMBERS[0];

  const memberCourses = courses
    .filter((item) => item.memberId === activeMember.id)
    .sort((a, b) => {
      const dayDiff = DAYS_OF_WEEK.indexOf(a.day) - DAYS_OF_WEEK.indexOf(b.day);
      if (dayDiff !== 0) return dayDiff;
      return a.startTime.localeCompare(b.startTime);
    });

  const driveItems = manifest.folders.jadwalKelas.items.filter(
    (item) =>
      activeRwFilter === "Semua" ||
      !item.rw ||
      item.rw === "Semua RW" ||
      item.rw === activeRwFilter,
  );

  const visibleDrafts = drafts.filter(
    (item) =>
      activeRwFilter === "Semua" ||
      item.rw === "Semua RW" ||
      item.rw === activeRwFilter,
  );

  function handleProdiKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % PRODI_SCHEDULES.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + PRODI_SCHEDULES.length) % PRODI_SCHEDULES.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = PRODI_SCHEDULES.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const target = PRODI_SCHEDULES[nextIndex];
    setActiveProdiId(target.id);
    document.getElementById(`tab-prodi-${target.id}`)?.focus();
  }

  function handleAddProdiCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !prodiCourseName.trim() ||
      !prodiStartTime.trim() ||
      !prodiEndTime.trim()
    ) {
      setProdiFormError(
        "Nama mata kuliah, jam mulai, dan jam selesai wajib diisi.",
      );
      return;
    }

    const nextCourse: CourseScheduleItem = {
      id: `prodi-${activeProdi.id}-${Date.now()}`,
      memberId: `prodi:${activeProdi.id}`,
      day: prodiDay,
      startTime: prodiStartTime.trim(),
      endTime: prodiEndTime.trim(),
      courseName: prodiCourseName.trim(),
      mode: prodiMode,
    };

    addCourseSchedule(nextCourse);
    setProdiCourseName("");
    setProdiFormError(null);
    setProdiFormOpen(false);
    onAnnounce(
      `Mata kuliah "${nextCourse.courseName}" ditambahkan ke jadwal prodi ${activeProdi.name}.`,
    );
  }

  function handleAddCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!courseName.trim() || !startTime.trim() || !endTime.trim()) {
      setCourseFormError(
        "Nama mata kuliah, jam mulai, dan jam selesai wajib diisi.",
      );
      return;
    }

    const nextCourse: CourseScheduleItem = {
      id: `mk-${Date.now()}`,
      memberId: activeMember.id,
      day: courseDay,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      courseName: courseName.trim(),
      mode,
    };

    addCourseSchedule(nextCourse);
    setCourseName("");
    setCourseFormError(null);
    onAnnounce(
      `Mata kuliah "${nextCourse.courseName}" ditambahkan ke jadwal ${activeMember.name}.`,
    );
  }

  function exportCoursesCsv() {
    const csv = toCsvString(
      [
        "Anggota",
        "Peran",
        "Hari",
        "Jam Mulai",
        "Jam Selesai",
        "Mata Kuliah",
        "Mode",
      ],
      courses.map((item) => {
        if (item.memberId.startsWith("prodi:")) {
          const pid = item.memberId.slice("prodi:".length);
          const prodiInfo = PRODI_SCHEDULES.find((p) => p.id === pid);
          return [
            prodiInfo ? `Prodi ${prodiInfo.name}` : item.memberId,
            "Program Studi",
            item.day,
            item.startTime,
            item.endTime,
            item.courseName,
            item.mode,
          ];
        }
        const owner = TEAM_MEMBERS.find((m) => m.id === item.memberId);
        return [
          owner?.name ?? item.memberId,
          owner?.primaryRole ?? "-",
          item.day,
          item.startTime,
          item.endTime,
          item.courseName,
          item.mode,
        ];
      }),
    );
    downloadTextFile(
      "jadwal-kuliah-anggota-kkn03.csv",
      csv,
      "text/csv;charset=utf-8",
    );
    onAnnounce("File CSV jadwal mata kuliah seluruh anggota diunduh.");
  }

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_SYNC_API_URL?.trim()) {
      void refreshDriveManifest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sinkron awal saat halaman dibuka
  }, []);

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
      const syncUrl = process.env.NEXT_PUBLIC_SYNC_API_URL?.trim();
      if (syncUrl) {
        try {
          const live = await fetch(`${syncUrl}?action=jadwal`, {
            cache: "no-store",
          });
          const data = (await live.json()) as { items?: DriveFileEntry[] };
          if (Array.isArray(data.items)) {
            nextManifest.folders.jadwalKelas.items = data.items;
            nextManifest.lastCheckedIso = new Date().toISOString();
          }
        } catch {
          /* endpoint lama atau offline: tetap pakai manifest statis */
        }
      }
      onManifestUpdate(nextManifest);
      setSyncState("idle");
      onAnnounce(
        `Manifest folder JADWAL KELAS diperbarui: ${nextManifest.folders.jadwalKelas.items.length} file ditemukan.`,
      );
    } catch {
      setSyncState("error");
      setSyncError(
        "Gagal memeriksa manifest Drive lokal. Periksa koneksi jaringan lalu coba lagi.",
      );
      onAnnounce("Gagal memeriksa status folder JADWAL KELAS.");
    }
  }

  function handleAddDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftTitle.trim() || !draftDayTime.trim() || !draftLocation.trim()) {
      setDraftFormError(
        "Nama kegiatan, waktu pelaksanaan, dan lokasi wajib diisi.",
      );
      return;
    }

    const newDraft: LocalScheduleDraft = {
      id: `${Date.now()}`,
      title: draftTitle.trim(),
      rw: draftRw,
      dayTime: draftDayTime.trim(),
      location: draftLocation.trim(),
      pic: draftPic.trim() || "Sekretaris",
    };

    addScheduleDraft(newDraft);
    setDraftTitle("");
    setDraftDayTime("");
    setDraftLocation("");
    setDraftFormError(null);
    setComposerOpen(false);
    onAnnounce(`Draf jadwal "${newDraft.title}" disimpan di browser ini.`);
  }

  return (
    <section
      id="kuliah"
      className={styles.sectionAlt}
      aria-labelledby="kuliah-heading"
    >
      <div className={styles.container}>
        <div className={styles.sectionHeaderRow}>
          <div className={styles.sectionHeader}>
            <p className={styles.sectionEyebrow}>
              Modul 05 · Jadwal Kuliah Anggota &amp; Kelas Warga
            </p>
            <h2 id="kuliah-heading" className={styles.sectionTitle}>
              Jadwal Mata Kuliah Tiap Anggota KKN
            </h2>
            <p className={styles.sectionSubtitle}>
              Pilih salah satu dari 11 anggota untuk mengecek kesibukan kuliah
              mingguan (Senin hingga Sabtu), agar penjadwalan turun ke RW 08-11
              tidak bentrok.
            </p>
          </div>

          <div className={styles.actionRowWrap}>
            <button
              type="button"
              className={styles.secondaryBtn}
              aria-pressed={showAllMembers}
              onClick={() => setShowAllMembers((prev) => !prev)}
            >
              {showAllMembers
                ? "Tampilkan Per Anggota"
                : "Lihat Ringkasan Semua Anggota"}
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={courses.length === 0}
              onClick={exportCoursesCsv}
            >
              Unduh CSV Kuliah
            </button>
          </div>
        </div>

        {/* Jadwal 4 Program Studi: Teknik Komputer, Ilmu Komunikasi, Sastra Inggris, Sistem Informasi */}
        <div className={`${styles.surfacePanel} ${styles.prodiPanel}`}>
          <div className={styles.panelHeaderSplit}>
            <div>
              <p className={styles.microLabelLeft}>
                Jadwal Kuliah Berdasarkan Program Studi
              </p>
              <h3 className={styles.panelHeading}>
                4 Program Studi KKN 03 Lebakgede
              </h3>
              <p className={styles.panelLead}>
                Daftar jadwal kelas untuk Teknik Komputer, Ilmu Komunikasi,
                Sastra Inggris, dan Sistem Informasi. Saat ini baru Teknik
                Komputer yang datanya sudah tersedia.
              </p>
            </div>
            <span className={styles.statusNeutral}>
              {activeProdiTotalCourses > 0
                ? `${activeProdiTotalCourses} Mata Kuliah`
                : "Menunggu Data"}
            </span>
          </div>

          <div
            className={styles.opsTabList}
            role="tablist"
            aria-label="Pilih program studi KKN 03"
          >
            {PRODI_SCHEDULES.map((prodi, idx) => {
              const isSelected = prodi.id === activeProdi.id;
              const customCount = courses.filter(
                (c) => c.memberId === `prodi:${prodi.id}`,
              ).length;
              const total = prodi.courses.length + customCount;
              const driveCount = manifest.folders.jadwalKelas.items.filter(
                (item) =>
                  inferProdiLabel(item).toLowerCase() ===
                  prodi.name.toLowerCase(),
              ).length;
              return (
                <button
                  key={prodi.id}
                  id={`tab-prodi-${prodi.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`tabpanel-prodi-${prodi.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => {
                    setActiveProdiId(prodi.id);
                    setProdiFormOpen(false);
                    setProdiFormError(null);
                  }}
                  onKeyDown={(e) => handleProdiKeyDown(e, idx)}
                  className={`${styles.opsTabBtn} ${
                    isSelected ? styles.opsTabBtnActive : ""
                  }`}
                >
                  <span>{prodi.name}</span>
                  {total > 0 ? (
                    <span className={styles.opsTabTag}>{total} MK</span>
                  ) : driveCount > 0 ? (
                    <span className={styles.opsTabTag}>{driveCount} File</span>
                  ) : (
                    <span className={styles.prodiEmptyTag}>Belum ada data</span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            id={`tabpanel-prodi-${activeProdi.id}`}
            role="tabpanel"
            aria-labelledby={`tab-prodi-${activeProdi.id}`}
          >
            <div className={styles.prodiMetaBar}>
              <div className={styles.prodiMetaText}>
                <strong>{activeProdi.name}</strong>
                {activeProdi.memberNames.length > 0 && (
                  <>
                    {" · "}
                    <span className={styles.prodiMetaSub}>
                      Anggota: {activeProdi.memberNames.join(", ")}
                    </span>
                  </>
                )}
                {activeProdiTotalSks > 0 && (
                  <>
                    {" · "}
                    <span className={styles.prodiMetaSub}>
                      {activeProdiTotalSks} SKS
                    </span>
                  </>
                )}
                {" · "}
                <span className={styles.prodiMetaSub}>
                  Sumber: {activeProdi.sourceLabel}
                </span>
              </div>

              <div className={styles.actionRowWrap}>
                {activeProdiDriveFiles.length > 0 && (
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setPreviewFile(activeProdiDriveFiles[0])}
                  >
                    Lihat File Jadwal
                  </button>
                )}
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  aria-expanded={prodiFormOpen}
                  onClick={() => {
                    setProdiFormOpen((prev) => !prev);
                    setProdiFormError(null);
                  }}
                >
                  {prodiFormOpen
                    ? "Tutup Form Prodi"
                    : `Input Jadwal ${activeProdi.name}`}
                </button>
              </div>
            </div>

            {activeProdiTotalCourses > 0 ? (
              <div className={styles.tableScrollWrap}>
                <table className={styles.dataTable}>
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Hari</th>
                      <th>Jam</th>
                      <th>Mata Kuliah</th>
                      <th>SKS</th>
                      <th>Ruang</th>
                      <th>Dosen</th>
                      <th>Mode / Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeProdi.courses.map((course) => (
                      <tr
                        key={`${activeProdi.id}-${course.code ?? course.courseName}`}
                      >
                        <td>
                          <span className={styles.prodiCodeBadge}>
                            {course.code ?? "-"}
                          </span>
                        </td>
                        <td>{course.day}</td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          {course.startTime} - {course.endTime}
                        </td>
                        <td>{course.courseName}</td>
                        <td>{course.sks ?? "-"}</td>
                        <td>{course.room ?? "-"}</td>
                        <td>{course.lecturer ?? "-"}</td>
                        <td>{course.mode}</td>
                      </tr>
                    ))}
                    {activeProdiCustomCourses.map((course) => (
                      <tr key={course.id}>
                        <td>
                          <span className={styles.prodiCodeBadge}>
                            Tambahan
                          </span>
                        </td>
                        <td>{course.day}</td>
                        <td>
                          {course.startTime} - {course.endTime}
                        </td>
                        <td>{course.courseName}</td>
                        <td>-</td>
                        <td>-</td>
                        <td>-</td>
                        <td>
                          <button
                            type="button"
                            className={styles.deleteBtn}
                            onClick={() => removeCourseSchedule(course.id)}
                            aria-label={`Hapus mata kuliah prodi ${course.courseName}`}
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : activeProdiDriveFiles.length > 0 ? (
              <div className={styles.emptyCard}>
                <h4 className={styles.emptyTitle}>
                  File jadwal {activeProdi.name} ditemukan di Google Drive
                </h4>
                <p className={styles.emptyDesc}>
                  Berkas {activeProdiDriveFiles.map((f) => f.name).join(", ")}{" "}
                  sudah masuk di folder JADWAL KELAS dan siap disalin ke tabel.
                </p>
              </div>
            ) : (
              <div className={styles.emptyCard}>
                <h4 className={styles.emptyTitle}>
                  Belum ada data jadwal {activeProdi.name}
                </h4>
                <p className={styles.emptyDesc}>{activeProdi.emptyNote}</p>
              </div>
            )}

            {prodiFormOpen && (
              <form
                onSubmit={handleAddProdiCourse}
                className={styles.draftForm}
                noValidate
              >
                <h4 className={styles.formSubHeading}>
                  Tambah Mata Kuliah Prodi {activeProdi.name}
                </h4>

                <div className={styles.formGrid}>
                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="prodi-course-day"
                      className={styles.fieldLabel}
                    >
                      Hari Prodi
                    </label>
                    <select
                      id="prodi-course-day"
                      value={prodiDay}
                      onChange={(e) => setProdiDay(e.target.value as DayOfWeek)}
                      className={styles.fieldInput}
                    >
                      {DAYS_OF_WEEK.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="prodi-course-mode"
                      className={styles.fieldLabel}
                    >
                      Sistem Kuliah Prodi
                    </label>
                    <select
                      id="prodi-course-mode"
                      value={prodiMode}
                      onChange={(e) =>
                        setProdiMode(
                          e.target.value as CourseScheduleItem["mode"],
                        )
                      }
                      className={styles.fieldInput}
                    >
                      <option value="Kampus">Kampus (Tatap Muka)</option>
                      <option value="Daring">Daring (Online)</option>
                    </select>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="prodi-course-start"
                      className={styles.fieldLabel}
                    >
                      Jam Mulai Prodi
                    </label>
                    <input
                      id="prodi-course-start"
                      type="time"
                      value={prodiStartTime}
                      onChange={(e) => setProdiStartTime(e.target.value)}
                      className={styles.fieldInput}
                    />
                  </div>

                  <div className={styles.fieldGroup}>
                    <label
                      htmlFor="prodi-course-end"
                      className={styles.fieldLabel}
                    >
                      Jam Selesai Prodi
                    </label>
                    <input
                      id="prodi-course-end"
                      type="time"
                      value={prodiEndTime}
                      onChange={(e) => setProdiEndTime(e.target.value)}
                      className={styles.fieldInput}
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <label
                    htmlFor="prodi-course-name"
                    className={styles.fieldLabel}
                  >
                    Nama Mata Kuliah Prodi
                  </label>
                  <input
                    id="prodi-course-name"
                    type="text"
                    value={prodiCourseName}
                    onChange={(e) => setProdiCourseName(e.target.value)}
                    placeholder={`Contoh: Mata Kuliah ${activeProdi.name}`}
                    className={styles.fieldInput}
                  />
                </div>

                {prodiFormError && (
                  <p role="alert" className={styles.errorText}>
                    {prodiFormError}
                  </p>
                )}

                <div className={styles.formActions}>
                  <button type="submit" className={styles.primaryBtn}>
                    Simpan Jadwal Prodi
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        <div className={styles.courseWorkspaceGrid}>
          {/* 11-member selector */}
          <div className={styles.surfacePanel}>
            <h3 className={styles.panelHeading}>Daftar 11 Anggota KKN 03</h3>
            <p className={styles.panelLead}>
              Klik nama anggota untuk melihat atau menambahkan jadwal mata
              kuliahnya.
            </p>

            <div
              className={styles.memberPickerList}
              role="group"
              aria-label="Pilih anggota KKN untuk melihat jadwal kuliah"
            >
              {TEAM_MEMBERS.map((member) => {
                const count = courses.filter(
                  (c) => c.memberId === member.id,
                ).length;
                const isSelected = member.id === activeMember.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedMemberId(member.id);
                      setShowAllMembers(false);
                    }}
                    className={`${styles.memberPickerBtn} ${
                      isSelected ? styles.memberPickerBtnActive : ""
                    }`}
                  >
                    <div className={styles.memberPickerMeta}>
                      <span className={styles.memberPickerName}>
                        {member.name}
                      </span>
                      <span className={styles.memberPickerRole}>
                        {member.primaryRole}
                      </span>
                    </div>
                    <span className={styles.memberCountPill}>{count} MK</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right pane: timetable & add course */}
          <div className={styles.surfacePanel}>
            {showAllMembers ? (
              <div>
                <h3 className={styles.panelHeading}>
                  Ringkasan Jadwal Kuliah Semua Anggota (
                  {memberCoursesOnly.length} Mata Kuliah)
                </h3>
                <p className={styles.panelLead}>
                  Menampilkan seluruh jadwal kuliah yang telah dicatat oleh
                  anggota Kelompok 3.
                </p>

                {memberCoursesOnly.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <h4 className={styles.emptyTitle}>
                      Belum ada jadwal mata kuliah yang disimpan
                    </h4>
                    <p className={styles.emptyDesc}>
                      Pilih nama anggota di panel kiri untuk mengisikan mata
                      kuliah sesuai KRS agar koordinator mengetahui ketersediaan
                      waktu lapangan.
                    </p>
                  </div>
                ) : (
                  <div className={styles.tableScrollWrap}>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>Anggota</th>
                          <th>Hari</th>
                          <th>Jam</th>
                          <th>Mata Kuliah</th>
                          <th>Mode</th>
                        </tr>
                      </thead>
                      <tbody>
                        {memberCoursesOnly.map((item) => {
                          const owner = TEAM_MEMBERS.find(
                            (m) => m.id === item.memberId,
                          );
                          return (
                            <tr key={item.id}>
                              <td>{owner?.name ?? item.memberId}</td>
                              <td>{item.day}</td>
                              <td>
                                {item.startTime} - {item.endTime}
                              </td>
                              <td>{item.courseName}</td>
                              <td>{item.mode}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className={styles.panelHeaderSplit}>
                  <div>
                    <p className={styles.microLabelLeft}>
                      {activeMember.primaryRole}
                      {activeMember.rwCoverage
                        ? ` · ${activeMember.rwCoverage}`
                        : ""}
                    </p>
                    <h3 className={styles.panelHeading}>
                      Jadwal Kuliah {activeMember.name}
                    </h3>
                  </div>
                  <span className={styles.statusNeutral}>
                    {memberCourses.length} Mata Kuliah Tersimpan
                  </span>
                </div>

                {memberCourses.length === 0 ? (
                  <div className={styles.emptyCard}>
                    <h4 className={styles.emptyTitle}>
                      Belum ada jadwal mata kuliah untuk {activeMember.name}
                    </h4>
                    <p className={styles.emptyDesc}>
                      Tambahkan jadwal kuliah {activeMember.name} pada formulir
                      di bawah ini agar tim mengetahui jam kosong untuk turun ke
                      RW.
                    </p>
                  </div>
                ) : (
                  <div className={styles.tableScrollWrap}>
                    <table className={styles.dataTable}>
                      <thead>
                        <tr>
                          <th>Hari</th>
                          <th>Jam</th>
                          <th>Mata Kuliah</th>
                          <th>Mode</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {memberCourses.map((course) => (
                          <tr key={course.id}>
                            <td>{course.day}</td>
                            <td>
                              {course.startTime} - {course.endTime}
                            </td>
                            <td>{course.courseName}</td>
                            <td>{course.mode}</td>
                            <td>
                              <button
                                type="button"
                                className={styles.deleteBtn}
                                onClick={() => removeCourseSchedule(course.id)}
                                aria-label={`Hapus mata kuliah ${course.courseName}`}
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

                <form
                  onSubmit={handleAddCourse}
                  className={styles.draftForm}
                  noValidate
                >
                  <h4 className={styles.formSubHeading}>
                    Tambah Mata Kuliah untuk {activeMember.name}
                  </h4>

                  <div className={styles.formGrid}>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="course-day" className={styles.fieldLabel}>
                        Hari Kuliah
                      </label>
                      <select
                        id="course-day"
                        value={courseDay}
                        onChange={(e) =>
                          setCourseDay(e.target.value as DayOfWeek)
                        }
                        className={styles.fieldInput}
                      >
                        {DAYS_OF_WEEK.map((day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="course-mode"
                        className={styles.fieldLabel}
                      >
                        Sistem Kuliah
                      </label>
                      <select
                        id="course-mode"
                        value={mode}
                        onChange={(e) =>
                          setMode(e.target.value as CourseScheduleItem["mode"])
                        }
                        className={styles.fieldInput}
                      >
                        <option value="Kampus">Kampus (Tatap Muka)</option>
                        <option value="Daring">Daring (Online)</option>
                      </select>
                    </div>

                    <div className={styles.fieldGroup}>
                      <label
                        htmlFor="course-start"
                        className={styles.fieldLabel}
                      >
                        Jam Mulai
                      </label>
                      <input
                        id="course-start"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className={styles.fieldInput}
                      />
                    </div>

                    <div className={styles.fieldGroup}>
                      <label htmlFor="course-end" className={styles.fieldLabel}>
                        Jam Selesai
                      </label>
                      <input
                        id="course-end"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className={styles.fieldInput}
                      />
                    </div>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label htmlFor="course-name" className={styles.fieldLabel}>
                      Nama Mata Kuliah / Kelas
                    </label>
                    <input
                      id="course-name"
                      type="text"
                      value={courseName}
                      onChange={(e) => setCourseName(e.target.value)}
                      placeholder="Contoh: Rekayasa Perangkat Lunak (IF-3)"
                      className={styles.fieldInput}
                    />
                  </div>

                  {courseFormError && (
                    <p role="alert" className={styles.errorText}>
                      {courseFormError}
                    </p>
                  )}

                  <div className={styles.formActions}>
                    <button type="submit" className={styles.primaryBtn}>
                      Simpan Jadwal Kuliah
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Google Drive JADWAL KELAS Verification & RW Agenda Drafts */}
        <div
          id="jadwal"
          className={`${styles.surfacePanel} ${styles.driveSyncPanel}`}
        >
          <div className={styles.panelHeaderSplit}>
            <div>
              <p className={styles.microLabelLeft}>
                Sinkronisasi Google Drive · JADWAL KELAS
              </p>
              <h3 className={styles.panelHeading}>
                Agenda Kegiatan Lapangan &amp; Kelas Warga (RW 08 - RW 11)
              </h3>
              <p className={styles.panelLead}>
                Terhubung ke folder JADWAL KELAS yang dikelola Sekretaris (Putri
                dan Khansa). Diperiksa dari Google Drive:{" "}
                {manifest.folders.jadwalKelas.items.length} file.
              </p>
            </div>

            <div className={styles.actionRowWrap}>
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
              <a
                href={DRIVE_FOLDERS.jadwalKelas.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryBtn}
              >
                <span>Buka JADWAL KELAS</span>
                <ExternalArrowIcon />
              </a>
            </div>
          </div>

          <div className={styles.statusBar}>
            <div
              className={styles.filterGroup}
              role="group"
              aria-label="Filter agenda lapangan berdasarkan RW"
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

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => setComposerOpen((prev) => !prev)}
              aria-expanded={composerOpen}
            >
              {composerOpen ? "Tutup Form Agenda" : "Tambah Agenda Warga"}
            </button>
          </div>

          {syncState === "error" && syncError && (
            <div role="alert" className={styles.errorCard}>
              <p className={styles.errorTitle}>Sinkronisasi Drive gagal</p>
              <p className={styles.errorText}>{syncError}</p>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={refreshDriveManifest}
              >
                Coba lagi
              </button>
            </div>
          )}

          {driveItems.length > 0 && (
            <div className={styles.galleryGrid}>
              {driveItems.map((item) => {
                const thumbSrc =
                  item.thumbnailUrl?.replace("sz=w1000", "sz=w480") ?? "";
                const dateLabel = item.modifiedTime
                  ? item.modifiedTime.slice(0, 10)
                  : "";
                return (
                  <article key={item.id} className={styles.photoCard}>
                    {thumbSrc ? (
                      <button
                        type="button"
                        className={styles.photoTrigger}
                        onClick={() => setPreviewFile(item)}
                        aria-label={`Perbesar jadwal ${item.name}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- Thumbnail eksternal Google Drive memerlukan img langsung */}
                        <img
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          src={thumbSrc}
                          alt={`Jadwal kelas: ${item.name}`}
                          width={640}
                          height={480}
                          className={styles.photoImage}
                        />
                      </button>
                    ) : null}
                    <div className={styles.photoBody}>
                      <div className={styles.draftTop}>
                        <span className={styles.roleTag}>
                          {inferProdiLabel(item) || item.rw || "JADWAL KELAS"}
                        </span>
                        <span className={styles.draftBadge}>
                          {dateLabel || "Google Drive"}
                        </span>
                      </div>
                      <p className={styles.draftTitle}>{item.name}</p>
                      <div className={styles.photoFooter}>
                        <button
                          type="button"
                          className={styles.textActionBtn}
                          onClick={() => setPreviewFile(item)}
                        >
                          Lihat penuh
                        </button>
                        <a
                          href={item.url ?? DRIVE_FOLDERS.jadwalKelas.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.textActionBtn}
                        >
                          Buka di Drive
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {driveItems.length === 0 && visibleDrafts.length === 0 && (
            <div className={styles.emptyCard}>
              <div className={styles.emptyIcon}>
                <FolderIcon />
              </div>
              <h4 className={styles.emptyTitle}>
                Folder JADWAL KELAS di Google Drive masih kosong
              </h4>
              <p className={styles.emptyDesc}>
                Diperiksa langsung via Drive pada {manifest.lastCheckedIso}:
                belum ada berkas di folder JADWAL KELAS. Anda dapat menambahkan
                catatan agenda kelas warga sementara di bawah ini.
              </p>
            </div>
          )}

          {composerOpen && (
            <form
              onSubmit={handleAddDraft}
              className={styles.draftForm}
              noValidate
            >
              <div className={styles.formGrid}>
                <div className={styles.fieldGroup}>
                  <label htmlFor="draft-title" className={styles.fieldLabel}>
                    Nama Kelas / Agenda
                  </label>
                  <input
                    id="draft-title"
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="Contoh: Sosialisasi Pilah Sampah RW 08"
                    className={styles.fieldInput}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="draft-rw" className={styles.fieldLabel}>
                    Wilayah RW
                  </label>
                  <select
                    id="draft-rw"
                    value={draftRw}
                    onChange={(e) =>
                      setDraftRw(e.target.value as LocalScheduleDraft["rw"])
                    }
                    className={styles.fieldInput}
                  >
                    <option value="RW 08">RW 08 (Akmal)</option>
                    <option value="RW 09">RW 09 (Refan)</option>
                    <option value="RW 10">RW 10 (Abdul)</option>
                    <option value="RW 11">RW 11 (Gio)</option>
                    <option value="Semua RW">Semua RW</option>
                  </select>
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="draft-time" className={styles.fieldLabel}>
                    Hari &amp; Waktu
                  </label>
                  <input
                    id="draft-time"
                    type="text"
                    value={draftDayTime}
                    onChange={(e) => setDraftDayTime(e.target.value)}
                    placeholder="Contoh: Sabtu, 09.00 - 11.00 WIB"
                    className={styles.fieldInput}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="draft-location" className={styles.fieldLabel}>
                    Lokasi Kegiatan
                  </label>
                  <input
                    id="draft-location"
                    type="text"
                    value={draftLocation}
                    onChange={(e) => setDraftLocation(e.target.value)}
                    placeholder="Contoh: Balai RW 08 Lebakgede"
                    className={styles.fieldInput}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label htmlFor="draft-pic" className={styles.fieldLabel}>
                    Penanggung Jawab
                  </label>
                  <input
                    id="draft-pic"
                    type="text"
                    value={draftPic}
                    onChange={(e) => setDraftPic(e.target.value)}
                    placeholder="Akmal / Putri"
                    className={styles.fieldInput}
                  />
                </div>
              </div>

              {draftFormError && (
                <p role="alert" className={styles.errorText}>
                  {draftFormError}
                </p>
              )}

              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryBtn}>
                  Simpan Agenda
                </button>
              </div>
            </form>
          )}

          {visibleDrafts.length > 0 && (
            <div className={styles.draftGrid}>
              {visibleDrafts.map((draft) => (
                <article key={draft.id} className={styles.draftCard}>
                  <div className={styles.draftCardTop}>
                    <span className={styles.rwPill}>{draft.rw}</span>
                    <button
                      type="button"
                      onClick={() => removeScheduleDraft(draft.id)}
                      className={styles.deleteBtn}
                      aria-label={`Hapus agenda ${draft.title}`}
                    >
                      Hapus
                    </button>
                  </div>
                  <h4 className={styles.draftTitle}>{draft.title}</h4>
                  <p className={styles.draftMeta}>{draft.dayTime}</p>
                  <p className={styles.draftMeta}>Lokasi: {draft.location}</p>
                  <p className={styles.draftMeta}>PJ: {draft.pic}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      {previewFile && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewFile(null);
          }}
        >
          <div
            ref={previewModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-preview-title"
            className={`${styles.modalDialog} ${styles.lightboxDialog}`}
          >
            <div className={styles.modalHeader}>
              <div>
                <span className={styles.roleTag}>
                  {inferProdiLabel(previewFile) ||
                    previewFile.rw ||
                    "JADWAL KELAS"}
                </span>
                <h3
                  id="schedule-preview-title"
                  className={styles.memberName}
                  style={{ marginTop: "6px" }}
                >
                  {previewFile.name}
                </h3>
              </div>
              <button
                type="button"
                className={styles.iconCloseBtn}
                onClick={() => setPreviewFile(null)}
                aria-label="Tutup pratinjau jadwal"
              >
                <CloseIcon />
              </button>
            </div>

            {previewFile.mimeType?.startsWith("image/") &&
            previewFile.thumbnailUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element -- Pratinjau gambar Google Drive eksternal */}
                <img
                  referrerPolicy="no-referrer"
                  src={previewFile.thumbnailUrl.replace(/sz=w\d+/, "sz=w1200")}
                  alt={`Pratinjau penuh jadwal ${previewFile.name}`}
                  width={960}
                  height={720}
                  className={styles.lightboxImage}
                />
              </>
            ) : (
              <div className={styles.videoWrap}>
                <iframe
                  src={`https://drive.google.com/file/d/${previewFile.id}/preview`}
                  title={`Pratinjau berkas ${previewFile.name}`}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  loading="eager"
                  className={styles.videoFrame}
                />
              </div>
            )}

            <div className={styles.lightboxControls}>
              <a
                href={previewFile.url ?? DRIVE_FOLDERS.jadwalKelas.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.secondaryBtn}
              >
                <span>Buka di Google Drive</span>
                <ExternalArrowIcon />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
