import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Database,
  FileCheck2,
  Layers,
  LogIn,
  MapPin,
  Send,
  Smartphone,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';
import {
  NusantaraCardAccent,
  NusantaraSectionBadge,
  NusantaraTitleDivider,
} from './NusantaraOrnamentKit';
import { ProductPillSwitcher, type ProductPageKey } from './ProductPillSwitcher';

interface ProdukModulPageProps {
  onBackHome: () => void;
  onSelectProductPage: (page: ProductPageKey) => void;
  onOpenLogin: () => void;
}

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const MODUL_LIST = [
  {
    num: '01',
    icon: Database,
    iconBg: 'bg-cyan-100 text-cyan-800',
    title: '01. Database DPT & Auto Cek NIK',
    desc: 'Sinkronisasi data DPT KPU per Dapil. Periksa keabsahan NIK 16 digit, nomor TPS, dan status keterdaftaran pemilih dalam hitungan detik.',
    footer: 'Filter usia, gender, pekerjaan & TPS',
    footerColor: 'text-cyan-700',
    metric: '100%',
    metricLabel: 'Validasi Format NIK',
  },
  {
    num: '02',
    icon: UserCheck,
    iconBg: 'bg-teal-100 text-teal-800',
    title: '02. Scan e-KTP Otomatis',
    desc: 'Relawan cukup memotret e-KTP warga; nama, NIK, dan alamat langsung terisi otomatis dalam 2 detik tanpa perlu mengetik ulang.',
    footer: 'Baca otomatis + titik GPS lapangan',
    footerColor: 'text-teal-700',
    metric: '< 2 Detik',
    metricLabel: 'Ekstraksi OCR e-KTP',
  },
  {
    num: '03',
    icon: Send,
    iconBg: 'bg-emerald-100 text-emerald-800',
    title: '03. WhatsApp Blast Multi-Device',
    desc: 'Kirim pesan ajakan mencoblos, info nomor TPS, dan program kerja secara personal: "Halo Bpk. Budi, jangan lupa ke TPS 047 Sukamaju..."',
    footer: 'Jeda kirim aman & jadwal otomatis',
    footerColor: 'text-emerald-700',
    metric: '85%',
    metricLabel: 'Cakupan Pengingat H-7',
  },
  {
    num: '04',
    icon: FileCheck2,
    iconBg: 'bg-indigo-100 text-indigo-800',
    title: '04. Real Count C1 Plano & D1 Kecamatan',
    desc: 'Foto formulir C1 Plano dari saksi TPS langsung diverifikasi tim pusat. Suara sah, tidak sah, dan perolehan kandidat terhitung transparan.',
    footer: 'Arsip bukti foto asli dari TPS',
    footerColor: 'text-indigo-700',
    metric: '99,8%',
    metricLabel: 'Akurasi Verifikasi C1',
  },
  {
    num: '05',
    icon: MapPin,
    iconBg: 'bg-amber-100 text-amber-800',
    title: '05. Peta Geospasial Suara (GIS)',
    desc: 'Pantau kekuatan suara per desa/kelurahan: Zona Hijau (Basis Kuat), Zona Kuning (Perlu Penguatan), dan Zona Merah (Prioritas Penetrasi).',
    footer: 'Fokuskan tenaga tim di titik prioritas',
    footerColor: 'text-amber-700',
    metric: '3 Zona',
    metricLabel: 'Hijau, Kuning & Merah',
  },
  {
    num: '06',
    icon: Smartphone,
    iconBg: 'bg-rose-100 text-rose-800',
    title: '06. Aplikasi Pemilih & Relawan Offline Sync',
    desc: 'Ringan dibuka di HP Android maupun iPhone tanpa memakan memori besar. Dilengkapi catatan tugas relawan, serap aspirasi warga, dan cek nomor TPS.',
    footer: 'Tetap jalan saat sinyal lemah',
    footerColor: 'text-rose-700',
    metric: '24 / 7',
    metricLabel: 'Sinkronisasi Otomatis',
  },
];

const MANUAL_ITEMS = [
  {
    title: 'Data pemilih di Excel terpisah',
    desc: 'NIK sering ganda dan banyak warga belum dicek keterdaftarannya di DPT KPU.',
  },
  {
    title: 'Pergerakan relawan sulit dipantau',
    desc: 'Laporan kunjungan lapangan tidak dilengkapi bukti titik koordinat GPS nyata.',
  },
  {
    title: 'Kirim pesan WA manual rawan diblokir',
    desc: 'Kirim satu per satu memakan waktu lama dan nomor cepat terkena blokir WhatsApp.',
  },
  {
    title: 'Rekap C1 terlambat berhari-hari',
    desc: 'Foto C1 menumpuk di grup chat dan selisih suara tingkat kecamatan terlambat diketahui.',
  },
];

const SWARAKU_ITEMS = [
  {
    title: 'Validasi DPT & Scan e-KTP Otomatis',
    desc: 'NIK dicek instan dan langsung dipetakan ke nomor TPS resmi KPU di kelurahan terkait.',
  },
  {
    title: 'Pantauan GPS Relawan & Saksi TPS',
    desc: 'Kehadiran saksi dan aktivitas pendataan lapangan tercatat lengkap dengan lokasi GPS nyata.',
  },
  {
    title: 'WhatsApp Blast Multi-Session',
    desc: 'Personalisasi sapaan pemilih berdasarkan nama dan lokasi TPS dengan pengaturan jeda kirim aman.',
  },
  {
    title: 'Real Count C1 Plano Langsung',
    desc: 'Foto formulir C1 diunggah segera setelah penghitungan di TPS, tabulasi langsung terbaca dalam hitungan menit.',
  },
];

export const ProdukModulPage: React.FC<ProdukModulPageProps> = ({
  onBackHome,
  onSelectProductPage,
  onOpenLogin,
}) => {
  return (
    <motion.div
      key="produk-modul-page"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/95"
    >
      {/* Top Quick Navigation Bar + 4-Pill Switcher */}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0C2D57] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
            <div className="hidden md:block h-5 w-px bg-slate-200" />
            <ProductPillSwitcher active="produk" onSelect={onSelectProductPage} />
          </div>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0C2D57] hover:bg-[#0284C7] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login Sistem</span>
          </button>
        </div>
      </div>

      {/* Hero Banner Navy -> Sky Blue */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0C2D57] via-[#0B4377] to-[#0284C7] text-white border-b-4 border-sky-300/80">
        <div
          className="absolute inset-0 opacity-12"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8 space-y-5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/25 text-sky-100 text-xs font-bold uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5" />
                Ekosistem Produk &amp; Modul Terpadu
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
                7 Modul Utama Pemenangan Terpadu SWARAKU
              </h1>
              <p className="text-base sm:text-lg text-sky-100/95 leading-relaxed max-w-2xl">
                Dirancang sesuai ritme kerja lapangan tim sukses untuk kontestasi legislatif maupun
                Pilkada di seluruh Indonesia — dari akuisisi DPT hingga rekapitulasi C1 Plano.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectProductPage('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0C2D57] hover:bg-sky-50 font-extrabold text-sm shadow-lg transition-colors cursor-pointer"
                >
                  <BarChart3 className="w-4 h-4 text-[#0284C7]" />
                  <span>Buka Simulasi Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProductPage('peta-suara')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/30 text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-emerald-300" />
                  <span>Jelajahi Peta Kantong Suara</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 grid grid-cols-2 gap-3.5">
              {[
                { val: '7', label: 'Modul Terintegrasi' },
                { val: '< 2 Detik', label: 'Scan e-KTP OCR' },
                { val: '99,8%', label: 'Akurasi Verifikasi C1' },
                { val: '24 / 7', label: 'Pusat Komando' },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 p-4 space-y-1"
                >
                  <div className="text-xl sm:text-2xl font-black text-white font-mono tabular-nums">
                    <AnimatedNumberCounter textValue={kpi.val} durationMs={1150} />
                  </div>
                  <div className="text-xs text-sky-100/90 font-medium">{kpi.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Grid 6 Modul + Modul 07 Full Width */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <NusantaraSectionBadge>Fitur Unggulan</NusantaraSectionBadge>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Rangkaian Lengkap Modul Operasional
          </h2>
          <NusantaraTitleDivider />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODUL_LIST.map((modul, idx) => {
            const Icon = modul.icon;
            return (
              <div
                key={modul.num}
                className="group relative overflow-hidden bg-white p-7 rounded-2xl border border-slate-200/90 shadow-xs hover:border-sky-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <NusantaraCardAccent variant={idx % 2 === 0 ? 'sulur' : 'kawung'} />
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${modul.iconBg}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black font-mono text-slate-900 tabular-nums">
                        <AnimatedNumberCounter textValue={modul.metric} durationMs={1100} />
                      </div>
                      <div className="text-[11px] text-slate-500">{modul.metricLabel}</div>
                    </div>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {modul.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{modul.desc}</p>
                </div>
                <div
                  className={`pt-3 border-t border-slate-100 text-xs sm:text-sm font-semibold flex items-center gap-1 ${modul.footerColor}`}
                >
                  <span>{modul.footer}</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Modul 07: Pusat Komando Pimpinan */}
        <div className="p-8 sm:p-10 bg-gradient-to-r from-slate-900 via-[#0C2D57] to-slate-800 text-white rounded-3xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-md border border-sky-400/30">
          <div className="space-y-2.5">
            <div className="text-sm text-cyan-300 font-bold tracking-wide">
              07. Pusat Komando Pimpinan
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold">
              Dashboard Strategis Khusus Caleg &amp; Kepala Tim Sukses
            </h3>
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
              Pantau pergerakan dukungan harian, evaluasi kinerja tim per kecamatan, cek distribusi
              logistik dan kegiatan lapangan, serta unduh laporan berkala ke format Excel atau PDF.
            </p>
          </div>
          <div className="shrink-0 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onSelectProductPage('dashboard')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#071B2C] font-extrabold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Lihat Simulasi Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Komparasi Strategis */}
      <section className="bg-white border-y border-slate-200/80 py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <NusantaraSectionBadge>Komparasi Strategis</NusantaraSectionBadge>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Mengapa Tim Pemenangan Beralih ke SWARAKU?
            </h2>
            <NusantaraTitleDivider />
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Mencegah data ganda, laporan fiktif di lapangan, dan rekap suara yang terlambat lewat
              satu sistem terpusat.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Cara Kerja Manual */}
            <div className="relative overflow-hidden bg-white p-7 sm:p-8 rounded-2xl border border-rose-200/90 shadow-xs space-y-6">
              <NusantaraCardAccent
                variant="kawung"
                accentClass="bg-gradient-to-r from-rose-500/80 via-rose-400/70 to-[#C89B3C]/70"
              />
              <div className="flex items-center gap-3.5 pb-4 border-b border-rose-100">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <X className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-xl">Cara Kerja Manual</h3>
                  <p className="text-sm text-rose-700">
                    Data tercecer, rawan selisih &amp; sulit dikontrol
                  </p>
                </div>
              </div>
              <ul className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                {MANUAL_ITEMS.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      <strong className="text-slate-900">{item.title}:</strong> {item.desc}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Sistem Kerja SWARAKU */}
            <div className="relative overflow-hidden bg-white p-7 sm:p-8 rounded-2xl border-2 border-emerald-500/80 shadow-sm space-y-6">
              <NusantaraCardAccent
                variant="sulur"
                accentClass="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"
              />
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-emerald-100">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xl">Sistem Kerja SWARAKU</h3>
                    <p className="text-sm text-emerald-700">
                      Tervalidasi, real-time, terpantau GPS &amp; aman
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full whitespace-nowrap">
                  Direkomendasikan
                </span>
              </div>
              <ul className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
                {SWARAKU_ITEMS.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span>
                      <strong className="text-slate-900">{item.title}:</strong> {item.desc}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2 Shortcut Cards -> Dashboard & Peta Kantong Suara (GIS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button
            type="button"
            onClick={() => onSelectProductPage('dashboard')}
            className="text-left group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071B2C] to-[#0F4C5C] text-white p-8 shadow-md hover:shadow-xl transition-all cursor-pointer border border-cyan-400/40"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <BarChart3 className="w-4 h-4" />
                Simulasi Interaktif &bull; Data Dummy
              </div>
              <h3 className="text-2xl font-extrabold">Pratinjau Dashboard Center &amp; Database</h3>
              <p className="text-sm text-cyan-100/90 leading-relaxed">
                Uji filter kecamatan, gender, pekerjaan, status OCR e-KTP, serta grafik hasil utama
                secara langsung di halaman khusus.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-bold text-cyan-200 group-hover:translate-x-1 transition-transform pt-2">
                <span>Buka Halaman Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectProductPage('peta-suara')}
            className="text-left group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#064E3B] to-[#0E7490] text-white p-8 shadow-md hover:shadow-xl transition-all cursor-pointer border border-emerald-400/40"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-200">
                <MapPin className="w-4 h-4" />
                Pemetaan Geospasial &bull; Data Dummy
              </div>
              <h3 className="text-2xl font-extrabold">Peta Kantong Suara (GIS) Interaktif</h3>
              <p className="text-sm text-emerald-50/90 leading-relaxed">
                Klik wilayah kecamatan pada peta untuk membaca status Zona Hijau, Kuning, atau Merah,
                cakupan saksi TPS, dan rekomendasi strategi lapangan.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-200 group-hover:translate-x-1 transition-transform pt-2">
                <span>Buka Peta Kantong Suara</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </button>
        </div>
      </section>
    </motion.div>
  );
};
