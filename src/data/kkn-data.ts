export type RoleCategory = "inti" | "rw" | "administrasi" | "media-humas";

export type RwCode = "RW 08" | "RW 09" | "RW 10" | "RW 11";

export interface TeamMember {
  id: string;
  name: string;
  initials: string;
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

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "revan",
    name: "Revan",
    initials: "RV",
    primaryRole: "Ketua Kelompok",
    secondaryRole: "Penanggung Jawab RW 09",
    rwCoverage: "RW 09",
    categories: ["inti", "rw"],
    summary:
      "Memimpin arah agenda pembelajaran lintas divisi Kelompok 3 sekaligus menjadi penghubung utama kegiatan warga di wilayah RW 09.",
    coordinationWith: [
      "Abdul (Wakil Ketua)",
      "Peka & Khansa (Sekretaris)",
      "Seluruh PJ RW",
    ],
  },
  {
    id: "abdul",
    name: "Abdul",
    initials: "AB",
    primaryRole: "Wakil Ketua",
    secondaryRole: "Penanggung Jawab RW 10",
    rwCoverage: "RW 10",
    categories: ["inti", "rw"],
    summary:
      "Mendampingi ketua dalam pengendalian agenda kelompok serta memegang kendali koordinasi program edukasi lapangan di RW 10.",
    coordinationWith: [
      "Revan (Ketua)",
      "Najwa & Ken (Bendahara)",
      "Ibrahim & Ikram (Humas)",
    ],
  },
  {
    id: "akmal",
    name: "Akmal",
    initials: "AK",
    primaryRole: "Penanggung Jawab RW 08",
    rwCoverage: "RW 08",
    categories: ["rw"],
    summary:
      "Mengelola komunikasi jadwal kelas, pendataan kebutuhan belajar warga, dan pelaksanaan program di wilayah RW 08.",
    coordinationWith: [
      "Revan (Ketua)",
      "Ibrahim & Ikram (Humas)",
      "Reza (PDD)",
    ],
  },
  {
    id: "gio",
    name: "Gio",
    initials: "GI",
    primaryRole: "Penanggung Jawab RW 11",
    rwCoverage: "RW 11",
    categories: ["rw"],
    summary:
      "Mengawal penyusunan agenda kelas serta mendampingi jalannya kegiatan pembelajaran masyarakat di wilayah RW 11.",
    coordinationWith: [
      "Abdul (Wakil Ketua)",
      "Peka & Khansa (Sekretaris)",
      "Reza (PDD)",
    ],
  },
  {
    id: "peka",
    name: "Peka",
    initials: "PK",
    primaryRole: "Sekretaris",
    categories: ["inti", "administrasi"],
    summary:
      "Menyusun arsip persuratan, notulensi rapat, dan pengorganisasian folder JADWAL KELAS di Google Drive kelompok.",
    coordinationWith: [
      "Khansa (Rekan Sekretaris)",
      "Revan (Ketua)",
      "PJ RW 08 sampai RW 11",
    ],
  },
  {
    id: "khansa",
    name: "Khansa",
    initials: "KH",
    primaryRole: "Sekretaris",
    categories: ["inti", "administrasi"],
    summary:
      "Mengelola administrasi surat, daftar hadir kelas, dan pembaruan jadwal kegiatan bersama rekan sekretaris.",
    coordinationWith: [
      "Peka (Rekan Sekretaris)",
      "Abdul (Wakil Ketua)",
      "Najwa & Ken (Bendahara)",
    ],
  },
  {
    id: "najwa",
    name: "Najwa",
    initials: "NJ",
    primaryRole: "Bendahara",
    categories: ["inti", "administrasi"],
    summary:
      "Mengatur pencatatan anggaran, arus kas masuk dan keluar, serta pembukuan kebutuhan alat belajar dan operasional kelompok.",
    coordinationWith: [
      "Ken (Rekan Bendahara)",
      "Peka & Khansa (Sekretaris)",
      "Revan (Ketua)",
    ],
  },
  {
    id: "ken",
    name: "Ken",
    initials: "KN",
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
    primaryRole: "Humas (Hubungan Masyarakat)",
    categories: ["media-humas"],
    summary:
      "Menyiapkan koordinasi perizinan ruang belajar dan menyebarkan informasi agenda kelompok kepada warga sekitar.",
    coordinationWith: [
      "Ibrahim (Rekan Humas)",
      "Peka & Khansa (Sekretaris)",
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
      { label: "Jadwal & Surat", members: "Peka & Khansa (Sekretaris)" },
      { label: "Dokumentasi", members: "Reza (PDD)" },
    ],
  },
  {
    id: "rw-9",
    code: "RW 09",
    numericCode: "09",
    shortLabel: "RW 09",
    pjMemberId: "revan",
    pjName: "Revan",
    pjExtraRole: "Ketua Kelompok",
    focusNote:
      "RW 09 dikoordinasikan oleh Revan yang juga menjabat sebagai Ketua Kelompok 3, menjaga keselarasan jadwal kelas dan agenda lintas wilayah.",
    supportRoles: [
      { label: "Penanggung Jawab", members: "Revan (Ketua Kelompok)" },
      { label: "Komunikasi Warga", members: "Ibrahim & Ikram (Humas)" },
      { label: "Jadwal & Surat", members: "Peka & Khansa (Sekretaris)" },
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
      { label: "Jadwal & Surat", members: "Peka & Khansa (Sekretaris)" },
      { label: "Dokumentasi", members: "Reza (PDD)" },
    ],
  },
];
