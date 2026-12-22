import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Filter,
  LogIn,
  MapPin,
  PieChart,
  Search,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';
import { ProductPillSwitcher, type ProductPageKey } from './ProductPillSwitcher';

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/* =====================================================================
   100% DATA DUMMY STATIS — TANPA KONEKSI FIREBASE / FIRESTORE
   ===================================================================== */

const DUMMY_PASLON = [
  { name: 'Paslon 01 (SWARAKU)', pct: 54.2, votes: 1541238, color: 'bg-emerald-600', text: 'text-emerald-700' },
  { name: 'Paslon 02', pct: 28.6, votes: 813277, color: 'bg-amber-500', text: 'text-amber-700' },
  { name: 'Paslon 03', pct: 17.2, votes: 489111, color: 'bg-slate-400', text: 'text-slate-600' },
];

const DUMMY_WILAYAH_BARS = [
  { label: 'Penjaringan', value: 3120, target: 3500, color: 'from-emerald-600 to-teal-500' },
  { label: 'Tj. Priok', value: 2840, target: 3200, color: 'from-cyan-600 to-teal-500' },
  { label: 'Klp. Gading', value: 2190, target: 2800, color: 'from-amber-500 to-amber-400' },
  { label: 'Koja', value: 1980, target: 2600, color: 'from-sky-600 to-cyan-500' },
  { label: 'Pademangan', value: 1840, target: 2400, color: 'from-indigo-600 to-blue-500' },
  { label: 'Cilincing', value: 1569, target: 2500, color: 'from-rose-500 to-orange-400' },
];

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

const DONUT_PENDUKUNG_RELAWAN: DonutSlice[] = [
  { label: 'Pendukung', value: 13539, color: '#0F766E' },
  { label: 'Relawan', value: 610, color: '#D4AF37' },
];

const DONUT_GENDER: DonutSlice[] = [
  { label: 'Laki-Laki', value: 7161, color: '#0284C7' },
  { label: 'Perempuan', value: 6378, color: '#10B981' },
];

const DONUT_USIA: DonutSlice[] = [
  { label: '17–25 th', value: 28, color: '#06B6D4' },
  { label: '26–40 th', value: 38, color: '#0F766E' },
  { label: '41–55 th', value: 23, color: '#D4AF37' },
  { label: '56+ th', value: 11, color: '#64748B' },
];

const DONUT_PEKERJAAN: DonutSlice[] = [
  { label: 'Wiraswasta', value: 32, color: '#0B1E4A' },
  { label: 'Karyawan', value: 29, color: '#0284C7' },
  { label: 'IRT', value: 21, color: '#10B981' },
  { label: 'Lainnya', value: 18, color: '#D4AF37' },
];

interface DummyVoterRow {
  id: string;
  nama: string;
  nikMasked: string;
  kecamatan: string;
  kelurahan: string;
  gender: 'Laki-Laki' | 'Perempuan';
  pekerjaan: string;
  ocrStatus: 'Terverifikasi OCR' | 'Manual';
  relawan: string;
}

const DUMMY_VOTERS: DummyVoterRow[] = [
  { id: 'v1', nama: 'Hendra Wijaya', nikMasked: '317201****0142', kecamatan: 'Penjaringan', kelurahan: 'Pluit', gender: 'Laki-Laki', pekerjaan: 'Wiraswasta', ocrStatus: 'Terverifikasi OCR', relawan: 'Raka Pratama' },
  { id: 'v2', nama: 'Siti Aminah', nikMasked: '317201****0288', kecamatan: 'Penjaringan', kelurahan: 'Pejagalan', gender: 'Perempuan', pekerjaan: 'Ibu Rumah Tangga', ocrStatus: 'Terverifikasi OCR', relawan: 'Dina Larasati' },
  { id: 'v3', nama: 'Budi Santoso', nikMasked: '317202****0519', kecamatan: 'Tanjung Priok', kelurahan: 'Sunter Agung', gender: 'Laki-Laki', pekerjaan: 'Karyawan Swasta', ocrStatus: 'Terverifikasi OCR', relawan: 'Fajar Nugroho' },
  { id: 'v4', nama: 'Nadia Kartika', nikMasked: '317206****0091', kecamatan: 'Kelapa Gading', kelurahan: 'Klp. Gading Timur', gender: 'Perempuan', pekerjaan: 'Karyawan Swasta', ocrStatus: 'Manual', relawan: 'Rani Puspita' },
  { id: 'v5', nama: 'Agus Setiawan', nikMasked: '317203****0734', kecamatan: 'Koja', kelurahan: 'Rawa Badak Utara', gender: 'Laki-Laki', pekerjaan: 'Buruh / Pekerja Harian', ocrStatus: 'Terverifikasi OCR', relawan: 'Bagus Saputra' },
  { id: 'v6', nama: 'Dewi Anggraini', nikMasked: '317202****0621', kecamatan: 'Tanjung Priok', kelurahan: 'Kebon Bawang', gender: 'Perempuan', pekerjaan: 'Wiraswasta', ocrStatus: 'Terverifikasi OCR', relawan: 'Fajar Nugroho' },
  { id: 'v7', nama: 'Reza Mahendra', nikMasked: '317205****0412', kecamatan: 'Pademangan', kelurahan: 'Ancol', gender: 'Laki-Laki', pekerjaan: 'Mahasiswa / Pelajar', ocrStatus: 'Manual', relawan: 'Taufik Hidayat' },
  { id: 'v8', nama: 'Lestari Putri', nikMasked: '317204****0853', kecamatan: 'Cilincing', kelurahan: 'Semper Barat', gender: 'Perempuan', pekerjaan: 'Ibu Rumah Tangga', ocrStatus: 'Terverifikasi OCR', relawan: 'Maya Safitri' },
  { id: 'v9', nama: 'Yusuf Rahman', nikMasked: '317201****0915', kecamatan: 'Penjaringan', kelurahan: 'Kapuk Muara', gender: 'Laki-Laki', pekerjaan: 'Wiraswasta', ocrStatus: 'Terverifikasi OCR', relawan: 'Raka Pratama' },
  { id: 'v10', nama: 'Fitri Handayani', nikMasked: '317203****0347', kecamatan: 'Koja', kelurahan: 'Tugu Utara', gender: 'Perempuan', pekerjaan: 'Karyawan Swasta', ocrStatus: 'Terverifikasi OCR', relawan: 'Bagus Saputra' },
];

const DUMMY_RELAWAN = [
  { id: 'r1', nama: 'Raka Pratama', role: 'Relawan', kecamatan: 'Penjaringan', kelurahan: 'Pluit', inputCount: 148, ocrPct: 96 },
  { id: 'r2', nama: 'Fajar Nugroho', role: 'Korcam', kecamatan: 'Tanjung Priok', kelurahan: 'Sunter Agung', inputCount: 132, ocrPct: 94 },
  { id: 'r3', nama: 'Dina Larasati', role: 'Relawan', kecamatan: 'Penjaringan', kelurahan: 'Pejagalan', inputCount: 118, ocrPct: 92 },
  { id: 'r4', nama: 'Bagus Saputra', role: 'Korcam', kecamatan: 'Koja', kelurahan: 'Rawa Badak Utara', inputCount: 109, ocrPct: 89 },
  { id: 'r5', nama: 'Rani Puspita', role: 'Relawan', kecamatan: 'Kelapa Gading', kelurahan: 'Klp. Gading Timur', inputCount: 94, ocrPct: 88 },
  { id: 'r6', nama: 'Maya Safitri', role: 'Relawan', kecamatan: 'Cilincing', kelurahan: 'Semper Barat', inputCount: 87, ocrPct: 91 },
];

const DUMMY_KELURAHAN_REKAP = [
  { kelurahan: 'Pluit', kecamatan: 'Penjaringan', voter: 168, target: 180, status: 'Zona Hijau' },
  { kelurahan: 'Sunter Agung', kecamatan: 'Tanjung Priok', voter: 152, target: 170, status: 'Zona Hijau' },
  { kelurahan: 'Pejagalan', kecamatan: 'Penjaringan', voter: 134, target: 155, status: 'Zona Hijau' },
  { kelurahan: 'Klp. Gading Timur', kecamatan: 'Kelapa Gading', voter: 96, target: 140, status: 'Zona Kuning' },
  { kelurahan: 'Rawa Badak Utara', kecamatan: 'Koja', voter: 88, target: 135, status: 'Zona Kuning' },
  { kelurahan: 'Semper Barat', kecamatan: 'Cilincing', voter: 54, target: 130, status: 'Zona Merah' },
];

const DUMMY_QUICK_COUNT = [
  { kecamatan: 'Penjaringan', tpsMasuk: 142, tpsTotal: 150, p1: 18420, p2: 8910, p3: 5120 },
  { kecamatan: 'Tanjung Priok', tpsMasuk: 138, tpsTotal: 148, p1: 16940, p2: 9120, p3: 4680 },
  { kecamatan: 'Kelapa Gading', tpsMasuk: 94, tpsTotal: 102, p1: 12350, p2: 6430, p3: 3920 },
  { kecamatan: 'Koja', tpsMasuk: 112, tpsTotal: 128, p1: 14180, p2: 7590, p3: 4140 },
  { kecamatan: 'Pademangan', tpsMasuk: 84, tpsTotal: 96, p1: 11610, p2: 5870, p3: 3410 },
  { kecamatan: 'Cilincing', tpsMasuk: 98, tpsTotal: 118, p1: 11020, p2: 6910, p3: 4230 },
];

/* Animated visibility trigger hook for syncing bars, gauge, and donuts */
function useChartRevealProgress(replayKey: string | number) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setActive(true);
      return;
    }

    setActive(false);
    const rafId = window.requestAnimationFrame(() => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        setActive(true);
      }
    });

    const node = ref.current;
    if (!node) return () => window.cancelAnimationFrame(rafId);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(true);
          } else if (entry.intersectionRatio === 0) {
            setActive(false);
          }
        }
      },
      { threshold: [0, 0.12] }
    );
    observer.observe(node);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [replayKey]);

  return { ref, active };
}

/* Semi-Circle Gauge (0 -> 0,54 / 54,2%) */
const SemiCircleGauge: React.FC<{ percent: number; active: boolean; replayKey: string | number }> = ({
  percent,
  active,
  replayKey,
}) => {
  const radius = 58;
  const circumference = Math.PI * radius;
  const targetOffset = circumference * (1 - Math.min(1, Math.max(0, percent / 100)));

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-40 h-22 overflow-hidden flex items-end justify-center">
        <svg viewBox="0 0 140 80" className="w-full h-full">
          <path
            d="M 12 70 A 58 58 0 0 1 128 70"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 12 70 A 58 58 0 0 1 128 70"
            fill="none"
            stroke="url(#swarakuGaugeGrad)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={active ? targetOffset : circumference}
            style={{
              transition: 'stroke-dashoffset 1250ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
          <defs>
            <linearGradient id="swarakuGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0F766E" />
              <stop offset="55%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#D4AF37" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute bottom-0 text-center">
          <div className="text-2xl font-extrabold text-[#0B1E4A] tabular-nums leading-none">
            <AnimatedNumberCounter value={percent / 100} decimals={2} replayKey={replayKey} />
          </div>
          <div className="text-[11px] font-bold text-emerald-700 mt-0.5 tabular-nums">
            <AnimatedNumberCounter value={percent} decimals={1} suffix="%" replayKey={replayKey} />
          </div>
        </div>
      </div>
    </div>
  );
};

/* Donut Chart Ring SVG */
const MiniDonutChart: React.FC<{
  title: string;
  slices: DonutSlice[];
  active: boolean;
}> = ({ title, slices, active }) => {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/70 flex flex-col items-center gap-2.5">
      <p className="text-xs font-bold text-slate-800 text-center leading-tight">{title}</p>
      <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="11" />
        {slices.map((slice) => {
          const frac = total > 0 ? slice.value / total : 0;
          const dashLen = frac * circumference;
          const offset = -accumulated;
          accumulated += dashLen;
          return (
            <circle
              key={slice.label}
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="11"
              strokeDasharray={`${active ? dashLen : 0} ${circumference}`}
              strokeDashoffset={offset}
              style={{
                transition: 'stroke-dasharray 1150ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          );
        })}
      </svg>
      <div className="w-full space-y-1">
        {slices.map((slice) => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <div key={slice.label} className="flex items-center justify-between text-[11px] gap-1">
              <span className="flex items-center gap-1.5 text-slate-600 truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="truncate">{slice.label}</span>
              </span>
              <span className="font-bold text-slate-800 tabular-nums shrink-0">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DashboardShowcasePageProps {
  onBackHome: () => void;
  onViewPackages: () => void;
  onOpenLogin: () => void;
  onSelectProductPage?: (page: ProductPageKey) => void;
}

export const DashboardShowcasePage: React.FC<DashboardShowcasePageProps> = ({
  onBackHome,
  onViewPackages,
  onOpenLogin,
  onSelectProductPage,
}) => {
  const [activeTab, setActiveTab] = useState<'center' | 'database'>('center');
  const [dbSubTab, setDbSubTab] = useState<'voter' | 'relawan' | 'kelurahan' | 'quickcount'>(
    'voter'
  );

  // Client-side filter states for Database tab (100% dummy)
  const [filterKec, setFilterKec] = useState('Semua');
  const [filterGender, setFilterGender] = useState('Semua');
  const [filterJob, setFilterJob] = useState('Semua');
  const [filterOcr, setFilterOcr] = useState('Semua');
  const [searchText, setSearchText] = useState('');

  const { ref: centerChartsRef, active: centerChartsActive } = useChartRevealProgress(
    `center-${activeTab}`
  );
  const { ref: heroPanelRef, active: heroPanelActive } = useChartRevealProgress(
    `hero-${activeTab}`
  );

  const kecamatanOptions = useMemo(
    () => ['Semua', ...Array.from(new Set(DUMMY_VOTERS.map((v) => v.kecamatan)))],
    []
  );
  const jobOptions = useMemo(
    () => ['Semua', ...Array.from(new Set(DUMMY_VOTERS.map((v) => v.pekerjaan)))],
    []
  );

  const filteredVoters = useMemo(() => {
    const q = searchText.toLowerCase().trim();
    return DUMMY_VOTERS.filter((v) => {
      if (filterKec !== 'Semua' && v.kecamatan !== filterKec) return false;
      if (filterGender !== 'Semua' && v.gender !== filterGender) return false;
      if (filterJob !== 'Semua' && v.pekerjaan !== filterJob) return false;
      if (filterOcr !== 'Semua' && v.ocrStatus !== filterOcr) return false;
      if (q) {
        const hay = `${v.nama} ${v.kecamatan} ${v.kelurahan} ${v.pekerjaan} ${v.relawan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filterKec, filterGender, filterJob, filterOcr, searchText]);

  const maxWilayahVal = useMemo(
    () => Math.max(...DUMMY_WILAYAH_BARS.map((b) => b.target)),
    []
  );

  return (
    <motion.div
      key="dashboard-showcase-page"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/90"
    >
      {/* Top Quick Navigation Bar */}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#071B2C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
            {onSelectProductPage && (
              <>
                <div className="hidden md:block h-5 w-px bg-slate-200" />
                <ProductPillSwitcher active="dashboard" onSelect={onSelectProductPage} />
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Simulasi Interaktif &bull; 100% Data Dummy
            </span>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#071B2C] hover:bg-[#0F4C5C] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login Sistem</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hero Banner Dark Teal-Navy & Cyan Analytics */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#071B2C] via-[#0B3547] to-[#0F4C5C] text-white border-b-4 border-cyan-400/70">
        <div
          className="absolute inset-0 opacity-12"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34,211,238,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.4) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-8 relative z-10 space-y-6">
          <div className="max-w-3xl space-y-3.5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-widest uppercase bg-cyan-400/15 text-cyan-200 border border-cyan-300/35">
              <BarChart3 className="w-3.5 h-3.5" />
              PRATINJAU ANTARMUKA PLATFORM SWARAKU
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
              Dashboard Center &amp; Database Terpadu
            </h1>
            <p className="text-sm sm:text-base text-cyan-50/85 leading-relaxed max-w-2xl">
              Eksplorasi simulasi Pusat Komando Real Count, grafik demografi pemilih, serta sistem
              filter Database Voter &amp; Rekap Kelurahan secara interaktif.
            </p>
          </div>

          {/* 2 Large Tab Switchers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('center')}
              className={`px-5 py-3.5 rounded-2xl text-left transition-all cursor-pointer border flex items-center gap-3 ${
                activeTab === 'center'
                  ? 'bg-white text-[#071B2C] border-white shadow-lg'
                  : 'bg-white/10 text-cyan-50 border-white/20 hover:bg-white/15'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  activeTab === 'center'
                    ? 'bg-[#0F4C5C] text-cyan-200'
                    : 'bg-white/10 text-cyan-200'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold leading-tight">
                  Dashboard Center (Hasil Utama)
                </span>
                <span
                  className={`block text-[11px] mt-0.5 ${
                    activeTab === 'center' ? 'text-slate-500' : 'text-cyan-100/75'
                  }`}
                >
                  Real Count, Gauge &amp; Grafik Demografi
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('database')}
              className={`px-5 py-3.5 rounded-2xl text-left transition-all cursor-pointer border flex items-center gap-3 ${
                activeTab === 'database'
                  ? 'bg-white text-[#071B2C] border-white shadow-lg'
                  : 'bg-white/10 text-cyan-50 border-white/20 hover:bg-white/15'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  activeTab === 'database'
                    ? 'bg-[#0F4C5C] text-cyan-200'
                    : 'bg-white/10 text-cyan-200'
                }`}
              >
                <Database className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-extrabold leading-tight">
                  Database Voter, Relawan &amp; Rekap Kelurahan
                </span>
                <span
                  className={`block text-[11px] mt-0.5 ${
                    activeTab === 'database' ? 'text-slate-500' : 'text-cyan-100/75'
                  }`}
                >
                  Filter Multivariabel &amp; Quick Count
                </span>
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Tab Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        <AnimatePresence mode="wait">
          {activeTab === 'center' ? (
            <motion.div
              key="tab-center"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: PAGE_EASE }}
              className="space-y-6"
            >
              {/* Panel Hasil Utama (Krem #FFFDF7 + Border Emas Halus) */}
              <div
                ref={heroPanelRef}
                className="rounded-3xl border border-[#E5C97B]/80 bg-[#FFFDF7] p-5 sm:p-7 shadow-sm space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5C97B]/40">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0B1E4A]">
                      HASIL UTAMA (REAL COUNT &amp; ESTIMASI PEMENANGAN)
                    </h2>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 border border-amber-200 px-3 py-1 rounded-full">
                    Data Ilustrasi Real-Time
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* KPI 1 */}
                  <div className="bg-white rounded-2xl border border-amber-200/70 p-4 sm:p-5 space-y-1.5 shadow-2xs">
                    <p className="text-xs font-semibold text-slate-500">Perolehan Suara Utama</p>
                    <div className="text-3xl font-extrabold text-emerald-700 tabular-nums">
                      <AnimatedNumberCounter
                        value={54.2}
                        decimals={1}
                        suffix="%"
                        replayKey={activeTab}
                      />
                    </div>
                    <p className="text-xs font-semibold text-slate-600 tabular-nums">
                      <AnimatedNumberCounter value={1541238} replayKey={activeTab} /> Suara
                    </p>
                  </div>

                  {/* KPI 2 */}
                  <div className="bg-white rounded-2xl border border-amber-200/70 p-4 sm:p-5 space-y-1.5 shadow-2xs">
                    <p className="text-xs font-semibold text-slate-500">TPS Masuk (C1 Plano)</p>
                    <div className="text-3xl font-extrabold text-[#0B1E4A] tabular-nums">
                      <AnimatedNumberCounter
                        value={91.4}
                        decimals={1}
                        suffix="%"
                        replayKey={activeTab}
                      />
                    </div>
                    <p className="text-xs font-semibold text-slate-600 tabular-nums">
                      <AnimatedNumberCounter value={10457} replayKey={activeTab} /> /{' '}
                      <AnimatedNumberCounter value={11441} replayKey={activeTab} /> TPS
                    </p>
                  </div>

                  {/* KPI 3 */}
                  <div className="bg-white rounded-2xl border border-amber-200/70 p-4 sm:p-5 space-y-1.5 shadow-2xs">
                    <p className="text-xs font-semibold text-slate-500">Capaian Target Aman</p>
                    <div className="text-3xl font-extrabold text-teal-700 tabular-nums">
                      <AnimatedNumberCounter
                        value={118.4}
                        decimals={1}
                        suffix="%"
                        replayKey={activeTab}
                      />
                    </div>
                    <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      Di atas ambang kemenangan
                    </p>
                  </div>

                  {/* KPI 4: Perbandingan Suara Paslon */}
                  <div className="bg-white rounded-2xl border border-amber-200/70 p-4 sm:p-5 space-y-2.5 shadow-2xs">
                    <p className="text-xs font-semibold text-slate-500">Perbandingan Suara Paslon</p>
                    <div className="space-y-2">
                      {DUMMY_PASLON.map((p) => (
                        <div key={p.name} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-slate-700 truncate pr-2">{p.name}</span>
                            <span className={`tabular-nums shrink-0 ${p.text}`}>
                              <AnimatedNumberCounter
                                value={p.pct}
                                decimals={1}
                                suffix="%"
                                replayKey={activeTab}
                              />
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${p.color}`}
                              style={{
                                width: heroPanelActive ? `${p.pct}%` : '0%',
                                transition: 'width 1250ms cubic-bezier(0.22, 1, 0.36, 1)',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Row of 4 Executive Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* 1. Semi-Circle Gauge */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 self-start">
                    Progress Pemenangan
                  </p>
                  <SemiCircleGauge
                    percent={54.2}
                    active={heroPanelActive}
                    replayKey={activeTab}
                  />
                  <p className="text-xs text-slate-500 text-center">
                    Proyeksi keunggulan stabil berbasis C1
                  </p>
                </div>

                {/* 2. Ringkasan Wilayah & DPT */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Wilayah &amp; DPT
                    </p>
                    <MapPin className="w-4 h-4 text-cyan-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#0B1E4A] tabular-nums">
                    <AnimatedNumberCounter value={2843626} replayKey={activeTab} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div>
                      <div className="text-sm font-extrabold text-slate-800 tabular-nums">
                        <AnimatedNumberCounter value={105} replayKey={activeTab} />
                      </div>
                      <div className="text-[10px] text-slate-500">Kecamatan</div>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-800 tabular-nums">
                        <AnimatedNumberCounter value={11441} replayKey={activeTab} />
                      </div>
                      <div className="text-[10px] text-slate-500">TPS</div>
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-slate-800 tabular-nums">
                        <AnimatedNumberCounter value={1038} replayKey={activeTab} />
                      </div>
                      <div className="text-[10px] text-slate-500">Kelurahan</div>
                    </div>
                  </div>
                </div>

                {/* 3. Jumlah Pendukung */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Jumlah Pendukung
                    </p>
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tabular-nums">
                    <AnimatedNumberCounter value={13539} replayKey={activeTab} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <div className="bg-sky-50/80 rounded-xl px-2.5 py-2">
                      <div className="text-[10px] font-semibold text-sky-800">Laki-Laki</div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        <AnimatedNumberCounter value={7161} replayKey={activeTab} />
                      </div>
                    </div>
                    <div className="bg-emerald-50/80 rounded-xl px-2.5 py-2">
                      <div className="text-[10px] font-semibold text-emerald-800">Perempuan</div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        <AnimatedNumberCounter value={6378} replayKey={activeTab} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Jumlah Relawan */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Jumlah Relawan
                    </p>
                    <Users className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-amber-700 tabular-nums">
                    <AnimatedNumberCounter value={610} replayKey={activeTab} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <div className="bg-sky-50/80 rounded-xl px-2.5 py-2">
                      <div className="text-[10px] font-semibold text-sky-800">Laki-Laki</div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        <AnimatedNumberCounter value={419} replayKey={activeTab} />
                      </div>
                    </div>
                    <div className="bg-emerald-50/80 rounded-xl px-2.5 py-2">
                      <div className="text-[10px] font-semibold text-emerald-800">Perempuan</div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        <AnimatedNumberCounter value={191} replayKey={activeTab} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom 2 Columns: Bar Chart (58%) + 4 Donut Charts (42%) */}
              <div ref={centerChartsRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Bar Chart Data Wilayah */}
                <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0B1E4A]">
                        Data Wilayah
                      </h3>
                      <p className="text-xs text-slate-500">
                        Perbandingan capaian pendataan konstituen per kecamatan (dummy)
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 bg-cyan-50 border border-cyan-200 px-3 py-1 rounded-full">
                      <BarChart3 className="w-3.5 h-3.5" />6 Kecamatan Prioritas
                    </span>
                  </div>

                  <div className="h-64 flex items-end justify-between gap-3 sm:gap-5 px-1 sm:px-3 pt-4 border-b border-slate-200">
                    {DUMMY_WILAYAH_BARS.map((bar, idx) => {
                      const heightPct = Math.round((bar.value / maxWilayahVal) * 100);
                      return (
                        <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-[11px] font-bold text-slate-700 tabular-nums">
                            <AnimatedNumberCounter
                              value={bar.value}
                              durationMs={1150 + idx * 45}
                              replayKey={activeTab}
                            />
                          </span>
                          <div className="w-full max-w-[54px] h-[82%] bg-slate-100 rounded-t-xl flex items-end overflow-hidden border border-slate-200/70">
                            <div
                              className={`w-full rounded-t-xl bg-gradient-to-t ${bar.color}`}
                              style={{
                                height: centerChartsActive ? `${heightPct}%` : '0%',
                                transition: `height 1200ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 65}ms`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-6 gap-2 text-center">
                    {DUMMY_WILAYAH_BARS.map((bar) => (
                      <span
                        key={bar.label}
                        className="text-[10px] sm:text-xs font-semibold text-slate-600 truncate"
                      >
                        {bar.label}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 4 Grafik Donat Bahasa Indonesia */}
                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0B1E4A]">
                        Demografi Pemilih
                      </h3>
                      <p className="text-xs text-slate-500">4 komposisi real-time (dummy)</p>
                    </div>
                    <PieChart className="w-5 h-5 text-teal-600" />
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <MiniDonutChart
                      title="Pendukung vs Relawan"
                      slices={DONUT_PENDUKUNG_RELAWAN}
                      active={centerChartsActive}
                    />
                    <MiniDonutChart
                      title="Jenis Kelamin"
                      slices={DONUT_GENDER}
                      active={centerChartsActive}
                    />
                    <MiniDonutChart
                      title="Kelompok Usia"
                      slices={DONUT_USIA}
                      active={centerChartsActive}
                    />
                    <MiniDonutChart
                      title="Sebaran Pekerjaan"
                      slices={DONUT_PEKERJAAN}
                      active={centerChartsActive}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            /* TAB 2 — DATABASE VOTER, RELAWAN & REKAP KELURAHAN */
            <motion.div
              key="tab-database"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: PAGE_EASE }}
              className="space-y-6"
            >
              {/* Dark Header Banner + 4 Stat Boxes */}
              <div className="rounded-3xl bg-gradient-to-br from-[#071B2C] via-[#0E2F44] to-[#0F4C5C] text-white p-6 sm:p-7 shadow-md space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-2xl font-extrabold">
                      Database Voter, Relawan &amp; Rekap Kelurahan
                    </h2>
                    <p className="text-xs sm:text-sm text-cyan-100/80 mt-0.5">
                      Seluruh NIK disensor otomatis (`****`) dan 100% menggunakan data simulasi
                      statis.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-cyan-100">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                    Aman &amp; Terisolasi RBAC
                  </span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {[
                    { label: 'Total Voter Dummy', value: 1250, accent: 'text-cyan-300' },
                    { label: 'Relawan Aktif', value: 68, accent: 'text-emerald-300' },
                    { label: 'Kelurahan Terjangkau', value: 14, accent: 'text-amber-300' },
                    { label: 'Suara Quick Count', value: 84520, accent: 'text-sky-300' },
                  ].map((box) => (
                    <div
                      key={box.label}
                      className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3.5"
                    >
                      <div className={`text-2xl sm:text-3xl font-extrabold tabular-nums ${box.accent}`}>
                        <AnimatedNumberCounter value={box.value} replayKey={`db-${activeTab}`} />
                      </div>
                      <div className="text-xs font-medium text-cyan-50/85 mt-0.5">{box.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Sub-Tab Switcher */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'voter', label: 'Daftar Voter' },
                    { key: 'relawan', label: 'Daftar Relawan' },
                    { key: 'kelurahan', label: 'Laporan Voter per Kelurahan' },
                    { key: 'quickcount', label: 'Hasil Quick Count Paslon' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => setDbSubTab(sub.key)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                      dbSubTab === sub.key
                        ? 'bg-[#071B2C] text-white border-[#071B2C] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {/* Sub-Tab Views */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                {dbSubTab === 'voter' && (
                  <div className="space-y-4 p-5 sm:p-6">
                    {/* Interactive Client-Side Filters */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      <div className="relative lg:col-span-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchText}
                          onChange={(e) => setSearchText(e.target.value)}
                          placeholder="Cari nama/kelurahan..."
                          className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                      </div>

                      <select
                        value={filterKec}
                        onChange={(e) => setFilterKec(e.target.value)}
                        className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        {kecamatanOptions.map((k) => (
                          <option key={k} value={k}>
                            {k === 'Semua' ? 'Semua Kecamatan' : k}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterGender}
                        onChange={(e) => setFilterGender(e.target.value)}
                        className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="Semua">Semua Gender</option>
                        <option value="Laki-Laki">Laki-Laki</option>
                        <option value="Perempuan">Perempuan</option>
                      </select>

                      <select
                        value={filterJob}
                        onChange={(e) => setFilterJob(e.target.value)}
                        className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        {jobOptions.map((j) => (
                          <option key={j} value={j}>
                            {j === 'Semua' ? 'Semua Pekerjaan' : j}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterOcr}
                        onChange={(e) => setFilterOcr(e.target.value)}
                        className="px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="Semua">Semua Status OCR</option>
                        <option value="Terverifikasi OCR">Terverifikasi OCR</option>
                        <option value="Manual">Manual</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Filter className="w-3.5 h-3.5 text-cyan-600" />
                        Menampilkan <strong className="text-slate-900">{filteredVoters.length}</strong>{' '}
                        dari {DUMMY_VOTERS.length} sampel dummy
                      </span>
                      {(filterKec !== 'Semua' ||
                        filterGender !== 'Semua' ||
                        filterJob !== 'Semua' ||
                        filterOcr !== 'Semua' ||
                        searchText) && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterKec('Semua');
                            setFilterGender('Semua');
                            setFilterJob('Semua');
                            setFilterOcr('Semua');
                            setSearchText('');
                          }}
                          className="font-semibold text-cyan-700 hover:underline cursor-pointer"
                        >
                          Reset Filter
                        </button>
                      )}
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <th className="py-3 px-4 font-bold">Nama Pemilih</th>
                            <th className="py-3 px-4 font-bold">NIK (Tersensor)</th>
                            <th className="py-3 px-4 font-bold">Wilayah</th>
                            <th className="py-3 px-4 font-bold">Gender</th>
                            <th className="py-3 px-4 font-bold">Pekerjaan</th>
                            <th className="py-3 px-4 font-bold">Status OCR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredVoters.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-500">
                                Tidak ada data dummy yang cocok dengan kombinasi filter Anda.
                              </td>
                            </tr>
                          ) : (
                            filteredVoters.map((v) => (
                              <tr key={v.id} className="hover:bg-slate-50/70">
                                <td className="py-3 px-4 font-semibold text-slate-900">
                                  <div>{v.nama}</div>
                                  <div className="text-[11px] font-normal text-slate-400">
                                    Relawan: {v.relawan}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                                  {v.nikMasked}
                                </td>
                                <td className="py-3 px-4 text-slate-700">
                                  <div className="font-medium">{v.kelurahan}</div>
                                  <div className="text-[11px] text-slate-400">{v.kecamatan}</div>
                                </td>
                                <td className="py-3 px-4 text-slate-700">{v.gender}</td>
                                <td className="py-3 px-4 text-slate-700">{v.pekerjaan}</td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                      v.ocrStatus === 'Terverifikasi OCR'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {v.ocrStatus === 'Terverifikasi OCR' && (
                                      <CheckCircle2 className="w-3 h-3" />
                                    )}
                                    {v.ocrStatus}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {dbSubTab === 'relawan' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <th className="py-3.5 px-5 font-bold">Nama Petugas</th>
                          <th className="py-3.5 px-5 font-bold">Peran</th>
                          <th className="py-3.5 px-5 font-bold">Wilayah Penugasan</th>
                          <th className="py-3.5 px-5 font-bold text-right">Total Input</th>
                          <th className="py-3.5 px-5 font-bold text-right">Validasi OCR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {DUMMY_RELAWAN.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-5 font-semibold text-slate-900">{r.nama}</td>
                            <td className="py-3.5 px-5">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                                {r.role}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-slate-600">
                              {r.kelurahan}, {r.kecamatan}
                            </td>
                            <td className="py-3.5 px-5 text-right font-bold text-slate-900 tabular-nums">
                              {r.inputCount.toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-5 text-right font-bold text-emerald-700 tabular-nums">
                              {r.ocrPct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {dbSubTab === 'kelurahan' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <th className="py-3.5 px-5 font-bold">Kelurahan</th>
                          <th className="py-3.5 px-5 font-bold">Kecamatan</th>
                          <th className="py-3.5 px-5 font-bold text-right">Voter Masuk</th>
                          <th className="py-3.5 px-5 font-bold text-right">Target</th>
                          <th className="py-3.5 px-5 font-bold">Status Zona</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {DUMMY_KELURAHAN_REKAP.map((row) => (
                          <tr key={row.kelurahan} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-5 font-semibold text-slate-900">
                              {row.kelurahan}
                            </td>
                            <td className="py-3.5 px-5 text-slate-600">{row.kecamatan}</td>
                            <td className="py-3.5 px-5 text-right font-bold text-slate-900 tabular-nums">
                              {row.voter.toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-5 text-right text-slate-600 tabular-nums">
                              {row.target.toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-5">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  row.status === 'Zona Hijau'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : row.status === 'Zona Kuning'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {dbSubTab === 'quickcount' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <th className="py-3.5 px-5 font-bold">Kecamatan</th>
                          <th className="py-3.5 px-5 font-bold text-right">TPS Masuk</th>
                          <th className="py-3.5 px-5 font-bold text-right text-emerald-700">
                            Paslon 01
                          </th>
                          <th className="py-3.5 px-5 font-bold text-right text-amber-700">
                            Paslon 02
                          </th>
                          <th className="py-3.5 px-5 font-bold text-right text-slate-600">
                            Paslon 03
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {DUMMY_QUICK_COUNT.map((qc) => (
                          <tr key={qc.kecamatan} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-5 font-semibold text-slate-900">
                              {qc.kecamatan}
                            </td>
                            <td className="py-3.5 px-5 text-right text-slate-600 tabular-nums">
                              {qc.tpsMasuk} / {qc.tpsTotal}
                            </td>
                            <td className="py-3.5 px-5 text-right font-bold text-emerald-700 tabular-nums">
                              {qc.p1.toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-5 text-right font-semibold text-amber-700 tabular-nums">
                              {qc.p2.toLocaleString('id-ID')}
                            </td>
                            <td className="py-3.5 px-5 text-right text-slate-600 tabular-nums">
                              {qc.p3.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Clean CTA Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
              Siap Menggunakan Platform Asli?
            </p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#071B2C]">
              Aktifkan Pusat Komando untuk Tim Pemenangan Anda
            </h3>
            <p className="text-sm text-slate-600">
              Lihat cakupan layanan sesuai skala Dapil atau langsung masuk ke akun Anda.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onViewPackages}
              className="px-5 py-3 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-50 font-bold text-sm transition-colors cursor-pointer"
            >
              Lihat Paket Layanan
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#071B2C] to-[#0F4C5C] text-white font-bold text-sm shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Login Sistem</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

/* COMPACT BERANDA BANNER AJAKAN KE HALAMAN DASHBOARD TERPISAH */
interface DashboardPreviewBannerProps {
  onOpenDashboard: () => void;
}

export const DashboardPreviewBanner: React.FC<DashboardPreviewBannerProps> = ({
  onOpenDashboard,
}) => {
  return (
    <div className="mt-14 rounded-3xl overflow-hidden border border-cyan-900/20 bg-gradient-to-r from-[#071B2C] via-[#0B3547] to-[#0F4C5C] text-white shadow-lg">
      <div className="p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-cyan-400/15 text-cyan-200 border border-cyan-300/30">
            <BarChart3 className="w-3.5 h-3.5" />
            Simulasi Interaktif &bull; 100% Data Dummy
          </span>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Ingin Melihat Cara Kerja Dashboard Center &amp; Database Voter?
          </h3>
          <p className="text-sm sm:text-base text-cyan-50/85 leading-relaxed">
            Coba langsung pratinjau penuh Pusat Komando Real Count, grafik demografi, serta filter
            Database Voter &amp; Rekap Kelurahan pada halaman simulasi khusus tanpa meninggalkan
            tab Anda.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDashboard}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#071B2C] font-extrabold text-sm sm:text-base hover:bg-cyan-50 transition-colors cursor-pointer shrink-0 shadow-md group"
        >
          <span>Buka Pratinjau Dashboard Penuh</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
};

export default DashboardShowcasePage;
