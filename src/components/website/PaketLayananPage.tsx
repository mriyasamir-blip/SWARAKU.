import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Crown,
  LogIn,
  MessageSquare,
  Minus,
  PackageCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';
import {
  NusantaraCardAccent,
  NusantaraSectionBadge,
  NusantaraTitleDivider,
} from './NusantaraOrnamentKit';
import { ProductPillSwitcher, type ProductPageKey } from './ProductPillSwitcher';

interface PaketLayananPageProps {
  onBackHome: () => void;
  onSelectProductPage: (page: ProductPageKey) => void;
  onSelectKalkulator: () => void;
  onConsultPackage: (pkgName: 'Paket Starter' | 'Paket Pro' | 'Paket Enterprise') => void;
  onOpenLogin: () => void;
}

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const PACKAGES = [
  {
    name: 'Paket Starter' as const,
    tier: 'Tingkat Dasar',
    subtitle: 'Ideal untuk Caleg DPRD Kabupaten/Kota & Dapil Ringkas',
    recommended: false,
    accent: 'from-slate-400 via-teal-500 to-cyan-500',
    features: [
      'Database DPT KPU & Scan e-KTP Otomatis anti data ganda',
      'Pemetaan kantong suara tingkat kecamatan & kelurahan',
      'Koordinasi relawan terpusat & survei dukungan berkala',
      'Panduan penggunaan & dukungan teknis via email',
    ],
    btnClass:
      'bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200',
  },
  {
    name: 'Paket Pro' as const,
    tier: 'Paling Diminati • Rekomendasi Utama',
    subtitle: 'Ideal untuk Caleg DPRD Provinsi, DPR RI & Calon Bupati/Walikota',
    recommended: true,
    accent: 'from-[#0B1E4A] via-[#0284C7] to-[#D4AF37]',
    features: [
      'Seluruh fitur Paket Starter + survei dukungan tanpa batas',
      'Peta kekuatan suara presisi hingga tingkat desa/kelurahan',
      'WhatsApp Blast personal & manajemen saksi lintas kecamatan',
      'Real Count & rekap foto C1 Plano langsung di Hari-H',
      'Dukungan teknis respons cepat via WhatsApp tim ahli',
    ],
    btnClass:
      'bg-gradient-to-r from-[#0B1E4A] via-[#0284C7] to-teal-600 hover:opacity-95 text-white shadow-md',
  },
  {
    name: 'Paket Enterprise' as const,
    tier: 'Skala Penuh & Multi-Wilayah',
    subtitle: 'Ideal untuk Calon Gubernur, Partai Politik & Kontestasi Multi-Wilayah',
    recommended: false,
    accent: 'from-[#D4AF37] via-amber-500 to-[#0B1E4A]',
    features: [
      'Seluruh fitur Paket Pro dengan pemetaan detail hingga level TPS',
      'Pendampingan War Room intensif 3 hari penuh saat Hari-H',
      'Kapasitas ribuan saksi TPS dengan infrastruktur server khusus',
      'Dukungan prioritas telepon & WhatsApp 24 jam (SLA 99,5%)',
      'Pelatihan langsung tim Korwil, Korcam, dan Koordinator Saksi',
      'Opsi penyesuaian branding (White-Label) & NDA khusus',
    ],
    btnClass: 'bg-[#0B1E4A] hover:bg-[#17326B] text-[#F4D675]',
  },
];

const MATRIX_ROWS: Array<{
  label: string;
  starter: boolean | string;
  pro: boolean | string;
  enterprise: boolean | string;
}> = [
  { label: 'Database DPT KPU & Auto Cek NIK', starter: true, pro: true, enterprise: true },
  { label: 'Scan e-KTP Otomatis (OCR) + Titik GPS', starter: true, pro: true, enterprise: true },
  { label: 'Peta Geospasial Kantong Suara (GIS)', starter: 'Kecamatan', pro: 'Desa/Kelurahan', enterprise: 'Level TPS' },
  { label: 'Survei Dukungan & Serap Aspirasi', starter: 'Berkala', pro: 'Tanpa Batas', enterprise: 'Tanpa Batas' },
  { label: 'WhatsApp Blast Multi-Device Personal', starter: false, pro: true, enterprise: true },
  { label: 'Real Count & Rekap Foto C1 Plano', starter: false, pro: true, enterprise: true },
  { label: 'Offline Sync Relawan & Saksi TPS', starter: true, pro: true, enterprise: true },
  { label: 'Pendampingan War Room Hari-H (3 Hari)', starter: false, pro: false, enterprise: true },
  { label: 'White-Label & Multi-Wilayah / Partai', starter: false, pro: false, enterprise: true },
  { label: 'Layanan Dukungan Teknis', starter: 'Email', pro: 'WhatsApp Ahli', enterprise: '24 Jam (SLA 99,5%)' },
];

const renderCell = (val: boolean | string) => {
  if (val === true) {
    return (
      <span className="inline-flex w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 items-center justify-center">
        <Check className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (val === false) {
    return (
      <span className="inline-flex w-6 h-6 rounded-full bg-slate-100 text-slate-400 items-center justify-center">
        <Minus className="w-3.5 h-3.5" />
      </span>
    );
  }
  return <span className="text-xs font-bold text-slate-800">{val}</span>;
};

export const PaketLayananPage: React.FC<PaketLayananPageProps> = ({
  onBackHome,
  onSelectProductPage,
  onSelectKalkulator,
  onConsultPackage,
  onOpenLogin,
}) => {
  return (
    <motion.div
      key="paket-layanan-page"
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
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0B1E4A] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
            <div className="hidden md:block h-5 w-px bg-slate-200" />
            <ProductPillSwitcher active="paket" onSelect={onSelectProductPage} />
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

      {/* Hero Navy & Champagne Gold */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B1E4A] via-[#132C66] to-[#1E3A8A] text-white border-b-4 border-[#D4AF37]">
        <div
          className="absolute inset-0 opacity-18"
          style={{
            backgroundImage:
              'radial-gradient(circle at 75% 25%, rgba(212,175,55,0.5), transparent 46%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[#F4D675] text-xs font-bold uppercase tracking-wider">
                <PackageCheck className="w-3.5 h-3.5" />
                Paket Layanan Resmi SWARAKU
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
                Pilihan Paket Layanan Sesuai Skala Kontestasi
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                Cakupan jelas, pendampingan teknis penuh, dan sistem siap pakai dalam 1x24 jam
                hingga seluruh tahapan pemungutan suara selesai.
              </p>
            </div>
            <div className="lg:col-span-4 grid grid-cols-2 gap-3.5">
              {[
                { val: 3, suffix: ' Paket', label: 'Skala Kontestasi' },
                { val: 24, suffix: ' Jam', label: 'Aktivasi Cepat' },
                { val: 99.5, decimals: 1, suffix: '%', label: 'SLA Enterprise' },
                { val: 100, suffix: '%', label: 'Dilindungi NDA' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-1"
                >
                  <div className="text-2xl font-black text-[#F4D675] font-mono tabular-nums">
                    <AnimatedNumberCounter
                      value={stat.val}
                      decimals={stat.decimals ?? 0}
                      suffix={stat.suffix}
                      durationMs={1150}
                    />
                  </div>
                  <div className="text-xs text-slate-200 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3 Package Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
          {PACKAGES.map((pkg, idx) => (
            <div
              key={pkg.name}
              className={`relative overflow-hidden h-full bg-white p-8 rounded-3xl flex flex-col justify-between gap-7 transition-all hover:-translate-y-1 ${
                pkg.recommended
                  ? 'border-2 border-[#D4AF37] shadow-xl ring-1 ring-sky-200/70'
                  : 'border border-slate-200 shadow-xs hover:shadow-md'
              }`}
            >
              <NusantaraCardAccent
                variant={idx % 2 === 0 ? 'sulur' : 'kawung'}
                accentClass={`bg-gradient-to-r ${pkg.accent}`}
              />
              <div className="space-y-6">
                <div className="space-y-2 pb-5 border-b border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider ${
                        pkg.recommended ? 'text-[#0B1E4A]' : 'text-slate-500'
                      }`}
                    >
                      {pkg.recommended && <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />}
                      {pkg.name === 'Paket Enterprise' && (
                        <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                      )}
                      {pkg.tier}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {pkg.name}
                  </h2>
                  <p className="text-sm font-semibold text-teal-800 leading-snug">
                    {pkg.subtitle}
                  </p>
                </div>

                <ul className="space-y-3.5 text-sm text-slate-700 leading-relaxed">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onConsultPackage(pkg.name)}
                className={`w-full py-3.5 px-4 rounded-xl font-extrabold text-sm transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${pkg.btnClass}`}
              >
                <MessageSquare className="w-4 h-4" />
                <span>Konsultasikan {pkg.name}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Feature Comparison Matrix */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <NusantaraSectionBadge>Perbandingan Fitur</NusantaraSectionBadge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Matriks Cakupan Paket Layanan
          </h2>
          <NusantaraTitleDivider />
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#0B1E4A] text-white">
                  <th className="py-4 px-5 text-left font-bold">Modul &amp; Layanan</th>
                  <th className="py-4 px-4 text-center font-bold w-40">Starter</th>
                  <th className="py-4 px-4 text-center font-bold w-44 bg-[#17326B] text-[#F4D675]">
                    Pro (Rekomendasi)
                  </th>
                  <th className="py-4 px-4 text-center font-bold w-44">Enterprise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MATRIX_ROWS.map((row, idx) => (
                  <tr
                    key={row.label}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-800">{row.label}</td>
                    <td className="py-3.5 px-4 text-center">{renderCell(row.starter)}</td>
                    <td className="py-3.5 px-4 text-center bg-sky-50/45">
                      {renderCell(row.pro)}
                    </td>
                    <td className="py-3.5 px-4 text-center">{renderCell(row.enterprise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Bottom Banner -> Kalkulator Suara */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-[#0C2D57] via-[#0B4377] to-[#0284C7] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-200">
              <ShieldCheck className="w-4 h-4" />
              Bingung Menentukan Skala Paket?
            </div>
            <h3 className="text-2xl sm:text-3xl font-extrabold">
              Hitung Kebutuhan Suara &amp; Saksi TPS dengan Kalkulator
            </h3>
            <p className="text-sm text-sky-100 leading-relaxed">
              Masukkan jumlah DPT dan target kursi di Dapil Anda untuk mendapatkan rekomendasi paket
              dan estimasi kebutuhan relawan secara otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onSelectKalkulator}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-sky-50 text-[#0C2D57] font-extrabold text-sm shadow-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calculator className="w-4 h-4 text-[#0284C7]" />
            <span>Buka Kalkulator Suara</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </motion.div>
  );
};
