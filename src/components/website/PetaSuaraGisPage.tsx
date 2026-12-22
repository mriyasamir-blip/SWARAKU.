import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Flame,
  Layers,
  LogIn,
  MapPin,
  ShieldAlert,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';
import {
  NusantaraSectionBadge,
  NusantaraTitleDivider,
} from './NusantaraOrnamentKit';
import { ProductPillSwitcher, type ProductPageKey } from './ProductPillSwitcher';

interface PetaSuaraGisPageProps {
  onBackHome: () => void;
  onSelectProductPage: (page: ProductPageKey) => void;
  onOpenLogin: () => void;
}

type ZoneType = 'hijau' | 'kuning' | 'merah';

interface KelurahanBreakdown {
  nama: string;
  suara: number;
  persen: number;
}

interface GisRegion {
  id: string;
  nama: string;
  kota: string;
  zone: ZoneType;
  kelurahanCount: number;
  dukungan: number;
  target: number;
  dpt: number;
  saksiTerpasang: number;
  saksiTotal: number;
  c1MasukPct: number;
  relawanAktif: number;
  pinX: number;
  pinY: number;
  polygon: string;
  strategi: string;
  topKelurahan: KelurahanBreakdown[];
}

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// 100% DATA DUMMY STATIS — TIDAK TERHUBUNG KE FIREBASE FIRESTORE
// Total: 12 Kecamatan • 86 Kelurahan/Wilayah • Hijau: 5 (48.620) • Kuning: 4 (29.140) • Merah: 3 (12.890)
const DUMMY_GIS_REGIONS: GisRegion[] = [
  {
    id: 'penjaringan',
    nama: 'Penjaringan',
    kota: 'Jakarta Utara',
    zone: 'merah',
    kelurahanCount: 7,
    dukungan: 4890,
    target: 14500,
    dpt: 48200,
    saksiTerpasang: 92,
    saksiTotal: 175,
    c1MasukPct: 48,
    relawanAktif: 64,
    pinX: 160,
    pinY: 126,
    polygon: '72,82 212,68 238,144 185,182 88,168 62,126',
    strategi:
      'Prioritas penetrasi cepat: tambah 32 relawan lokal, jadwalkan safari door-to-door di RW padat, dan percepat verifikasi saksi untuk menutup selisih 83 TPS kosong.',
    topKelurahan: [
      { nama: 'Pejagalan', suara: 1420, persen: 39 },
      { nama: 'Kapuk Muara', suara: 1210, persen: 34 },
      { nama: 'Pluit', suara: 1180, persen: 31 },
      { nama: 'Penjaringan', suara: 1080, persen: 28 },
    ],
  },
  {
    id: 'pademangan',
    nama: 'Pademangan',
    kota: 'Jakarta Utara',
    zone: 'merah',
    kelurahanCount: 9,
    dukungan: 3760,
    target: 11800,
    dpt: 39400,
    saksiTerpasang: 76,
    saksiTotal: 143,
    c1MasukPct: 44,
    relawanAktif: 52,
    pinX: 298,
    pinY: 118,
    polygon: '216,70 356,64 374,136 312,168 242,146',
    strategi:
      'Aktifkan posko penguatan mingguan bersama tokoh masyarakat dan kirimkan pengingat WhatsApp Blast bertarget untuk pemilih muda usia 17–34 tahun.',
    topKelurahan: [
      { nama: 'Pademangan Barat', suara: 1490, persen: 36 },
      { nama: 'Pademangan Timur', suara: 1220, persen: 32 },
      { nama: 'Ancol', suara: 1050, persen: 29 },
    ],
  },
  {
    id: 'tanjung-priok',
    nama: 'Tanjung Priok',
    kota: 'Jakarta Utara',
    zone: 'kuning',
    kelurahanCount: 7,
    dukungan: 8320,
    target: 13800,
    dpt: 52100,
    saksiTerpasang: 148,
    saksiTotal: 189,
    c1MasukPct: 68,
    relawanAktif: 118,
    pinX: 432,
    pinY: 114,
    polygon: '360,64 494,68 508,144 432,166 378,136',
    strategi:
      'Zona imbang yang sangat potensial digeser ke Hijau: kunci suara mengambang di Sunter dan Kebon Bawang melalui kunjungan ulang Korcam serta koordinasi komunitas pekerja.',
    topKelurahan: [
      { nama: 'Sunter Jaya', suara: 2410, persen: 62 },
      { nama: 'Sunter Agung', suara: 2150, persen: 59 },
      { nama: 'Kebon Bawang', suara: 1960, persen: 56 },
      { nama: 'Papanggo', suara: 1800, persen: 52 },
    ],
  },
  {
    id: 'koja',
    nama: 'Koja',
    kota: 'Jakarta Utara',
    zone: 'merah',
    kelurahanCount: 8,
    dukungan: 4240,
    target: 12600,
    dpt: 43800,
    saksiTerpasang: 84,
    saksiTotal: 159,
    c1MasukPct: 46,
    relawanAktif: 59,
    pinX: 562,
    pinY: 122,
    polygon: '498,68 634,76 626,154 554,174 510,144',
    strategi:
      'Fokus rekrutmen saksi TPS cadangan dan pendataan warga berbasis e-KTP di Tugu Utara serta Lagoa untuk memastikan coverage pemantauan Hari-H minimal 90%.',
    topKelurahan: [
      { nama: 'Tugu Utara', suara: 1380, persen: 38 },
      { nama: 'Lagoa', suara: 1090, persen: 33 },
      { nama: 'Rawa Badak', suara: 960, persen: 31 },
      { nama: 'Koja', suara: 810, persen: 27 },
    ],
  },
  {
    id: 'kelapa-gading',
    nama: 'Kelapa Gading',
    kota: 'Jakarta Utara',
    zone: 'hijau',
    kelurahanCount: 7,
    dukungan: 11420,
    target: 13200,
    dpt: 44600,
    saksiTerpasang: 156,
    saksiTotal: 162,
    c1MasukPct: 91,
    relawanAktif: 146,
    pinX: 560,
    pinY: 222,
    polygon: '496,172 628,162 642,248 564,274 494,242',
    strategi:
      'Basis kuat utama: pertahankan loyalitas pemilih dengan program sapa rutin H-14, amankan seluruh formulir C1 Plano sejak sore Hari-H, dan jadikan mentor bagi tim zona kuning.',
    topKelurahan: [
      { nama: 'Kelapa Gading Timur', suara: 4210, persen: 89 },
      { nama: 'Kelapa Gading Barat', suara: 3860, persen: 86 },
      { nama: 'Pegangsaan Dua', suara: 3350, persen: 82 },
    ],
  },
  {
    id: 'kembangan',
    nama: 'Kembangan',
    kota: 'Jakarta Barat',
    zone: 'kuning',
    kelurahanCount: 6,
    dukungan: 6980,
    target: 12100,
    dpt: 41900,
    saksiTerpasang: 119,
    saksiTotal: 152,
    c1MasukPct: 64,
    relawanAktif: 96,
    pinX: 144,
    pinY: 248,
    polygon: '58,194 224,186 244,276 172,306 76,294 48,242',
    strategi:
      'Optimalkan sosialisasi terukur pada cluster perumahan & komunitas keluarga muda. Gunakan pesan personalisasi WA Blast untuk menaikkan konversi DPT belum tersentuh.',
    topKelurahan: [
      { nama: 'Meruya Utara', suara: 2120, persen: 60 },
      { nama: 'Joglo', suara: 1840, persen: 56 },
      { nama: 'Kembangan Selatan', suara: 1620, persen: 54 },
      { nama: 'Srengseng', suara: 1400, persen: 51 },
    ],
  },
  {
    id: 'kemayoran',
    nama: 'Kemayoran',
    kota: 'Jakarta Pusat',
    zone: 'kuning',
    kelurahanCount: 8,
    dukungan: 7640,
    target: 13000,
    dpt: 45100,
    saksiTerpasang: 131,
    saksiTotal: 164,
    c1MasukPct: 66,
    relawanAktif: 108,
    pinX: 356,
    pinY: 218,
    polygon: '246,170 434,172 488,242 406,274 282,268 240,224',
    strategi:
      'Perkuat koordinasi Korcam di 3 kelurahan terpadat dan selesaikan validasi OCR e-KTP tambahan untuk memastikan pertumbuhan dukungan konsisten +8% setiap pekan.',
    topKelurahan: [
      { nama: 'Sumur Batu', suara: 2290, persen: 61 },
      { nama: 'Cempaka Baru', suara: 2040, persen: 58 },
      { nama: 'Utan Panjang', suara: 1780, persen: 54 },
      { nama: 'Harapan Mulya', suara: 1530, persen: 50 },
    ],
  },
  {
    id: 'menteng',
    nama: 'Menteng',
    kota: 'Jakarta Pusat',
    zone: 'hijau',
    kelurahanCount: 5,
    dukungan: 8160,
    target: 10200,
    dpt: 31800,
    saksiTerpasang: 112,
    saksiTotal: 116,
    c1MasukPct: 87,
    relawanAktif: 104,
    pinX: 332,
    pinY: 318,
    polygon: '250,274 412,278 424,352 332,374 252,348',
    strategi:
      'Basis kuat stabil dengan partisipasi saksi tinggi (96%). Fokus menjaga soliditas relawan, verifikasi ganda daftar pemilih lansia, dan pengamanan suara di TPS inti.',
    topKelurahan: [
      { nama: 'Menteng', suara: 2450, persen: 84 },
      { nama: 'Pegangsaan', suara: 2110, persen: 80 },
      { nama: 'Gondangdia', suara: 1860, persen: 78 },
      { nama: 'Cikini', suara: 1740, persen: 76 },
    ],
  },
  {
    id: 'cakung',
    nama: 'Cakung',
    kota: 'Jakarta Timur',
    zone: 'kuning',
    kelurahanCount: 7,
    dukungan: 6200,
    target: 11200,
    dpt: 46500,
    saksiTerpasang: 122,
    saksiTotal: 169,
    c1MasukPct: 61,
    relawanAktif: 91,
    pinX: 604,
    pinY: 338,
    polygon: '496,258 648,256 686,342 632,402 522,384 484,322',
    strategi:
      'Maksimalkan kekuatan jaringan relawan industri & keluarga di Penggilingan dan Pulo Gebang. Tambahkan 20 saksi cadangan untuk mempercepat input C1 di TPS besar.',
    topKelurahan: [
      { nama: 'Penggilingan', suara: 1920, persen: 57 },
      { nama: 'Pulo Gebang', suara: 1710, persen: 54 },
      { nama: 'Cakung Timur', suara: 1380, persen: 51 },
      { nama: 'Rawa Terate', suara: 1190, persen: 49 },
    ],
  },
  {
    id: 'kebayoran-baru',
    nama: 'Kebayoran Baru',
    kota: 'Jakarta Selatan',
    zone: 'hijau',
    kelurahanCount: 10,
    dukungan: 9210,
    target: 11500,
    dpt: 38900,
    saksiTerpasang: 136,
    saksiTotal: 141,
    c1MasukPct: 88,
    relawanAktif: 128,
    pinX: 198,
    pinY: 386,
    polygon: '96,320 250,318 282,408 214,446 118,432 82,374',
    strategi:
      'Pertahankan keunggulan elektoral dengan komunikasi berbasis program kerja dan aktivasi relawan digital di kalangan profesional serta komunitas lokal.',
    topKelurahan: [
      { nama: 'Senayan', suara: 2560, persen: 83 },
      { nama: 'Selong', suara: 2310, persen: 81 },
      { nama: 'Kramat Pela', suara: 2210, persen: 79 },
      { nama: 'Gandaria Utara', suara: 2130, persen: 77 },
    ],
  },
  {
    id: 'tebet',
    nama: 'Tebet',
    kota: 'Jakarta Selatan',
    zone: 'hijau',
    kelurahanCount: 7,
    dukungan: 10180,
    target: 12400,
    dpt: 42300,
    saksiTerpasang: 149,
    saksiTotal: 154,
    c1MasukPct: 90,
    relawanAktif: 139,
    pinX: 404,
    pinY: 392,
    polygon: '312,358 476,346 502,426 420,458 318,442 292,396',
    strategi:
      'Salah satu benteng suara paling solid. Jaga momentum dengan pertemuan silaturahmi H-7, pengawalan logistik TPS tepat waktu, dan tabulasi cepat via Offline Sync.',
    topKelurahan: [
      { nama: 'Tebet Barat', suara: 2940, persen: 85 },
      { nama: 'Tebet Timur', suara: 2780, persen: 82 },
      { nama: 'Manggarai', suara: 2410, persen: 79 },
      { nama: 'Bukit Duri', suara: 2050, persen: 76 },
    ],
  },
  {
    id: 'cilandak',
    nama: 'Cilandak',
    kota: 'Jakarta Selatan',
    zone: 'hijau',
    kelurahanCount: 5,
    dukungan: 9650,
    target: 11800,
    dpt: 40100,
    saksiTerpasang: 140,
    saksiTotal: 146,
    c1MasukPct: 86,
    relawanAktif: 132,
    pinX: 292,
    pinY: 486,
    polygon: '188,450 384,452 406,518 294,540 198,520 176,478',
    strategi:
      'Basis kuat selatan dengan tingkat verifikasi OCR tinggi. Fokus penguatan komunikasi pintu ke pintu untuk memastikan tingkat kehadiran pemilih pendukung mencapai > 88%.',
    topKelurahan: [
      { nama: 'Cilandak Barat', suara: 2890, persen: 84 },
      { nama: 'Cipete Selatan', suara: 2510, persen: 81 },
      { nama: 'Lebak Bulus', suara: 2280, persen: 79 },
      { nama: 'Pondok Labu', suara: 1970, persen: 77 },
    ],
  },
];

const ZONE_META: Record<
  ZoneType,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    fill: string;
    fillActive: string;
    stroke: string;
    pinColor: string;
    heatColor: string;
    boxClass: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  hijau: {
    label: 'Zona Hijau (Basis Kuat)',
    shortLabel: 'Zona Hijau',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    fill: 'rgba(16, 185, 129, 0.28)',
    fillActive: 'rgba(16, 185, 129, 0.56)',
    stroke: '#10B981',
    pinColor: '#059669',
    heatColor: 'rgba(16, 185, 129, 0.65)',
    boxClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    icon: CheckCircle2,
  },
  kuning: {
    label: 'Zona Kuning (Imbang)',
    shortLabel: 'Zona Kuning',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    fill: 'rgba(245, 158, 11, 0.28)',
    fillActive: 'rgba(245, 158, 11, 0.56)',
    stroke: '#F59E0B',
    pinColor: '#D97706',
    heatColor: 'rgba(245, 158, 11, 0.65)',
    boxClass: 'bg-amber-50 border-amber-200 text-amber-950',
    icon: Activity,
  },
  merah: {
    label: 'Zona Merah (Prioritas)',
    shortLabel: 'Zona Merah',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    fill: 'rgba(244, 63, 94, 0.28)',
    fillActive: 'rgba(244, 63, 94, 0.56)',
    stroke: '#F43F5E',
    pinColor: '#E11D48',
    heatColor: 'rgba(244, 63, 94, 0.72)',
    boxClass: 'bg-rose-50 border-rose-200 text-rose-950',
    icon: ShieldAlert,
  },
};

export const PetaSuaraGisPage: React.FC<PetaSuaraGisPageProps> = ({
  onBackHome,
  onSelectProductPage,
  onOpenLogin,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'semua' | ZoneType>('semua');
  const [mapMode, setMapMode] = useState<'sebaran' | 'heatmap'>('sebaran');
  const [selectedId, setSelectedId] = useState<string>('kelapa-gading');
  const [hoveredRegion, setHoveredRegion] = useState<GisRegion | null>(null);

  const summary = useMemo(() => {
    const totalKec = DUMMY_GIS_REGIONS.length;
    const totalKel = DUMMY_GIS_REGIONS.reduce((acc, r) => acc + r.kelurahanCount, 0);
    const hijau = DUMMY_GIS_REGIONS.filter((r) => r.zone === 'hijau');
    const kuning = DUMMY_GIS_REGIONS.filter((r) => r.zone === 'kuning');
    const merah = DUMMY_GIS_REGIONS.filter((r) => r.zone === 'merah');
    return {
      totalKec,
      totalKel,
      hijauCount: hijau.length,
      hijauSuara: hijau.reduce((acc, r) => acc + r.dukungan, 0),
      kuningCount: kuning.length,
      kuningSuara: kuning.reduce((acc, r) => acc + r.dukungan, 0),
      merahCount: merah.length,
      merahSuara: merah.reduce((acc, r) => acc + r.dukungan, 0),
    };
  }, []);

  const visibleRegions = useMemo(() => {
    if (zoneFilter === 'semua') return DUMMY_GIS_REGIONS;
    return DUMMY_GIS_REGIONS.filter((r) => r.zone === zoneFilter);
  }, [zoneFilter]);

  const selectedRegion = useMemo(
    () =>
      DUMMY_GIS_REGIONS.find((r) => r.id === selectedId) || DUMMY_GIS_REGIONS[0],
    [selectedId]
  );

  const selectedMeta = ZONE_META[selectedRegion.zone];
  const SelectedIcon = selectedMeta.icon;
  const capaianPct = Math.min(
    100,
    Math.round((selectedRegion.dukungan / Math.max(1, selectedRegion.target)) * 100)
  );
  const saksiPct = Math.min(
    100,
    Math.round((selectedRegion.saksiTerpasang / Math.max(1, selectedRegion.saksiTotal)) * 100)
  );

  const handleSelectZoneFilter = (zone: 'semua' | ZoneType) => {
    setZoneFilter(zone);
    if (zone !== 'semua') {
      const currentMatch = DUMMY_GIS_REGIONS.find((r) => r.id === selectedId);
      if (currentMatch && currentMatch.zone !== zone) {
        const firstInZone = DUMMY_GIS_REGIONS.find((r) => r.zone === zone);
        if (firstInZone) setSelectedId(firstInZone.id);
      }
    }
  };

  return (
    <motion.div
      key="peta-suara-gis-page"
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
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#064E3B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
            <div className="hidden md:block h-5 w-px bg-slate-200" />
            <ProductPillSwitcher active="peta-suara" onSelect={onSelectProductPage} />
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              100% Data Dummy
            </span>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#064E3B] hover:bg-[#0E7490] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login Sistem</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hero Emerald-Teal GIS */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#0B5F63] to-[#0E7490] text-white border-b-4 border-emerald-300/70">
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(167,243,208,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(167,243,208,0.35) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-18 space-y-6">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-emerald-200/40 text-emerald-100 text-xs font-bold uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5" />
              PEMETAAN GEOSPASIAL INTERAKTIF &bull; DATA DUMMY
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
              Peta Kantong Suara (GIS) Interaktif
            </h1>
            <p className="text-base sm:text-lg text-emerald-50/90 leading-relaxed">
              Pantau sebaran kekuatan dukungan di setiap kecamatan dan kelurahan secara visual.
              Klik wilayah pada peta untuk membaca analisis saksi TPS, progres C1 Plano, serta
              rekomendasi strategi lapangan.
            </p>
          </div>

          {/* 4 Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                Total Wilayah
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.totalKec} suffix=" Kec" durationMs={1150} />
              </div>
              <div className="text-xs text-emerald-100/90 font-medium">
                <AnimatedNumberCounter value={summary.totalKel} suffix=" Kelurahan Terpetakan" durationMs={1200} />
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-500/20 backdrop-blur-sm border border-emerald-300/40 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Zona Hijau (Kuat)
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.hijauCount} suffix=" Wilayah" durationMs={1150} />
              </div>
              <div className="text-xs text-emerald-100 font-semibold font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.hijauSuara} suffix=" Suara" durationMs={1250} />
              </div>
            </div>

            <div className="rounded-2xl bg-amber-500/20 backdrop-blur-sm border border-amber-300/45 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                Zona Kuning (Imbang)
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.kuningCount} suffix=" Wilayah" durationMs={1150} />
              </div>
              <div className="text-xs text-amber-100 font-semibold font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.kuningSuara} suffix=" Suara" durationMs={1250} />
              </div>
            </div>

            <div className="rounded-2xl bg-rose-500/20 backdrop-blur-sm border border-rose-300/45 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Zona Merah (Prioritas)
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.merahCount} suffix=" Wilayah" durationMs={1150} />
              </div>
              <div className="text-xs text-rose-100 font-semibold font-mono tabular-nums">
                <AnimatedNumberCounter value={summary.merahSuara} suffix=" Suara" durationMs={1250} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Controls Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'semua' as const, label: 'Semua Zona', count: summary.totalKec },
              { key: 'hijau' as const, label: 'Zona Hijau (Kuat)', count: summary.hijauCount },
              { key: 'kuning' as const, label: 'Zona Kuning (Imbang)', count: summary.kuningCount },
              { key: 'merah' as const, label: 'Zona Merah (Prioritas)', count: summary.merahCount },
            ].map((pill) => {
              const active = zoneFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => handleSelectZoneFilter(pill.key)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? pill.key === 'hijau'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : pill.key === 'kuning'
                        ? 'bg-amber-500 text-white border-amber-500'
                        : pill.key === 'merah'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-white text-slate-500'
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setMapMode('sebaran')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mapMode === 'sebaran'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Peta Sebaran</span>
            </button>
            <button
              type="button"
              onClick={() => setMapMode('heatmap')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                mapMode === 'heatmap'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Peta Panas (Heatmap)</span>
            </button>
          </div>
        </div>

        {/* 62% Map / 38% Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive SVG GIS Map */}
          <div className="lg:col-span-7 xl:col-span-8 bg-[#0A1F2C] rounded-3xl border border-emerald-500/30 shadow-xl overflow-hidden relative">
            <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#071822]">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Simulasi Peta Wilayah DKI Jakarta &bull; 12 Kecamatan</span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Kuat
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Imbang
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Prioritas
                </span>
              </div>
            </div>

            <div className="relative p-3 sm:p-5">
              <svg
                viewBox="0 0 740 580"
                className="w-full h-auto block select-none"
                role="img"
                aria-label="Peta interaktif kantong suara GIS 12 kecamatan data dummy"
              >
                <defs>
                  <pattern
                    id="gisGrid"
                    width="36"
                    height="36"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 36 0 L 0 0 0 36"
                      fill="none"
                      stroke="rgba(56,189,248,0.09)"
                      strokeWidth="1"
                    />
                  </pattern>
                  <radialGradient id="heatHijau">
                    <stop offset="0%" stopColor="rgba(16,185,129,0.75)" />
                    <stop offset="60%" stopColor="rgba(16,185,129,0.22)" />
                    <stop offset="100%" stopColor="rgba(16,185,129,0)" />
                  </radialGradient>
                  <radialGradient id="heatKuning">
                    <stop offset="0%" stopColor="rgba(245,158,11,0.78)" />
                    <stop offset="60%" stopColor="rgba(245,158,11,0.24)" />
                    <stop offset="100%" stopColor="rgba(245,158,11,0)" />
                  </radialGradient>
                  <radialGradient id="heatMerah">
                    <stop offset="0%" stopColor="rgba(244,63,94,0.82)" />
                    <stop offset="60%" stopColor="rgba(244,63,94,0.26)" />
                    <stop offset="100%" stopColor="rgba(244,63,94,0)" />
                  </radialGradient>
                </defs>

                {/* Water backdrop & coordinate grid */}
                <rect x="0" y="0" width="740" height="580" rx="18" fill="#0D2636" />
                <rect x="0" y="0" width="740" height="580" rx="18" fill="url(#gisGrid)" />

                {/* Coastline banner label */}
                <text
                  x="370"
                  y="38"
                  textAnchor="middle"
                  fill="rgba(125,211,252,0.5)"
                  fontSize="11"
                  fontWeight="700"
                  letterSpacing="3"
                >
                  TELUK JAKARTA &bull; AREA SIMULASI GIS
                </text>

                {/* Subtle coastline divider */}
                <path
                  d="M 28 70 Q 180 42 360 52 T 712 68"
                  fill="none"
                  stroke="rgba(56,189,248,0.26)"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />

                {/* Region Polygons */}
                {DUMMY_GIS_REGIONS.map((region) => {
                  const meta = ZONE_META[region.zone];
                  const isSelected = region.id === selectedId;
                  const isDimmed = zoneFilter !== 'semua' && region.zone !== zoneFilter;
                  const heatGrad =
                    region.zone === 'hijau'
                      ? 'url(#heatHijau)'
                      : region.zone === 'kuning'
                      ? 'url(#heatKuning)'
                      : 'url(#heatMerah)';
                  const heatRadius = 48 + Math.round((region.dukungan / 12000) * 58);

                  return (
                    <g
                      key={region.id}
                      onClick={() => setSelectedId(region.id)}
                      onMouseEnter={() => setHoveredRegion(region)}
                      onMouseLeave={() => setHoveredRegion(null)}
                      style={{
                        cursor: 'pointer',
                        opacity: isDimmed ? 0.22 : 1,
                        transition: 'opacity 220ms ease',
                      }}
                    >
                      <polygon
                        points={region.polygon}
                        fill={
                          mapMode === 'heatmap'
                            ? 'rgba(15, 38, 54, 0.72)'
                            : isSelected
                            ? meta.fillActive
                            : meta.fill
                        }
                        stroke={isSelected ? '#FFFFFF' : meta.stroke}
                        strokeWidth={isSelected ? 3 : 1.5}
                        strokeLinejoin="round"
                      />

                      {mapMode === 'heatmap' && (
                        <circle
                          cx={region.pinX}
                          cy={region.pinY}
                          r={heatRadius}
                          fill={heatGrad}
                          pointerEvents="none"
                        />
                      )}

                      {isSelected && (
                        <circle
                          cx={region.pinX}
                          cy={region.pinY}
                          r={22}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="2"
                          opacity="0.7"
                        >
                          <animate
                            attributeName="r"
                            from="10"
                            to="32"
                            dur="1.6s"
                            repeatCount="indefinite"
                          />
                          <animate
                            attributeName="opacity"
                            from="0.9"
                            to="0"
                            dur="1.6s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}

                      <circle
                        cx={region.pinX}
                        cy={region.pinY}
                        r={isSelected ? 8 : 6}
                        fill={meta.pinColor}
                        stroke="#FFFFFF"
                        strokeWidth={isSelected ? 2.5 : 1.8}
                      />

                      <text
                        x={region.pinX}
                        y={region.pinY - 13}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={isSelected ? 12.5 : 10.5}
                        fontWeight={isSelected ? '800' : '700'}
                        style={{
                          paintOrder: 'stroke',
                          stroke: 'rgba(7,24,34,0.88)',
                          strokeWidth: 3.5,
                        }}
                      >
                        {region.nama}
                      </text>
                      <text
                        x={region.pinX}
                        y={region.pinY + 21}
                        textAnchor="middle"
                        fill="rgba(226,232,240,0.92)"
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="ui-monospace, monospace"
                        style={{
                          paintOrder: 'stroke',
                          stroke: 'rgba(7,24,34,0.85)',
                          strokeWidth: 3,
                        }}
                      >
                        {region.dukungan.toLocaleString('id-ID')}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Floating Hover Tooltip */}
              {hoveredRegion && (
                <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute bottom-7 left-7 bg-slate-950/92 backdrop-blur-md text-white px-4 py-2.5 rounded-2xl border border-white/20 shadow-xl">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: ZONE_META[hoveredRegion.zone].pinColor }}
                  />
                  <div className="text-xs">
                    <div className="font-extrabold">
                      {hoveredRegion.nama} &bull; {hoveredRegion.kota}
                    </div>
                    <div className="text-slate-300 font-mono tabular-nums">
                      {hoveredRegion.dukungan.toLocaleString('id-ID')} suara &bull; C1{' '}
                      {hoveredRegion.c1MasukPct}%
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 bg-[#071822] border-t border-white/10 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
              <span>Klik wilayah kecamatan pada peta untuk memuat analisis detail.</span>
              <span className="font-mono text-emerald-300">
                Mode: {mapMode === 'heatmap' ? 'Peta Panas (Heatmap)' : 'Peta Sebaran Wilayah'}
              </span>
            </div>
          </div>

          {/* Right Dynamic Detail Panel */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-gradient-to-br from-slate-50 to-white space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {selectedRegion.kota}
                  </div>
                  <h2 className="text-2xl font-extrabold text-slate-900 leading-tight mt-0.5">
                    {selectedRegion.nama}
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${selectedMeta.badgeClass}`}
                >
                  <SelectedIcon className="w-3.5 h-3.5" />
                  {selectedMeta.shortLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Dukungan</div>
                  <div className="text-base font-black text-slate-900 font-mono tabular-nums mt-0.5">
                    <AnimatedNumberCounter
                      value={selectedRegion.dukungan}
                      replayKey={selectedRegion.id}
                      durationMs={900}
                    />
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Target DPT</div>
                  <div className="text-base font-black text-slate-900 font-mono tabular-nums mt-0.5">
                    <AnimatedNumberCounter
                      value={selectedRegion.target}
                      replayKey={selectedRegion.id}
                      durationMs={900}
                    />
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Capaian</div>
                  <div className="text-base font-black text-[#064E3B] font-mono tabular-nums mt-0.5">
                    <AnimatedNumberCounter
                      value={capaianPct}
                      suffix="%"
                      replayKey={selectedRegion.id}
                      durationMs={900}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-5">
              {/* TPS & C1 Progress */}
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-teal-600" />
                      Cakupan Saksi TPS
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {selectedRegion.saksiTerpasang}/{selectedRegion.saksiTotal} TPS ({saksiPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-600 to-cyan-500 rounded-full transition-all duration-500"
                      style={{ width: `${saksiPct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 inline-flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                      Progres Verifikasi C1 Plano
                    </span>
                    <span className="font-mono text-slate-900 tabular-nums">
                      {selectedRegion.c1MasukPct}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 rounded-full transition-all duration-500"
                      style={{ width: `${selectedRegion.c1MasukPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Top Kelurahan Breakdown */}
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                    Sebaran Kelurahan Teratas
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {selectedRegion.relawanAktif} relawan aktif
                  </span>
                </div>
                <div className="space-y-2.5">
                  {selectedRegion.topKelurahan.map((kel) => (
                    <div key={kel.nama} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{kel.nama}</span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          {kel.suara.toLocaleString('id-ID')} ({kel.persen}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            selectedRegion.zone === 'hijau'
                              ? 'bg-emerald-500'
                              : selectedRegion.zone === 'kuning'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${kel.persen}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Rekomendasi Strategi Lapangan */}
              <div className={`rounded-2xl border p-4 space-y-1.5 ${selectedMeta.boxClass}`}>
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                  <Target className="w-3.5 h-3.5" />
                  Rekomendasi Strategi Lapangan
                </div>
                <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                  {selectedRegion.strategi}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Summary Table */}
        <div className="space-y-4 pt-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <NusantaraSectionBadge>Ringkasan Wilayah</NusantaraSectionBadge>
              <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
                Tabel Komparasi 12 Kecamatan (Data Dummy)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectProductPage('dashboard')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E7490] hover:text-[#064E3B] cursor-pointer"
            >
              <span>Lihat Simulasi Dashboard Center</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <NusantaraTitleDivider align="left" />

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="py-3.5 px-4">Kecamatan</th>
                    <th className="py-3.5 px-4">Kota</th>
                    <th className="py-3.5 px-4">Status Zona</th>
                    <th className="py-3.5 px-4 text-right">Dukungan</th>
                    <th className="py-3.5 px-4 text-right">Target</th>
                    <th className="py-3.5 px-4 text-right">Saksi TPS</th>
                    <th className="py-3.5 px-4 text-right">C1 Plano</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRegions.map((row) => {
                    const meta = ZONE_META[row.zone];
                    const isSelected = row.id === selectedId;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setSelectedId(row.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.pinColor }}
                            />
                            {row.nama}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{row.kota}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                          >
                            {meta.shortLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {row.dukungan.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-600 tabular-nums">
                          {row.target.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                          {row.saksiTerpasang}/{row.saksiTotal}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-[#064E3B] tabular-nums">
                          {row.c1MasukPct}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
