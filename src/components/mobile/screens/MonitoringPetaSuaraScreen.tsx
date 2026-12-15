import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Users,
  Building2,
  Search,
  Filter,
  RotateCcw,
  UserPlus,
  Lock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Layers,
  CheckCircle2,
  Map as MapIcon,
} from 'lucide-react';
import type { DptVoterRecord, UserAccount, VoterOcrRecord } from '../../../types/vore';
import type { TimSuksesWilayahRecord } from '../../../data/petaSuaraData';
import { PetaSuaraGoogleMapsView } from '../../peta/PetaSuaraGoogleMapsView';
import {
  filterScopedVotersForPetaSuara,
  isFullAccessRole,
  isKorcamRole,
  isKorwilRole,
  isRelawanRole,
  normalizeWilayah,
  resolveUserProvinsi,
  resolveVoterProvinsi,
} from '../../../utils/hierarchyAccess';

// ============================================================================
// SWARAKU — MODUL "PETA SUARA" (MURNI VOTERS LAPANGAN & WILAYAH DINAMIS)
// - Hanya data Konstituen / Voters hasil inputan Korwil, Korcam, & Relawan
// - Tersaring otomatis sesuai Hak Akses Hierarki Wilayah user yang login
// - Zero data dummy / sampel / koordinator palsu / layer non-voter
// - Zero referensi Dapil di seluruh UI, filter, label, dan struktur data
// - Filter Berjenjang Dinamis: Provinsi -> Kota/Kabupaten -> Kecamatan -> Kelurahan/Desa
// - Daftar Kecamatan Dinamis: hanya tampilkan Kecamatan yang benar-benar ada (>=1 voter)
// ============================================================================

export interface MonitoringPetaSuaraScreenProps {
  voterList: VoterOcrRecord[];
  userAccounts?: UserAccount[];
  currentUser?: UserAccount | null;
  targetVoter?: VoterOcrRecord | null;
  onNavigateTab?: (tab: string) => void;
  // Optional legacy props accepted for backward-compatible callers (unused in pure Voter Peta Suara)
  dptList?: DptVoterRecord[];
  timSuksesList?: TimSuksesWilayahRecord[];
  onSaveTimSukses?: (ts: TimSuksesWilayahRecord) => void;
  onSaveVoter?: (voter: VoterOcrRecord) => void;
  onResetDataToZero?: () => void;
  onOpenWhatsAppBlazt?: () => void;
  onOpenTambahNikModal?: () => void;
}

interface KecamatanRecapItem {
  kecamatan: string;
  kota: string;
  provinsi: string;
  totalVoters: number;
  kelurahanCounts: { kelurahan: string; count: number }[];
}

function cleanNormalizedWilayah(value?: string | null): string {
  const norm = normalizeWilayah(value);
  if (!norm || norm === '-' || norm === 'BELUM DIISI' || norm === 'LAINNYA / BELUM DIISI') {
    return '';
  }
  return norm;
}

function formatCompactMobileWilayah(
  kelurahan: string,
  kecamatan: string,
  kota: string,
  provinsi: string
): string {
  const segments: string[] = [];
  if (kelurahan) segments.push(kelurahan);
  if (kecamatan) segments.push(`Kec. ${kecamatan}`);
  const kotaProv = [kota, provinsi].filter(Boolean).join(', ');
  if (kotaProv) segments.push(kotaProv);
  return segments.join(' · ') || 'WILAYAH BELUM DIISI';
}

export const MonitoringPetaSuaraScreen: React.FC<MonitoringPetaSuaraScreenProps> = ({
  voterList,
  userAccounts = [],
  currentUser = null,
  targetVoter = null,
  onNavigateTab,
}) => {
  const isFullAccess = isFullAccessRole(currentUser?.role);
  const isKorwil = isKorwilRole(currentUser?.role);
  const isKorcam = isKorcamRole(currentUser?.role);
  const isRelawan = isRelawanRole(currentUser?.role);

  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  // 1. Saring murni data Voters lapangan sesuai Hak Akses Hierarki Wilayah
  const scopedVoters = useMemo(
    () => filterScopedVotersForPetaSuara(currentUser, voterList, userAccounts),
    [currentUser, voterList, userAccounts]
  );

  // Normalisasi atribut wilayah administratif tiap voter (HURUF KAPITAL, trim, spasi tunggal)
  const enrichedVoters = useMemo(
    () =>
      scopedVoters.map((v) => {
        const provNorm = cleanNormalizedWilayah(resolveVoterProvinsi(v));
        const kotaNorm = cleanNormalizedWilayah(v.kabupatenKota);
        const kecNorm = cleanNormalizedWilayah(v.kecamatan);
        const kelNorm = cleanNormalizedWilayah(v.kelurahan);
        return {
          voter: v,
          provinsi: provNorm,
          kota: kotaNorm,
          kecamatan: kecNorm,
          kelurahan: kelNorm,
        };
      }),
    [scopedVoters]
  );

  // Deteksi kunci wilayah atas untuk Korwil & Korcam (dinormalisasi)
  const lockedProvinsi = useMemo(() => {
    if (!isKorwil && !isKorcam) return '';
    const raw = resolveUserProvinsi(currentUser);
    // Korwil multi-provinsi (contoh: "Jawa Barat & Jawa Timur") tetap tersaring oleh scopedVoters,
    // namun dropdown Provinsi dibiarkan terbuka agar dapat melihat semua atau memilih tiap provinsi.
    if (!raw || /[&,|/;]/.test(raw)) return '';
    return cleanNormalizedWilayah(raw);
  }, [isKorwil, isKorcam, currentUser]);

  const lockedKota = useMemo(() => {
    if (!isKorwil && !isKorcam) return '';
    return cleanNormalizedWilayah(currentUser?.kota);
  }, [isKorwil, isKorcam, currentUser]);

  const lockedKecamatan = useMemo(() => {
    if (!isKorcam) return '';
    return cleanNormalizedWilayah(currentUser?.kecamatan);
  }, [isKorcam, currentUser]);

  // 2. State Filter Berjenjang (Cascading Filter): Provinsi -> Kota/Kab -> Kecamatan -> Kelurahan
  const [selectedProvinsi, setSelectedProvinsi] = useState<string>('');
  const [selectedKota, setSelectedKota] = useState<string>('');
  const [selectedKecamatan, setSelectedKecamatan] = useState<string>('');
  const [selectedKelurahan, setSelectedKelurahan] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [focusedVoter, setFocusedVoter] = useState<VoterOcrRecord | null>(targetVoter);
  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [pageSize, setPageSize] = useState<25 | 50>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);

  useEffect(() => {
    if (targetVoter) {
      setFocusedVoter(targetVoter);
      setFocusNonce((n) => n + 1);
    }
  }, [targetVoter]);

  // Opsi Provinsi dinamis dari data voters yang masuk (unik & terurut alfabetis)
  const provinsiOptions = useMemo(() => {
    const set = new Set<string>();
    enrichedVoters.forEach((e) => {
      if (e.provinsi) set.add(e.provinsi);
    });
    if (lockedProvinsi && set.size === 0) set.add(lockedProvinsi);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [enrichedVoters, lockedProvinsi]);

  // Sinkronisasi awal filter terkunci untuk Korwil & Korcam
  useEffect(() => {
    if ((isKorwil || isKorcam) && lockedProvinsi) {
      const matched = provinsiOptions.find((p) => p === lockedProvinsi);
      setSelectedProvinsi(matched || lockedProvinsi);
    }
  }, [isKorwil, isKorcam, lockedProvinsi, provinsiOptions]);

  // Voters setelah filter Provinsi (bandingkan nilai ternormalisasi)
  const votersAfterProvinsi = useMemo(() => {
    const target = cleanNormalizedWilayah(selectedProvinsi);
    if (!target) return enrichedVoters;
    return enrichedVoters.filter((e) => e.provinsi === target);
  }, [enrichedVoters, selectedProvinsi]);

  // Opsi Kota / Kabupaten dinamis (disaring oleh Provinsi)
  const kotaOptions = useMemo(() => {
    const set = new Set<string>();
    votersAfterProvinsi.forEach((e) => {
      if (e.kota) set.add(e.kota);
    });
    if (lockedKota && set.size === 0) set.add(lockedKota);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [votersAfterProvinsi, lockedKota]);

  useEffect(() => {
    if ((isKorwil || isKorcam) && lockedKota) {
      const matched = kotaOptions.find((k) => k === lockedKota);
      setSelectedKota(matched || lockedKota);
    }
  }, [isKorwil, isKorcam, lockedKota, kotaOptions]);

  // Voters setelah filter Kota / Kabupaten
  const votersAfterKota = useMemo(() => {
    const target = cleanNormalizedWilayah(selectedKota);
    if (!target) return votersAfterProvinsi;
    return votersAfterProvinsi.filter((e) => e.kota === target);
  }, [votersAfterProvinsi, selectedKota]);

  // Opsi Kecamatan dinamis (disaring oleh Provinsi & Kota/Kab)
  const kecamatanOptions = useMemo(() => {
    const set = new Set<string>();
    votersAfterKota.forEach((e) => {
      if (e.kecamatan) set.add(e.kecamatan);
    });
    if (lockedKecamatan && set.size === 0) set.add(lockedKecamatan);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [votersAfterKota, lockedKecamatan]);

  useEffect(() => {
    if (isKorcam && lockedKecamatan) {
      const matched = kecamatanOptions.find((k) => k === lockedKecamatan);
      setSelectedKecamatan(matched || lockedKecamatan);
    }
  }, [isKorcam, lockedKecamatan, kecamatanOptions]);

  // Voters setelah filter Kecamatan
  const votersAfterKecamatan = useMemo(() => {
    const target = cleanNormalizedWilayah(selectedKecamatan);
    if (!target) return votersAfterKota;
    return votersAfterKota.filter((e) => e.kecamatan === target);
  }, [votersAfterKota, selectedKecamatan]);

  // Opsi Kelurahan / Desa dinamis (disaring oleh Provinsi, Kota/Kab, Kecamatan)
  const kelurahanOptions = useMemo(() => {
    const set = new Set<string>();
    votersAfterKecamatan.forEach((e) => {
      if (e.kelurahan) set.add(e.kelurahan);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'id-ID'));
  }, [votersAfterKecamatan]);

  // Voters final setelah seluruh Cascading Filter + Pencarian
  const filteredVoters = useMemo(() => {
    const targetKel = cleanNormalizedWilayah(selectedKelurahan);
    const q = searchQuery.trim().toLowerCase();
    return votersAfterKecamatan
      .filter((e) => {
        if (targetKel && e.kelurahan !== targetKel) {
          return false;
        }
        if (q) {
          const v = e.voter;
          const hay = `${v.nama} ${v.nik} ${v.alamat} ${e.kelurahan} ${e.kecamatan} ${e.kota} ${e.provinsi} ${v.diinputOlehNama || ''} ${v.terdaftarOleh || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .map((e) => e.voter);
  }, [votersAfterKecamatan, selectedKelurahan, searchQuery]);

  // Reset pagination saat filter, pencarian, atau ukuran halaman berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedProvinsi, selectedKota, selectedKecamatan, selectedKelurahan, searchQuery, pageSize]);

  const totalVoterPages = Math.max(1, Math.ceil(filteredVoters.length / pageSize));
  const safeVoterPage = Math.min(currentPage, totalVoterPages);
  const paginatedVoters = useMemo(() => {
    const start = (safeVoterPage - 1) * pageSize;
    return filteredVoters.slice(start, start + pageSize);
  }, [filteredVoters, safeVoterPage, pageSize]);

  // 3. Rekapitulasi Daftar Kecamatan Dinamis (HANYA Kecamatan yang benar-benar ada >= 1 voter!)
  // Menggunakan key ternormalisasi agar variasi huruf besar/kecil & spasi digabung akurat
  const dynamicKecamatanRecap = useMemo<KecamatanRecapItem[]>(() => {
    const byKec = new Map<
      string,
      {
        kecamatan: string;
        kota: string;
        provinsi: string;
        totalVoters: number;
        kelMap: Map<string, number>;
      }
    >();

    // Gunakan basis votersAfterKota agar user tetap bisa melihat & mengklik kecamatan yang ada di kota/provinsi aktif
    votersAfterKota.forEach((e) => {
      if (!e.kecamatan) return;
      const kotaLabel = e.kota || 'BELUM DIISI';
      const provLabel = e.provinsi || 'BELUM DIISI';
      const kelLabel = e.kelurahan || 'BELUM DIISI';
      const key = `${kotaLabel}|${e.kecamatan}`;
      const existing = byKec.get(key);
      if (existing) {
        existing.totalVoters += 1;
        existing.kelMap.set(kelLabel, (existing.kelMap.get(kelLabel) || 0) + 1);
      } else {
        const kelMap = new Map<string, number>();
        kelMap.set(kelLabel, 1);
        byKec.set(key, {
          kecamatan: e.kecamatan,
          kota: kotaLabel,
          provinsi: provLabel,
          totalVoters: 1,
          kelMap,
        });
      }
    });

    return Array.from(byKec.values())
      .filter((item) => item.totalVoters > 0)
      .map((item) => ({
        kecamatan: item.kecamatan,
        kota: item.kota,
        provinsi: item.provinsi,
        totalVoters: item.totalVoters,
        kelurahanCounts: Array.from(item.kelMap.entries())
          .map(([kelurahan, count]) => ({ kelurahan, count }))
          .sort((a, b) => b.count - a.count || a.kelurahan.localeCompare(b.kelurahan, 'id-ID')),
      }))
      .sort((a, b) => b.totalVoters - a.totalVoters || a.kecamatan.localeCompare(b.kecamatan, 'id-ID'));
  }, [votersAfterKota]);

  // Statistik Ringkas Wilayah Dinamis (menggunakan hasil normalizeWilayah sebagai key unik)
  const summaryStats = useMemo(() => {
    const provSet = new Set<string>();
    const kotaSet = new Set<string>();
    const kecSet = new Set<string>();
    const kelSet = new Set<string>();

    filteredVoters.forEach((v) => {
      const p = cleanNormalizedWilayah(resolveVoterProvinsi(v));
      const k = cleanNormalizedWilayah(v.kabupatenKota);
      const kec = cleanNormalizedWilayah(v.kecamatan);
      const kel = cleanNormalizedWilayah(v.kelurahan);
      if (p) provSet.add(p);
      if (k) kotaSet.add(k);
      if (kec) kecSet.add(kec);
      if (kel) kelSet.add(kel);
    });

    return {
      totalVoters: filteredVoters.length,
      totalProvinsi: provSet.size,
      totalKota: kotaSet.size,
      totalKecamatan: kecSet.size,
      totalKelurahan: kelSet.size,
    };
  }, [filteredVoters]);

  const activeFilterCount = useMemo(() => {
    return [selectedProvinsi, selectedKota, selectedKecamatan, selectedKelurahan].filter(Boolean)
      .length;
  }, [selectedProvinsi, selectedKota, selectedKecamatan, selectedKelurahan]);

  const handleProvinsiChange = (nextProv: string) => {
    setSelectedProvinsi(normalizeWilayah(nextProv));
    setSelectedKota('');
    setSelectedKecamatan('');
    setSelectedKelurahan('');
    setFocusedVoter(null);
  };

  const handleKotaChange = (nextKota: string) => {
    setSelectedKota(normalizeWilayah(nextKota));
    setSelectedKecamatan('');
    setSelectedKelurahan('');
    setFocusedVoter(null);
  };

  const handleKecamatanChange = (nextKec: string) => {
    setSelectedKecamatan(normalizeWilayah(nextKec));
    setSelectedKelurahan('');
    setFocusedVoter(null);
  };

  const handleResetFilters = () => {
    if (!lockedProvinsi) setSelectedProvinsi('');
    if (!lockedKota) setSelectedKota('');
    if (!lockedKecamatan) setSelectedKecamatan('');
    setSelectedKelurahan('');
    setSearchQuery('');
    setFocusedVoter(null);
  };

  const handleHighlightVoterOnMap = (voter: VoterOcrRecord, scrollToMap = false) => {
    setFocusedVoter(voter);
    setFocusNonce((n) => n + 1);
    if (scrollToMap && mapSectionRef.current) {
      mapSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scopeBadgeText = isFullAccess
    ? 'Akses Penuh Seluruh Indonesia'
    : isKorwil
    ? `Wilayah Korwil: ${normalizeWilayah(currentUser?.kota || currentUser?.provinsi || currentUser?.wilayah) || 'Wilayah Binaan'}`
    : isKorcam
    ? `Wilayah Korcam: ${[normalizeWilayah(currentUser?.kecamatan), normalizeWilayah(currentUser?.kota)].filter(Boolean).join(', ') || normalizeWilayah(currentUser?.wilayah) || 'Wilayah Binaan'}`
    : isRelawan
    ? `Data Konstituen Inputan Anda (${currentUser?.nama || 'Relawan'})`
    : 'Data Konstituen Lapangan';

  return (
    <div className="space-y-4 md:space-y-5 w-full max-w-full overflow-x-clip">
      {/* Header Light Mode */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4 pb-3.5 md:pb-4 border-b border-slate-100">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold max-w-full">
            <MapIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{scopeBadgeText}</span>
          </div>
          <h2 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">
            Peta Suara Konstituen (Voters)
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Sebaran real-time Konstituen / Voters murni hasil inputan lapangan, dikelompokkan
            dinamis berdasarkan Provinsi, Kota/Kabupaten, Kecamatan, dan Kelurahan/Desa.
          </p>
        </div>

        {onNavigateTab && (
          <button
            type="button"
            onClick={() => onNavigateTab('registrasi')}
            className="w-full md:w-auto min-h-[44px] md:min-h-[42px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-xs"
          >
            <UserPlus className="w-4 h-4" />
            <span>+ Input Konstituen Baru</span>
          </button>
        )}
      </div>

      {/* KPI Cards Dinamis (2x2 rapi dan seragam tinggi di Mobile, 4 kolom di Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3 items-stretch">
        <div className="p-3 md:p-4 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-1.5 text-blue-800 mb-1">
            <span className="text-[11px] md:text-xs font-bold leading-tight">Total Konstituen</span>
            <Users className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <div>
            <p className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
              {summaryStats.totalVoters.toLocaleString('id-ID')}
            </p>
            <p className="text-[10px] md:text-[11px] text-blue-700 font-medium mt-0.5 leading-snug">
              Dari {scopedVoters.length.toLocaleString('id-ID')} total cakupan Anda
            </p>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-1.5 text-slate-600 mb-1">
            <span className="text-[11px] md:text-xs font-bold leading-tight">
              Provinsi &amp; Kota/Kab
            </span>
            <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
          </div>
          <div>
            <p className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
              {summaryStats.totalProvinsi}{' '}
              <span className="text-xs md:text-sm font-bold text-slate-400">
                / {summaryStats.totalKota}
              </span>
            </p>
            <p className="text-[10px] md:text-[11px] text-slate-500 mt-0.5 leading-snug">
              Provinsi / Kota-Kabupaten terdata
            </p>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-1.5 text-slate-600 mb-1">
            <span className="text-[11px] md:text-xs font-bold leading-tight">Kecamatan Aktif</span>
            <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div>
            <p className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
              {summaryStats.totalKecamatan}
            </p>
            <p className="text-[10px] md:text-[11px] text-slate-500 mt-0.5 leading-snug">
              Kecamatan dengan suara masuk
            </p>
          </div>
        </div>

        <div className="p-3 md:p-4 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between h-full">
          <div className="flex items-center justify-between gap-1.5 text-slate-600 mb-1">
            <span className="text-[11px] md:text-xs font-bold leading-tight">Kelurahan / Desa</span>
            <MapPin className="w-4 h-4 text-teal-600 shrink-0" />
          </div>
          <div>
            <p className="text-xl md:text-2xl font-black text-slate-900 tabular-nums">
              {summaryStats.totalKelurahan}
            </p>
            <p className="text-[10px] md:text-[11px] text-slate-500 mt-0.5 leading-snug">
              Titik kelurahan terpetakan
            </p>
          </div>
        </div>
      </div>

      {/* Filter Berjenjang (Collapsible di Mobile agar Peta langsung terlihat, selalu terbuka di Desktop) */}
      <div className="p-3 md:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
        {/* Mobile Collapsible Accordion Trigger (< 768px) */}
        <div className="flex md:hidden items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen((prev) => !prev)}
            aria-expanded={isMobileFilterOpen}
            className="flex-1 min-h-[40px] flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900 min-w-0">
              <Filter className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Filter Wilayah</span>
              {activeFilterCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums whitespace-nowrap shrink-0">
                  {activeFilterCount} aktif
                </span>
              )}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-500 transition-transform duration-200 shrink-0 ${
                isMobileFilterOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Desktop Header (md ke atas — tidak berubah) */}
        <div className="hidden md:flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Filter Wilayah Administratif Berjenjang</span>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filter</span>
          </button>
        </div>

        <div
          className={`${
            isMobileFilterOpen ? 'grid pt-1 border-t border-slate-200/80 md:pt-0 md:border-t-0' : 'hidden'
          } md:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3`}
        >
          {/* 1. Provinsi */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <span>1. Provinsi</span>
              {Boolean(lockedProvinsi) && <Lock className="w-3 h-3 text-slate-400" />}
            </label>
            <select
              value={selectedProvinsi}
              disabled={Boolean(lockedProvinsi)}
              onChange={(e) => handleProvinsiChange(e.target.value)}
              className="w-full min-h-[40px] md:min-h-0 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-600"
            >
              {!lockedProvinsi && <option value="">Semua Provinsi ({provinsiOptions.length})</option>}
              {provinsiOptions.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Kota / Kabupaten */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <span>2. Kota / Kabupaten</span>
              {Boolean(lockedKota) && <Lock className="w-3 h-3 text-slate-400" />}
            </label>
            <select
              value={selectedKota}
              disabled={Boolean(lockedKota)}
              onChange={(e) => handleKotaChange(e.target.value)}
              className="w-full min-h-[40px] md:min-h-0 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-600"
            >
              {!lockedKota && <option value="">Semua Kota/Kab ({kotaOptions.length})</option>}
              {kotaOptions.map((kota) => (
                <option key={kota} value={kota}>
                  {kota}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Kecamatan */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <span>3. Kecamatan</span>
              {Boolean(lockedKecamatan) && <Lock className="w-3 h-3 text-slate-400" />}
            </label>
            <select
              value={selectedKecamatan}
              disabled={Boolean(lockedKecamatan)}
              onChange={(e) => handleKecamatanChange(e.target.value)}
              className="w-full min-h-[40px] md:min-h-0 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-600"
            >
              {!lockedKecamatan && (
                <option value="">Semua Kecamatan ({kecamatanOptions.length})</option>
              )}
              {kecamatanOptions.map((kec) => (
                <option key={kec} value={kec}>
                  {kec}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Kelurahan / Desa */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 block">
              4. Kelurahan / Desa
            </label>
            <select
              value={selectedKelurahan}
              onChange={(e) => {
                setSelectedKelurahan(normalizeWilayah(e.target.value));
                setFocusedVoter(null);
              }}
              className="w-full min-h-[40px] md:min-h-0 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-hidden"
            >
              <option value="">Semua Kelurahan/Desa ({kelurahanOptions.length})</option>
              {kelurahanOptions.map((kel) => (
                <option key={kel} value={kel}>
                  {kel}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Live Google Map Sebaran Suara */}
      <div ref={mapSectionRef} className="scroll-mt-16">
        <PetaSuaraGoogleMapsView
          voters={filteredVoters}
          selectedKecamatan={selectedKecamatan}
          selectedKelurahan={selectedKelurahan}
          focusVoter={focusedVoter}
          focusNonce={focusNonce}
          fullBleedMobile
        />
      </div>

      {/* Rekapitulasi Daftar Kecamatan Dinamis (HANYA Kecamatan dengan >= 1 Voter) */}
      <div className="bg-white rounded-2xl md:rounded-3xl border border-slate-200 p-3.5 md:p-5 space-y-3.5 md:space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              Rekapitulasi Kecamatan Dinamis ({dynamicKecamatanRecap.length} Kecamatan)
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Hanya menampilkan Kecamatan yang telah memiliki data Konstituen / Voters pada cakupan
              wilayah Anda. Klik Kecamatan untuk menyaring peta.
            </p>
          </div>
        </div>

        {dynamicKecamatanRecap.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            Belum ada Kecamatan dengan data konstituen pada filter wilayah ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-3">
            {dynamicKecamatanRecap.map((item) => {
              const isSelected = selectedKecamatan === item.kecamatan;
              return (
                <button
                  key={`${item.kota}-${item.kecamatan}`}
                  type="button"
                  onClick={() => {
                    if (isSelected && !lockedKecamatan) {
                      handleKecamatanChange('');
                    } else {
                      handleKecamatanChange(item.kecamatan);
                    }
                  }}
                  className={`p-3.5 md:p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-2.5 w-full ${
                    isSelected
                      ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-200/60'
                      : 'bg-slate-50/70 hover:bg-white border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 truncate">
                        Kec. {item.kecamatan}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.kota} · {item.provinsi}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-blue-600 text-white text-xs font-black tabular-nums shrink-0">
                      {item.totalVoters}
                    </span>
                  </div>

                  {/* Rincian Kelurahan di Kecamatan ini */}
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70">
                    {item.kelurahanCounts.slice(0, 4).map((kel) => (
                      <span
                        key={kel.kelurahan}
                        className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-slate-700"
                      >
                        {kel.kelurahan}: <b className="text-blue-700">{kel.count}</b>
                      </span>
                    ))}
                    {item.kelurahanCounts.length > 4 && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-500">
                        +{item.kelurahanCounts.length - 4} kel.
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Daftar Konstituen / Voters Tersaring */}
      <div className="bg-white rounded-2xl md:rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-3.5 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900">
              Daftar Konstituen / Voters ({filteredVoters.length.toLocaleString('id-ID')})
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Klik konstituen atau tombol Sorot Peta untuk melihat titik kelurahannya pada Peta
              Suara.
            </p>
          </div>
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIK, alamat, penginput..."
              className="w-full min-h-[40px] md:min-h-0 pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-hidden"
            />
          </div>
        </div>

        {/* MOBILE VIEW (< 768px): Vertical Card List (tanpa tabel horizontal) */}
        <div className="block md:hidden p-3 space-y-2.5 bg-slate-50/40">
          {filteredVoters.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-slate-500 bg-white rounded-2xl border border-dashed border-slate-200">
              Belum ada data konstituen yang cocok dengan filter wilayah saat ini.
            </div>
          ) : (
            paginatedVoters.map((voter) => {
              const provNorm = cleanNormalizedWilayah(resolveVoterProvinsi(voter));
              const kotaNorm = cleanNormalizedWilayah(voter.kabupatenKota);
              const kecNorm = cleanNormalizedWilayah(voter.kecamatan);
              const kelNorm = cleanNormalizedWilayah(voter.kelurahan);
              const compactWilayah = formatCompactMobileWilayah(
                kelNorm,
                kecNorm,
                kotaNorm,
                provNorm
              );
              const isFocused = focusedVoter?.id === voter.id;
              const penginput = voter.diinputOlehNama || voter.terdaftarOleh || '-';

              return (
                <div
                  key={voter.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleHighlightVoterOnMap(voter, true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleHighlightVoterOnMap(voter, true);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer active:scale-[0.99] space-y-2.5 ${
                    isFocused
                      ? 'bg-blue-50/80 border-blue-300 ring-1 ring-blue-200'
                      : 'bg-white border-slate-200 hover:border-blue-200'
                  }`}
                >
                  {/* Baris Atas: Nama & NIK di kiri, tombol pill "Sorot Peta" di kanan */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-extrabold text-slate-900 leading-snug break-words">
                          {voter.nama}
                        </p>
                        {voter.isDummy && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-black uppercase tracking-wider shrink-0">
                            DUMMY
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5 break-all">
                        {voter.nikMasked}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleHighlightVoterOnMap(voter, true);
                      }}
                      className="min-h-[34px] px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 active:bg-blue-200 border border-blue-200 text-blue-700 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>Sorot Peta</span>
                    </button>
                  </div>

                  {/* Baris Tengah: Lokasi wilayah ringkas (ternormalisasi) */}
                  <p className="text-xs font-medium text-slate-700 leading-relaxed break-words">
                    {compactWilayah}
                  </p>

                  {/* Baris Bawah: Divider halus + Info Penginput */}
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate font-semibold text-slate-700">
                      Input: {penginput}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* DESKTOP VIEW (md ke atas): Tabel asli dipertahankan utuh */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Nama Konstituen</th>
                <th className="py-3 px-4">Kelurahan / Kecamatan</th>
                <th className="py-3 px-4">Kota/Kab &amp; Provinsi</th>
                <th className="py-3 px-4">Nama Penginput &amp; Wilayah Input</th>
                <th className="py-3 px-4 text-right">Peta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredVoters.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center text-slate-500">
                    Belum ada data konstituen yang cocok dengan filter wilayah saat ini.
                  </td>
                </tr>
              ) : (
                paginatedVoters.map((voter) => {
                  const provNorm = cleanNormalizedWilayah(resolveVoterProvinsi(voter));
                  const kotaNorm = cleanNormalizedWilayah(voter.kabupatenKota);
                  const kecNorm = cleanNormalizedWilayah(voter.kecamatan);
                  const kelNorm = cleanNormalizedWilayah(voter.kelurahan);
                  const isFocused = focusedVoter?.id === voter.id;
                  const wilayahInputText =
                    [kotaNorm, kecNorm, kelNorm].filter(Boolean).join(' / ') || '-';
                  return (
                    <tr
                      key={voter.id}
                      onClick={() => handleHighlightVoterOnMap(voter, false)}
                      className={`cursor-pointer transition-colors ${
                        isFocused ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-extrabold text-slate-900">{voter.nama}</p>
                          {voter.isDummy && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[9px] font-black uppercase tracking-wider">
                              DUMMY
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">
                          {voter.nikMasked}
                          {voter.pekerjaan ? (
                            <span className="font-sans text-[10px] text-slate-400">
                              {' '}· {voter.pekerjaan}
                            </span>
                          ) : null}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800">{kelNorm || '-'}</p>
                        <p className="text-[11px] text-slate-500">Kec. {kecNorm || '-'}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">{kotaNorm || '-'}</p>
                        <p className="text-[11px] text-slate-500">
                          {provNorm || 'BELUM DIISI'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{voter.diinputOlehNama || voter.terdaftarOleh || '-'}</span>
                        </span>
                        <span className="block text-[10px] font-semibold text-cyan-800 mt-0.5">
                          {wilayahInputText}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                          <span>Sorot</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination (Sejajar 1 baris rapi di Mobile dengan whitespace-nowrap) */}
        {filteredVoters.length > 0 && (
          <div className="px-3.5 md:px-4 py-3 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 text-xs">
            <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2 sm:gap-3 text-slate-600 font-medium">
              <span className="text-[11px] sm:text-xs">
                Menampilkan{' '}
                <strong className="text-slate-900 font-mono tabular-nums">
                  {((safeVoterPage - 1) * pageSize + 1).toLocaleString('id-ID')}–
                  {Math.min(safeVoterPage * pageSize, filteredVoters.length).toLocaleString('id-ID')}
                </strong>{' '}
                dari{' '}
                <strong className="text-slate-900 font-mono tabular-nums">
                  {filteredVoters.length.toLocaleString('id-ID')}
                </strong>{' '}
                konstituen
              </span>
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] text-slate-500">Baris:</span>
                {([25, 50] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPageSize(size)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors tabular-nums ${
                      pageSize === size
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
              <button
                type="button"
                disabled={safeVoterPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center justify-center gap-1 hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Sebelumnya</span>
              </button>
              <span className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono font-bold text-slate-800 inline-flex items-center justify-center whitespace-nowrap shrink-0 tabular-nums">
                Hal {safeVoterPage} / {totalVoterPages}
              </span>
              <button
                type="button"
                disabled={safeVoterPage >= totalVoterPages}
                onClick={() => setCurrentPage((p) => Math.min(totalVoterPages, p + 1))}
                className="min-h-[38px] sm:min-h-0 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center justify-center gap-1 hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
