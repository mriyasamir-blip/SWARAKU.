import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  Flame,
  Info,
  Layers,
  LogIn,
  MapPin,
  RotateCcw,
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
import { SwarakuMapsProvider } from '../maps/SwarakuMapsProvider';

interface PetaSuaraGisPageProps {
  onBackHome: () => void;
  onSelectProductPage: (page: ProductPageKey) => void;
  onOpenLogin: () => void;
}

type ZoneType = 'hijau' | 'kuning' | 'merah';
type OverlayMode = 'sebaran' | 'heatmap';
type EmbedMapType = 'm' | 'k';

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
  lat: number;
  lng: number;
  kelurahanCount: number;
  dukungan: number;
  target: number;
  saksiTerpasang: number;
  saksiTotal: number;
  tpsPct: number;
  c1MasukPct: number;
  relawanAktif: number;
  strategi: string;
  topKelurahan: KelurahanBreakdown[];
}

const JAKARTA_CENTER = { lat: -6.1754, lng: 106.8272 };
const JAKARTA_DEFAULT_ZOOM = 11;
const REGION_FOCUS_ZOOM = 13;
const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// 100% DATA DUMMY STATIS — TIDAK TERHUBUNG KE FIREBASE FIRESTORE
// Total: 10 Kecamatan DKI Jakarta • Hijau: 4 (30.300) • Kuning: 3 (15.560) • Merah: 3 (8.640)
const DUMMY_GIS_REGIONS: GisRegion[] = [
  // Zona Hijau (Basis Kuat — #10B981)
  {
    id: 'penjaringan',
    nama: 'Penjaringan',
    kota: 'Jakarta Utara',
    zone: 'hijau',
    lat: -6.1176,
    lng: 106.7846,
    kelurahanCount: 5,
    dukungan: 8420,
    target: 10200,
    saksiTerpasang: 161,
    saksiTotal: 175,
    tpsPct: 92,
    c1MasukPct: 89,
    relawanAktif: 128,
    strategi:
      'Pertahankan dominasi basis kuat: kunci loyalitas pemilih di RW padat Pejagalan & Pluit, siagakan saksi cadangan TPS, dan jadwalkan penguatan logistik H-3.',
    topKelurahan: [
      { nama: 'Pejagalan', suara: 2480, persen: 84 },
      { nama: 'Pluit', suara: 2150, persen: 78 },
      { nama: 'Kapuk Muara', suara: 1960, persen: 72 },
      { nama: 'Penjaringan', suara: 1830, persen: 68 },
    ],
  },
  {
    id: 'tanjung-priok',
    nama: 'Tanjung Priok',
    kota: 'Jakarta Utara',
    zone: 'hijau',
    lat: -6.1321,
    lng: 106.8715,
    kelurahanCount: 7,
    dukungan: 7890,
    target: 9800,
    saksiTerpasang: 148,
    saksiTotal: 168,
    tpsPct: 88,
    c1MasukPct: 86,
    relawanAktif: 114,
    strategi:
      'Basis solid pesisir: optimalkan jaringan komunitas pekerja dan majelis taklim setempat, serta lakukan verifikasi akhir formulir C1 pada 20 TPS terakhir.',
    topKelurahan: [
      { nama: 'Sunter Agung', suara: 2180, persen: 81 },
      { nama: 'Sunter Jaya', suara: 1940, persen: 75 },
      { nama: 'Kebon Bawang', suara: 1910, persen: 71 },
      { nama: 'Warakas', suara: 1860, persen: 69 },
    ],
  },
  {
    id: 'kelapa-gading',
    nama: 'Kelapa Gading',
    kota: 'Jakarta Utara',
    zone: 'hijau',
    lat: -6.1574,
    lng: 106.906,
    kelurahanCount: 3,
    dukungan: 7150,
    target: 9100,
    saksiTerpasang: 112,
    saksiTotal: 132,
    tpsPct: 85,
    c1MasukPct: 83,
    relawanAktif: 96,
    strategi:
      'Perkuat kampanye digital terarah bagi segmen keluarga & profesional muda, sambil menjaga kecepatan pelaporan real-time koordinator TPS di tiga kelurahan.',
    topKelurahan: [
      { nama: 'Kelapa Gading Timur', suara: 2640, persen: 79 },
      { nama: 'Kelapa Gading Barat', suara: 2390, persen: 74 },
      { nama: 'Pegangsaan Dua', suara: 2120, persen: 69 },
    ],
  },
  {
    id: 'kemayoran',
    nama: 'Kemayoran',
    kota: 'Jakarta Pusat',
    zone: 'hijau',
    lat: -6.1618,
    lng: 106.8548,
    kelurahanCount: 8,
    dukungan: 6840,
    target: 8900,
    saksiTerpasang: 129,
    saksiTotal: 154,
    tpsPct: 84,
    c1MasukPct: 81,
    relawanAktif: 102,
    strategi:
      'Jaga konsistensi suara di kantong permukiman padat: selaraskan jadwal tatap muka tokoh RW dengan tim relawan muda dan tuntaskan 25 saksi TPS tersisa.',
    topKelurahan: [
      { nama: 'Utan Panjang', suara: 1920, persen: 77 },
      { nama: 'Harapan Mulia', suara: 1780, persen: 73 },
      { nama: 'Serdang', suara: 1630, persen: 68 },
      { nama: 'Sumur Batu', suara: 1510, persen: 64 },
    ],
  },

  // Zona Kuning (Perlu Penguatan — #F59E0B)
  {
    id: 'menteng',
    nama: 'Menteng',
    kota: 'Jakarta Pusat',
    zone: 'kuning',
    lat: -6.195,
    lng: 106.8322,
    kelurahanCount: 5,
    dukungan: 5120,
    target: 8600,
    saksiTerpasang: 84,
    saksiTotal: 124,
    tpsPct: 68,
    c1MasukPct: 66,
    relawanAktif: 74,
    strategi:
      'Wilayah kompetitif dengan pemilih rasional: fokuskan dialog kebijakan perkotaan, tingkatkan komunikasi komunitas lokal, dan tambah 40 saksi TPS baru.',
    topKelurahan: [
      { nama: 'Kebon Sirih', suara: 1460, persen: 58 },
      { nama: 'Menteng', suara: 1320, persen: 54 },
      { nama: 'Pegangsaan', suara: 1210, persen: 49 },
      { nama: 'Cikini', suara: 1130, persen: 46 },
    ],
  },
  {
    id: 'tebet',
    nama: 'Tebet',
    kota: 'Jakarta Selatan',
    zone: 'kuning',
    lat: -6.2297,
    lng: 106.8505,
    kelurahanCount: 7,
    dukungan: 5480,
    target: 9400,
    saksiTerpasang: 96,
    saksiTotal: 148,
    tpsPct: 65,
    c1MasukPct: 63,
    relawanAktif: 82,
    strategi:
      'Perlu dorongan konversi pemilih mengambang: aktifkan forum warga lintas generasi dan optimalkan kunjungan door-to-door di Bukit Duri serta Manggarai.',
    topKelurahan: [
      { nama: 'Manggarai', suara: 1540, persen: 56 },
      { nama: 'Bukit Duri', suara: 1420, persen: 52 },
      { nama: 'Tebet Timur', suara: 1310, persen: 48 },
      { nama: 'Tebet Barat', suara: 1210, persen: 44 },
    ],
  },
  {
    id: 'kebayoran-baru',
    nama: 'Kebayoran Baru',
    kota: 'Jakarta Selatan',
    zone: 'kuning',
    lat: -6.2442,
    lng: 106.7989,
    kelurahanCount: 10,
    dukungan: 4960,
    target: 8800,
    saksiTerpasang: 88,
    saksiTotal: 140,
    tpsPct: 63,
    c1MasukPct: 60,
    relawanAktif: 71,
    strategi:
      'Perkuat koordinasi simpul relawan RT/RW dan tingkatkan kehadiran program layanan aspirasi warga agar suara mengambang bergeser ke zona hijau.',
    topKelurahan: [
      { nama: 'Gandaria Utara', suara: 1390, persen: 54 },
      { nama: 'Pulo', suara: 1280, persen: 50 },
      { nama: 'Kramat Pela', suara: 1180, persen: 45 },
      { nama: 'Cipete Utara', suara: 1110, persen: 42 },
    ],
  },

  // Zona Merah (Prioritas Penetrasi — #EF4444)
  {
    id: 'cilandak',
    nama: 'Cilandak',
    kota: 'Jakarta Selatan',
    zone: 'merah',
    lat: -6.2869,
    lng: 106.7972,
    kelurahanCount: 5,
    dukungan: 2840,
    target: 8200,
    saksiTerpasang: 56,
    saksiTotal: 136,
    tpsPct: 41,
    c1MasukPct: 39,
    relawanAktif: 45,
    strategi:
      'Prioritas penetrasi: bentuk satgas relawan baru di Lebak Bulus & Pondok Labu, percepat perekrutan 80 saksi TPS, dan intensifkan sosialisasi tatap muka.',
    topKelurahan: [
      { nama: 'Lebak Bulus', suara: 820, persen: 34 },
      { nama: 'Pondok Labu', suara: 760, persen: 31 },
      { nama: 'Cilandak Barat', suara: 670, persen: 27 },
      { nama: 'Cipete Selatan', suara: 590, persen: 24 },
    ],
  },
  {
    id: 'cakung',
    nama: 'Cakung',
    kota: 'Jakarta Timur',
    zone: 'merah',
    lat: -6.1856,
    lng: 106.9437,
    kelurahanCount: 7,
    dukungan: 3190,
    target: 9600,
    saksiTerpasang: 68,
    saksiTotal: 178,
    tpsPct: 38,
    c1MasukPct: 36,
    relawanAktif: 52,
    strategi:
      'Wilayah padat prioritas tinggi: perluasan jaringan korcam & koordinator RW wajib dipercepat, termasuk target penambahan 110 saksi TPS di Penggilingan & Pulo Gebang.',
    topKelurahan: [
      { nama: 'Penggilingan', suara: 940, persen: 32 },
      { nama: 'Pulo Gebang', suara: 860, persen: 29 },
      { nama: 'Cakung Timur', suara: 730, persen: 25 },
      { nama: 'Ujung Menteng', suara: 660, persen: 22 },
    ],
  },
  {
    id: 'kembangan',
    nama: 'Kembangan',
    kota: 'Jakarta Barat',
    zone: 'merah',
    lat: -6.1912,
    lng: 106.7405,
    kelurahanCount: 6,
    dukungan: 2610,
    target: 7900,
    saksiTerpasang: 50,
    saksiTotal: 142,
    tpsPct: 35,
    c1MasukPct: 33,
    relawanAktif: 41,
    strategi:
      'Fokus pemulihan jangkauan barat: tambah 30 relawan lapangan berbasis domisili, petakan ulang TPS kosong, dan jadwalkan konsolidasi rutin di Meruya Utara & Joglo.',
    topKelurahan: [
      { nama: 'Meruya Utara', suara: 760, persen: 31 },
      { nama: 'Joglo', suara: 690, persen: 28 },
      { nama: 'Srengseng', suara: 610, persen: 24 },
      { nama: 'Kembangan Utara', suara: 550, persen: 21 },
    ],
  },
];

const ZONE_META: Record<
  ZoneType,
  {
    label: string;
    shortLabel: string;
    hex: string;
    strokeHex: string;
    badgeClass: string;
    boxClass: string;
    barClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  hijau: {
    label: 'Zona Hijau (Basis Kuat)',
    shortLabel: 'Basis Kuat',
    hex: '#10B981',
    strokeHex: '#047857',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    boxClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    barClass: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  kuning: {
    label: 'Zona Kuning (Perlu Penguatan)',
    shortLabel: 'Perlu Penguatan',
    hex: '#F59E0B',
    strokeHex: '#B45309',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    boxClass: 'bg-amber-50 border-amber-200 text-amber-950',
    barClass: 'bg-amber-500',
    icon: Activity,
  },
  merah: {
    label: 'Zona Merah (Prioritas Penetrasi)',
    shortLabel: 'Prioritas Penetrasi',
    hex: '#EF4444',
    strokeHex: '#B91C1C',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    boxClass: 'bg-rose-50 border-rose-200 text-rose-950',
    barClass: 'bg-rose-500',
    icon: ShieldAlert,
  },
};

function getRegionCircleRadius(dukungan: number, isSelected: boolean): number {
  const minVote = 2600;
  const maxVote = 8500;
  const ratio = Math.min(1, Math.max(0, (dukungan - minVote) / (maxVote - minVote)));
  const base = 1400 + ratio * 600; // 1.400m – 2.000m
  return Math.round(isSelected ? base * 1.1 : base);
}

interface GoogleCircleInstance {
  setMap: (map: unknown) => void;
  addListener: (eventName: string, handler: () => void) => void;
}

interface GoogleLatLngBoundsInstance {
  extend: (point: { lat: number; lng: number }) => void;
}

interface GoogleMapsRuntime {
  Circle?: new (options: Record<string, unknown>) => GoogleCircleInstance;
  LatLngBounds?: new () => GoogleLatLngBoundsInstance;
}

function getGoogleMapsRuntime(): GoogleMapsRuntime | null {
  if (typeof window === 'undefined') return null;
  const g = (window as unknown as { google?: { maps?: GoogleMapsRuntime } }).google;
  return g?.maps || null;
}

interface ZoneCircleOverlayProps {
  region: GisRegion;
  isSelected: boolean;
  overlayMode: OverlayMode;
  onSelect: () => void;
}

const ZoneCircleOverlay: React.FC<ZoneCircleOverlayProps> = ({
  region,
  isSelected,
  overlayMode,
  onSelect,
}) => {
  const map = useMap();
  const circlesRef = useRef<GoogleCircleInstance[]>([]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const mapsRuntime = getGoogleMapsRuntime();
    if (!map || !mapsRuntime?.Circle) {
      return;
    }

    // Bersihkan circle lama sebelum menggambar ulang
    circlesRef.current.forEach((c) => c.setMap(null));
    circlesRef.current = [];

    const CircleCtor = mapsRuntime.Circle;
    const meta = ZONE_META[region.zone];
    const center = { lat: region.lat, lng: region.lng };
    const baseRadius = getRegionCircleRadius(region.dukungan, isSelected);
    const created: GoogleCircleInstance[] = [];

    if (overlayMode === 'heatmap') {
      const intensity = Math.min(1, Math.max(0.45, region.dukungan / 8420));
      const rings = [
        { scale: 1.75, fillOpacity: 0.14 * intensity, strokeOpacity: 0, strokeWeight: 0, zIndex: 1 },
        { scale: 1.25, fillOpacity: 0.24 * intensity, strokeOpacity: 0.35, strokeWeight: 1, zIndex: 2 },
        {
          scale: 0.72,
          fillOpacity: 0.42 * intensity,
          strokeOpacity: isSelected ? 0.95 : 0.65,
          strokeWeight: isSelected ? 2.5 : 1.5,
          zIndex: 3,
        },
      ];

      rings.forEach((ring) => {
        const circle = new CircleCtor({
          map,
          center,
          radius: Math.round(baseRadius * ring.scale),
          fillColor: meta.hex,
          fillOpacity: ring.fillOpacity,
          strokeColor: meta.strokeHex,
          strokeOpacity: ring.strokeOpacity,
          strokeWeight: ring.strokeWeight,
          clickable: true,
          zIndex: ring.zIndex,
        });
        circle.addListener('click', () => onSelectRef.current());
        created.push(circle);
      });
    } else {
      const circle = new CircleCtor({
        map,
        center,
        radius: baseRadius,
        fillColor: meta.hex,
        fillOpacity: isSelected ? 0.32 : 0.24,
        strokeColor: isSelected ? '#0F172A' : meta.strokeHex,
        strokeOpacity: isSelected ? 0.95 : 0.85,
        strokeWeight: isSelected ? 2.5 : 1.5,
        clickable: true,
        zIndex: isSelected ? 4 : 2,
      });
      circle.addListener('click', () => onSelectRef.current());
      created.push(circle);
    }

    circlesRef.current = created;

    return () => {
      created.forEach((c) => c.setMap(null));
      circlesRef.current = [];
    };
  }, [map, region.id, region.lat, region.lng, region.zone, region.dukungan, isSelected, overlayMode]);

  return null;
};

interface MapCameraControllerProps {
  visibleRegions: GisRegion[];
  zoneFilter: 'semua' | ZoneType;
  selectedRegion: GisRegion;
  selectionTick: number;
  resetTick: number;
}

const MapCameraController: React.FC<MapCameraControllerProps> = ({
  visibleRegions,
  zoneFilter,
  selectedRegion,
  selectionTick,
  resetTick,
}) => {
  const map = useMap();
  const prevFilterRef = useRef<'semua' | ZoneType>(zoneFilter);
  const prevSelectionTickRef = useRef<number>(selectionTick);
  const prevResetTickRef = useRef<number>(resetTick);

  // Fit bounds ketika filter zona berubah
  useEffect(() => {
    if (!map || prevFilterRef.current === zoneFilter) return;
    prevFilterRef.current = zoneFilter;

    const mapsRuntime = getGoogleMapsRuntime();
    if (visibleRegions.length === 0 || !mapsRuntime?.LatLngBounds) return;
    if (visibleRegions.length === 1) {
      map.panTo({ lat: visibleRegions[0].lat, lng: visibleRegions[0].lng });
      map.setZoom(REGION_FOCUS_ZOOM);
      return;
    }

    const bounds = new mapsRuntime.LatLngBounds();
    visibleRegions.forEach((r) => bounds.extend({ lat: r.lat, lng: r.lng }));
    map.fitBounds(bounds as never, { top: 56, right: 56, bottom: 56, left: 56 });
  }, [map, zoneFilter, visibleRegions]);

  // Pan & zoom ke kecamatan saat marker / baris tabel diklik
  useEffect(() => {
    if (!map || selectionTick === 0 || prevSelectionTickRef.current === selectionTick) return;
    prevSelectionTickRef.current = selectionTick;
    map.panTo({ lat: selectedRegion.lat, lng: selectedRegion.lng });
    map.setZoom(REGION_FOCUS_ZOOM);
  }, [map, selectedRegion.lat, selectedRegion.lng, selectionTick]);

  // Reset kamera ke tampilan awal DKI Jakarta
  useEffect(() => {
    if (!map || resetTick === 0 || prevResetTickRef.current === resetTick) return;
    prevResetTickRef.current = resetTick;
    map.panTo(JAKARTA_CENTER);
    map.setZoom(JAKARTA_DEFAULT_ZOOM);
  }, [map, resetTick]);

  return null;
};

interface EmbedMapFallbackProps {
  region: GisRegion;
  isOverview: boolean;
  embedMapType: EmbedMapType;
  onChangeEmbedMapType: (type: EmbedMapType) => void;
  onReset: () => void;
}

const EmbedMapFallback: React.FC<EmbedMapFallbackProps> = ({
  region,
  isOverview,
  embedMapType,
  onChangeEmbedMapType,
  onReset,
}) => {
  const queryCoord = isOverview
    ? `${JAKARTA_CENTER.lat},${JAKARTA_CENTER.lng}`
    : `${region.lat},${region.lng}`;
  const zoom = isOverview ? JAKARTA_DEFAULT_ZOOM : REGION_FOCUS_ZOOM;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(queryCoord)}&z=${zoom}&t=${embedMapType}&hl=id&output=embed`;

  return (
    <div className="relative w-full h-full bg-slate-100">
      <iframe
        title={isOverview ? 'Peta DKI Jakarta' : `Peta Google Maps Kecamatan ${region.nama}`}
        src={embedUrl}
        className="w-full h-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />

      {/* Kontrol Roadmap / Satelit & Reset untuk mode fallback iframe */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center rounded-lg bg-white/95 backdrop-blur-sm border border-slate-200 shadow-md p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => onChangeEmbedMapType('m')}
            className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
              embedMapType === 'm'
                ? 'bg-[#064E3B] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Peta
          </button>
          <button
            type="button"
            onClick={() => onChangeEmbedMapType('k')}
            className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
              embedMapType === 'k'
                ? 'bg-[#064E3B] text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Satelit
          </button>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/95 backdrop-blur-sm hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-md text-xs font-bold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#064E3B]" />
          <span>Reset Peta</span>
        </button>
      </div>

      {/* Catatan kecil mode cadangan Embed */}
      <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-10 flex items-center gap-2 px-3 py-2 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200 shadow-md text-[11px] text-slate-700">
        <Info className="w-3.5 h-3.5 text-[#0E7490] shrink-0" />
        <span>
          Menampilkan <strong>Google Maps Embed</strong> (mengikuti pilihan kecamatan).{' '}
          Aktifkan overlay zona penuh dengan konfigurasi Maps JavaScript API.
        </span>
      </div>
    </div>
  );
};

export const PetaSuaraGisPage: React.FC<PetaSuaraGisPageProps> = ({
  onBackHome,
  onSelectProductPage,
  onOpenLogin,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'semua' | ZoneType>('semua');
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('sebaran');
  const [selectedId, setSelectedId] = useState<string>(DUMMY_GIS_REGIONS[0].id);
  const [infoWindowOpen, setInfoWindowOpen] = useState<boolean>(false);
  const [selectionTick, setSelectionTick] = useState<number>(0);
  const [resetTick, setResetTick] = useState<number>(0);
  const [embedIsOverview, setEmbedIsOverview] = useState<boolean>(true);
  const [embedMapType, setEmbedMapType] = useState<EmbedMapType>('m');
  const mapCardRef = useRef<HTMLDivElement | null>(null);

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

  const handleSelectRegion = (region: GisRegion, scrollOnMobile: boolean) => {
    setSelectedId(region.id);
    setInfoWindowOpen(true);
    setEmbedIsOverview(false);
    setSelectionTick((prev) => prev + 1);

    if (scrollOnMobile && typeof window !== 'undefined' && window.innerWidth < 1024) {
      mapCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectZoneFilter = (zone: 'semua' | ZoneType) => {
    setZoneFilter(zone);
    setInfoWindowOpen(false);
    if (zone !== 'semua') {
      const currentMatch = DUMMY_GIS_REGIONS.find((r) => r.id === selectedId);
      if (currentMatch && currentMatch.zone !== zone) {
        const firstInZone = DUMMY_GIS_REGIONS.find((r) => r.zone === zone);
        if (firstInZone) {
          setSelectedId(firstInZone.id);
          setEmbedIsOverview(false);
        }
      }
    } else {
      setEmbedIsOverview(true);
    }
  };

  const handleResetMap = () => {
    setInfoWindowOpen(false);
    setEmbedIsOverview(true);
    setResetTick((prev) => prev + 1);
  };

  return (
    <motion.div
      key="peta-suara-gis-page"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/95"
    >
      {/* Top Quick Navigation Bar + Product Pill Switcher */}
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
              GOOGLE MAPS GEOSPASIAL INTERAKTIF &bull; DATA DUMMY
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
              Peta Kantong Suara (GIS) Interaktif
            </h1>
            <p className="text-base sm:text-lg text-emerald-50/90 leading-relaxed">
              Pantau sebaran kekuatan dukungan di 10 kecamatan DKI Jakarta secara langsung di atas
              peta Google Maps interaktif. Klik pin wilayah atau baris tabel untuk membaca analisis
              TPS, progres C1 Plano, dan rekomendasi strategi lapangan.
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
                <AnimatedNumberCounter value={summary.totalKec} suffix=" Kec" durationMs={1100} />
              </div>
              <div className="text-xs text-emerald-100/90 font-medium">
                <AnimatedNumberCounter
                  value={summary.totalKel}
                  suffix=" Kelurahan Terpetakan"
                  durationMs={1200}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-emerald-500/20 backdrop-blur-sm border border-emerald-300/40 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Zona Hijau (Kuat)
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter
                  value={summary.hijauCount}
                  suffix=" Wilayah"
                  durationMs={1100}
                />
              </div>
              <div className="text-xs text-emerald-100 font-semibold font-mono tabular-nums">
                <AnimatedNumberCounter
                  value={summary.hijauSuara}
                  suffix=" Suara"
                  durationMs={1250}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-amber-500/20 backdrop-blur-sm border border-amber-300/45 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                Zona Kuning (Penguatan)
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter
                  value={summary.kuningCount}
                  suffix=" Wilayah"
                  durationMs={1100}
                />
              </div>
              <div className="text-xs text-amber-100 font-semibold font-mono tabular-nums">
                <AnimatedNumberCounter
                  value={summary.kuningSuara}
                  suffix=" Suara"
                  durationMs={1250}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-rose-500/20 backdrop-blur-sm border border-rose-300/45 p-5 space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-200 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Zona Merah (Prioritas)
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
                <AnimatedNumberCounter
                  value={summary.merahCount}
                  suffix=" Wilayah"
                  durationMs={1100}
                />
              </div>
              <div className="text-xs text-rose-100 font-semibold font-mono tabular-nums">
                <AnimatedNumberCounter
                  value={summary.merahSuara}
                  suffix=" Suara"
                  durationMs={1250}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Controls Toolbar: Filter Zona + Toggle Peta Panas */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'semua' as const, label: 'Semua Zona', count: summary.totalKec },
              { key: 'hijau' as const, label: 'Zona Hijau', count: summary.hijauCount },
              { key: 'kuning' as const, label: 'Zona Kuning', count: summary.kuningCount },
              { key: 'merah' as const, label: 'Zona Merah', count: summary.merahCount },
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
              onClick={() => setOverlayMode('sebaran')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                overlayMode === 'sebaran'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Sebaran Zona</span>
            </button>
            <button
              type="button"
              onClick={() => setOverlayMode('heatmap')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                overlayMode === 'heatmap'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Peta Panas (Heatmap)</span>
            </button>
          </div>
        </div>

        {/* Map Canvas + Right Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Google Maps Canvas */}
          <div
            id="peta-gis-canvas"
            ref={mapCardRef}
            className="lg:col-span-7 xl:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden scroll-mt-24"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                  Hijau (Basis Kuat)
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                  Kuning (Perlu Penguatan)
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                  Merah (Prioritas)
                </span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Menampilkan {visibleRegions.length} dari {summary.totalKec} kecamatan
              </span>
            </div>

            <div className="relative p-3 bg-slate-50/70">
              <div className="relative w-full h-[380px] sm:h-[460px] lg:h-[520px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <SwarakuMapsProvider
                  fallback={
                    <EmbedMapFallback
                      region={selectedRegion}
                      isOverview={embedIsOverview}
                      embedMapType={embedMapType}
                      onChangeEmbedMapType={setEmbedMapType}
                      onReset={handleResetMap}
                    />
                  }
                >
                  <div className="relative w-full h-full">
                    <GoogleMap
                      defaultCenter={JAKARTA_CENTER}
                      defaultZoom={JAKARTA_DEFAULT_ZOOM}
                      mapId="DEMO_MAP_ID"
                      internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                      gestureHandling="greedy"
                      mapTypeControl={true}
                      fullscreenControl={true}
                      zoomControl={true}
                      streetViewControl={false}
                      className="w-full h-full"
                    >
                      <MapCameraController
                        visibleRegions={visibleRegions}
                        zoneFilter={zoneFilter}
                        selectedRegion={selectedRegion}
                        selectionTick={selectionTick}
                        resetTick={resetTick}
                      />

                      {visibleRegions.map((region) => (
                        <ZoneCircleOverlay
                          key={`${region.id}-${overlayMode}`}
                          region={region}
                          isSelected={region.id === selectedId}
                          overlayMode={overlayMode}
                          onSelect={() => handleSelectRegion(region, false)}
                        />
                      ))}

                      {visibleRegions.map((region) => {
                        const meta = ZONE_META[region.zone];
                        const isSelected = region.id === selectedId;
                        return (
                          <AdvancedMarker
                            key={region.id}
                            position={{ lat: region.lat, lng: region.lng }}
                            title={`${region.nama} — ${region.dukungan.toLocaleString('id-ID')} suara`}
                            zIndex={isSelected ? 50 : 20}
                            onClick={() => handleSelectRegion(region, false)}
                          >
                            <div
                              className={`flex flex-col items-center cursor-pointer transition-transform duration-200 ${
                                isSelected ? 'scale-115' : 'hover:scale-110'
                              }`}
                            >
                              <div
                                className="px-2 py-0.5 mb-1 rounded-md text-[10px] font-extrabold whitespace-nowrap shadow-md border"
                                style={{
                                  backgroundColor: isSelected ? '#0F172A' : '#FFFFFF',
                                  color: isSelected ? '#FFFFFF' : '#0F172A',
                                  borderColor: isSelected ? '#0F172A' : meta.hex,
                                }}
                              >
                                {region.nama}
                              </div>
                              <div
                                className="w-6 h-6 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
                                style={{ backgroundColor: meta.hex }}
                              >
                                <span className="w-2 h-2 rounded-full bg-white" />
                              </div>
                            </div>
                          </AdvancedMarker>
                        );
                      })}

                      {infoWindowOpen && (
                        <InfoWindow
                          position={{ lat: selectedRegion.lat, lng: selectedRegion.lng }}
                          pixelOffset={[0, -34]}
                          onCloseClick={() => setInfoWindowOpen(false)}
                        >
                          <div className="min-w-[200px] max-w-[240px] p-1 space-y-2 text-slate-900">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  {selectedRegion.kota}
                                </div>
                                <div className="text-sm font-extrabold leading-tight">
                                  Kec. {selectedRegion.nama}
                                </div>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${selectedMeta.badgeClass}`}
                              >
                                {selectedMeta.shortLabel}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 text-xs">
                              <div>
                                <div className="text-[10px] text-slate-500 font-semibold">
                                  Estimasi Suara
                                </div>
                                <div className="font-mono font-extrabold text-slate-900 tabular-nums">
                                  {selectedRegion.dukungan.toLocaleString('id-ID')}
                                </div>
                              </div>
                              <div>
                                <div className="text-[10px] text-slate-500 font-semibold">
                                  TPS Terisi
                                </div>
                                <div className="font-mono font-extrabold text-[#064E3B] tabular-nums">
                                  {selectedRegion.tpsPct}%
                                </div>
                              </div>
                            </div>

                            <a
                              href={`https://www.google.com/maps?q=${selectedRegion.lat},${selectedRegion.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0E7490] hover:text-[#064E3B] pt-0.5"
                            >
                              <span>Buka di Google Maps</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </InfoWindow>
                      )}
                    </GoogleMap>

                    {/* Tombol Reset Peta di sudut atas kanan (di bawah kontrol map) */}
                    <button
                      type="button"
                      onClick={handleResetMap}
                      className="absolute top-3 right-14 z-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-md text-xs font-bold transition-colors cursor-pointer"
                      title="Kembalikan tampilan peta ke pusat DKI Jakarta"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#064E3B]" />
                      <span>Reset Peta</span>
                    </button>
                  </div>
                </SwarakuMapsProvider>
              </div>
            </div>

            <div className="px-5 py-3 bg-white border-t border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono tabular-nums">
                Titik aktif: <strong>{selectedRegion.nama}</strong> ({selectedRegion.lat.toFixed(4)},{' '}
                {selectedRegion.lng.toFixed(4)})
              </span>
              <span className="font-semibold text-[#064E3B]">
                Lapisan: {overlayMode === 'heatmap' ? 'Peta Panas (Heatmap)' : 'Sebaran Zona (Circle)'}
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <a
                  href={`https://www.google.com/maps?q=${selectedRegion.lat},${selectedRegion.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-[#064E3B] border border-emerald-200 hover:border-emerald-300 text-xs font-bold transition-colors shadow-xs"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Buka di Google Maps</span>
                  <ExternalLink className="w-3 h-3 text-emerald-600/80" />
                </a>
                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  {selectedRegion.lat.toFixed(4)}, {selectedRegion.lng.toFixed(4)}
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
                  <div className="text-[10px] font-bold uppercase text-slate-500">Target</div>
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
                      {selectedRegion.saksiTerpasang}/{selectedRegion.saksiTotal} TPS ({selectedRegion.tpsPct}%)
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
                          className={`h-full rounded-full transition-all duration-500 ${selectedMeta.barClass}`}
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
                Tabel Komparasi 10 Kecamatan (Data Dummy)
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
                    <th className="py-3.5 px-4 text-right">Estimasi Suara</th>
                    <th className="py-3.5 px-4 text-right">Target</th>
                    <th className="py-3.5 px-4 text-right">TPS Terisi</th>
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
                        onClick={() => handleSelectRegion(row, true)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/85' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.hex }}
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
                          {row.tpsPct}% ({row.saksiTerpasang}/{row.saksiTotal})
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
