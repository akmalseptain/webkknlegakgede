export type RoleCategory = "inti" | "rw" | "administrasi" | "media-humas";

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
  editUrl:
    "https://docs.google.com/spreadsheets/d/1G5w1-Wy1t4cI4yL3IrXWeXiqv8xQsYIV_mn4EoXs3jU/edit?usp=sharing",
  csvUrl:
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
      "Ibrahim & Ikram (Humas)",
    ],
  },
  {
    id: "akmal",
    name: "Akmal",
    initials: "AK",
    instagram: "akmalseptain",
    primaryRole: "Penanggung Jawab RW 08",
    rwCoverage: "RW 08",
    categories: ["rw"],
    summary:
      "Mengelola komunikasi jadwal kelas, pendataan kebutuhan belajar warga, dan pelaksanaan program di wilayah RW 08.",
    coordinationWith: [
      "Refan (Ketua)",
      "Ibrahim & Ikram (Humas)",
      "Reza (PDD)",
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
      "Reza (PDD)",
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
    primaryRole: "PDD (Publikasi, Dekorasi, dan Dokumentasi)",
    categories: ["media-humas"],
    summary:
      "Bertanggung jawab atas pengarsipan foto, video kegiatan kelas, materi publikasi, dan pengelolaan folder DOKUMENTASI di Drive.",
    coordinationWith: ["Ibrahim & Ikram (Humas)", "PJ RW 08 sampai RW 11"],
  },
  {
    id: "ibrahim",
    name: "Ibrahim",
    initials: "IB",
    instagram: "m_ibrahim_yusuf",
    primaryRole: "Humas (Hubungan Masyarakat)",
    categories: ["media-humas"],
    summary:
      "Menjembatani komunikasi eksternal dengan pengurus RW, tokoh warga, serta pihak Kelurahan Lebakgede.",
    coordinationWith: [
      "Ikram (Rekan Humas)",
      "PJ RW 08 sampai RW 11",
      "Reza (PDD)",
    ],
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
      "Ibrahim (Rekan Humas)",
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
      { label: "Komunikasi Warga", members: "Ibrahim & Ikram (Humas)" },
      { label: "Jadwal & Surat", members: "Putri & Khansa (Sekretaris)" },
      { label: "Dokumentasi", members: "Reza (PDD)" },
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
      { label: "Komunikasi Warga", members: "Ibrahim & Ikram (Humas)" },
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
      { label: "Komunikasi Warga", members: "Ibrahim & Ikram (Humas)" },
      { label: "Anggaran", members: "Najwa & Ken (Bendahara)" },
      { label: "Dokumentasi", members: "Reza (PDD)" },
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
      { label: "Komunikasi Warga", members: "Ibrahim & Ikram (Humas)" },
      { label: "Jadwal & Surat", members: "Putri & Khansa (Sekretaris)" },
      { label: "Dokumentasi", members: "Reza (PDD)" },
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

export interface WasteSortingScenario {
  id: string;
  itemName: string;
  contextHint: string;
  answer: WasteCategoryId;
  explanation: string;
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

export const WASTE_SORTING_SCENARIOS: WasteSortingScenario[] = [
  {
    id: "quiz-botol-pet",
    itemName: "Botol air mineral plastik yang sudah kosong dan kering",
    contextHint: "Plastik bening kode #1 (PET) tanpa sisa cairan.",
    answer: "anorganik",
    explanation:
      "Botol PET bersih termasuk Anorganik Daur Ulang. Pipihkan sebelum dimasukkan ke karung pilah atau Bank Sampah RW.",
  },
  {
    id: "quiz-kulit-pisang",
    itemName: "Kulit pisang, tangkai kangkung, dan ampas seduhan teh",
    contextHint: "Limbah basah dapur sehari-hari yang mudah terurai.",
    answer: "organik",
    explanation:
      "Sisa sayur, buah, dan daun masuk ke Sampah Organik. Bahan ini cocok dijadikan kompos atau dimasukkan ke lubang biopori.",
  },
  {
    id: "quiz-baterai",
    itemName: "Baterai bekas jam dinding dan lampu LED rusak",
    contextHint: "Mengandung komponen elektronik dan unsur logam.",
    answer: "b3",
    explanation:
      "Baterai dan lampu bekas termasuk B3 Rumah Tangga. Pisahkan di wadah aman agar tidak bocor ke tanah maupun tercampur di TPS.",
  },
  {
    id: "quiz-kertas-nasi",
    itemName: "Kertas pembungkus nasi cokelat penuh noda minyak",
    contextHint: "Memiliki lapisan plastik tipis dan sudah kotor.",
    answer: "residu",
    explanation:
      "Pembungkus berlapis plastik yang berminyak sulit didaur ulang dan mengotori kertas kering, sehingga masuk kategori Residu.",
  },
  {
    id: "quiz-kardus",
    itemName: "Kardus paket belanja kondisi kering dan terlipat rapi",
    contextHint: "Serat kertas bersih bebas tumpahan minyak.",
    answer: "anorganik",
    explanation:
      "Kardus kering adalah Anorganik Daur Ulang bernilai ekonomi tinggi selama tidak basah atau terkena sisa makanan.",
  },
  {
    id: "quiz-popok",
    itemName: "Popok sekali pakai dan kapas bekas pembersih",
    contextHint: "Campuran bahan sintetis menyerap dan limbah biologis.",
    answer: "residu",
    explanation:
      "Popok sekali pakai dikategorikan sebagai Residu. Bungkus tertutup menuju pengangkutan TPS supaya tidak mencemari wadah daur ulang.",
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

export const REPORT_CATEGORIES = [
  "Edukasi Sampah Warga",
  "Koordinasi Wilayah RW 08-11",
  "Logbook & Presensi Harian",
  "Evaluasi & Penimbangan",
] as const;

