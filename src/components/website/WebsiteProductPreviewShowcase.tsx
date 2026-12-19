import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  Filter,
  Lock,
  Plus,
  RefreshCw,
  Search,
  User,
  Users,
  BarChart3,
  ShieldCheck,
  MapPin,
  Vote,
} from 'lucide-react';

type MainPreviewTab = 'dashboard' | 'database';
type DatabaseSubTab = 'voter' | 'relawan' | 'kelurahan' | 'quick_count';

interface DummyVoterRow {
  id: string;
  nama: string;
  nikMasked: string;
  gender: 'Laki-Laki' | 'Perempuan';
  pekerjaan: 'Wiraswasta' | 'Karyawan Swasta' | 'Ibu Rumah Tangga' | 'Pedagang' | 'Mahasiswa';
  kota: string;
  kecamatan: string;
  kelurahan: string;
  ocrVerified: boolean;
  penginput: string;
  rolePenginput: string;
}

interface DummyRelawanRow {
  id: string;
  nama: string;
  role: 'Korwil' | 'Korcam' | 'Relawan';
  wilayah: string;
  kota: string;
  kecamatan: string;
  status: 'Aktif' | 'Standby';
  totalInput: number;
  poin: number;
}

interface DummyKelurahanRow {
  id: string;
  kota: string;
  kecamatan: string;
  kelurahan: string;
  target: number;
  terdata: number;
  tps: number;
  relawan: number;
}

interface DummyQuickCountRow {
  id: string;
  tps: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  swaraku: number;
  paslon2: number;
  paslon3: number;
  status: 'Terverifikasi C1' | 'Sinkronisasi';
}

const DUMMY_WILAYAH_BAR = [
  { name: 'Jakarta Utara', count: 2480 },
  { name: 'Jakarta Pusat', count: 2140 },
  { name: 'Kota Bandung', count: 1985 },
  { name: 'Kota Surabaya', count: 1740 },
  { name: 'Kota Semarang', count: 1460 },
  { name: 'Kab. Sidoarjo', count: 1310 },
  { name: 'Kota Bekasi', count: 1264 },
  { name: 'Kota Depok', count: 1160 },
];

const DUMMY_VOTERS: DummyVoterRow[] = [
  {
    id: 'dv-1',
    nama: 'Andi Prasetyo',
    nikMasked: '317201150888****',
    gender: 'Laki-Laki',
    pekerjaan: 'Wiraswasta',
    kota: 'Jakarta Utara',
    kecamatan: 'Kelapa Gading',
    kelurahan: 'Kelapa Gading Timur',
    ocrVerified: true,
    penginput: 'Budi Santoso',
    rolePenginput: 'Relawan',
  },
  {
    id: 'dv-2',
    nama: 'Rina Kusuma',
    nikMasked: '317104520492****',
    gender: 'Perempuan',
    pekerjaan: 'Karyawan Swasta',
    kota: 'Jakarta Pusat',
    kecamatan: 'Menteng',
    kelurahan: 'Cikini',
    ocrVerified: true,
    penginput: 'Siti Aminah',
    rolePenginput: 'Korcam',
  },
  {
    id: 'dv-3',
    nama: 'Dewi Anggraini',
    nikMasked: '327302610984****',
    gender: 'Perempuan',
    pekerjaan: 'Ibu Rumah Tangga',
    kota: 'Kota Bandung',
    kecamatan: 'Coblong',
    kelurahan: 'Dago',
    ocrVerified: true,
    penginput: 'Hendra Wijaya',
    rolePenginput: 'Relawan',
  },
  {
    id: 'dv-4',
    nama: 'Agus Salim',
    nikMasked: '357805120379****',
    gender: 'Laki-Laki',
    pekerjaan: 'Pedagang',
    kota: 'Kota Surabaya',
    kecamatan: 'Gubeng',
    kelurahan: 'Airlangga',
    ocrVerified: true,
    penginput: 'Fajar Ramadhan',
    rolePenginput: 'Korcam',
  },
  {
    id: 'dv-5',
    nama: 'Nadia Putri',
    nikMasked: '317204680203****',
    gender: 'Perempuan',
    pekerjaan: 'Mahasiswa',
    kota: 'Jakarta Utara',
    kecamatan: 'Tanjung Priok',
    kelurahan: 'Sunter Agung',
    ocrVerified: false,
    penginput: 'Budi Santoso',
    rolePenginput: 'Relawan',
  },
  {
    id: 'dv-6',
    nama: 'Darmawan Putra',
    nikMasked: '327308040681****',
    gender: 'Laki-Laki',
    pekerjaan: 'Karyawan Swasta',
    kota: 'Kota Bandung',
    kecamatan: 'Buahbatu',
    kelurahan: 'Cijawura',
    ocrVerified: true,
    penginput: 'Lestari Handayani',
    rolePenginput: 'Relawan',
  },
  {
    id: 'dv-7',
    nama: 'Sri Wahyuni',
    nikMasked: '317107491175****',
    gender: 'Perempuan',
    pekerjaan: 'Ibu Rumah Tangga',
    kota: 'Jakarta Pusat',
    kecamatan: 'Tanah Abang',
    kelurahan: 'Bendungan Hilir',
    ocrVerified: true,
    penginput: 'Siti Aminah',
    rolePenginput: 'Korcam',
  },
  {
    id: 'dv-8',
    nama: 'Reza Mahendra',
    nikMasked: '357809230795****',
    gender: 'Laki-Laki',
    pekerjaan: 'Wiraswasta',
    kota: 'Kota Surabaya',
    kecamatan: 'Wonokromo',
    kelurahan: 'Darmo',
    ocrVerified: false,
    penginput: 'Riko Saputra',
    rolePenginput: 'Relawan',
  },
];

const DUMMY_RELAWAN: DummyRelawanRow[] = [
  {
    id: 'dr-1',
    nama: 'Budi Santoso',
    role: 'Relawan',
    wilayah: 'Kel. Kelapa Gading Timur',
    kota: 'Jakarta Utara',
    kecamatan: 'Kelapa Gading',
    status: 'Aktif',
    totalInput: 142,
    poin: 1420,
  },
  {
    id: 'dr-2',
    nama: 'Siti Aminah',
    role: 'Korcam',
    wilayah: 'Kec. Menteng',
    kota: 'Jakarta Pusat',
    kecamatan: 'Menteng',
    status: 'Aktif',
    totalInput: 218,
    poin: 2180,
  },
  {
    id: 'dr-3',
    nama: 'Hendra Wijaya',
    role: 'Relawan',
    wilayah: 'Kel. Dago',
    kota: 'Kota Bandung',
    kecamatan: 'Coblong',
    status: 'Aktif',
    totalInput: 96,
    poin: 960,
  },
  {
    id: 'dr-4',
    nama: 'Fajar Ramadhan',
    role: 'Korwil',
    wilayah: 'Kota Surabaya',
    kota: 'Kota Surabaya',
    kecamatan: 'Gubeng',
    status: 'Aktif',
    totalInput: 315,
    poin: 3150,
  },
  {
    id: 'dr-5',
    nama: 'Lestari Handayani',
    role: 'Relawan',
    wilayah: 'Kel. Cijawura',
    kota: 'Kota Bandung',
    kecamatan: 'Buahbatu',
    status: 'Standby',
    totalInput: 64,
    poin: 640,
  },
];

const DUMMY_KELURAHAN: DummyKelurahanRow[] = [
  {
    id: 'dk-1',
    kota: 'Jakarta Utara',
    kecamatan: 'Kelapa Gading',
    kelurahan: 'Kelapa Gading Timur',
    target: 200,
    terdata: 174,
    tps: 32,
    relawan: 9,
  },
  {
    id: 'dk-2',
    kota: 'Jakarta Pusat',
    kecamatan: 'Menteng',
    kelurahan: 'Cikini',
    target: 180,
    terdata: 152,
    tps: 26,
    relawan: 7,
  },
  {
    id: 'dk-3',
    kota: 'Kota Bandung',
    kecamatan: 'Coblong',
    kelurahan: 'Dago',
    target: 220,
    terdata: 188,
    tps: 34,
    relawan: 11,
  },
  {
    id: 'dk-4',
    kota: 'Kota Surabaya',
    kecamatan: 'Gubeng',
    kelurahan: 'Airlangga',
    target: 190,
    terdata: 161,
    tps: 29,
    relawan: 8,
  },
  {
    id: 'dk-5',
    kota: 'Jakarta Utara',
    kecamatan: 'Tanjung Priok',
    kelurahan: 'Sunter Agung',
    target: 240,
    terdata: 198,
    tps: 38,
    relawan: 12,
  },
];

const DUMMY_QUICK_COUNT: DummyQuickCountRow[] = [
  {
    id: 'dq-1',
    tps: 'TPS 014',
    kelurahan: 'Kelapa Gading Timur',
    kecamatan: 'Kelapa Gading',
    kota: 'Jakarta Utara',
    swaraku: 162,
    paslon2: 98,
    paslon3: 24,
    status: 'Terverifikasi C1',
  },
  {
    id: 'dq-2',
    tps: 'TPS 008',
    kelurahan: 'Cikini',
    kecamatan: 'Menteng',
    kota: 'Jakarta Pusat',
    swaraku: 148,
    paslon2: 103,
    paslon3: 31,
    status: 'Terverifikasi C1',
  },
  {
    id: 'dq-3',
    tps: 'TPS 021',
    kelurahan: 'Dago',
    kecamatan: 'Coblong',
    kota: 'Kota Bandung',
    swaraku: 175,
    paslon2: 110,
    paslon3: 27,
    status: 'Terverifikasi C1',
  },
  {
    id: 'dq-4',
    tps: 'TPS 011',
    kelurahan: 'Airlangga',
    kecamatan: 'Gubeng',
    kota: 'Kota Surabaya',
    swaraku: 154,
    paslon2: 96,
    paslon3: 22,
    status: 'Terverifikasi C1',
  },
  {
    id: 'dq-5',
    tps: 'TPS 003',
    kelurahan: 'Sunter Agung',
    kecamatan: 'Tanjung Priok',
    kota: 'Jakarta Utara',
    swaraku: 139,
    paslon2: 88,
    paslon3: 19,
    status: 'Sinkronisasi',
  },
];

function fmtId(val: number): string {
  return Math.round(val).toLocaleString('id-ID');
}

function fmtPctId(val: number): string {
  return `${val.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

interface PreviewDonutSlice {
  label: string;
  valueLabel: string;
  pct: number;
  color: string;
}

const PreviewDonutCard: React.FC<{
  title: string;
  subtitle?: string;
  centerTop: string;
  centerBottom: string;
  slices: PreviewDonutSlice[];
}> = ({ title, subtitle = 'Simulasi', centerTop, centerBottom, slices }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const size = 112;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let offset = 0;
    return slices.map((s, idx) => {
      const dash = (s.pct / 100) * circumference;
      const seg = { ...s, idx, dash, offset };
      offset += dash;
      return seg;
    });
  }, [slices, circumference]);

  const active = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col justify-between gap-2.5 h-full">
      <div className="flex items-start justify-between gap-2">
        <h5 className="text-xs font-bold text-slate-900 leading-snug">{title}</h5>
        <span className="text-[10px] font-semibold text-slate-400 shrink-0">{subtitle}</span>
      </div>

      <div className="relative flex items-center justify-center my-0.5">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Grafik donat ${title}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
              strokeDashoffset={-seg.offset}
              className="transition-all duration-150 cursor-pointer"
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
          {active ? (
            <>
              <span className="text-xs font-extrabold font-mono tabular-nums text-slate-900 leading-tight">
                {fmtPctId(active.pct)}
              </span>
              <span className="text-[9px] font-semibold text-slate-500 truncate max-w-[60px]">
                {active.label}
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-extrabold font-mono tabular-nums text-slate-900 leading-tight">
                {centerTop}
              </span>
              <span className="text-[9px] font-semibold text-slate-400">{centerBottom}</span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-1 pt-1.5 border-t border-slate-100">
        {slices.map((s, idx) => (
          <div
            key={s.label}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`flex items-center justify-between gap-2 text-[10px] rounded px-1 py-0.5 transition-colors ${
              hoveredIdx === idx ? 'bg-slate-50' : ''
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-slate-600 font-medium truncate">{s.label}</span>
            </span>
            <span className="font-mono tabular-nums text-slate-900 font-bold whitespace-nowrap shrink-0">
              {s.valueLabel}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const WebsiteProductPreviewShowcase: React.FC = () => {
  const [mainTab, setMainTab] = useState<MainPreviewTab>('dashboard');
  const [dbSubTab, setDbSubTab] = useState<DatabaseSubTab>('voter');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Interactive client-side filters for Tab 2 (dummy data only)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('Semua');
  const [selectedDistrict, setSelectedDistrict] = useState('Semua');
  const [selectedVillage, setSelectedVillage] = useState('Semua');
  const [selectedGender, setSelectedGender] = useState('Semua');
  const [selectedJob, setSelectedJob] = useState('Semua');
  const [onlyOcrVerified, setOnlyOcrVerified] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showPreviewToast = (label?: string) => {
    setToast(label ? `${label} — Tersedia di Platform Penuh` : 'Tersedia di Platform Penuh');
  };

  // Cascading filter options from dummy data
  const cities = useMemo(
    () => Array.from(new Set(DUMMY_VOTERS.map((v) => v.kota))).sort(),
    []
  );
  const districts = useMemo(() => {
    const src =
      selectedCity === 'Semua'
        ? DUMMY_VOTERS
        : DUMMY_VOTERS.filter((v) => v.kota === selectedCity);
    return Array.from(new Set(src.map((v) => v.kecamatan))).sort();
  }, [selectedCity]);
  const villages = useMemo(() => {
    let src = DUMMY_VOTERS;
    if (selectedCity !== 'Semua') src = src.filter((v) => v.kota === selectedCity);
    if (selectedDistrict !== 'Semua') src = src.filter((v) => v.kecamatan === selectedDistrict);
    return Array.from(new Set(src.map((v) => v.kelurahan))).sort();
  }, [selectedCity, selectedDistrict]);

  const filteredVoters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DUMMY_VOTERS.filter((v) => {
      if (selectedCity !== 'Semua' && v.kota !== selectedCity) return false;
      if (selectedDistrict !== 'Semua' && v.kecamatan !== selectedDistrict) return false;
      if (selectedVillage !== 'Semua' && v.kelurahan !== selectedVillage) return false;
      if (selectedGender !== 'Semua' && v.gender !== selectedGender) return false;
      if (selectedJob !== 'Semua' && v.pekerjaan !== selectedJob) return false;
      if (onlyOcrVerified && !v.ocrVerified) return false;
      if (q) {
        const hay = `${v.nama} ${v.nikMasked} ${v.kelurahan} ${v.kecamatan} ${v.kota} ${v.penginput} ${v.pekerjaan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    searchQuery,
    selectedCity,
    selectedDistrict,
    selectedVillage,
    selectedGender,
    selectedJob,
    onlyOcrVerified,
  ]);

  const filteredRelawan = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DUMMY_RELAWAN.filter((r) => {
      if (selectedCity !== 'Semua' && r.kota !== selectedCity) return false;
      if (selectedDistrict !== 'Semua' && r.kecamatan !== selectedDistrict) return false;
      if (q) {
        const hay = `${r.nama} ${r.role} ${r.wilayah} ${r.kota}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, selectedCity, selectedDistrict]);

  const filteredKelurahan = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DUMMY_KELURAHAN.filter((k) => {
      if (selectedCity !== 'Semua' && k.kota !== selectedCity) return false;
      if (selectedDistrict !== 'Semua' && k.kecamatan !== selectedDistrict) return false;
      if (selectedVillage !== 'Semua' && k.kelurahan !== selectedVillage) return false;
      if (q) {
        const hay = `${k.kota} ${k.kecamatan} ${k.kelurahan}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, selectedCity, selectedDistrict, selectedVillage]);

  const filteredQuickCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DUMMY_QUICK_COUNT.filter((d) => {
      if (selectedCity !== 'Semua' && d.kota !== selectedCity) return false;
      if (selectedDistrict !== 'Semua' && d.kecamatan !== selectedDistrict) return false;
      if (selectedVillage !== 'Semua' && d.kelurahan !== selectedVillage) return false;
      if (q) {
        const hay = `${d.tps} ${d.kelurahan} ${d.kecamatan} ${d.kota}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, selectedCity, selectedDistrict, selectedVillage]);

  // Semi-circle gauge geometry (54,2%)
  const gaugePct = 54.2;
  const gaugeR = 66;
  const gaugeHalfCirc = Math.PI * gaugeR;
  const gaugeOffset = gaugeHalfCirc * (1 - gaugePct / 100);

  // Bar chart geometry
  const barMax = Math.max(...DUMMY_WILAYAH_BAR.map((b) => b.count));
  const chartW = 600;
  const chartH = 260;
  const padL = 44;
  const padR = 14;
  const padT = 18;
  const padB = 82;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const slotW = innerW / DUMMY_WILAYAH_BAR.length;
  const barW = Math.min(34, slotW * 0.56);

  return (
    <div className="mt-16 sm:mt-20 space-y-6">
      {/* Header Blok Pratinjau */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <p className="text-xs font-extrabold tracking-widest uppercase text-cyan-700">
          Pratinjau Antarmuka Platform SWARAKU
        </p>
        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
          Lihat Tampilan Nyata Dashboard Center &amp; Database Terpadu
        </h3>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          Coba langsung navigasi tab dan filter pencarian pada simulasi interaktif di bawah ini.
          Seluruh angka yang ditampilkan adalah ilustrasi contoh (data dummy statis).
        </p>
      </div>

      {/* Tab Switcher Pill Elegan */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Pilih pratinjau antarmuka Platform SWARAKU"
          className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 border border-sky-200/70 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'dashboard'}
            onClick={() => setMainTab('dashboard')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              mainTab === 'dashboard'
                ? 'bg-gradient-to-r from-[#071B2C] via-[#0D3446] to-[#0D9488] text-white shadow-sm ring-1 ring-[#D97706]/40'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span>Dashboard Center</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainTab === 'database'}
            onClick={() => setMainTab('database')}
            className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              mainTab === 'database'
                ? 'bg-gradient-to-r from-[#071B2C] via-[#0D3446] to-[#0D9488] text-white shadow-sm ring-1 ring-[#D97706]/40'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>Database Voter, Relawan &amp; Rekap Kelurahan</span>
          </button>
        </div>
      </div>

      {/* Bingkai Browser / Mockup Elegan */}
      <div className="relative rounded-2xl border border-[#CBDDF5] shadow-[0_12px_40px_rgba(7,27,44,0.08)] ring-1 ring-[#F3E5AB]/70 bg-[#F8FAFC] overflow-hidden">
        {/* Top Mockup Chrome Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-gradient-to-r from-[#071B2C] via-[#0B2A40] to-[#0D3446] border-b border-cyan-500/25">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/90" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 border border-white/10 text-[11px] font-mono text-sky-100/90 truncate">
              <Lock className="w-3 h-3 text-cyan-300 shrink-0" />
              <span className="truncate">
                {mainTab === 'dashboard'
                  ? 'app.swaraku.id/platform/dashboard-center'
                  : 'app.swaraku.id/platform/database-terpadu'}
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/40 text-amber-200 text-[11px] font-bold whitespace-nowrap shrink-0">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
            <span>Simulasi Contoh &bull; Data Dummy</span>
          </span>
        </div>

        {/* Toast Notifikasi Mini */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl border border-cyan-500/30 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* ISI PRATINJAU */}
        <div key={mainTab} className="p-4 sm:p-6 lg:p-7 swaraku-tab-enter">
          {mainTab === 'dashboard' ? (
            <div className="space-y-4 sm:space-y-5">
              {/* A. Panel Sorotan Atas: HASIL UTAMA */}
              <div className="bg-[#FFFDF7] border border-[#F3E5AB] rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h4 className="text-xs sm:text-sm font-extrabold tracking-tight text-slate-900 uppercase">
                      HASIL UTAMA (REAL COUNT &amp; ESTIMASI PEMENANGAN)
                    </h4>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Live Data &bull; Terverifikasi</span>
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-800/80">
                    Contoh Ilustrasi Real Count
                  </span>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 items-stretch">
                  {/* KPI 1 */}
                  <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-600 leading-snug">
                        Hasil Utama Perolehan Suara
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold whitespace-nowrap">
                        UNGGUL / MENANG ✓
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                          54,2%
                        </span>
                        <span className="text-xs font-bold font-mono tabular-nums text-teal-700">
                          1.541.238 Suara
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Kandidat SWARAKU (Suara Terbanyak)
                      </p>
                    </div>
                  </div>

                  {/* KPI 2 */}
                  <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-2.5">
                    <span className="text-[11px] font-bold text-slate-600 leading-snug">
                      Progres Suara Masuk (TPS)
                    </span>
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                          91,4%
                        </span>
                        <span className="text-[10px] font-bold font-mono tabular-nums text-slate-500">
                          10.457 / 11.441 TPS
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-[#0D9488]" style={{ width: '91.4%' }} />
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Data Formulir C1 Plano Masuk
                      </p>
                    </div>
                  </div>

                  {/* KPI 3 */}
                  <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-2.5">
                    <span className="text-[11px] font-bold text-slate-600 leading-snug">
                      Capaian Target Suara
                    </span>
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                          118,4%
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 whitespace-nowrap">
                          Di Atas Batas Aman
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: '100%' }} />
                      </div>
                      <p className="text-[10px] font-semibold font-mono tabular-nums text-slate-600">
                        Target: 1.300.000 Suara | Tercapai: 1.541.238
                      </p>
                    </div>
                  </div>

                  {/* KPI 4 */}
                  <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-600 leading-snug">
                      Perbandingan Suara Paslon
                    </span>
                    <div className="space-y-2">
                      {[
                        { label: 'SWARAKU', pct: 54.2, votes: '1.541.238', color: '#0D9488' },
                        { label: 'Paslon 02', pct: 36.1, votes: '1.026.549', color: '#F97316' },
                        { label: 'Paslon 03', pct: 9.7, votes: '275.839', color: '#7C3AED' },
                      ].map((row) => (
                        <div key={row.label} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-bold text-slate-700">{row.label}</span>
                            <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                              {fmtPctId(row.pct)}{' '}
                              <span className="text-slate-400 font-semibold">({row.votes})</span>
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* B. Baris Tengah: 4 Kartu Ringkasan Eksekutif */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 items-stretch">
                {/* 1. Gauge */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-slate-900">Progress Pemenangan</h5>
                    <CheckCircle2 className="w-4 h-4 text-[#2A7B6F]" />
                  </div>
                  <div className="relative flex flex-col items-center justify-center pt-1">
                    <svg
                      viewBox="0 0 180 100"
                      className="w-full max-w-[190px] h-auto"
                      role="img"
                      aria-label="Gauge progress pemenangan 54,2 persen"
                    >
                      <path
                        d="M 24 88 A 66 66 0 0 1 156 88"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="16"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 24 88 A 66 66 0 0 1 156 88"
                        fill="none"
                        stroke="#2A7B6F"
                        strokeWidth="16"
                        strokeLinecap="round"
                        strokeDasharray={gaugeHalfCirc}
                        strokeDashoffset={gaugeOffset}
                      />
                    </svg>
                    <div className="-mt-11 text-center">
                      <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                        0,54
                      </p>
                      <p className="text-[11px] font-bold text-[#2A7B6F] mt-1">54,2% Perolehan</p>
                    </div>
                  </div>
                </div>

                {/* 2. Ringkasan Wilayah & DPT */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-2.5">
                  <h5 className="text-xs font-bold text-slate-900">Ringkasan Wilayah &amp; DPT</h5>
                  <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 rounded-xl border border-slate-100 overflow-hidden">
                    <div className="p-2.5 bg-slate-50/50">
                      <p className="text-[10px] font-semibold text-slate-500">Data DPT</p>
                      <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        2.843.626
                      </p>
                    </div>
                    <div className="p-2.5 bg-slate-50/50">
                      <p className="text-[10px] font-semibold text-slate-500">Total Kecamatan</p>
                      <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        105
                      </p>
                    </div>
                    <div className="p-2.5 bg-white">
                      <p className="text-[10px] font-semibold text-slate-500">Jumlah TPS</p>
                      <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        11.441
                      </p>
                    </div>
                    <div className="p-2.5 bg-white">
                      <p className="text-[10px] font-semibold text-slate-500">Total Kelurahan</p>
                      <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        1.038
                      </p>
                    </div>
                  </div>
                </div>

                {/* 3. Jumlah Pendukung */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">Jumlah Pendukung</h5>
                    <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 mt-2 leading-none">
                      13.539
                    </p>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-200 pt-2.5 border-t border-slate-100">
                    <div className="pr-2.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600">
                        <User className="w-3 h-3" />
                        <span>Laki-Laki</span>
                      </span>
                      <p className="text-sm font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        7.161
                      </p>
                    </div>
                    <div className="pl-2.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-pink-600">
                        <User className="w-3 h-3" />
                        <span>Perempuan</span>
                      </span>
                      <p className="text-sm font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        6.378
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4. Jumlah Relawan */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-slate-900">Jumlah Relawan</h5>
                      <Users className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 mt-2 leading-none">
                      610
                    </p>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-200 pt-2.5 border-t border-slate-100">
                    <div className="pr-2.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600">
                        <User className="w-3 h-3" />
                        <span>Laki-Laki</span>
                      </span>
                      <p className="text-sm font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        419
                      </p>
                    </div>
                    <div className="pl-2.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-pink-600">
                        <User className="w-3 h-3" />
                        <span>Perempuan</span>
                      </span>
                      <p className="text-sm font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                        191
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* C. Baris Bawah: 2 Kolom (Bar ~58% + 2x2 Donat ~42%) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Kiri: Data Wilayah */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h5 className="text-sm font-extrabold text-slate-900">Data Wilayah</h5>
                      <p className="text-[11px] text-slate-500">
                        Distribusi dukungan contoh per Kota/Kabupaten (arahkan kursor ke batang)
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400">
                      8 Wilayah Utama
                    </span>
                  </div>

                  <div className="relative flex-1 flex flex-col justify-center overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH}`}
                      className="w-full min-w-[400px] h-auto"
                      role="img"
                      aria-label="Grafik batang Data Wilayah simulasi"
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                        const y = padT + innerH * (1 - frac);
                        return (
                          <g key={frac}>
                            <line
                              x1={padL}
                              y1={y}
                              x2={chartW - padR}
                              y2={y}
                              stroke={frac === 0 ? '#CBD5E1' : '#F1F5F9'}
                              strokeWidth={frac === 0 ? 1.5 : 1}
                            />
                            <text
                              x={padL - 8}
                              y={y + 4}
                              textAnchor="end"
                              fill="#64748B"
                              fontSize="10"
                              fontFamily="ui-monospace, monospace"
                            >
                              {fmtId(barMax * frac)}
                            </text>
                          </g>
                        );
                      })}
                      {DUMMY_WILAYAH_BAR.map((item, idx) => {
                        const h = Math.max(4, (item.count / barMax) * innerH);
                        const x = padL + idx * slotW + (slotW - barW) / 2;
                        const y = padT + innerH - h;
                        const isHovered = hoveredBarIdx === idx;
                        return (
                          <g
                            key={item.name}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredBarIdx(idx)}
                            onMouseLeave={() => setHoveredBarIdx(null)}
                          >
                            <rect
                              x={x}
                              y={y}
                              width={barW}
                              height={h}
                              rx="6"
                              fill={isHovered ? '#1F9A8A' : '#2A7B6F'}
                              className="transition-colors duration-150"
                            />
                            <text
                              x={x + barW / 2}
                              y={y - 5}
                              textAnchor="middle"
                              fill={isHovered ? '#0F172A' : '#475569'}
                              fontSize="9.5"
                              fontWeight="700"
                              fontFamily="ui-monospace, monospace"
                            >
                              {fmtId(item.count)}
                            </text>
                            <g transform={`translate(${x + barW / 2}, ${padT + innerH + 10})`}>
                              <text
                                transform="rotate(-45)"
                                textAnchor="end"
                                fill="#475569"
                                fontSize="10"
                                fontWeight="600"
                              >
                                {item.name}
                              </text>
                            </g>
                          </g>
                        );
                      })}
                    </svg>

                    {hoveredBarIdx !== null && (
                      <div className="mt-1 self-start inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-900 text-white text-xs shadow-sm">
                        <span className="font-bold">{DUMMY_WILAYAH_BAR[hoveredBarIdx].name}</span>
                        <span className="text-teal-300 font-mono tabular-nums font-bold">
                          {fmtId(DUMMY_WILAYAH_BAR[hoveredBarIdx].count)} pendukung
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Kanan: Grid 2x2 Grafik Donat (100% Bahasa Indonesia) */}
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <PreviewDonutCard
                    title="Pendukung vs. Relawan"
                    centerTop="14.149"
                    centerBottom="Total Tim"
                    slices={[
                      {
                        label: 'Pendukung',
                        valueLabel: '13.539 (95,7%)',
                        pct: 95.7,
                        color: '#2563EB',
                      },
                      {
                        label: 'Relawan',
                        valueLabel: '610 (4,3%)',
                        pct: 4.3,
                        color: '#93C5FD',
                      },
                    ]}
                  />
                  <PreviewDonutCard
                    title="Jenis Kelamin"
                    centerTop="13.539"
                    centerBottom="Pendukung"
                    slices={[
                      {
                        label: 'Laki-Laki',
                        valueLabel: '7.161 (52,9%)',
                        pct: 52.9,
                        color: '#0D9488',
                      },
                      {
                        label: 'Perempuan',
                        valueLabel: '6.378 (47,1%)',
                        pct: 47.1,
                        color: '#5EEAD4',
                      },
                    ]}
                  />
                  <PreviewDonutCard
                    title="Kelompok Usia"
                    centerTop="13.539"
                    centerBottom="Responden"
                    slices={[
                      {
                        label: 'Usia < 30 Tahun',
                        valueLabel: '4.739 (35%)',
                        pct: 35,
                        color: '#EA580C',
                      },
                      {
                        label: 'Usia >= 30 Tahun',
                        valueLabel: '8.800 (65%)',
                        pct: 65,
                        color: '#FDBA74',
                      },
                    ]}
                  />
                  <PreviewDonutCard
                    title="Sebaran Pekerjaan"
                    centerTop="100%"
                    centerBottom="Kategori"
                    slices={[
                      { label: 'Wiraswasta', valueLabel: '42%', pct: 42, color: '#7C3AED' },
                      { label: 'Karyawan', valueLabel: '31%', pct: 31, color: '#A78BFA' },
                      {
                        label: 'Ibu Rumah Tangga',
                        valueLabel: '18%',
                        pct: 18,
                        color: '#C4B5FD',
                      },
                      { label: 'Lainnya', valueLabel: '9%', pct: 9, color: '#DDD6FE' },
                    ]}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* A. Header Banner Gelap Elegan */}
              <div className="rounded-2xl bg-gradient-to-br from-[#071B2C] via-[#0B2A40] to-[#0D3446] text-white p-5 sm:p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <span className="inline-block text-[10px] font-extrabold tracking-wider uppercase px-2.5 py-1 rounded-md bg-cyan-500/20 border border-cyan-400/30 text-cyan-200">
                      DATABASE TERPADU &bull; KOTA &rarr; KECAMATAN &rarr; KELURAHAN
                    </span>
                    <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                      Database Voter, Relawan &amp; Rekap Kelurahan
                    </h4>
                    <p className="text-xs sm:text-sm text-sky-100/80 leading-relaxed">
                      Seluruh data Voter/Konstituen, daftar akun Relawan, laporan per Kelurahan,
                      serta hasil Quick Count Paslon tersinkronisasi real-time.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => showPreviewToast('Perbarui Data')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Perbarui Data</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showPreviewToast('Registrasi Baru')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D9488] hover:bg-teal-600 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Registrasi Baru</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showPreviewToast('Ekspor CSV')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Ekspor CSV</span>
                    </button>
                  </div>
                </div>

                {/* 4 Kotak Statistik Transparan */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      label: 'TOTAL VOTER TERDAFTAR',
                      val: '1.250',
                      sub: 'Tersinkron ke Peta Suara',
                    },
                    {
                      label: 'TOTAL RELAWAN AKTIF',
                      val: '68',
                      sub: 'Akun Whitelist Terdaftar',
                    },
                    {
                      label: 'KELURAHAN TERCAKUP',
                      val: '14',
                      sub: '8 Kecamatan • 4 Kota',
                    },
                    {
                      label: 'TOTAL SUARA QUICK COUNT',
                      val: '84.520',
                      sub: '312 Laporan TPS Masuk',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-xs"
                    >
                      <p className="text-[10px] font-bold tracking-wide text-cyan-200/90">
                        {stat.label}
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white mt-1">
                        {stat.val}
                      </p>
                      <p className="text-[11px] text-sky-100/75 mt-0.5">{stat.sub}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* B. Sub-Tab Interaktif */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'voter' as DatabaseSubTab, label: 'Daftar Voter (1.250)', icon: Users },
                  { id: 'relawan' as DatabaseSubTab, label: 'Daftar Relawan (68)', icon: User },
                  {
                    id: 'kelurahan' as DatabaseSubTab,
                    label: 'Laporan Voter per Kelurahan (14)',
                    icon: MapPin,
                  },
                  {
                    id: 'quick_count' as DatabaseSubTab,
                    label: 'Hasil Quick Count Paslon',
                    icon: Vote,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = dbSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDbSubTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                        active
                          ? 'bg-[#071B2C] text-white border-[#071B2C] shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* C. Panel Filter Interaktif */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  Filter Wilayah:{' '}
                  <span className="text-slate-800 font-bold">
                    {selectedCity === 'Semua' ? 'Semua Kota' : selectedCity}
                  </span>{' '}
                  &gt;{' '}
                  <span className="text-slate-800 font-bold">
                    {selectedDistrict === 'Semua' ? 'Semua Kecamatan' : selectedDistrict}
                  </span>{' '}
                  &gt;{' '}
                  <span className="text-slate-800 font-bold">
                    {selectedVillage === 'Semua' ? 'Semua Kelurahan' : selectedVillage}
                  </span>
                </p>

                {/* Row 1 Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
                  <div className="lg:col-span-5 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nama voter, NIK, Kelurahan, atau penginput..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:bg-white"
                    />
                  </div>
                  <select
                    aria-label="Filter Kota"
                    value={selectedCity}
                    onChange={(e) => {
                      setSelectedCity(e.target.value);
                      setSelectedDistrict('Semua');
                      setSelectedVillage('Semua');
                    }}
                    className="lg:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                  >
                    <option value="Semua">Semua Kota</option>
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter Kecamatan"
                    value={selectedDistrict}
                    onChange={(e) => {
                      setSelectedDistrict(e.target.value);
                      setSelectedVillage('Semua');
                    }}
                    className="lg:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                  >
                    <option value="Semua">Semua Kecamatan</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter Kelurahan"
                    value={selectedVillage}
                    onChange={(e) => setSelectedVillage(e.target.value)}
                    className="lg:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                  >
                    <option value="Semua">Semua Kelurahan</option>
                    {villages.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Row 2 Filters (Gender & Pekerjaan) */}
                {dbSubTab === 'voter' && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <select
                      aria-label="Filter Gender"
                      value={selectedGender}
                      onChange={(e) => setSelectedGender(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                    >
                      <option value="Semua">Semua Gender</option>
                      <option value="Laki-Laki">Laki-Laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                    <select
                      aria-label="Filter Pekerjaan"
                      value={selectedJob}
                      onChange={(e) => setSelectedJob(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                    >
                      <option value="Semua">Semua Pekerjaan</option>
                      <option value="Wiraswasta">Wiraswasta</option>
                      <option value="Karyawan Swasta">Karyawan Swasta</option>
                      <option value="Ibu Rumah Tangga">Ibu Rumah Tangga</option>
                      <option value="Pedagang">Pedagang</option>
                      <option value="Mahasiswa">Mahasiswa</option>
                    </select>
                    {(selectedCity !== 'Semua' ||
                      selectedDistrict !== 'Semua' ||
                      selectedVillage !== 'Semua' ||
                      selectedGender !== 'Semua' ||
                      selectedJob !== 'Semua' ||
                      onlyOcrVerified ||
                      searchQuery.trim() !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setSelectedCity('Semua');
                          setSelectedDistrict('Semua');
                          setSelectedVillage('Semua');
                          setSelectedGender('Semua');
                          setSelectedJob('Semua');
                          setOnlyOcrVerified(false);
                        }}
                        className="text-xs font-bold text-cyan-700 hover:underline cursor-pointer"
                      >
                        Reset Filter
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* D. Tabel Data Dummy */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                {dbSubTab === 'voter' && (
                  <>
                    <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                          Daftar Voter / Konstituen Terdaftar (Contoh Data Dummy)
                        </h5>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                          ✓ Terverifikasi OCR
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOnlyOcrVerified((p) => !p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          onlyOcrVerified
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Filter className="w-3.5 h-3.5" />
                        <span>{onlyOcrVerified ? 'Filter OCR: Aktif' : 'Filter OCR'}</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                            <th className="py-2.5 px-4">Nama &amp; NIK</th>
                            <th className="py-2.5 px-4">Gender &amp; Pekerjaan</th>
                            <th className="py-2.5 px-4">Kota / Kecamatan / Kelurahan</th>
                            <th className="py-2.5 px-4">Status OCR</th>
                            <th className="py-2.5 px-4">Penginput &amp; Role</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredVoters.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="py-8 text-center text-slate-500 font-semibold"
                              >
                                Tidak ada data contoh yang cocok dengan filter saat ini.
                              </td>
                            </tr>
                          ) : (
                            filteredVoters.map((v) => (
                              <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4">
                                  <p className="font-bold text-slate-900">{v.nama}</p>
                                  <p className="font-mono tabular-nums text-[11px] text-slate-500">
                                    {v.nikMasked}
                                  </p>
                                </td>
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-slate-800">{v.gender}</p>
                                  <p className="text-[11px] text-slate-500">{v.pekerjaan}</p>
                                </td>
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-slate-800">{v.kelurahan}</p>
                                  <p className="text-[11px] text-slate-500">
                                    Kec. {v.kecamatan} &middot; {v.kota}
                                  </p>
                                </td>
                                <td className="py-3 px-4">
                                  {v.ocrVerified ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold whitespace-nowrap">
                                      Terverifikasi OCR
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold whitespace-nowrap">
                                      Menunggu Audit
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-slate-800">
                                    {v.penginput} &bull; {v.rolePenginput}
                                  </p>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {dbSubTab === 'relawan' && (
                  <>
                    <div className="px-4 py-3 border-b border-slate-100">
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        Daftar Relawan &amp; Koordinator Aktif (Contoh Data Dummy)
                      </h5>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                            <th className="py-2.5 px-4">Nama Relawan</th>
                            <th className="py-2.5 px-4">Role</th>
                            <th className="py-2.5 px-4">Wilayah Tugas</th>
                            <th className="py-2.5 px-4">Total Inputan</th>
                            <th className="py-2.5 px-4">Poin</th>
                            <th className="py-2.5 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredRelawan.map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-4 font-bold text-slate-900">{r.nama}</td>
                              <td className="py-3 px-4 font-semibold text-slate-700">{r.role}</td>
                              <td className="py-3 px-4">
                                <p className="font-semibold text-slate-800">{r.wilayah}</p>
                                <p className="text-[11px] text-slate-500">{r.kota}</p>
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                                {fmtId(r.totalInput)} voter
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums font-bold text-amber-700">
                                {fmtId(r.poin)} pts
                              </td>
                              <td className="py-3 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    r.status === 'Aktif'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                  }`}
                                >
                                  {r.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {dbSubTab === 'kelurahan' && (
                  <>
                    <div className="px-4 py-3 border-b border-slate-100">
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        Laporan Voter per Kelurahan (Contoh Data Dummy)
                      </h5>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                            <th className="py-2.5 px-4">Kelurahan &amp; Wilayah</th>
                            <th className="py-2.5 px-4">Jumlah TPS</th>
                            <th className="py-2.5 px-4">Relawan</th>
                            <th className="py-2.5 px-4">Terdata / Target</th>
                            <th className="py-2.5 px-4">Capaian</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredKelurahan.map((k) => {
                            const pct = Math.min(100, (k.terdata / k.target) * 100);
                            return (
                              <tr key={k.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4">
                                  <p className="font-bold text-slate-900">{k.kelurahan}</p>
                                  <p className="text-[11px] text-slate-500">
                                    Kec. {k.kecamatan} &middot; {k.kota}
                                  </p>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-700">
                                  {fmtId(k.tps)} TPS
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-slate-700">
                                  {fmtId(k.relawan)} orang
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                                  {fmtId(k.terdata)} / {fmtId(k.target)}
                                </td>
                                <td className="py-3 px-4 min-w-[140px]">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-[#0D9488]"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <span className="font-mono tabular-nums font-bold text-teal-700 text-[11px]">
                                      {fmtPctId(pct)}
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {dbSubTab === 'quick_count' && (
                  <>
                    <div className="px-4 py-3 border-b border-slate-100">
                      <h5 className="text-xs sm:text-sm font-extrabold text-slate-900">
                        Hasil Quick Count Paslon per TPS (Contoh Data Dummy)
                      </h5>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[680px] text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                            <th className="py-2.5 px-4">TPS &amp; Lokasi</th>
                            <th className="py-2.5 px-4">SWARAKU</th>
                            <th className="py-2.5 px-4">Paslon 02</th>
                            <th className="py-2.5 px-4">Paslon 03</th>
                            <th className="py-2.5 px-4">Total Sah</th>
                            <th className="py-2.5 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredQuickCount.map((d) => {
                            const total = d.swaraku + d.paslon2 + d.paslon3;
                            return (
                              <tr key={d.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="py-3 px-4">
                                  <p className="font-bold text-slate-900">{d.tps} &middot; {d.kelurahan}</p>
                                  <p className="text-[11px] text-slate-500">
                                    Kec. {d.kecamatan} &middot; {d.kota}
                                  </p>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-extrabold text-teal-700">
                                  {fmtId(d.swaraku)}
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-orange-600">
                                  {fmtId(d.paslon2)}
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-semibold text-violet-700">
                                  {fmtId(d.paslon3)}
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums font-bold text-slate-900">
                                  {fmtId(total)}
                                </td>
                                <td className="py-3 px-4">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                                      d.status === 'Terverifikasi C1'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-sky-50 text-sky-700 border-sky-200'
                                    }`}
                                  >
                                    {d.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
