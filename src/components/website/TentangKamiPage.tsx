import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  Layers,
  Lock,
  LogIn,
  MapPin,
  MessageSquare,
  Radio,
  ShieldCheck,
  Smartphone,
  Users,
  Zap,
} from 'lucide-react';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';
import {
  NusantaraCardAccent,
  NusantaraSectionBadge,
  NusantaraTitleDivider,
} from './NusantaraOrnamentKit';
import { SwarakuEcosystemHierarchySection } from './SwarakuEcosystemHierarchySection';
import { BerandaVideoSection } from './BerandaVideoSection';

interface TentangKamiPageProps {
  onBackHome: () => void;
  onExploreProduk: () => void;
  onViewPackages: () => void;
  onOpenDashboard: () => void;
  onOpenLogin: () => void;
  isMusicPlaying: boolean;
  onPauseMusic: () => void;
  onResumeMusic: () => void;
}

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const PILAR_KEUNGGULAN = [
  {
    icon: Zap,
    stat: '< 2 Detik',
    title: 'Akuisisi & Validasi Instan',
    desc: 'Scan e-KTP otomatis langsung mencocokkan NIK 16 digit dengan DPT KPU per kelurahan dan nomor TPS tanpa input manual.',
    accent: 'from-cyan-500 to-teal-500',
    iconBg: 'bg-cyan-50 text-cyan-700 border-cyan-100',
  },
  {
    icon: Lock,
    stat: '256-Bit',
    title: 'Enkripsi SSL & Isolasi Database',
    desc: 'Seluruh data pemilih dienkripsi standar perbankan, tersimpan di database terpisah untuk setiap kandidat, dan dilengkapi NDA tertulis.',
    accent: 'from-[#0B1E4A] to-[#D4AF37]',
    iconBg: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    icon: ShieldCheck,
    stat: 'UU PDP 27/2022',
    title: 'Kepatuhan Regulasi Nasional',
    desc: 'Arsitektur sistem dirancang mengacu pada regulasi KPU RI dan Undang-Undang Perlindungan Data Pribadi dengan jejak audit lengkap.',
    accent: 'from-emerald-600 to-teal-600',
    iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  {
    icon: Radio,
    stat: '99,8%',
    title: 'Keandalan Real Count & Offline Sync',
    desc: 'Tetap berfungsi di TPS tanpa sinyal internet. Data foto C1 Plano otomatis tersinkronisasi begitu perangkat kembali terhubung.',
    accent: 'from-indigo-600 to-sky-600',
    iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  },
];

const SIX_TIER_ROLES = [
  {
    tier: 'Tier 01',
    name: 'Superadmin',
    platform: 'Platform Kelola Partai',
    scope: 'Kendali Penuh Ekosistem & Konfigurasi Global',
    desc: 'Mengelola master akun, pengaturan sistem nasional, keamanan akses, arsip CMS Website Informasi, serta audit log lintas wilayah.',
    badgeClass: 'bg-[#0B1E4A] text-amber-300 border-[#D4AF37]/50',
  },
  {
    tier: 'Tier 02',
    name: 'Admin Pusat',
    platform: 'Platform Kelola Partai',
    scope: 'Seluruh Provinsi & Dapil Nasional',
    desc: 'Memantau performa pemenangan makro, konsolidasi hasil survei nasional, distribusi logistik pusat, serta koordinasi DPP.',
    badgeClass: 'bg-blue-900 text-sky-200 border-sky-400/40',
  },
  {
    tier: 'Tier 03',
    name: 'Admin Daerah',
    platform: 'Platform Kelola Partai',
    scope: 'Satu Provinsi / Kabupaten / Kota / Dapil',
    desc: 'Mengendalikan operasi pemenangan daerah, memverifikasi data relawan, memeriksa tabulasi C1 Plano, dan memantau peta kantong suara lokal.',
    badgeClass: 'bg-cyan-900 text-cyan-200 border-cyan-400/40',
  },
  {
    tier: 'Tier 04',
    name: 'Korwil',
    platform: 'Platform Kelola Operasi Lapangan',
    scope: 'Zona / Cluster Kecamatan Penugasan',
    desc: 'Koordinator wilayah yang mengawasi progres seluruh kecamatan binaan, memastikan target rekrutmen serta kehadiran saksi terpenuhi.',
    badgeClass: 'bg-teal-800 text-teal-100 border-teal-400/40',
  },
  {
    tier: 'Tier 05',
    name: 'Korcam',
    platform: 'Platform Kelola Operasi Lapangan',
    scope: 'Satu Kecamatan & Desa/Kelurahan Binaan',
    desc: 'Mengatur pembagian relawan per desa/kelurahan, memantau input warga tervalidasi, dan mengoordinasi penempatan saksi di setiap TPS.',
    badgeClass: 'bg-emerald-800 text-emerald-100 border-emerald-400/40',
  },
  {
    tier: 'Tier 06',
    name: 'Relawan & Saksi TPS',
    platform: 'Platform Kelola Operasi Lapangan',
    scope: 'Data Inputan Sendiri & TPS Tugas',
    desc: 'Ujung tombak lapangan untuk pendataan warga via Scan e-KTP, serap aspirasi, dan unggah foto bukti formulir C1 Plano saat Hari-H.',
    badgeClass: 'bg-slate-800 text-slate-100 border-slate-500/40',
  },
];

const FOUR_PLATFORMS = [
  {
    icon: Building2,
    title: 'Website Publik SWARAKU',
    desc: 'Pusat informasi resmi, simulasi dashboard & peta GIS interaktif, kalkulator suara, serta regulasi pemilu terverifikasi.',
    tag: 'Publik & Edukasi',
  },
  {
    icon: Smartphone,
    title: 'Platform Kelola Operasi Lapangan',
    desc: 'Dirancang ringan untuk Relawan, Korcam, dan Korwil dengan Scan e-KTP, GPS check-in, serta dukungan Offline Sync.',
    tag: 'Relawan • Korcam • Korwil',
  },
  {
    icon: ShieldCheck,
    title: 'Platform Kelola Partai',
    desc: 'Pusat komando eksekutif untuk Admin Daerah, Admin Pusat, dan Superadmin memantau Real Count, GIS, dan database pemilih.',
    tag: 'Admin & Superadmin',
  },
  {
    icon: MessageSquare,
    title: 'Platform Helpdesk Agent',
    desc: 'Layanan bantuan terintegrasi untuk menangani tiket kendala teknis, komunikasi tim support, dan pendampingan penuh Hari-H.',
    tag: 'Tim Support & Agent',
  },
];

export const TentangKamiPage: React.FC<TentangKamiPageProps> = ({
  onBackHome,
  onExploreProduk,
  onViewPackages,
  onOpenDashboard,
  onOpenLogin,
  isMusicPlaying,
  onPauseMusic,
  onResumeMusic,
}) => {
  const [activeTab, setActiveTab] = useState<'video' | 'profil' | 'arsitektur' | 'keamanan'>('video');

  return (
    <motion.div
      key="tentang-kami-page"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/95"
    >
      {/* Top Quick Navigation Bar */}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0B1E4A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="hidden sm:flex items-center gap-1 bg-slate-100 rounded-full p-1">
              {[
                { key: 'video' as const, label: 'Video Profil' },
                { key: 'profil' as const, label: 'Profil & Pilar' },
                { key: 'arsitektur' as const, label: 'Arsitektur 6 Tier' },
                { key: 'keamanan' as const, label: 'Keamanan & NDA' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.key);
                    document.getElementById(`tentang-${t.key}`)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    activeTab === t.key
                      ? 'bg-[#0B1E4A] text-amber-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B1E4A] hover:bg-[#17326B] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login Sistem</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hero Navy-Gold */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B1E4A] via-[#12295F] to-[#17326B] text-white border-b-4 border-[#D4AF37]">
        <div
          className="absolute inset-0 opacity-12"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(212,175,55,0.45), transparent 45%), radial-gradient(circle at 80% 70%, rgba(34,211,238,0.28), transparent 48%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-22">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[#F4D675] text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Profil Resmi Ekosistem SWARAKU
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
                Infrastruktur Digital Terpercaya untuk Tim Pemenangan di Seluruh Nusantara
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                SWARAKU menyatukan database pemilih terverifikasi DPT KPU, orkestrasi relawan
                berjenjang, pemetaan geospasial suara, hingga tabulasi Real Count C1 Plano dalam
                satu ekosistem yang aman, transparan, dan patuh UU PDP.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onExploreProduk}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C55B] hover:from-[#C5A028] hover:to-[#D4AF37] text-[#0B1E4A] font-extrabold text-sm shadow-lg transition-all cursor-pointer"
                >
                  <span>Jelajahi Produk &amp; Modul</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onViewPackages}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm transition-all cursor-pointer"
                >
                  <span>Lihat Paket Layanan</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              {[
                { val: '6', suffix: ' Tier', label: 'Jenjang Hak Akses RBAC', sub: 'Superadmin s/d Relawan' },
                { val: '4', suffix: ' Platform', label: 'Ekosistem Terintegrasi', sub: 'Satu Pusat Kendali' },
                { val: '256', suffix: '-Bit', label: 'Enkripsi SSL Standar', sub: 'Isolasi per Kandidat' },
                { val: '100', suffix: '%', label: 'Kepatuhan Regulasi', sub: 'KPU & UU PDP 27/2022' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl bg-white/8 backdrop-blur-sm border border-white/15 p-5 space-y-1.5"
                >
                  <div className="text-2xl sm:text-3xl font-black text-[#F4D675] font-mono tabular-nums">
                    <AnimatedNumberCounter
                      value={Number(item.val)}
                      suffix={item.suffix}
                      durationMs={1200}
                    />
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">{item.label}</div>
                  <div className="text-xs text-slate-300">{item.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Video Profil Resmi SWARAKU */}
      <BerandaVideoSection
        id="tentang-video"
        isMusicPlaying={isMusicPlaying}
        onPauseMusic={onPauseMusic}
        onResumeMusic={onResumeMusic}
        onOpenDashboard={onOpenDashboard}
      />

      {/* 4 Pilar Keunggulan */}
      <section id="tentang-profil" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <NusantaraSectionBadge>Fondasi Sistem</NusantaraSectionBadge>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            4 Pilar Keunggulan SWARAKU
          </h2>
          <NusantaraTitleDivider />
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Setiap modul dirancang untuk menutup celah data ganda, memotong keterlambatan laporan
            lapangan, dan menjaga kerahasiaan database suara tim Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PILAR_KEUNGGULAN.map((pilar, idx) => {
            const Icon = pilar.icon;
            return (
              <div
                key={pilar.title}
                className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col gap-4 hover:border-[#D4AF37]/70 hover:shadow-md transition-all"
              >
                <NusantaraCardAccent
                  variant={idx % 2 === 0 ? 'kawung' : 'sulur'}
                  accentClass={`bg-gradient-to-r ${pilar.accent}`}
                />
                <div className="flex items-center justify-between">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center ${pilar.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono font-extrabold text-[#0B1E4A] bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums">
                    <AnimatedNumberCounter textValue={pilar.stat} durationMs={1150} />
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                    {pilar.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pilar.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Ekosistem 4 Platform */}
      <section className="bg-white border-y border-slate-200/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <NusantaraSectionBadge>Integrasi Platform</NusantaraSectionBadge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              4 Platform Terpadu dalam Satu Ekosistem
            </h2>
            <NusantaraTitleDivider />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FOUR_PLATFORMS.map((pf) => {
              const Icon = pf.icon;
              return (
                <div
                  key={pf.title}
                  className="p-6 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col gap-3.5 hover:bg-sky-50/40 hover:border-cyan-200 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0B1E4A] text-[#F4D675] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    {pf.tag}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900">{pf.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{pf.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Diagram Hierarki Ekosistem */}
      <div className="relative z-10">
        <SwarakuEcosystemHierarchySection />
      </div>

      {/* Arsitektur 6-Tier Peran & RBAC */}
      <section id="tentang-arsitektur" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <NusantaraSectionBadge>Struktur Komando RBAC</NusantaraSectionBadge>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Arsitektur 6 Tingkat Peran &amp; Batas Wilayah
          </h2>
          <NusantaraTitleDivider />
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Setiap akun terikat pada role dan wilayah penugasannya masing-masing. Data sensitif
            antar wilayah dan antar tim terkunci secara otomatis di tingkat basis data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SIX_TIER_ROLES.map((role, idx) => (
            <div
              key={role.tier}
              className="relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
            >
              <NusantaraCardAccent variant={idx % 2 === 0 ? 'sulur' : 'kawung'} />
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-bold border ${role.badgeClass}`}
                  >
                    {role.tier}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">{role.platform}</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">{role.name}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{role.desc}</p>
              </div>
              <div className="pt-3.5 border-t border-slate-100 flex items-center gap-2 text-xs font-bold text-[#0B1E4A]">
                <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span>{role.scope}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Komitmen Keamanan & NDA */}
      <section
        id="tentang-keamanan"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8"
      >
        <div className="rounded-3xl bg-gradient-to-br from-[#0B1E4A] via-[#132C66] to-[#0F4C5C] text-white p-8 sm:p-12 border border-[#D4AF37]/40 shadow-xl space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F4D675]">
                <FileCheck2 className="w-4 h-4" />
                Komitmen Keamanan Data &amp; Perjanjian NDA
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Data Pemilih Anda Terlindungi Secara Teknis &amp; Hukum
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Kami memahami nilai strategis database suara dalam setiap kontestasi. Seluruh klien
                mendapatkan isolasi ruang data terpisah serta perjanjian kerahasiaan (NDA) resmi
                sejak hari pertama aktivasi.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {[
                'Enkripsi transmisi SSL 256-Bit & penyimpanan aman',
                'Database terisolasi per kandidat / partai (zero cross-leak)',
                'Kontrol hak akses RBAC ketat & pencatatan jejak audit',
                'Perjanjian kerahasiaan data tertulis (NDA) & penghapusan pasca-pemilu',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2.5 bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-sm text-white"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F4D675] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-8 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <Layers className="w-5 h-5 text-cyan-300 shrink-0" />
              <span>Siap melihat bagaimana 7 modul utama SWARAKU bekerja di lapangan?</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreProduk}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C55B] text-[#0B1E4A] font-extrabold text-sm cursor-pointer hover:opacity-95 transition-opacity"
              >
                <span>Jelajahi Produk &amp; Modul</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onViewPackages}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-sm cursor-pointer transition-colors"
              >
                <span>Lihat Paket Layanan</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Summary Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-2xl p-6 text-center">
          {[
            { icon: Users, val: 6, label: 'Tingkat Peran Terkelola' },
            { icon: ShieldCheck, val: 4, label: 'Platform Terintegrasi' },
            { icon: FileCheck2, val: 24, suffix: ' Jam', label: 'Estimasi Aktivasi Sistem' },
            { icon: Lock, val: 100, suffix: '%', label: 'Komitmen Kerahasiaan NDA' },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="space-y-1">
                <Icon className="w-5 h-5 text-[#0B1E4A] mx-auto" />
                <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                  <AnimatedNumberCounter value={s.val} suffix={s.suffix || ''} durationMs={1150} />
                </div>
                <div className="text-xs font-medium text-slate-600">{s.label}</div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
};
