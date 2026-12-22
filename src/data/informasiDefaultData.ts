export type InformasiType = 'berita' | 'artikel';
export type InformasiStatus = 'published' | 'draft';

export interface InformasiItem {
  id: string;
  type: InformasiType;
  title: string;
  category: string;
  summary: string;
  content: string;
  sourceLabel?: string;
  pdfUrl?: string;
  coverImageUrl?: string;
  status: InformasiStatus;
  publishedDate: string;
  authorName?: string;
  createdAt?: any;
  updatedAt?: any;
}

export const BERITA_CATEGORIES = [
  'Regulasi KPU (PKPU)',
  'Pemilu & Pilkada',
  'Perlindungan Data',
  'Pengumuman Resmi',
];

export const ARTIKEL_CATEGORIES = [
  'Strategi Lapangan',
  'Manajemen Relawan',
  'Analisis Data',
  'Komunikasi Pemilih',
];

export const DEFAULT_INFORMASI_ITEMS: InformasiItem[] = [
  {
    id: 'seed-pkpu-10-2024',
    type: 'berita',
    title:
      'PKPU Nomor 10 Tahun 2024: Ambang Batas Suara Parpol 6,5%–10% DPT & Batas Usia Calon Pilkada',
    category: 'Regulasi KPU (PKPU)',
    sourceLabel: 'KPU RI • Berita Negara No. 496/2024',
    pdfUrl: '/docs/pkpu-10-2024.pdf',
    coverImageUrl: '/assets/aistudio/image_bc3418f5.png',
    publishedDate: '2024-08-25',
    status: 'published',
    authorName: 'Tim Redaksi SWARAKU',
    summary:
      'Perubahan atas PKPU Nomor 8 Tahun 2024 menindaklanjuti Putusan MK No. 60 dan No. 70/PUU-XXII/2024 terkait ambang batas suara sah berbasis DPT serta perhitungan batas usia minimal calon sejak penetapan.',
    content: `Komisi Pemilihan Umum (KPU) RI menetapkan Peraturan KPU Nomor 10 Tahun 2024 pada 25 Agustus 2024 sebagai perubahan atas PKPU Nomor 8 Tahun 2024 tentang Pencalonan Gubernur dan Wakil Gubernur, Bupati dan Wakil Bupati, serta Walikota dan Wakil Walikota.

1. Ambang Batas Pencalonan Parpol Berbasis DPT (Pasal 11)
Menindaklanjuti Putusan MK Nomor 60/PUU-XXII/2024, syarat 20% kursi DPRD atau 25% suara sah bagi parpol berkursi dihapus dan diganti dengan akumulasi perolehan suara sah Pemilu DPRD terakhir berdasarkan jumlah penduduk dalam DPT:
• Pemilihan Gubernur & Wakil Gubernur:
  - DPT s.d. 2.000.000 jiwa: minimal 10% suara sah.
  - DPT > 2.000.000 s.d. 6.000.000 jiwa: minimal 8,5% suara sah.
  - DPT > 6.000.000 s.d. 12.000.000 jiwa: minimal 7,5% suara sah.
  - DPT > 12.000.000 jiwa: minimal 6,5% suara sah.
• Pemilihan Bupati/Wakil Bupati & Walikota/Wakil Walikota:
  - DPT s.d. 250.000 jiwa: minimal 10% suara sah.
  - DPT > 250.000 s.d. 500.000 jiwa: minimal 8,5% suara sah.
  - DPT > 500.000 s.d. 1.000.000 jiwa: minimal 7,5% suara sah.
  - DPT > 1.000.000 jiwa: minimal 6,5% suara sah.

2. Syarat Batas Usia Minimal Calon (Pasal 15)
Menindaklanjuti Putusan MK Nomor 70/PUU-XXII/2024, syarat usia paling rendah 30 tahun untuk Calon Gubernur/Wakil Gubernur dan 25 tahun untuk Calon Bupati/Wakil Bupati serta Walikota/Wakil Walikota dihitung sejak penetapan Pasangan Calon.

3. Pembaruan Formulir & Perpanjangan Pendaftaran
PKPU ini turut menyesuaikan mekanisme perpanjangan pendaftaran jika hanya terdapat satu pasangan calon (Pasal 135) serta memperbarui formulir resmi Model B.PENCALONAN.PARPOL.KWK (Lampiran VI) dan Model BB.PERNYATAAN.CALON.KWK (Lampiran VIII).`,
  },
  {
    id: 'seed-pkpu-8-2024',
    type: 'berita',
    title:
      'PKPU Nomor 8 Tahun 2024: Pedoman Lengkap Pencalonan Kepala Daerah, Verifikasi Faktual & Silon',
    category: 'Regulasi KPU (PKPU)',
    sourceLabel: 'KPU RI • Berita Negara No. 345/2024',
    pdfUrl: '/docs/pkpu-8-2024.pdf',
    coverImageUrl: '/assets/aistudio/image_cad35530.png',
    publishedDate: '2024-07-01',
    status: 'published',
    authorName: 'Tim Redaksi SWARAKU',
    summary:
      'Mengatur tata cara menyeluruh pencalonan jalur partai politik dan perseorangan, syarat dokumen Model B & BB KWK, verifikasi faktual sensus, pemeriksaan kesehatan, hingga penggunaan Silon.',
    content: `Peraturan KPU Nomor 8 Tahun 2024 ditetapkan dan diundangkan pada 1 Juli 2024 sebagai pedoman menyeluruh pencalonan Gubernur, Bupati, dan Walikota yang menggantikan PKPU Nomor 3 Tahun 2017 beserta seluruh perubahannya.

1. Persyaratan Dukungan Pasangan Calon Perseorangan (Pasal 6–10)
Calon perseorangan wajib memenuhi dukungan penduduk berhak pilih sebesar 6,5% hingga 10% dari DPT sesuai kategori jumlah penduduk, dengan sebaran lebih dari 50% kabupaten/kota (untuk provinsi) atau lebih dari 50% kecamatan (untuk kabupaten/kota), dilengkapi formulir Model B.1-KWK PERSEORANGAN dan fotokopi KTP-el.

2. Verifikasi Administrasi & Verifikasi Faktual (Pasal 50–88)
KPU Provinsi dan Kabupaten/Kota meneliti kebenaran data dan potensi dukungan ganda identik/antar-paslon melalui Sistem Informasi Pencalonan (Silon). Dukungan yang lolos administrasi dilanjutkan ke verifikasi faktual metode sensus langsung oleh PPS dengan pendampingan rekapitulasi berjenjang di PPK dan KPU.

3. Pendaftaran, Pemeriksaan Kesehatan & Penetapan Paslon
• Pendaftaran Paslon disertai dokumen persyaratan calon (Pasal 20–33) serta pemeriksaan kesehatan jasmani, rohani, dan bebas narkotika di rumah sakit pemerintah rujukan.
• Jadwal kunci Lampiran I: Pendaftaran Paslon (27–29 Agustus 2024), Penelitian & Perbaikan Administrasi (29 Agustus–14 September 2024), Tanggapan Masyarakat (15–18 September 2024), Penetapan Paslon (22 September 2024), serta Pengundian Nomor Urut (23 September 2024).

4. Penggantian Calon & Akses Silon
Mengatur ketentuan penggantian calon akibat berhalangan tetap atau tidak memenuhi syarat kesehatan, pembukaan kembali pendaftaran bila kurang dari dua paslon, serta kewajiban penggunaan Silon oleh partai pengusul, paslon perseorangan, dan akses pembacaan bagi Bawaslu.`,
  },
  {
    id: 'seed-pkpu-2-2024',
    type: 'berita',
    title:
      'PKPU Nomor 2 Tahun 2024: Tahapan dan Jadwal Resmi Pemilihan Kepala Daerah Serentak',
    category: 'Regulasi KPU (PKPU)',
    sourceLabel: 'KPU RI • Berita Negara No. 60/2024',
    pdfUrl: '/docs/pkpu-2-2024.pdf',
    coverImageUrl: '/assets/aistudio/image_f4851174.png',
    publishedDate: '2024-01-26',
    status: 'published',
    authorName: 'Tim Redaksi SWARAKU',
    summary:
      'Rincian resmi tahapan persiapan dan penyelenggaraan Pemilihan Gubernur, Bupati, dan Walikota Tahun 2024 mulai pemutakhiran DPT, kampanye, hingga pemungutan suara 27 November 2024.',
    content: `Peraturan KPU Nomor 2 Tahun 2024 ditetapkan pada 26 Januari 2024 sebagai acuan utama tahapan dan jadwal pelaksanaan Pemilihan Kepala Daerah Serentak Tahun 2024 berdasarkan asas langsung, umum, bebas, rahasia, jujur, dan adil.

1. Tahapan Persiapan (Pasal 4 Ayat 1 & Lampiran)
• Perencanaan program dan anggaran: 26 Januari 2024.
• Penyusunan peraturan & tata cara penyelenggaraan: s.d. 18 November 2024.
• Pembentukan PPK, PPS, dan KPPS: 17 April – 5 November 2024.
• Pemberitahuan dan pendaftaran pemantau pemilihan: 27 Februari – 16 November 2024.
• Penyerahan Daftar Penduduk Potensial Pemilih (DP4): 24 April – 31 Mei 2024.
• Pemutakhiran dan penyusunan Daftar Pemilih (DPT): 31 Mei – 23 September 2024.

2. Tahapan Penyelenggaraan (Pasal 4 Ayat 2 & Lampiran)
• Pemenuhan persyaratan dukungan paslon perseorangan: 5 Mei – 19 Agustus 2024.
• Pengumuman pendaftaran Pasangan Calon: 24 – 26 Agustus 2024.
• Pendaftaran Pasangan Calon: 27 – 29 Agustus 2024.
• Penelitian persyaratan calon: 27 Agustus – 21 September 2024.
• Penetapan Pasangan Calon: 22 September 2024.
• Pelaksanaan Kampanye: 25 September – 23 November 2024.
• Pelaksanaan Pemungutan Suara Serentak: Rabu, 27 November 2024.
• Penghitungan suara dan rekapitulasi hasil: 27 November – 16 Desember 2024.

3. Penetapan Calon Terpilih & Sengketa
Penetapan pasangan calon terpilih tanpa sengketa dilakukan paling lama 5 hari setelah pemberitahuan Buku Registrasi Perkara Konstitusi (BRPK) dari Mahkamah Konstitusi, dilanjutkan pengusulan pengesahan pengangkatan paling lama 3 hari setelah penetapan.`,
  },
  {
    id: 'seed-uu-pdp-2022',
    type: 'berita',
    title:
      'Kepatuhan Perlindungan Data Pemilih Berdasarkan UU PDP No. 27 Tahun 2022 dalam Kampanye Digital',
    category: 'Perlindungan Data',
    sourceLabel: 'Regulasi Nasional • UU PDP',
    coverImageUrl: '/assets/aistudio/image_02d8c3dc.png',
    publishedDate: '2024-09-10',
    status: 'published',
    authorName: 'Tim Legal & Keamanan SWARAKU',
    summary:
      'Standar enkripsi, isolasi database kandidat, dan pembatasan hak akses bertingkat (RBAC) wajib diterapkan tim pemenangan agar data NIK dan identitas warga terlindungi secara hukum.',
    content: `Pengelolaan data konstituen yang memuat Nomor Induk Kependudukan (NIK), alamat domisili, dan nomor kontak merupakan pengelolaan data pribadi spesifik maupun umum yang wajib tunduk pada Undang-Undang Nomor 27 Tahun 2022 tentang Perlindungan Data Pribadi (UU PDP).

1. Larangan Penyebaran File Mentah di Grup Pesan
Praktik tradisional membagikan file spreadsheet berisi ribuan NIK di grup obrolan rentan menyebabkan kebocoran data. Sistem digital terpusat seperti SWARAKU menghilangkan kebutuhan distribusi file mentah dengan membatasi tampilan data langsung di dalam platform terenkripsi.

2. Hak Akses Bertingkat (Role-Based Access Control)
Setiap jenjang tim hanya memperoleh akses sesuai lingkup wilayahnya. Relawan hanya melihat data inputannya sendiri, Korcam terbatas pada kecamatannya, dan Korwil hanya memantau kota/wilayah tugasnya.

3. Audit Aktivitas & Perjanjian Kerahasiaan (NDA)
Pencatatan log aktivitas penginputan, pemisahan database per klien/kandidat, serta perlindungan perjanjian NDA tertulis memastikan strategi dan data pemilih tetap aman dari awal masa sosialisasi hingga pasca-rekapitulasi.`,
  },
  {
    id: 'seed-artikel-komando',
    type: 'artikel',
    title:
      'Membangun Struktur Komando Berjenjang (Korwil → Korcam → Relawan) yang Efektif di Lapangan',
    category: 'Manajemen Relawan',
    sourceLabel: 'Tim Strategi SWARAKU',
    coverImageUrl: '/assets/aistudio/image_bf6e1fd6.png',
    publishedDate: '2024-09-18',
    status: 'published',
    authorName: 'Tim Strategi Pemenangan',
    summary:
      'Cara membagi target berbasis wilayah kelurahan dan kecamatan, menetapkan rasio binaan ideal, serta memantau produktivitas tim harian secara terukur.',
    content: `Kemenangan yang terukur jarang lahir dari pergerakan relawan yang sporadis. Tim pemenangan membutuhkan rentang kendali (span of control) yang jelas agar instruksi pimpinan cepat turun ke akar rumput dan laporan lapangan cepat kembali ke pusat.

1. Terapkan Rentang Kendali Berjenjang
Tetapkan satu Koordinator Wilayah (Korwil) untuk mengawal beberapa Koordinator Kecamatan (Korcam), lalu setiap Korcam membina langsung barisan Relawan di tiap kelurahan/desa. Dengan struktur ini, evaluasi kinerja tidak menumpuk pada satu pimpinan pusat.

2. Ukur Produktivitas dari Data Terverifikasi
Hindari menilai kinerja tim hanya dari kehadiran rapat. Gunakan metrik nyata berupa jumlah konstituen terverifikasi OCR per minggu, sebaran kelurahan yang sudah tersentuh, serta konsistensi aktivitas input harian di menu Operasi Lapangan.

3. Disiplin Jalur Komunikasi Internal
Gunakan kanal Komunikasi Tim berjenjang agar informasi teknis lapangan diselesaikan cepat oleh Korcam dan Korwil, sementara pimpinan pusat tetap fokus membaca tren strategis dan merespons eskalasi penting.`,
  },
  {
    id: 'seed-artikel-peta-suara',
    type: 'artikel',
    title:
      'Strategi Pemetaan Kantong Suara: Mengelola Zona Hijau, Kuning, dan Merah Secara Presisi',
    category: 'Analisis Data',
    sourceLabel: 'Tim Strategi SWARAKU',
    coverImageUrl: '/assets/aistudio/image_dbf24d56.png',
    publishedDate: '2024-09-24',
    status: 'published',
    authorName: 'Tim Analitik SWARAKU',
    summary:
      'Panduan membaca peta sebaran dukungan untuk mengalokasikan logistik, kunjungan kandidat, dan tenaga relawan pada wilayah dengan dampak suara terbesar.',
    content: `Sumber daya waktu, tenaga relawan, dan logistik kampanye selalu terbatas. Pemetaan kantong suara membantu tim berhenti menebak dan mulai mengalokasikan energi secara presisi.

1. Zona Hijau (Basis Kuat — Pertahankan & Kunci)
Wilayah dengan capaian pendataan konstituen di atas target tidak boleh ditinggalkan. Fokus di zona hijau adalah menjaga loyalitas lewat sapaan berkala, memastikan kelengkapan saksi TPS, dan menjaga tingkat kehadiran pemilih pada Hari-H.

2. Zona Kuning (Wilayah Imbang — Prioritas Penguatan)
Zona kuning adalah penentu kemenangan. Arahkan jadwal kunjungan tatap muka kandidat, program serap aspirasi warga, dan penambahan kuota relawan ke kelurahan zona kuning yang memiliki jumlah DPT padat.

3. Zona Merah (Prioritas Penetrasi Terukur)
Di wilayah dengan penetrasi rendah, lakukan pemetaan tokoh lokal terlebih dahulu sebelum mengerahkan logistik besar. Pantau grafik Data Wilayah di Dashboard Center setiap pekan untuk melihat pergeseran warna zona secara real-time.`,
  },
  {
    id: 'seed-artikel-anti-fiktif',
    type: 'artikel',
    title:
      'Cara Menghapus Data Ganda & Laporan Fiktif Lewat Scan OCR e-KTP dan Audit Harian',
    category: 'Strategi Lapangan',
    sourceLabel: 'Tim Operasional SWARAKU',
    coverImageUrl: '/images/informasi/artikel-ocr-ktp.jpg',
    publishedDate: '2024-10-02',
    status: 'published',
    authorName: 'Tim Operasional SWARAKU',
    summary:
      'Mencegah kebocoran anggaran operasional tim akibat klaim dukungan ganda melalui validasi NIK otomatis 16 digit dan pemantauan lokasi nyata.',
    content: `Salah satu jebakan terbesar dalam manajemen tim sukses adalah ilusi angka besar di atas kertas: ribuan nama tercatat di spreadsheet, namun ternyata 30% di antaranya merupakan NIK ganda, salah ketik, atau warga di luar Dapil.

1. Wajibkan Scan OCR e-KTP Saat Pendataan
Pemindaian langsung kamera smartphone mempercepat input data relawan dalam hitungan detik sekaligus meminimalkan salah ketik NIK dan alamat. Status "Terverifikasi OCR" di Database Voter memudahkan koordinator memisahkan data valid dari inputan manual.

2. Blokir Duplikasi NIK Secara Otomatis
Sistem menolak otomatis jika satu NIK yang sama didaftarkan ulang oleh relawan berbeda. Hal ini menjaga objektivitas perhitungan poin kinerja sekaligus memastikan estimasi target suara aman tetap realistis.

3. Lakukan Audit Ringkas Setiap Akhir Pekan
Korcam dan Korwil cukup memantau menu Operasi Lapangan untuk memeriksa rincian input harian masing-masing relawan, mengecek anomali lonjakan data tidak wajar, dan melakukan verifikasi acak ke lapangan.`,
  },
  {
    id: 'seed-artikel-konversi-suara',
    type: 'artikel',
    title:
      'Strategi Konversi Simpatisan Menjadi Pemilih Pasti dari H-30 hingga Hari-H Pencoblosan',
    category: 'Komunikasi Pemilih',
    sourceLabel: 'Tim Strategi SWARAKU',
    coverImageUrl: '/assets/aistudio/image_f6a3531e.png',
    publishedDate: '2024-10-12',
    status: 'published',
    authorName: 'Tim Strategi Pemenangan',
    summary:
      'Langkah sistematis mengawal pemilih yang sudah terdata agar benar-benar hadir ke TPS dan mengawal hasil penghitungan melalui bukti foto C1 Plano.',
    content: `Pendataan konstituen baru menyelesaikan setengah pekerjaan; setengah sisanya adalah memastikan warga yang telah menyatakan dukungan benar-benar datang ke bilik suara pada Hari-H.

1. Segmentasi Pesan Berdasarkan Demografi (H-30 s.d. H-14)
Manfaatkan grafik Jenis Kelamin, Kelompok Usia, dan Sebaran Pekerjaan di Dashboard Center untuk menyusun materi komunikasi yang relevan bagi tiap segmen—misalnya program UMKM untuk kelompok wiraswasta atau program keluarga untuk ibu rumah tangga.

2. Pengingat Personal & Informasi TPS (H-7 s.d. H-1)
Sapaan singkat yang menyebut nama pemilih beserta pengingat lokasi TPS dan waktu pencoblosan jauh lebih efektif dibanding pesan siaran massal yang kaku.

3. Pengawalan Saksi & Rekap Cepat C1 Plano (Hari-H)
Pastikan setiap TPS memiliki saksi utama dan cadangan yang sudah terlatih mengunggah foto lembar C1 Plano segera setelah penghitungan selesai agar tabulasi Hasil Utama di Pusat Kendali langsung terbaca akurat.`,
  },
];

export interface TutorialPrivilegeRow {
  role: string;
  platform: string;
  rbacScope: string;
  manageRights: string;
  commRules: string;
}

export const TUTORIAL_PRIVILEGES: TutorialPrivilegeRow[] = [
  {
    role: 'Superadmin / Zuper Admin',
    platform: 'Kelola Partai (?mode=pusat) & Helpdesk (?mode=agent)',
    rbacScope: 'Seluruh wilayah & seluruh data sistem',
    manageRights: 'Atur Target Hasil Utama, CMS Berita & Artikel, Kelola Akun, Audit Penuh',
    commRules: 'Admin Pusat, Admin Daerah, Korwil, Korcam (KECUALI Relawan)',
  },
  {
    role: 'Admin Pusat',
    platform: 'Kelola Partai (?mode=pusat)',
    rbacScope: 'Agregasi seluruh wilayah nasional/Dapil',
    manageRights: 'Atur Target Hasil Utama, CMS Berita & Artikel, Monitoring Operasi Lapangan',
    commRules: 'Superadmin, sesama Admin, dan Korwil (dilarang ke Relawan)',
  },
  {
    role: 'Admin Daerah',
    platform: 'Kelola Partai (?mode=pusat)',
    rbacScope: 'Terbatas pada Wilayah / Kota penugasan',
    manageRights: 'Monitoring Operasi Lapangan & Database wilayah tugas',
    commRules: 'Superadmin, sesama Admin, dan Korwil wilayahnya (dilarang ke Relawan)',
  },
  {
    role: 'Korwil (Koordinator Wilayah)',
    platform: 'Kelola Operasi Lapangan (?mode=apps)',
    rbacScope: 'Seluruh kecamatan di bawah wilayah tugasnya',
    manageRights: 'Pantau kinerja Korcam & input konstituen wilayahnya',
    commRules: 'Admin Pusat/Daerah, Superadmin, dan Korcam bawahannya (dilarang ke Relawan)',
  },
  {
    role: 'Korcam (Koordinator Kecamatan)',
    platform: 'Kelola Operasi Lapangan (?mode=apps)',
    rbacScope: 'Seluruh kelurahan di kecamatan penugasannya',
    manageRights: 'Koordinasi Relawan & validasi pendataan kecamatan',
    commRules: 'Korwil atasannya, Relawan bawahannya, serta membalas Superadmin',
  },
  {
    role: 'Relawan',
    platform: 'Kelola Operasi Lapangan (?mode=apps)',
    rbacScope: 'Hanya data konstituen inputan pribadi & TPS tugas',
    manageRights: 'Input konstituen via Scan OCR e-KTP, aspirasi warga, cek poin',
    commRules: 'HANYA ke Korcam atasannya / kecamatannya',
  },
  {
    role: 'Helpdesk Agent / Tim Support',
    platform: 'Platform Helpdesk Agent (?mode=agent)',
    rbacScope: 'Antrean tiket Live Chat & Email Support',
    manageRights: 'Tangani tiket bantuan Website, Kelola Operasi Lapangan & Kelola Partai',
    commRules: 'Layanan tiket Helpdesk & ruang percakapan internal yang ditugaskan',
  },
];

export const TUTORIAL_MENU_GOALS = [
  {
    menu: 'Dashboard Center',
    users: 'Superadmin, Admin Pusat, Admin Daerah, Korwil, Korcam, Relawan',
    goal: 'Menampilkan Panel Hasil Utama (Real Count & Estimasi Pemenangan), progres capaian target suara, ringkasan DPT/TPS, grafik Data Wilayah, serta 4 grafik demografi real-time (Pendukung vs Relawan, Jenis Kelamin, Kelompok Usia, Sebaran Pekerjaan).',
  },
  {
    menu: 'Operasi Lapangan',
    users: 'Superadmin, Admin Pusat, Admin Daerah',
    goal: 'Memantau aktivitas pendataan konstituen secara hierarkis (Wilayah → Korwil → Korcam → Relawan) lengkap dengan akumulasi data tiap jenjang, log aktivitas terbaru, dan pemantauan peta lapangan.',
  },
  {
    menu: 'Database Voter, Relawan & Rekap Kelurahan',
    users: 'Seluruh Role (sesuai batasan wilayah RBAC)',
    goal: 'Mengelola daftar konstituen terverifikasi OCR, daftar akun relawan aktif, rekapitulasi suara per kelurahan, hasil Quick Count Paslon, filter multivariabel (Wilayah, Gender, Pekerjaan, OCR), serta ekspor CSV.',
  },
  {
    menu: 'Peta Suara (GIS)',
    users: 'Superadmin, Admin, Korwil, Korcam',
    goal: 'Memvisualisasikan sebaran dukungan geografis per wilayah pada peta interaktif untuk mengidentifikasi Zona Hijau, Zona Kuning, dan Zona Merah secara cepat.',
  },
  {
    menu: 'Komunikasi Tim',
    users: 'Seluruh Role Aplikasi (dengan RBAC berjenjang ketat)',
    goal: 'Menyediakan ruang koordinasi internal real-time sesuai rantai komando agar instruksi pimpinan dan laporan lapangan terjaga kerahasiaannya di dalam sistem.',
  },
  {
    menu: 'Kelola Berita & Artikel (CMS)',
    users: 'Khusus Superadmin & Admin Pusat',
    goal: 'Pusat pengelolaan dan publikasi berita regulasi KPU serta artikel strategi pemenangan yang langsung tayang secara real-time di menu Informasi pada Website SWARAKU.',
  },
  {
    menu: 'Layanan Helpdesk & Notifikasi',
    users: 'Seluruh Pengguna Platform',
    goal: 'Menghubungkan pengguna langsung dengan tim support (?mode=agent) melalui Live Chat/Email otomatis berisi identitas akun, serta notifikasi real-time yang otomatis bersih saat sudah dibaca.',
  },
];

export const TUTORIAL_MODULES = [
  {
    step: '01',
    title: 'Login Sistem & Verifikasi Bukan Robot',
    desc: 'Setiap pengguna masuk melalui platform sesuai perannya (?mode=apps untuk Relawan/Korcam/Korwil, ?mode=pusat untuk Admin Daerah/Admin Pusat/Superadmin, ?mode=agent untuk Helpdesk Agent & Tim Support) dengan perlindungan keamanan SWARAKU Shield (geser verifikasi atau kode captcha) sebelum tombol Masuk aktif.',
  },
  {
    step: '02',
    title: 'Scan OCR e-KTP & Blokir Duplikat NIK Otomatis',
    desc: 'Tim lapangan memindai foto e-KTP langsung lewat kamera smartphone. Sistem mengekstrak 16 digit NIK, nama, alamat, RT/RW, kelurahan, dan kecamatan secara otomatis serta menolak duplikasi NIK lintas relawan untuk menjaga akurasi database.',
  },
  {
    step: '03',
    title: 'Filter Multivariabel & Ekspor CSV Terkontrol',
    desc: 'Pada menu Database Voter, koordinator dan admin dapat memfilter konstituen berdasarkan Provinsi, Kota, Kecamatan, Kelurahan, Jenis Kelamin, Pekerjaan, status OCR, hingga nama relawan penginput, lalu mengekspor hasil saringan ke berkas CSV siap olah.',
  },
  {
    step: '04',
    title: 'Notifikasi Real-Time Auto-Hilang',
    desc: 'Ikon lonceng notifikasi menampilkan instruksi, pembaruan kegiatan, serta pesan masuk baru. Item yang sudah diklik atau dilihat otomatis ditandai terbaca dan dibersihkan dari daftar belum dibaca agar antarmuka tetap rapi di seluruh perangkat.',
  },
  {
    step: '05',
    title: 'Layanan Helpdesk Terintegrasi',
    desc: 'Pengguna dari Website maupun platform internal dapat menghubungi tim support secara langsung melalui Live Chat atau formulir tiket bantuan yang otomatis menyertakan identitas akun dan wilayah penugasan untuk penanganan lebih cepat.',
  },
];

export function estimateReadingMinutes(text: string): number {
  const words = (text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 160));
}

const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTanggalIndonesia(dateStr?: string): string {
  if (!dateStr) return '-';
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateStr;
  const year = match[1];
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = parseInt(match[3], 10);
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) return dateStr;
  return `${day} ${BULAN_INDO[monthIdx]} ${year}`;
}

