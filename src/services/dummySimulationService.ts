import {
  collection,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firestore } from '../lib/firebase';
import { CLOUD_COLLECTIONS } from './cloudSyncService';
import type { UserAccount, VoterOcrRecord } from '../types/vore';

export const DUMMY_TEST_PASSWORD = 'SwarakuTest2026!';
export const DUMMY_BATCH_SIZE = 400;

export type DummyCountOption = 100 | 500 | 1000;

export interface DummyKelurahanSeed {
  key: string;
  provinsi: string;
  kota: string;
  kecamatan: string;
  kelurahan: string;
  nikPrefix: string; // 6-digit kode kecamatan
  centerLat: number;
  centerLng: number;
  streets: string[];
  korwilId: string;
  korcamId: string;
  relawanId: string;
}

export interface DummyRegionOption {
  value: string;
  label: string;
  group: 'auto' | 'provinsi' | 'kecamatan' | 'kelurahan';
}

export interface DummySimulationProgress {
  phase: 'preparing' | 'saving_accounts' | 'saving_voters' | 'deleting' | 'done';
  processed: number;
  total: number;
  percent: number;
  message: string;
}

export interface DummySimulationResult {
  votersCreated: number;
  accountsCreated: number;
  accounts: UserAccount[];
  regionSummary: { kelurahan: string; kecamatan: string; kota: string; count: number }[];
}

export interface DummyDeleteResult {
  votersDeleted: number;
  accountsDeleted: number;
}

export const DUMMY_KELURAHAN_SEEDS: DummyKelurahanSeed[] = [
  // DKI Jakarta — Jakarta Utara — Kec. Penjaringan (317201)
  {
    key: 'kel:penjaringan',
    provinsi: 'DKI Jakarta',
    kota: 'Jakarta Utara',
    kecamatan: 'Penjaringan',
    kelurahan: 'Penjaringan',
    nikPrefix: '317201',
    centerLat: -6.1264,
    centerLng: 106.7885,
    streets: ['Jl. Bandengan Utara', 'Jl. Gedong Panjang', 'Jl. Muara Baru Raya', 'Jl. Penjaringan Raya'],
    korwilId: 'dummy-acc-korwil1',
    korcamId: 'dummy-acc-korcam1',
    relawanId: 'dummy-acc-relawan1',
  },
  {
    key: 'kel:pluit',
    provinsi: 'DKI Jakarta',
    kota: 'Jakarta Utara',
    kecamatan: 'Penjaringan',
    kelurahan: 'Pluit',
    nikPrefix: '317201',
    centerLat: -6.1189,
    centerLng: 106.7925,
    streets: ['Jl. Pluit Raya', 'Jl. Pluit Karang Utara', 'Jl. Pluit Selatan Raya', 'Jl. Muara Karang'],
    korwilId: 'dummy-acc-korwil1',
    korcamId: 'dummy-acc-korcam1',
    relawanId: 'dummy-acc-relawan2',
  },
  {
    key: 'kel:kapuk_muara',
    provinsi: 'DKI Jakarta',
    kota: 'Jakarta Utara',
    kecamatan: 'Penjaringan',
    kelurahan: 'Kapuk Muara',
    nikPrefix: '317201',
    centerLat: -6.1305,
    centerLng: 106.7667,
    streets: ['Jl. Kapuk Muara Raya', 'Jl. Pantai Indah Selatan', 'Jl. Kamal Muara Selatan', 'Jl. SMPN 122'],
    korwilId: 'dummy-acc-korwil1',
    korcamId: 'dummy-acc-korcam1',
    relawanId: 'dummy-acc-relawan3',
  },
  // DKI Jakarta — Jakarta Pusat — Kec. Menteng (317106)
  {
    key: 'kel:menteng',
    provinsi: 'DKI Jakarta',
    kota: 'Jakarta Pusat',
    kecamatan: 'Menteng',
    kelurahan: 'Menteng',
    nikPrefix: '317106',
    centerLat: -6.1956,
    centerLng: 106.8378,
    streets: ['Jl. Teuku Umar', 'Jl. Diponegoro', 'Jl. Imam Bonjol', 'Jl. HOS Cokroaminoto'],
    korwilId: 'dummy-acc-korwil1',
    korcamId: 'dummy-acc-korcam2',
    relawanId: 'dummy-acc-relawan4',
  },
  {
    key: 'kel:cikini',
    provinsi: 'DKI Jakarta',
    kota: 'Jakarta Pusat',
    kecamatan: 'Menteng',
    kelurahan: 'Cikini',
    nikPrefix: '317106',
    centerLat: -6.1903,
    centerLng: 106.8398,
    streets: ['Jl. Cikini Raya', 'Jl. Raden Saleh Raya', 'Jl. Kramat Kwitang', 'Jl. Cikini IV'],
    korwilId: 'dummy-acc-korwil1',
    korcamId: 'dummy-acc-korcam2',
    relawanId: 'dummy-acc-relawan5',
  },
  // Jawa Barat — Kota Bandung — Kec. Coblong (327302)
  {
    key: 'kel:dago',
    provinsi: 'Jawa Barat',
    kota: 'Kota Bandung',
    kecamatan: 'Coblong',
    kelurahan: 'Dago',
    nikPrefix: '327302',
    centerLat: -6.8852,
    centerLng: 107.6137,
    streets: ['Jl. Ir. H. Juanda', 'Jl. Cisitu Lama', 'Jl. Dago Asri', 'Jl. Sangkuriang'],
    korwilId: 'dummy-acc-korwil2',
    korcamId: 'dummy-acc-korcam3',
    relawanId: 'dummy-acc-relawan6',
  },
  {
    key: 'kel:lebakgede',
    provinsi: 'Jawa Barat',
    kota: 'Kota Bandung',
    kecamatan: 'Coblong',
    kelurahan: 'Lebakgede',
    nikPrefix: '327302',
    centerLat: -6.8935,
    centerLng: 107.6152,
    streets: ['Jl. Dipati Ukur', 'Jl. Tubagus Ismail', 'Jl. Hasanudin', 'Jl. Teuku Umar Bandung'],
    korwilId: 'dummy-acc-korwil2',
    korcamId: 'dummy-acc-korcam3',
    relawanId: 'dummy-acc-relawan7',
  },
  // Jawa Timur — Kota Surabaya — Kec. Tambaksari (357810)
  {
    key: 'kel:pacarkeling',
    provinsi: 'Jawa Timur',
    kota: 'Kota Surabaya',
    kecamatan: 'Tambaksari',
    kelurahan: 'Pacarkeling',
    nikPrefix: '357810',
    centerLat: -7.2608,
    centerLng: 112.7575,
    streets: ['Jl. Tambaksari', 'Jl. Pacar Keling', 'Jl. Ambengan', 'Jl. Residen Sudirman'],
    korwilId: 'dummy-acc-korwil2',
    korcamId: 'dummy-acc-korcam4',
    relawanId: 'dummy-acc-relawan8',
  },
  {
    key: 'kel:ploso',
    provinsi: 'Jawa Timur',
    kota: 'Kota Surabaya',
    kecamatan: 'Tambaksari',
    kelurahan: 'Ploso',
    nikPrefix: '357810',
    centerLat: -7.2535,
    centerLng: 112.7642,
    streets: ['Jl. Ploso Baru', 'Jl. Ploso Timur', 'Jl. Karang Empat', 'Jl. Prof. Dr. Moestopo'],
    korwilId: 'dummy-acc-korwil2',
    korcamId: 'dummy-acc-korcam4',
    relawanId: 'dummy-acc-relawan9',
  },
  {
    key: 'kel:rangkah',
    provinsi: 'Jawa Timur',
    kota: 'Kota Surabaya',
    kecamatan: 'Tambaksari',
    kelurahan: 'Rangkah',
    nikPrefix: '357810',
    centerLat: -7.2465,
    centerLng: 112.7618,
    streets: ['Jl. Kenjeran', 'Jl. Kapas Krampung', 'Jl. Rangkah Besar', 'Jl. Rangkah Rejo'],
    korwilId: 'dummy-acc-korwil2',
    korcamId: 'dummy-acc-korcam4',
    relawanId: 'dummy-acc-relawan10',
  },
];

export const DUMMY_REGION_OPTIONS: DummyRegionOption[] = [
  { value: 'ALL', label: 'Semua Wilayah Berbeda (Otomatis — 10 Kelurahan)', group: 'auto' },
  { value: 'prov:DKI Jakarta', label: 'Provinsi DKI Jakarta (5 Kelurahan)', group: 'provinsi' },
  { value: 'prov:Jawa Barat', label: 'Provinsi Jawa Barat — Kota Bandung (2 Kelurahan)', group: 'provinsi' },
  { value: 'prov:Jawa Timur', label: 'Provinsi Jawa Timur — Kota Surabaya (3 Kelurahan)', group: 'provinsi' },
  { value: 'kec:Penjaringan', label: 'Kec. Penjaringan, Jakarta Utara (3 Kelurahan)', group: 'kecamatan' },
  { value: 'kec:Menteng', label: 'Kec. Menteng, Jakarta Pusat (2 Kelurahan)', group: 'kecamatan' },
  { value: 'kec:Coblong', label: 'Kec. Coblong, Kota Bandung (2 Kelurahan)', group: 'kecamatan' },
  { value: 'kec:Tambaksari', label: 'Kec. Tambaksari, Kota Surabaya (3 Kelurahan)', group: 'kecamatan' },
  ...DUMMY_KELURAHAN_SEEDS.map((s) => ({
    value: s.key,
    label: `Kel. ${s.kelurahan}, Kec. ${s.kecamatan}, ${s.kota}`,
    group: 'kelurahan' as const,
  })),
];

export const DUMMY_OCCUPATIONS_ALL = [
  'Wiraswasta',
  'Karyawan Swasta',
  'Ibu Rumah Tangga',
  'Pedagang',
  'Mahasiswa',
  'Nelayan',
  'Guru',
  'Buruh Harian',
  'Karyawan BUMN',
  'Pensiunan',
] as const;

const MALE_OCCUPATIONS = DUMMY_OCCUPATIONS_ALL.filter((o) => o !== 'Ibu Rumah Tangga');

const MALE_FIRST_NAMES = [
  'Ahmad', 'Agus', 'Andi', 'Arief', 'Bambang', 'Bayu', 'Budi', 'Cahyadi', 'Darmawan', 'Dedi',
  'Dimas', 'Dwi', 'Eko', 'Fajar', 'Farhan', 'Ferry', 'Galih', 'Gilang', 'Gunawan', 'Hadi',
  'Hendra', 'Heru', 'Ilham', 'Imam', 'Indra', 'Irfan', 'Joko', 'Kurniawan', 'Lukman', 'Mulyadi',
  'Nugroho', 'Prasetyo', 'Putra', 'Rachmat', 'Rahmat', 'Reza', 'Ridwan', 'Rizky', 'Roni', 'Rudi',
  'Satria', 'Setiawan', 'Slamet', 'Subekti', 'Sugeng', 'Suharto', 'Surya', 'Taufik', 'Teguh', 'Tri',
  'Wahyu', 'Wawan', 'Widodo', 'Wisnu', 'Yoga', 'Yudi', 'Yusuf', 'Zainal',
];

const FEMALE_FIRST_NAMES = [
  'Aisyah', 'Amelia', 'Ani', 'Anisa', 'Ayu', 'Bella', 'Citra', 'Desi', 'Dewi', 'Diah',
  'Dina', 'Dwi', 'Eka', 'Endang', 'Erna', 'Farida', 'Fatimah', 'Fitri', 'Gita', 'Hana',
  'Hartini', 'Indah', 'Intan', 'Irma', 'Kartika', 'Lestari', 'Lina', 'Maya', 'Mega', 'Melati',
  'Murni', 'Nadia', 'Ningsih', 'Novi', 'Nur', 'Nurul', 'Putri', 'Rahayu', 'Ratna', 'Rina',
  'Rini', 'Riska', 'Sari', 'Siti', 'Sri', 'Suci', 'Sulastri', 'Susanti', 'Tanti', 'Tari',
  'Tri', 'Utami', 'Wati', 'Widia', 'Wulan', 'Yanti', 'Yuli', 'Zahra',
];

const LAST_NAMES = [
  'Pratama', 'Saputra', 'Wijaya', 'Santoso', 'Hidayat', 'Kusuma', 'Nugroho', 'Setiawan', 'Permana', 'Wibowo',
  'Susanto', 'Rahmawati', 'Purnama', 'Maulana', 'Ramadhan', 'Suryadi', 'Fauzi', 'Hakim', 'Kurnia', 'Mulyono',
  'Siregar', 'Nasution', 'Lubis', 'Harahap', 'Situmorang', 'Sinaga', 'Hutabarat', 'Pangaribuan', 'Tanjung', 'Chaniago',
  'Suryani', 'Handayani', 'Wahyuni', 'Sulistyo', 'Hartono', 'Gunawan', 'Hermawan', 'Budiman', 'Firmansyah', 'Ardiansyah',
  'Syahputra', 'Utomo', 'Prasetyo', 'Haryanto', 'Pramono', 'Subagyo', 'Iskandar', 'Fadillah', 'Mansur', 'Nurfadilah',
  'Laksmana', 'Kurniasih', 'Mardiana', 'Anggraini', 'Puspitasari', 'Oktaviani', 'Cahyani', 'Kartini', 'Salsabila', 'Azzahra',
];

const BIRTH_CITIES: Record<string, string[]> = {
  'DKI Jakarta': ['Jakarta', 'Jakarta Utara', 'Jakarta Pusat', 'Bekasi', 'Tangerang'],
  'Jawa Barat': ['Bandung', 'Cimahi', 'Garut', 'Sumedang', 'Tasikmalaya'],
  'Jawa Timur': ['Surabaya', 'Sidoarjo', 'Gresik', 'Malang', 'Mojokerto'],
};

/**
 * Daftar 19 akun uji coba yang langsung aktif dengan pembagian wilayah berbeda-beda.
 */
export function buildDummyTestAccounts(createdDateLabel?: string): UserAccount[] {
  const dibuatPada =
    createdDateLabel ||
    new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  const updatedAt = new Date().toISOString();

  const superAdmin: UserAccount = {
    id: 'dummy-acc-superadmin',
    role: 'super_admin',
    nama: 'Hendra Wijaya',
    username: 'superadmin.test',
    email: 'superadmin.test@swaraku.online',
    password: DUMMY_TEST_PASSWORD,
    jabatan: 'Super Admin Uji Coba',
    divisi: 'Komando Nasional',
    wilayah: 'Seluruh Wilayah Indonesia',
    noHp: '08111000001',
    status: 'Aktif',
    points: 250,
    dibuatPada,
    updatedAt,
    isDummy: true,
  };

  const admins: UserAccount[] = [
    {
      id: 'dummy-acc-admin1',
      role: 'admin',
      nama: 'Rina Kusumawati',
      username: 'admin1.test',
      email: 'admin1.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Admin Pusat 1',
      divisi: 'Operasional Data',
      wilayah: 'Seluruh Wilayah Indonesia',
      noHp: '08111000002',
      status: 'Aktif',
      points: 150,
      dibuatPada,
      updatedAt,
      isDummy: true,
    },
    {
      id: 'dummy-acc-admin2',
      role: 'admin',
      nama: 'Fajar Nugroho',
      username: 'admin2.test',
      email: 'admin2.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Admin Pusat 2',
      divisi: 'Monitoring Wilayah',
      wilayah: 'Seluruh Wilayah Indonesia',
      noHp: '08111000003',
      status: 'Aktif',
      points: 150,
      dibuatPada,
      updatedAt,
      isDummy: true,
    },
  ];

  const korwils: UserAccount[] = [
    {
      id: 'dummy-acc-korwil1',
      role: 'tim_sukses',
      nama: 'Ahmad Fauzi',
      username: 'korwil1.test',
      email: 'korwil1.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Koordinator Wilayah DKI Jakarta',
      divisi: 'Korwil DKI Jakarta',
      wilayah: 'DKI Jakarta',
      provinsi: 'DKI Jakarta',
      noHp: '08121000101',
      status: 'Aktif',
      points: 100,
      dibuatPada,
      updatedAt,
      kaderIds: ['dummy-acc-korcam1', 'dummy-acc-korcam2'],
      kaderList: ['Bambang Prasetyo', 'Dewi Sartika'],
      isDummy: true,
    },
    {
      id: 'dummy-acc-korwil2',
      role: 'tim_sukses',
      nama: 'Darmawan Saputra',
      username: 'korwil2.test',
      email: 'korwil2.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Koordinator Wilayah Jawa Barat & Jawa Timur',
      divisi: 'Korwil Jabar & Jatim',
      wilayah: 'Jawa Barat & Jawa Timur',
      provinsi: 'Jawa Barat & Jawa Timur',
      noHp: '08121000102',
      status: 'Aktif',
      points: 100,
      dibuatPada,
      updatedAt,
      kaderIds: ['dummy-acc-korcam3', 'dummy-acc-korcam4'],
      kaderList: ['Asep Sunandar', 'Slamet Riyadi'],
      isDummy: true,
    },
  ];

  const korcams: UserAccount[] = [
    {
      id: 'dummy-acc-korcam1',
      role: 'kader',
      nama: 'Bambang Prasetyo',
      username: 'korcam1.test',
      email: 'korcam1.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Koordinator Kecamatan Penjaringan',
      divisi: 'Korcam Jakarta Utara',
      wilayah: 'Jakarta Utara • Penjaringan',
      provinsi: 'DKI Jakarta',
      kota: 'Jakarta Utara',
      kecamatan: 'Penjaringan',
      noHp: '08131000201',
      status: 'Aktif',
      points: 75,
      dibuatPada,
      updatedAt,
      timSuksesId: 'dummy-acc-korwil1',
      timSuksesNama: 'Ahmad Fauzi',
      kaderIds: ['dummy-acc-relawan1', 'dummy-acc-relawan2', 'dummy-acc-relawan3'],
      kaderList: ['Rizky Pratama', 'Siti Nurhaliza', 'Agus Setiawan'],
      isDummy: true,
    },
    {
      id: 'dummy-acc-korcam2',
      role: 'kader',
      nama: 'Dewi Sartika',
      username: 'korcam2.test',
      email: 'korcam2.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Koordinator Kecamatan Menteng',
      divisi: 'Korcam Jakarta Pusat',
      wilayah: 'Jakarta Pusat • Menteng',
      provinsi: 'DKI Jakarta',
      kota: 'Jakarta Pusat',
      kecamatan: 'Menteng',
      noHp: '08131000202',
      status: 'Aktif',
      points: 50,
      dibuatPada,
      updatedAt,
      timSuksesId: 'dummy-acc-korwil1',
      timSuksesNama: 'Ahmad Fauzi',
      kaderIds: ['dummy-acc-relawan4', 'dummy-acc-relawan5'],
      kaderList: ['Putri Handayani', 'Dimas Wibowo'],
      isDummy: true,
    },
    {
      id: 'dummy-acc-korcam3',
      role: 'kader',
      nama: 'Asep Sunandar',
      username: 'korcam3.test',
      email: 'korcam3.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Koordinator Kecamatan Coblong',
      divisi: 'Korcam Kota Bandung',
      wilayah: 'Kota Bandung • Coblong',
      provinsi: 'Jawa Barat',
      kota: 'Kota Bandung',
      kecamatan: 'Coblong',
      noHp: '08131000203',
      status: 'Aktif',
      points: 50,
      dibuatPada,
      updatedAt,
      timSuksesId: 'dummy-acc-korwil2',
      timSuksesNama: 'Darmawan Saputra',
      kaderIds: ['dummy-acc-relawan6', 'dummy-acc-relawan7'],
      kaderList: ['Nadia Rahmawati', 'Galih Permana'],
      isDummy: true,
    },
    {
      id: 'dummy-acc-korcam4',
      role: 'kader',
      nama: 'Slamet Riyadi',
      username: 'korcam4.test',
      email: 'korcam4.test@swaraku.online',
      password: DUMMY_TEST_PASSWORD,
      jabatan: 'Koordinator Kecamatan Tambaksari',
      divisi: 'Korcam Kota Surabaya',
      wilayah: 'Kota Surabaya • Tambaksari',
      provinsi: 'Jawa Timur',
      kota: 'Kota Surabaya',
      kecamatan: 'Tambaksari',
      noHp: '08131000204',
      status: 'Aktif',
      points: 75,
      dibuatPada,
      updatedAt,
      timSuksesId: 'dummy-acc-korwil2',
      timSuksesNama: 'Darmawan Saputra',
      kaderIds: ['dummy-acc-relawan8', 'dummy-acc-relawan9', 'dummy-acc-relawan10'],
      kaderList: ['Ayu Lestari', 'Wahyu Hidayat', 'Fitri Anggraini'],
      isDummy: true,
    },
  ];

  const relawanSpecs: Array<{
    id: string;
    num: number;
    nama: string;
    seed: DummyKelurahanSeed;
    korcamNama: string;
    korwilNama: string;
  }> = [
    { id: 'dummy-acc-relawan1', num: 1, nama: 'Rizky Pratama', seed: DUMMY_KELURAHAN_SEEDS[0], korcamNama: 'Bambang Prasetyo', korwilNama: 'Ahmad Fauzi' },
    { id: 'dummy-acc-relawan2', num: 2, nama: 'Siti Nurhaliza', seed: DUMMY_KELURAHAN_SEEDS[1], korcamNama: 'Bambang Prasetyo', korwilNama: 'Ahmad Fauzi' },
    { id: 'dummy-acc-relawan3', num: 3, nama: 'Agus Setiawan', seed: DUMMY_KELURAHAN_SEEDS[2], korcamNama: 'Bambang Prasetyo', korwilNama: 'Ahmad Fauzi' },
    { id: 'dummy-acc-relawan4', num: 4, nama: 'Putri Handayani', seed: DUMMY_KELURAHAN_SEEDS[3], korcamNama: 'Dewi Sartika', korwilNama: 'Ahmad Fauzi' },
    { id: 'dummy-acc-relawan5', num: 5, nama: 'Dimas Wibowo', seed: DUMMY_KELURAHAN_SEEDS[4], korcamNama: 'Dewi Sartika', korwilNama: 'Ahmad Fauzi' },
    { id: 'dummy-acc-relawan6', num: 6, nama: 'Nadia Rahmawati', seed: DUMMY_KELURAHAN_SEEDS[5], korcamNama: 'Asep Sunandar', korwilNama: 'Darmawan Saputra' },
    { id: 'dummy-acc-relawan7', num: 7, nama: 'Galih Permana', seed: DUMMY_KELURAHAN_SEEDS[6], korcamNama: 'Asep Sunandar', korwilNama: 'Darmawan Saputra' },
    { id: 'dummy-acc-relawan8', num: 8, nama: 'Ayu Lestari', seed: DUMMY_KELURAHAN_SEEDS[7], korcamNama: 'Slamet Riyadi', korwilNama: 'Darmawan Saputra' },
    { id: 'dummy-acc-relawan9', num: 9, nama: 'Wahyu Hidayat', seed: DUMMY_KELURAHAN_SEEDS[8], korcamNama: 'Slamet Riyadi', korwilNama: 'Darmawan Saputra' },
    { id: 'dummy-acc-relawan10', num: 10, nama: 'Fitri Anggraini', seed: DUMMY_KELURAHAN_SEEDS[9], korcamNama: 'Slamet Riyadi', korwilNama: 'Darmawan Saputra' },
  ];

  const relawans: UserAccount[] = relawanSpecs.map((spec) => ({
    id: spec.id,
    role: 'relawan',
    nama: spec.nama,
    username: `relawan${spec.num}.test`,
    email: `relawan${spec.num}.test@swaraku.online`,
    password: DUMMY_TEST_PASSWORD,
    jabatan: `Relawan Kel. ${spec.seed.kelurahan}`,
    divisi: `Relawan Kec. ${spec.seed.kecamatan}`,
    wilayah: `${spec.seed.kota} • ${spec.seed.kecamatan} • ${spec.seed.kelurahan}`,
    provinsi: spec.seed.provinsi,
    kota: spec.seed.kota,
    kecamatan: spec.seed.kecamatan,
    kelurahan: spec.seed.kelurahan,
    noHp: `081510003${String(spec.num).padStart(2, '0')}`,
    status: 'Aktif',
    points: 0,
    dibuatPada,
    updatedAt,
    timSuksesId: spec.seed.korwilId,
    timSuksesNama: spec.korwilNama,
    korcamId: spec.seed.korcamId,
    korcamNama: spec.korcamNama,
    isDummy: true,
  }));

  return [superAdmin, ...admins, ...korwils, ...korcams, ...relawans];
}

function cleanFirestoreObject<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.keys(obj).forEach((k) => {
    const val = obj[k];
    if (val !== undefined) {
      out[k] = val;
    }
  });
  return out;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Acak koordinat secara radial antara 50 meter hingga 500 meter dari titik pusat kelurahan
 * agar pin Peta Suara tersebar realistis dan tidak menumpuk di satu titik.
 */
function jitterCoordinates(
  centerLat: number,
  centerLng: number,
  minMeters = 50,
  maxMeters = 500
): { lat: number; lng: number } {
  const distanceMeters = minMeters + Math.random() * (maxMeters - minMeters);
  const angleRad = Math.random() * 2 * Math.PI;
  const deltaLat = (distanceMeters * Math.cos(angleRad)) / 111320;
  const cosLat = Math.cos((centerLat * Math.PI) / 180) || 1;
  const deltaLng = (distanceMeters * Math.sin(angleRad)) / (111320 * cosLat);
  return {
    lat: Number((centerLat + deltaLat).toFixed(6)),
    lng: Number((centerLng + deltaLng).toFixed(6)),
  };
}

function maskNik16(nik: string): string {
  if (nik.length !== 16) return nik;
  return `${nik.slice(0, 6)} •••• •• ${nik.slice(12)}`;
}

function generateUniqueNik(
  nikPrefix: string,
  gender: 'Laki-laki' | 'Perempuan',
  usedNiks: Set<string>,
  seqSeed: number
): { nik: string; birthDateStr: string } {
  for (let attempt = 0; attempt < 50; attempt++) {
    const year = 1958 + Math.floor(Math.random() * 49); // 1958..2006 (umur 20..68)
    const month = 1 + Math.floor(Math.random() * 12);
    const day = 1 + Math.floor(Math.random() * 28);
    const ddNum = gender === 'Perempuan' ? day + 40 : day;
    const ddStr = String(ddNum).padStart(2, '0');
    const mmStr = String(month).padStart(2, '0');
    const yyStr = String(year).slice(-2);
    const seq = String(((seqSeed + attempt * 37) % 9999) + 1).padStart(4, '0');
    const nik = `${nikPrefix}${ddStr}${mmStr}${yyStr}${seq}`;
    if (!usedNiks.has(nik)) {
      usedNiks.add(nik);
      const birthDateStr = `${String(day).padStart(2, '0')}-${mmStr}-${year}`;
      return { nik, birthDateStr };
    }
  }
  const fallbackSeq = String((seqSeed % 9999) + 1).padStart(4, '0');
  const fallbackNik = `${nikPrefix}${gender === 'Perempuan' ? '550685' : '150685'}${fallbackSeq}`;
  usedNiks.add(fallbackNik);
  return { nik: fallbackNik, birthDateStr: '15-06-1985' };
}

function resolveTargetSeeds(regionSelection: string): DummyKelurahanSeed[] {
  if (!regionSelection || regionSelection === 'ALL') {
    return DUMMY_KELURAHAN_SEEDS;
  }
  if (regionSelection.startsWith('prov:')) {
    const prov = regionSelection.slice(5).toLowerCase();
    const matched = DUMMY_KELURAHAN_SEEDS.filter((s) => s.provinsi.toLowerCase() === prov);
    return matched.length > 0 ? matched : DUMMY_KELURAHAN_SEEDS;
  }
  if (regionSelection.startsWith('kec:')) {
    const kec = regionSelection.slice(4).toLowerCase();
    const matched = DUMMY_KELURAHAN_SEEDS.filter((s) => s.kecamatan.toLowerCase() === kec);
    return matched.length > 0 ? matched : DUMMY_KELURAHAN_SEEDS;
  }
  const single = DUMMY_KELURAHAN_SEEDS.find((s) => s.key === regionSelection);
  return single ? [single] : DUMMY_KELURAHAN_SEEDS;
}

/**
 * Jalankan simulasi penyimpanan data dummy ke Firestore secara bertahap (400 dokumen per batch).
 */
export async function runDummySimulation(options: {
  count: DummyCountOption;
  regionSelection: string;
  createTestAccounts: boolean;
  onProgress?: (progress: DummySimulationProgress) => void;
}): Promise<DummySimulationResult> {
  const { count, regionSelection, createTestAccounts, onProgress } = options;

  onProgress?.({
    phase: 'preparing',
    processed: 0,
    total: count,
    percent: 2,
    message: `Menyiapkan ${count.toLocaleString('id-ID')} data warga dummy & koordinat wilayah...`,
  });

  const targetSeeds = resolveTargetSeeds(regionSelection);
  const testAccounts = buildDummyTestAccounts();
  const accountById = new Map<string, UserAccount>(testAccounts.map((a) => [a.id, a]));
  const pointsDeltaByAccountId = new Map<string, number>();

  const usedNiks = new Set<string>();
  const votersToSave: VoterOcrRecord[] = [];
  const regionCounter = new Map<string, { kelurahan: string; kecamatan: string; kota: string; count: number }>();

  const nowMs = Date.now();
  const baseDateStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  for (let i = 0; i < count; i++) {
    const seed = targetSeeds[i % targetSeeds.length];
    // Seimbang tepat ~50% Laki-laki dan 50% Perempuan
    const jenisKelamin: 'Laki-laki' | 'Perempuan' = i % 2 === 0 ? 'Laki-laki' : 'Perempuan';
    const firstName =
      jenisKelamin === 'Laki-laki' ? pickRandom(MALE_FIRST_NAMES) : pickRandom(FEMALE_FIRST_NAMES);
    const lastName = pickRandom(LAST_NAMES);
    const fullName = `${firstName} ${lastName}`.toUpperCase();

    const { nik, birthDateStr } = generateUniqueNik(seed.nikPrefix, jenisKelamin, usedNiks, i + 1);
    const birthCity = pickRandom(BIRTH_CITIES[seed.provinsi] || [seed.kota]);
    const pekerjaan =
      jenisKelamin === 'Laki-laki'
        ? pickRandom(MALE_OCCUPATIONS)
        : pickRandom(DUMMY_OCCUPATIONS_ALL);

    const rt = String((i % 15) + 1).padStart(3, '0');
    const rw = String((Math.floor(i / 15) % 10) + 1).padStart(3, '0');
    const houseNo = ((i * 7) % 140) + 1;
    const street = seed.streets[i % seed.streets.length];
    const alamat = `${street} No. ${houseNo}, RT ${rt}/RW ${rw}, Kel. ${seed.kelurahan}, Kec. ${seed.kecamatan}, ${seed.kota}`;
    const tpsNumber = String((i % 20) + 1).padStart(3, '0');
    const phoneSuffix = String(10000000 + ((i * 7919) % 89999999));
    const noHp = `08${(i % 4) + 1}${(i % 7) + 2}${phoneSuffix.slice(0, 8)}`;

    const { lat, lng } = jitterCoordinates(seed.centerLat, seed.centerLng, 50, 500);

    // Distribusikan penginput secara realistis ke Relawan (~80%), Korcam (~12%), & Korwil (~8%)
    const relawanAcc = accountById.get(seed.relawanId)!;
    const korcamAcc = accountById.get(seed.korcamId)!;
    const korwilAcc = accountById.get(seed.korwilId)!;

    const mod = i % 25;
    let diinputOlehRole: 'relawan' | 'kader' | 'tim_sukses' = 'relawan';
    let creatorAcc: UserAccount = relawanAcc;
    if (mod === 23 || mod === 24) {
      diinputOlehRole = 'tim_sukses';
      creatorAcc = korwilAcc;
    } else if (mod >= 20) {
      diinputOlehRole = 'kader';
      creatorAcc = korcamAcc;
    }

    // Tambah +10 poin untuk setiap warga yang didaftarkan oleh akun uji coba tersebut
    pointsDeltaByAccountId.set(
      creatorAcc.id,
      (pointsDeltaByAccountId.get(creatorAcc.id) || 0) + 10
    );

    const recordTimestamp = new Date(nowMs - (count - i) * 45_000);
    const waktuDaftar = `${baseDateStr}, ${recordTimestamp.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;

    const voter: VoterOcrRecord = {
      id: `dummy-voter-${nik}`,
      nik,
      nikMasked: maskNik16(nik),
      nama: fullName,
      tempatLahir: birthCity,
      tanggalLahir: birthDateStr,
      tempatTglLahir: `${birthCity}, ${birthDateStr}`,
      jenisKelamin,
      pekerjaan,
      alamat,
      rtRw: `${rt}/${rw}`,
      kelurahan: seed.kelurahan,
      kecamatan: seed.kecamatan,
      kabupatenKota: seed.kota,
      provinsi: seed.provinsi,
      tps: `TPS ${tpsNumber}`,
      noHp,
      waktuDaftar,
      ocrVerified: i % 3 !== 0,
      statusDpt: 'DPT valid',
      statusRegistrasi: 'TERDAFTAR',
      terdaftarOleh: creatorAcc.nama,
      diinputOlehRole,
      diinputOlehNama: creatorAcc.nama,
      createdById: creatorAcc.id,
      korcamId: diinputOlehRole === 'tim_sukses' ? undefined : korcamAcc.id,
      korwilId: korwilAcc.id,
      registrationSource: 'command_regist',
      isDummy: true,
      lat,
      lng,
    };

    votersToSave.push(voter);

    const regEntry = regionCounter.get(seed.key);
    if (regEntry) {
      regEntry.count += 1;
    } else {
      regionCounter.set(seed.key, {
        kelurahan: seed.kelurahan,
        kecamatan: seed.kecamatan,
        kota: seed.kota,
        count: 1,
      });
    }
  }

  // Terapkan akumulasi poin ke 19 akun uji coba
  const updatedAccounts = testAccounts.map((acc) => ({
    ...acc,
    points: (acc.points || 0) + (pointsDeltaByAccountId.get(acc.id) || 0),
  }));

  // 1. Simpan 19 akun uji coba jika dicentang (1 batch <= 400 dokumen)
  let accountsCreated = 0;
  if (createTestAccounts) {
    onProgress?.({
      phase: 'saving_accounts',
      processed: 0,
      total: count,
      percent: 6,
      message: `Menyimpan ${updatedAccounts.length} akun uji coba (Super Admin, Admin, Korwil, Korcam, Relawan)...`,
    });

    const accBatch = writeBatch(firestore);
    for (const acc of updatedAccounts) {
      const ref = doc(firestore, CLOUD_COLLECTIONS.USER_ACCOUNTS, acc.id);
      accBatch.set(ref, cleanFirestoreObject({ ...acc, isDummy: true }), { merge: true });
    }
    await accBatch.commit();
    accountsCreated = updatedAccounts.length;
  }

  // 2. Simpan data warga dummy secara bertahap (maks 400 dokumen per batch)
  const totalVoters = votersToSave.length;
  let savedSoFar = 0;

  for (let start = 0; start < totalVoters; start += DUMMY_BATCH_SIZE) {
    const chunk = votersToSave.slice(start, start + DUMMY_BATCH_SIZE);
    const batch = writeBatch(firestore);
    const batchIso = new Date().toISOString();

    for (const voter of chunk) {
      const ref = doc(firestore, CLOUD_COLLECTIONS.VOTERS, voter.nik);
      batch.set(
        ref,
        cleanFirestoreObject({
          ...voter,
          isDummy: true,
          updatedAt: batchIso,
        }),
        { merge: true }
      );
    }

    onProgress?.({
      phase: 'saving_voters',
      processed: savedSoFar,
      total: totalVoters,
      percent: Math.min(95, Math.round(10 + ((savedSoFar + chunk.length * 0.5) / totalVoters) * 85)),
      message: `Sedang menyimpan ${Math.min(savedSoFar + chunk.length, totalVoters).toLocaleString('id-ID')} dari ${totalVoters.toLocaleString('id-ID')} data...`,
    });

    await batch.commit();
    savedSoFar += chunk.length;

    onProgress?.({
      phase: 'saving_voters',
      processed: savedSoFar,
      total: totalVoters,
      percent: Math.min(99, Math.round(10 + (savedSoFar / totalVoters) * 89)),
      message: `Tersimpan ${savedSoFar.toLocaleString('id-ID')} dari ${totalVoters.toLocaleString('id-ID')} data warga dummy...`,
    });
  }

  onProgress?.({
    phase: 'done',
    processed: totalVoters,
    total: totalVoters,
    percent: 100,
    message: `Selesai! ${totalVoters.toLocaleString('id-ID')} data warga dummy${accountsCreated > 0 ? ` & ${accountsCreated} akun uji coba` : ''} berhasil disimpan.`,
  });

  return {
    votersCreated: savedSoFar,
    accountsCreated,
    accounts: createTestAccounts ? updatedAccounts : [],
    regionSummary: Array.from(regionCounter.values()),
  };
}

/**
 * Hapus HANYA data warga dummy (isDummy === true) dan akun simulasi (isDummy === true)
 * secara bertahap (maks 400 dokumen per batch) tanpa menyentuh data warga asli.
 */
export async function deleteAllDummyData(options?: {
  onProgress?: (progress: DummySimulationProgress) => void;
}): Promise<DummyDeleteResult> {
  const onProgress = options?.onProgress;

  onProgress?.({
    phase: 'deleting',
    processed: 0,
    total: 1,
    percent: 5,
    message: 'Memindai data warga dummy & akun simulasi di Cloud Database...',
  });

  const votersQuery = query(
    collection(firestore, CLOUD_COLLECTIONS.VOTERS),
    where('isDummy', '==', true)
  );
  const accountsQuery = query(
    collection(firestore, CLOUD_COLLECTIONS.USER_ACCOUNTS),
    where('isDummy', '==', true)
  );

  const [votersSnap, accountsSnap] = await Promise.all([
    getDocs(votersQuery),
    getDocs(accountsQuery),
  ]);

  const voterRefs = votersSnap.docs.map((d) => d.ref);
  const accountRefs = accountsSnap.docs.map((d) => d.ref);
  const totalDocs = voterRefs.length + accountRefs.length;

  if (totalDocs === 0) {
    onProgress?.({
      phase: 'done',
      processed: 0,
      total: 0,
      percent: 100,
      message: 'Tidak ada data dummy yang tersisa di database.',
    });
    return { votersDeleted: 0, accountsDeleted: 0 };
  }

  let deletedSoFar = 0;
  const allRefs = [...voterRefs, ...accountRefs];

  for (let start = 0; start < allRefs.length; start += DUMMY_BATCH_SIZE) {
    const chunk = allRefs.slice(start, start + DUMMY_BATCH_SIZE);
    const batch = writeBatch(firestore);
    chunk.forEach((ref) => batch.delete(ref));

    onProgress?.({
      phase: 'deleting',
      processed: deletedSoFar,
      total: totalDocs,
      percent: Math.min(95, Math.round(10 + ((deletedSoFar + chunk.length * 0.5) / totalDocs) * 85)),
      message: `Sedang menghapus ${Math.min(deletedSoFar + chunk.length, totalDocs).toLocaleString('id-ID')} dari ${totalDocs.toLocaleString('id-ID')} data dummy...`,
    });

    await batch.commit();
    deletedSoFar += chunk.length;
  }

  onProgress?.({
    phase: 'done',
    processed: totalDocs,
    total: totalDocs,
    percent: 100,
    message: `Berhasil menghapus ${voterRefs.length.toLocaleString('id-ID')} data warga dummy dan ${accountRefs.length} akun uji coba. Data asli tetap aman.`,
  });

  return {
    votersDeleted: voterRefs.length,
    accountsDeleted: accountRefs.length,
  };
}
