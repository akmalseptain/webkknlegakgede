export type RoleCategory =
  "inti" | "rw" | "administrasi" | "media-humas" | "anggota";

export type RwCode = "RW 08" | "RW 09" | "RW 10" | "RW 11";

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
  instagram?: string;
  primaryRole: string;
  secondaryRole?: string;
  rwCoverage?: RwCode;
  categories: RoleCategory[];
  summary: string;
  coordinationWith: string[];
}

export interface RwZone {
  id: string;
  code: RwCode;
  numericCode: string;
  shortLabel: string;
  pjMemberId: string;
  pjName: string;
  pjExtraRole?: string;
  focusNote: string;
  supportRoles: {
    label: string;
    members: string;
  }[];
}

export interface DriveFileEntry {
  id: string;
  name: string;
  mimeType?: string;
  modifiedTime?: string;
  rw?: RwCode | "Semua RW";
  prodi?: string;
  url?: string;
  thumbnailUrl?: string;
}

export interface DriveManifest {
  rootFolder: {
    id: string;
    name: string;
    url: string;
  };
  lastCheckedIso: string;
  folders: {
    jadwalKelas: {
      id: string;
      name: string;
      url: string;
      modifiedTime: string;
      items: DriveFileEntry[];
    };
    dokumentasi: {
      id: string;
      name: string;
      url: string;
      modifiedTime: string;
      items: DriveFileEntry[];
    };
  };
}

export const DRIVE_FOLDERS = {
  root: {
    id: "1bnzdh30yhlO-GFkNokiRafDSInzsqFjL",
    name: "KEBUTUHAN KKN KEL 3",
    url: "https://drive.google.com/drive/folders/1bnzdh30yhlO-GFkNokiRafDSInzsqFjL",
  },
  jadwalKelas: {
    id: "1Zvxu7g97rHWDNPtM0hU35Moe90nRKAeG",
    name: "JADWAL KELAS",
    url: "https://drive.google.com/drive/folders/1Zvxu7g97rHWDNPtM0hU35Moe90nRKAeG",
  },
  dokumentasi: {
    id: "1KKKq_G4Xd3jeMJHCQxQZwkQMyY43Xn4w",
    name: "DOKUMENTASI",
    url: "https://drive.google.com/drive/folders/1KKKq_G4Xd3jeMJHCQxQZwkQMyY43Xn4w",
  },
} as const;

export const ONLINE_SPREADSHEET = {
  id: "1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU",
  name: "presensi-kkn03",
  sheetName: "presensi-kkn03.csv",
  editUrl:
    "https://docs.google.com/spreadsheets/d/1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU/edit?usp=sharing",
  csvUrl:
    "https://docs.google.com/spreadsheets/d/1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU/gviz/tq?tqx=out:csv&sheet=presensi-kkn03.csv",
  fallbackCsvUrl:
    "https://docs.google.com/spreadsheets/d/1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU/gviz/tq?tqx=out:csv",
} as const;

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "revan",
    name: "Refan",
    initials: "RF",
    instagram: "matssss05",
    primaryRole: "Ketua Kelompok",
    secondaryRole: "Penanggung Jawab RW 09",
    rwCoverage: "RW 09",
    categories: ["inti", "rw"],
    summary:
      "Memimpin arah agenda pembelajaran lintas divisi Kelompok 3 sekaligus menjadi penghubung utama kegiatan warga di wilayah RW 09.",
    coordinationWith: [
      "Abdul (Wakil Ketua)",
      "Putri & Khansa (Sekretaris)",
      "Seluruh PJ RW",
    ],
  },
  {
    id: "abdul",
    name: "Abdul",
    initials: "AB",
    instagram: "agann_ni",
    primaryRole: "Wakil Ketua",
    secondaryRole: "Penanggung Jawab RW 10",
    rwCoverage: "RW 10",
    categories: ["inti", "rw"],
    summary:
      "Mendampingi ketua dalam pengendalian agenda kelompok serta memegang kendali koordinasi program edukasi lapangan di RW 10.",
    coordinationWith: [
      "Refan (Ketua)",
      "Najwa & Ken (Bendahara)",
      "Ikram (Humas)",
    ],
  },
  {
    id: "akmal",
    name: "Akmal",
    initials: "AK",
    instagram: "akmalseptain",
    primaryRole: "Penanggung Jawab RW 08",
    secondaryRole: "PDD (Publikasi, Dekorasi, dan Dokumentasi)",
    rwCoverage: "RW 08",
    categories: ["rw", "media-humas"],
    summary:
      "Mengelola komunikasi jadwal kelas dan pelaksanaan program di wilayah RW 08, serta mengarsipkan foto, video, dan folder DOKUMENTASI di Drive sebagai PDD.",
    coordinationWith: [
      "Refan (Ketua)",
      "Ikram (Humas)",
      "PJ RW 08 sampai RW 11",
    ],
  },
  {
    id: "gio",
    name: "Gio",
    initials: "GI",
    instagram: "gioarta_",
    primaryRole: "Penanggung Jawab RW 11",
    rwCoverage: "RW 11",
    categories: ["rw"],
    summary:
      "Mengawal penyusunan agenda kelas serta mendampingi jalannya kegiatan pembelajaran masyarakat di wilayah RW 11.",
    coordinationWith: [
      "Abdul (Wakil Ketua)",
      "Putri & Khansa (Sekretaris)",
      "Akmal (PDD)",
    ],
  },
  {
    id: "peka",
    name: "Putri",
    initials: "PT",
    instagram: "pekalestarii",
    primaryRole: "Sekretaris",
    categories: ["inti", "administrasi"],
    summary:
      "Menyusun arsip persuratan, notulensi rapat, dan pengorganisasian folder JADWAL KELAS di Google Drive kelompok.",
    coordinationWith: [
      "Khansa (Rekan Sekretaris)",
      "Refan (Ketua)",
      "PJ RW 08 sampai RW 11",
    ],
  },
  {
    id: "khansa",
    name: "Khansa",
    initials: "KH",
    instagram: "khansazlf_",
    primaryRole: "Sekretaris",
    categories: ["inti", "administrasi"],
    summary:
      "Mengelola administrasi surat, daftar hadir kelas, dan pembaruan jadwal kegiatan bersama rekan sekretaris.",
    coordinationWith: [
      "Putri (Rekan Sekretaris)",
      "Abdul (Wakil Ketua)",
      "Najwa & Ken (Bendahara)",
    ],
  },
  {
    id: "najwa",
    name: "Najwa",
    initials: "NJ",
    instagram: "najwaaitp",
    primaryRole: "Bendahara",
    categories: ["inti", "administrasi"],
    summary:
      "Mengatur pencatatan anggaran, arus kas masuk dan keluar, serta pembukuan kebutuhan alat belajar dan operasional kelompok.",
    coordinationWith: [
      "Ken (Rekan Bendahara)",
      "Putri & Khansa (Sekretaris)",
      "Refan (Ketua)",
    ],
  },
  {
    id: "ken",
    name: "Ken",
    initials: "KN",
    instagram: "9499_frost",
    primaryRole: "Bendahara",
    categories: ["inti", "administrasi"],
    summary:
      "Mendampingi penyusunan rencana biaya program di tiap RW serta verifikasi bukti transaksi kelompok.",
    coordinationWith: [
      "Najwa (Rekan Bendahara)",
      "Abdul (Wakil Ketua)",
      "PJ RW 08 sampai RW 11",
    ],
  },
  {
    id: "reza",
    name: "Reza",
    initials: "RZ",
    instagram: "rabbitsunda",
    primaryRole: "Anggota",
    categories: ["anggota"],
    summary:
      "Anggota Kelompok 3 yang mendukung pelaksanaan kelas dan kegiatan lapangan di seluruh RW.",
    coordinationWith: ["Akmal (PDD)", "PJ RW 08 sampai RW 11"],
  },
  {
    id: "ibrahim",
    name: "Ibrahim",
    initials: "IB",
    instagram: "m_ibrahim_yusuf",
    primaryRole: "Anggota",
    categories: ["anggota"],
    summary:
      "Anggota Kelompok 3 yang mendukung pelaksanaan kelas dan kegiatan lapangan di seluruh RW.",
    coordinationWith: ["Ikram (Humas)", "PJ RW 08 sampai RW 11"],
  },
  {
    id: "ikram",
    name: "Ikram",
    initials: "IK",
    instagram: "ikram_fy",
    primaryRole: "Humas (Hubungan Masyarakat)",
    categories: ["media-humas"],
    summary:
      "Menyiapkan koordinasi perizinan ruang belajar dan menyebarkan informasi agenda kelompok kepada warga sekitar.",
    coordinationWith: [
      "Akmal (PDD)",
      "Putri & Khansa (Sekretaris)",
      "PJ RW 08 sampai RW 11",
    ],
  },
];

export const RW_ZONES: RwZone[] = [
  {
    id: "rw-8",
    code: "RW 08",
    numericCode: "08",
    shortLabel: "RW 08",
    pjMemberId: "akmal",
    pjName: "Akmal",
    focusNote:
      "Koordinasi wilayah RW 08 ditangani langsung oleh Akmal bersama tim Humas untuk penjadwalan kelas warga dan pendataan kebutuhan belajar.",
    supportRoles: [
      { label: "Penanggung Jawab", members: "Akmal" },
      { label: "Komunikasi Warga", members: "Ikram (Humas)" },
      { label: "Jadwal & Surat", members: "Putri & Khansa (Sekretaris)" },
      { label: "Dokumentasi", members: "Akmal (PDD)" },
    ],
  },
  {
    id: "rw-9",
    code: "RW 09",
    numericCode: "09",
    shortLabel: "RW 09",
    pjMemberId: "revan",
    pjName: "Refan",
    pjExtraRole: "Ketua Kelompok",
    focusNote:
      "RW 09 dikoordinasikan oleh Refan yang juga menjabat sebagai Ketua Kelompok 3, menjaga keselarasan jadwal kelas dan agenda lintas wilayah.",
    supportRoles: [
      { label: "Penanggung Jawab", members: "Refan (Ketua Kelompok)" },
      { label: "Komunikasi Warga", members: "Ikram (Humas)" },
      { label: "Jadwal & Surat", members: "Putri & Khansa (Sekretaris)" },
      { label: "Anggaran", members: "Najwa & Ken (Bendahara)" },
    ],
  },
  {
    id: "rw-10",
    code: "RW 10",
    numericCode: "10",
    shortLabel: "RW 10",
    pjMemberId: "abdul",
    pjName: "Abdul",
    pjExtraRole: "Wakil Ketua",
    focusNote:
      "RW 10 berada di bawah koordinasi Abdul selaku Wakil Ketua, menghubungkan kebutuhan belajar lapangan RW 10 ke pengurus inti.",
    supportRoles: [
      { label: "Penanggung Jawab", members: "Abdul (Wakil Ketua)" },
      { label: "Komunikasi Warga", members: "Ikram (Humas)" },
      { label: "Anggaran", members: "Najwa & Ken (Bendahara)" },
      { label: "Dokumentasi", members: "Akmal (PDD)" },
    ],
  },
  {
    id: "rw-11",
    code: "RW 11",
    numericCode: "11",
    shortLabel: "RW 11",
    pjMemberId: "gio",
    pjName: "Gio",
    focusNote:
      "Koordinasi wilayah RW 11 dipimpin oleh Gio dengan dukungan Sekretaris untuk penyusunan agenda kelas dan PDD untuk arsip kegiatan.",
    supportRoles: [
      { label: "Penanggung Jawab", members: "Gio" },
      { label: "Komunikasi Warga", members: "Ikram (Humas)" },
      { label: "Jadwal & Surat", members: "Putri & Khansa (Sekretaris)" },
      { label: "Dokumentasi", members: "Akmal (PDD)" },
    ],
  },
];

export type WasteCategoryId = "organik" | "anorganik" | "b3" | "residu";

export interface WasteCategoryInfo {
  id: WasteCategoryId;
  label: string;
  shortLabel: string;
  examples: string[];
  homeHandling: string;
  impactNote: string;
}

export const WASTE_CATEGORIES: WasteCategoryInfo[] = [
  {
    id: "organik",
    label: "Organik (Sisa Dapur & Kebun)",
    shortLabel: "Organik",
    examples: [
      "Sisa sayur, kulit buah, ampas kopi atau teh",
      "Daun kering, ranting kecil, sisa makanan tanpa plastik",
    ],
    homeHandling:
      "Pisahkan di wadah tertutup berventilasi, lalu olah lewat lubang biopori, komposter ember, atau maggot BSF RW.",
    impactNote:
      "Mengurangi bau pengumpulan TPS dan menekan metana dari timbunan sampah basah.",
  },
  {
    id: "anorganik",
    label: "Anorganik Daur Ulang",
    shortLabel: "Anorganik",
    examples: [
      "Botol plastik PET, gelas plastik, tutup botol",
      "Kardus kering, kertas HVS/koran, kaleng aluminium, botol kaca utuh",
    ],
    homeHandling:
      "Kosongkan, bilas sekilas, keringkan, dan remas agar ringkas sebelum disetor ke Bank Sampah RW 08-11.",
    impactNote:
      "Menjaga nilai guna bahan baku dan menghasilkan tabungan daur ulang warga.",
  },
  {
    id: "b3",
    label: "B3 Rumah Tangga (Berbahaya & Beracun)",
    shortLabel: "B3",
    examples: [
      "Baterai bekas, lampu neon/LED pecah, aki kecil",
      "Kaleng aerosol, obat kedaluwarsa, kemasan pembersih kimia pekat",
    ],
    homeHandling:
      "Jangan dicampur ke tong biasa atau dibakar. Simpan dalam kotak berlabel khusus untuk pengumpulan terjadwal.",
    impactNote:
      "Mencegah logam berat dan bahan kimia mencemari air tanah serta selokan warga.",
  },
  {
    id: "residu",
    label: "Residu (Sulit Didaur Ulang)",
    shortLabel: "Residu",
    examples: [
      "Popok sekali pakai, pembalut, tisu berminyak",
      "Kertas nasi/pembungkus makanan berlaminasi plastik kotor, puntung rokok",
    ],
    homeHandling:
      "Kemas rapat dalam kantong terpisah menuju pengangkutan TPS agar tidak mengotori material anorganik kering.",
    impactNote:
      "Memastikan bahan daur ulang di rumah tidak terkontaminasi sehingga tetap bernilai.",
  },
];

export const DAYS_OF_WEEK = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export type ProdiId =
  "teknik-komputer" | "ilmu-komunikasi" | "sastra-inggris" | "sistem-informasi";

export interface ProdiCourseEntry {
  code?: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  courseName: string;
  sks?: number;
  room?: string;
  lecturer?: string;
  mode: "Kampus" | "Daring";
}

export interface ProdiScheduleInfo {
  id: ProdiId;
  name: string;
  sourceLabel: string;
  memberNames: string[];
  emptyNote: string;
  courses: ProdiCourseEntry[];
}

export const PRODI_SCHEDULES: ProdiScheduleInfo[] = [
  {
    id: "teknik-komputer",
    name: "Teknik Komputer",
    sourceLabel: "Jadwal Kelas Teknik Komputer.jpg",
    memberNames: ["Akmal", "Refan", "Abdul", "Ibrahim", "Reza"],
    emptyNote:
      "Data jadwal kelas Teknik Komputer sudah terisi (6 mata kuliah, 16 SKS).",
    courses: [
      {
        code: "08135",
        day: "Senin",
        startTime: "08:40",
        endTime: "11:10",
        courseName: "Pengembangan Profesionalisme",
        sks: 3,
        room: "P-R4522",
        lecturer: "Kristina Wardhani, S.E., M.M.",
        mode: "Kampus",
      },
      {
        code: "08133",
        day: "Selasa",
        startTime: "09:30",
        endTime: "12:00",
        courseName: "Komunikasi dan Keorganisasian",
        sks: 3,
        room: "P-R4507",
        lecturer: "Inggar Prayoga, S.I.Kom., M.I.Kom",
        mode: "Kampus",
      },
      {
        code: "08107",
        day: "Rabu",
        startTime: "08:40",
        endTime: "11:10",
        courseName: "Kapita Selekta",
        sks: 3,
        room: "TM-R4522",
        lecturer: "Mochamad Fajar Wicaksono, S.Kom., M.Kom",
        mode: "Kampus",
      },
      {
        code: "08132",
        day: "Rabu",
        startTime: "13:40",
        endTime: "16:10",
        courseName: "Manajemen Jaringan",
        sks: 3,
        room: "TM-11.010",
        lecturer: "Angga Friyanto, S.Kom., M.T.",
        mode: "Kampus",
      },
      {
        code: "08131",
        day: "Kamis",
        startTime: "08:40",
        endTime: "12:00",
        courseName: "Kontrol Cerdas",
        sks: 2,
        room: "P-R4511",
        lecturer: "Mochamad Fajar Wicaksono, S.Kom., M.Kom",
        mode: "Kampus",
      },
      {
        code: "08134",
        day: "Jumat",
        startTime: "13:40",
        endTime: "17:00",
        courseName: "Routing dan Switching II",
        sks: 2,
        room: "P-LAB-CISCO",
        lecturer: "Dr. Susmini Indriani Lestariningati, S.T, M.T.",
        mode: "Kampus",
      },
    ],
  },
  {
    id: "ilmu-komunikasi",
    name: "Ilmu Komunikasi",
    sourceLabel: "Folder Drive JADWAL KELAS",
    memberNames: [],
    emptyNote:
      "Data jadwal kelas Ilmu Komunikasi belum tersedia. Saat ini baru jadwal Teknik Komputer yang sudah memiliki data.",
    courses: [],
  },
  {
    id: "sastra-inggris",
    name: "Sastra Inggris",
    sourceLabel: "Folder Drive JADWAL KELAS",
    memberNames: [],
    emptyNote:
      "Data jadwal kelas Sastra Inggris belum tersedia. Saat ini baru jadwal Teknik Komputer yang sudah memiliki data.",
    courses: [],
  },
  {
    id: "sistem-informasi",
    name: "Sistem Informasi",
    sourceLabel: "Folder Drive JADWAL KELAS",
    memberNames: [],
    emptyNote:
      "Data jadwal kelas Sistem Informasi belum tersedia. Saat ini baru jadwal Teknik Komputer yang sudah memiliki data.",
    courses: [],
  },
];

export const REPORT_CATEGORIES = [
  "Edukasi Sampah Warga",
  "Koordinasi Wilayah RW 08-11",
  "Logbook & Presensi Harian",
  "Evaluasi & Penimbangan",
] as const;
