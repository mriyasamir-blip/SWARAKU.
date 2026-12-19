import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Clock,
  Eye,
  Lock,
  MapPin,
  Search,
  Users,
  X,
} from 'lucide-react';
import { firestore } from '../../lib/firebase';
import { CLOUD_COLLECTIONS } from '../../services/cloudSyncService';
import { isFirestoreQuotaError, notifyFirestoreQuotaExceeded } from '../../services/swarakuFirestore';
import type { UserAccount, VoterOcrRecord } from '../../types/vore';
import {
  buildOperasiLapanganHierarchy,
  formatIndonesianDateTime,
  formatWilayahTitle,
  type ActivityEntry,
  type ActivityRangeFilter,
  type ExtendedUserRecord,
  type ExtendedVoterRecord,
  type KorcamNode,
  type KorwilNode,
  type WilayahNode,
} from './operasiLapanganHierarchyUtils';

export interface OperasiLapanganHierarchyMonitorProps {
  staffUser: UserAccount;
  initialUsers?: UserAccount[];
  initialVoters?: VoterOcrRecord[];
}

interface ActivityDrawerState {
  title: string;
  roleLabel: string;
  subtitle: string;
  totalCount: number;
  entries: ActivityEntry[];
}

const RANGE_OPTIONS: { id: ActivityRangeFilter; label: string }[] = [
  { id: 'all', label: 'Semua Waktu' },
  { id: 'today', label: 'Hari Ini' },
  { id: '7d', label: '7 Hari Terakhir' },
  { id: '30d', label: '30 Hari Terakhir' },
];

function fmtId(val: number): string {
  return Math.round(Number.isFinite(val) ? val : 0).toLocaleString('id-ID');
}

function fmtPct(val: number): string {
  const safe = Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 0;
  return `${safe.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function mapRawUserDoc(docId: string, d: Record<string, unknown>): ExtendedUserRecord {
  const rawStatus = String(d.status || 'Aktif').trim();
  const validStatus: UserAccount['status'] =
    rawStatus === 'Pending' || rawStatus === 'Ditolak' || rawStatus === 'Nonaktif'
      ? rawStatus
      : 'Aktif';

  return {
    id: String(d.id || docId),
    role: (d.role as UserAccount['role']) || 'relawan',
    nama: String(d.nama || d.name || '').trim(),
    username: String(d.username || '').trim(),
    email: String(d.email || '').trim(),
    jabatan: String(d.jabatan || '').trim(),
    wilayah: String(d.wilayah || '').trim(),
    nik: d.nik ? String(d.nik) : undefined,
    provinsi: d.provinsi ? String(d.provinsi) : undefined,
    kota: d.kota ? String(d.kota) : undefined,
    kecamatan: d.kecamatan ? String(d.kecamatan) : undefined,
    kelurahan: d.kelurahan ? String(d.kelurahan) : undefined,
    divisi: d.divisi ? String(d.divisi) : undefined,
    status: validStatus,
    timSuksesId: d.timSuksesId ? String(d.timSuksesId) : undefined,
    timSuksesNama: d.timSuksesNama ? String(d.timSuksesNama) : undefined,
    didaftarkanOlehTimSukses: d.didaftarkanOlehTimSukses
      ? String(d.didaftarkanOlehTimSukses)
      : undefined,
    korwilId: d.korwilId ? String(d.korwilId) : undefined,
    korwilNama: d.korwilNama ? String(d.korwilNama) : undefined,
    korcamId: d.korcamId ? String(d.korcamId) : undefined,
    korcamNama: d.korcamNama ? String(d.korcamNama) : undefined,
    uplineId: d.uplineId ? String(d.uplineId) : undefined,
    parentId: d.parentId ? String(d.parentId) : undefined,
    createdBy: d.createdBy ? String(d.createdBy) : undefined,
    createdById: d.createdById ? String(d.createdById) : undefined,
    kaderList: Array.isArray(d.kaderList) ? (d.kaderList as string[]) : undefined,
    kaderIds: Array.isArray(d.kaderIds) ? (d.kaderIds as string[]) : undefined,
    isDummy: d.isDummy === true ? true : undefined,
  };
}

function mapRawVoterDoc(docId: string, d: Record<string, unknown>): ExtendedVoterRecord {
  const rawNik = String(d.nik || '').trim();
  const cleanNik = rawNik.replace(/\D/g, '');
  const inferredOcr =
    d.ocrVerified === true ||
    d.registrationSource === 'ocr_ktp' ||
    (cleanNik.length === 16 && Boolean(d.fotoKtpUrl));

  return {
    id: String(d.id || docId),
    nik: rawNik,
    nikMasked: String(d.nikMasked || ''),
    nama: String(d.nama || d.fullName || 'Konstituen Tanpa Nama').trim(),
    tempatTglLahir: String(d.tempatTglLahir || '-'),
    jenisKelamin:
      String(d.jenisKelamin || '').toLowerCase().includes('perempuan') ||
      String(d.jenisKelamin || '').toLowerCase() === 'p'
        ? 'Perempuan'
        : String(d.jenisKelamin || '').toLowerCase().includes('laki') ||
          String(d.jenisKelamin || '').toLowerCase() === 'l'
        ? 'Laki-laki'
        : '-',
    alamat: String(d.alamat || d.address || '-'),
    rtRw: String(d.rtRw || '-'),
    kelurahan: String(d.kelurahan || '').trim(),
    kecamatan: String(d.kecamatan || '').trim(),
    kabupatenKota: String(d.kabupatenKota || d.kota || '').trim(),
    kota: d.kota ? String(d.kota) : undefined,
    wilayah: d.wilayah ? String(d.wilayah) : undefined,
    provinsi: String(d.provinsi || '').trim(),
    tps: String(d.tps || '-'),
    noHp: String(d.noHp || d.phone || '-'),
    waktuDaftar: String(d.waktuDaftar || ''),
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    fotoKtpUrl: d.fotoKtpUrl ? String(d.fotoKtpUrl) : undefined,
    ocrVerified: inferredOcr,
    statusDpt: d.statusDpt === 'Perlu cek' ? 'Perlu cek' : 'DPT valid',
    statusRegistrasi: 'TERDAFTAR',
    terdaftarOleh: String(d.terdaftarOleh || '').trim(),
    diinputOlehRole: d.diinputOlehRole as VoterOcrRecord['diinputOlehRole'],
    diinputOlehNama: d.diinputOlehNama ? String(d.diinputOlehNama) : undefined,
    inputById: d.inputById ? String(d.inputById) : undefined,
    createdById: d.createdById ? String(d.createdById) : undefined,
    userId: d.userId ? String(d.userId) : undefined,
    inputByEmail: d.inputByEmail ? String(d.inputByEmail) : undefined,
    createdByEmail: d.createdByEmail ? String(d.createdByEmail) : undefined,
    inputByName: d.inputByName ? String(d.inputByName) : undefined,
    korcamId: d.korcamId ? String(d.korcamId) : undefined,
    korwilId: d.korwilId ? String(d.korwilId) : undefined,
    korcamName: d.korcamName ? String(d.korcamName) : undefined,
    korwilName: d.korwilName ? String(d.korwilName) : undefined,
    registrationSource: d.registrationSource as VoterOcrRecord['registrationSource'],
    isDummy: d.isDummy === true ? true : undefined,
  };
}

export const OperasiLapanganHierarchyMonitor: React.FC<OperasiLapanganHierarchyMonitorProps> = ({
  staffUser,
  initialUsers = [],
  initialVoters = [],
}) => {
  const [liveUsers, setLiveUsers] = useState<ExtendedUserRecord[]>(() =>
    initialUsers.map((u) => ({ ...u }))
  );
  const [liveVoters, setLiveVoters] = useState<ExtendedVoterRecord[]>(() =>
    initialVoters.map((v) => ({ ...v }))
  );
  const [isLoadingUsers, setIsLoadingUsers] = useState(initialUsers.length === 0);
  const [isLoadingVoters, setIsLoadingVoters] = useState(initialVoters.length === 0);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [selectedWilayah, setSelectedWilayah] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [rangeFilter, setRangeFilter] = useState<ActivityRangeFilter>('all');

  const [expandedWilayah, setExpandedWilayah] = useState<Set<string>>(() => new Set());
  const [expandedKorwil, setExpandedKorwil] = useState<Set<string>>(() => new Set());
  const [expandedKorcam, setExpandedKorcam] = useState<Set<string>>(() => new Set());
  const [hasInitializedExpand, setHasInitializedExpand] = useState(false);

  const [drawer, setDrawer] = useState<ActivityDrawerState | null>(null);

  // Sync live Firestore collections cleanly (auto-unsubscribe on unmount)
  useEffect(() => {
    const usersQuery = query(collection(firestore, CLOUD_COLLECTIONS.USER_ACCOUNTS), limit(500));
    const votersQuery = query(collection(firestore, CLOUD_COLLECTIONS.VOTERS), limit(2500));

    let active = true;

    const unsubUsers = onSnapshot(
      usersQuery,
      (snap) => {
        if (!active) return;
        const rows: ExtendedUserRecord[] = [];
        snap.forEach((docSnap) => {
          rows.push(mapRawUserDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
        });
        setLiveUsers(rows);
        setIsLoadingUsers(false);
        setSyncError(null);
      },
      (err) => {
        if (!active) return;
        setIsLoadingUsers(false);
        if (isFirestoreQuotaError(err)) {
          notifyFirestoreQuotaExceeded();
          setSyncError('Kuota harian pembacaan database tercapai. Menampilkan data tersimpan.');
          return;
        }
        setSyncError('Gagal memuat pembaruan langsung daftar akun. Menampilkan data yang tersedia.');
      }
    );

    const unsubVoters = onSnapshot(
      votersQuery,
      (snap) => {
        if (!active) return;
        const rows: ExtendedVoterRecord[] = [];
        snap.forEach((docSnap) => {
          rows.push(mapRawVoterDoc(docSnap.id, docSnap.data() as Record<string, unknown>));
        });
        setLiveVoters(rows);
        setIsLoadingVoters(false);
      },
      (err) => {
        if (!active) return;
        setIsLoadingVoters(false);
        if (isFirestoreQuotaError(err)) {
          notifyFirestoreQuotaExceeded();
          setSyncError('Kuota harian pembacaan database tercapai. Menampilkan data tersimpan.');
          return;
        }
        setSyncError(
          'Gagal memuat pembaruan langsung data konstituen. Menampilkan data yang tersedia.'
        );
      }
    );

    return () => {
      active = false;
      unsubUsers();
      unsubVoters();
    };
  }, []);

  // Close activity drawer on Escape key
  useEffect(() => {
    if (!drawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawer]);

  const effectiveUsers = liveUsers.length > 0 ? liveUsers : initialUsers;
  const effectiveVoters = liveVoters.length > 0 ? liveVoters : initialVoters;

  const hierarchy = useMemo(
    () =>
      buildOperasiLapanganHierarchy({
        viewer: staffUser,
        users: effectiveUsers,
        voters: effectiveVoters,
        selectedWilayah: selectedWilayah === 'ALL' ? '' : selectedWilayah,
        searchQuery,
        rangeFilter,
      }),
    [staffUser, effectiveUsers, effectiveVoters, selectedWilayah, searchQuery, rangeFilter]
  );

  // Map option keys to friendly Wilayah labels (computed unfiltered)
  const wilayahOptions = useMemo(() => {
    const base = buildOperasiLapanganHierarchy({
      viewer: staffUser,
      users: effectiveUsers,
      voters: effectiveVoters,
      selectedWilayah: '',
      searchQuery: '',
      rangeFilter: 'all',
    });
    return base.wilayahList
      .map((w) => ({ key: w.key, label: w.label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'id-ID'));
  }, [staffUser, effectiveUsers, effectiveVoters]);

  // Expand the first Wilayah on initial data render so the structure is immediately readable
  useEffect(() => {
    if (hasInitializedExpand || hierarchy.wilayahList.length === 0) return;
    const first = hierarchy.wilayahList[0];
    setExpandedWilayah(new Set([first.key]));
    setHasInitializedExpand(true);
  }, [hasInitializedExpand, hierarchy.wilayahList]);

  // When searching, auto-expand matching branches
  const isSearching = searchQuery.trim().length > 0;

  const allExpanded = useMemo(() => {
    if (hierarchy.wilayahList.length === 0) return false;
    return hierarchy.wilayahList.every((w) => {
      if (!expandedWilayah.has(w.key)) return false;
      return w.korwilList.every((kw) => {
        if (!expandedKorwil.has(kw.id)) return false;
        return kw.korcamList.every((kc) => expandedKorcam.has(kc.id));
      });
    });
  }, [hierarchy.wilayahList, expandedWilayah, expandedKorwil, expandedKorcam]);

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedWilayah(new Set());
      setExpandedKorwil(new Set());
      setExpandedKorcam(new Set());
      return;
    }
    const nextW = new Set<string>();
    const nextKw = new Set<string>();
    const nextKc = new Set<string>();
    hierarchy.wilayahList.forEach((w) => {
      nextW.add(w.key);
      w.korwilList.forEach((kw) => {
        nextKw.add(kw.id);
        kw.korcamList.forEach((kc) => {
          nextKc.add(kc.id);
        });
      });
    });
    setExpandedWilayah(nextW);
    setExpandedKorwil(nextKw);
    setExpandedKorcam(nextKc);
  };

  const toggleSetItem = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ) => {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleResetFilters = () => {
    setSelectedWilayah('ALL');
    setSearchQuery('');
    setRangeFilter('all');
  };

  const openActivityDrawer = (payload: ActivityDrawerState) => {
    setDrawer({
      ...payload,
      entries: payload.entries.slice(0, 20),
    });
  };

  const isLoading = isLoadingUsers && isLoadingVoters && hierarchy.wilayahList.length === 0;
  const maxWilayahTotal = Math.max(
    1,
    ...hierarchy.wilayahList.map((w) => w.totalCount)
  );

  return (
    <div className="space-y-5 text-slate-900">
      {/* Error Banner (non-blocking) */}
      {syncError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-center justify-between gap-3"
        >
          <span>{syncError}</span>
          <button
            type="button"
            onClick={() => setSyncError(null)}
            className="text-amber-800 hover:text-amber-950 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 1. BARIS KONTROL & FILTER CEPAT */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Filter Wilayah/Kota */}
          <div className="md:col-span-3">
            <label
              htmlFor="hierarchy-wilayah-filter"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              Wilayah / Kota
            </label>
            {hierarchy.viewerIsNational ? (
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="hierarchy-wilayah-filter"
                  value={selectedWilayah}
                  onChange={(e) => setSelectedWilayah(e.target.value)}
                  className="w-full h-10 pl-9 pr-8 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1E4A]/15 focus:border-[#0B1E4A] text-sm font-medium text-slate-800 transition-colors cursor-pointer"
                >
                  <option value="ALL">Semua Wilayah</option>
                  {wilayahOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700 flex items-center gap-2 truncate"
                title={`Akses Admin Daerah terbatas pada ${hierarchy.viewerLockedWilayahLabel}`}
              >
                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="truncate">{hierarchy.viewerLockedWilayahLabel}</span>
              </div>
            )}
          </div>

          {/* Pencarian Cepat */}
          <div className="md:col-span-5">
            <label
              htmlFor="hierarchy-search-input"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              Pencarian Cepat
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="hierarchy-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Wilayah, Korwil, Korcam, atau Relawan..."
                className="w-full h-10 pl-9 pr-9 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1E4A]/15 focus:border-[#0B1E4A] text-sm text-slate-800 placeholder:text-slate-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full hover:bg-slate-200/70 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Tombol Buka Semua / Tutup Semua */}
          <div className="md:col-span-4 flex items-center justify-end gap-2">
            {(selectedWilayah !== 'ALL' || searchQuery || rangeFilter !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleAll}
              disabled={hierarchy.wilayahList.length === 0}
              className="h-10 px-4 rounded-xl border border-[#0B1E4A]/20 bg-[#0B1E4A] hover:bg-[#142d6b] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {allExpanded ? (
                <>
                  <ChevronsDownUp className="w-4 h-4" />
                  <span>Tutup Semua</span>
                </>
              ) : (
                <>
                  <ChevronsUpDown className="w-4 h-4" />
                  <span>Buka Semua</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Rentang Aktivitas */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500">
            Rentang Aktivitas
          </span>
          <div
            role="tablist"
            aria-label="Filter rentang aktivitas"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = rangeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRangeFilter(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0B1E4A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. RINGKASAN EKSEKUTIF ATAS (4 KARTU KPI) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">Total Wilayah Aktif</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1E4A] tabular-nums font-mono">
            {fmtId(hierarchy.summary.totalWilayahAktif)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Dari {fmtId(hierarchy.summary.totalWilayahTerdaftar)} wilayah terdaftar
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">Total Korwil</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums font-mono">
            {fmtId(hierarchy.summary.totalKorwil)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {fmtId(hierarchy.summary.activeKorwil)} aktif mendata
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">Korcam &amp; Relawan</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums font-mono">
            {fmtId(hierarchy.summary.totalKorcam + hierarchy.summary.totalRelawan)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {fmtId(hierarchy.summary.totalKorcam)} Korcam · {fmtId(hierarchy.summary.totalRelawan)}{' '}
            Relawan
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">Total Konstituen Terdata</p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-[#0B1E4A] tabular-nums font-mono">
            {fmtId(hierarchy.summary.totalKonstituen)}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-700 tabular-nums">
            +{fmtId(hierarchy.summary.todayKonstituen)} hari ini
          </p>
        </div>
      </div>

      {/* 3. HIERARKI DRILL-DOWN (WILAYAH -> KORWIL -> KORCAM -> RELAWAN) */}
      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Memuat hierarki operasi lapangan">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-slate-100 border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : hierarchy.wilayahList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Tidak ada data hierarki yang cocok
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Belum ada aktivitas pendataan konstituen atau akun tim yang sesuai dengan filter dan
            pencarian saat ini.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-2 inline-flex items-center justify-center h-9 px-4 rounded-xl bg-[#0B1E4A] text-white text-xs font-semibold hover:bg-[#142d6b] transition-colors cursor-pointer"
          >
            Tampilkan Semua Data
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {hierarchy.wilayahList.map((wilayah: WilayahNode) => {
            const isWilayahOpen = isSearching || expandedWilayah.has(wilayah.key);
            const maxKorwilInWilayah = Math.max(
              1,
              ...wilayah.korwilList.map((k) => k.totalCount)
            );
            const wilayahBarPct =
              hierarchy.summary.totalKonstituen > 0
                ? (wilayah.totalCount / maxWilayahTotal) * 100
                : 0;

            return (
              <section
                key={wilayah.key}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden"
              >
                {/* LEVEL 1 — HEADER WILAYAH / KOTA */}
                <button
                  type="button"
                  onClick={() => toggleSetItem(setExpandedWilayah, wilayah.key)}
                  aria-expanded={isWilayahOpen}
                  className="relative w-full text-left pl-5 pr-4 sm:pr-6 py-4 bg-gradient-to-r from-[#EEF3FA] via-[#F7FAFE] to-white hover:from-[#E5EDF8] transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 cursor-pointer"
                >
                  {/* Aksen garis kiri Navy (#0B1E4A) */}
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#0B1E4A]"
                  />

                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span className="mt-0.5 sm:mt-0 w-8 h-8 rounded-xl bg-white border border-slate-200 text-[#0B1E4A] flex items-center justify-center shrink-0">
                      {isWilayahOpen ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-bold text-[#0B1E4A] truncate">
                        Wilayah {wilayah.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{fmtId(wilayah.korwilCount)} Korwil</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{fmtId(wilayah.korcamCount)} Korcam</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span>{fmtId(wilayah.relawanCount)} Relawan</span>
                      </p>
                    </div>
                  </div>

                  {/* Right KPI & Contribution Bar */}
                  <div className="flex items-center justify-between lg:justify-end gap-5 pl-11 lg:pl-0 shrink-0">
                    <div className="w-28 sm:w-36">
                      <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1 tabular-nums">
                        <span>Kontribusi</span>
                        <span>{fmtPct(wilayah.sharePercent)}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#0B1E4A] transition-all duration-300"
                          style={{ width: `${Math.min(100, wilayahBarPct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-right min-w-[96px]">
                      <span className="block text-[11px] font-medium text-slate-500">
                        Total Data Konstituen
                      </span>
                      <span className="text-xl sm:text-2xl font-bold text-[#0B1E4A] font-mono tabular-nums">
                        {fmtId(wilayah.totalCount)}
                      </span>
                    </div>
                  </div>
                </button>

                {/* LEVEL 2 — DAFTAR KORWIL */}
                {isWilayahOpen && (
                  <div className="border-t border-slate-200 divide-y divide-slate-100 bg-white">
                    {wilayah.korwilList.map((korwil: KorwilNode) => {
                      const isKorwilOpen = isSearching || expandedKorwil.has(korwil.id);
                      const kwBarPct = (korwil.totalCount / maxKorwilInWilayah) * 100;
                      const maxKorcamInKorwil = Math.max(
                        1,
                        ...korwil.korcamList.map((kc) => kc.totalCount)
                      );

                      return (
                        <div key={korwil.id} className="bg-white">
                          <div className="px-4 sm:px-6 py-4 flex flex-col xl:flex-row xl:items-center gap-4 hover:bg-slate-50/70 transition-colors">
                            {/* Left: Toggle + Name + Role */}
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => toggleSetItem(setExpandedKorwil, korwil.id)}
                                aria-expanded={isKorwilOpen}
                                aria-label={
                                  isKorwilOpen
                                    ? `Tutup daftar Korcam ${korwil.nama}`
                                    : `Buka daftar Korcam ${korwil.nama}`
                                }
                                className="mt-0.5 w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                {isKorwilOpen ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => toggleSetItem(setExpandedKorwil, korwil.id)}
                                    className="text-sm sm:text-base font-bold text-slate-900 hover:text-[#0B1E4A] text-left cursor-pointer"
                                  >
                                    {korwil.nama}
                                  </button>
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase ${
                                      korwil.isVirtual
                                        ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                        : 'bg-purple-50 text-purple-700 border border-purple-200'
                                    }`}
                                  >
                                    {korwil.isVirtual ? 'BELUM TERPETAKAN' : 'KORWIL'}
                                  </span>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                                  <span>{korwil.wilayahLabel}</span>
                                  <span aria-hidden="true" className="text-slate-300">
                                    ·
                                  </span>
                                  <span className="font-medium text-slate-700 tabular-nums">
                                    {fmtId(korwil.korcamCount)} Korcam •{' '}
                                    {fmtId(korwil.relawanCount)} Relawan
                                  </span>
                                  <span aria-hidden="true" className="text-slate-300">
                                    ·
                                  </span>
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    Aktivitas terakhir:{' '}
                                    {formatIndonesianDateTime(korwil.lastActivityMs)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Right: Counts, Progress Bar & Activity Trigger */}
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 pl-10 xl:pl-0 shrink-0">
                              <div className="sm:text-right min-w-[200px]">
                                <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                                  Total: {fmtId(korwil.totalCount)} Data
                                </p>
                                <p className="text-[11px] text-slate-500 tabular-nums">
                                  (Pribadi: {fmtId(korwil.personalCount)} • Tim:{' '}
                                  {fmtId(korwil.teamCount)})
                                </p>
                                <div className="mt-1.5 w-full sm:w-44 sm:ml-auto h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      korwil.isVirtual ? 'bg-slate-400' : 'bg-purple-600'
                                    }`}
                                    style={{ width: `${Math.min(100, kwBarPct)}%` }}
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  openActivityDrawer({
                                    title: korwil.nama,
                                    roleLabel: korwil.isVirtual ? 'Tim Umum' : 'Korwil',
                                    subtitle: `${korwil.wilayahLabel} · ${fmtId(
                                      korwil.korcamCount
                                    )} Korcam · ${fmtId(korwil.relawanCount)} Relawan`,
                                    totalCount: korwil.totalCount,
                                    entries: korwil.activities,
                                  })
                                }
                                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Activity className="w-3.5 h-3.5" />
                                <span>Lihat Aktivitas</span>
                              </button>
                            </div>
                          </div>

                          {/* LEVEL 3 — DAFTAR KORCAM DI BAWAH KORWIL */}
                          {isKorwilOpen && (
                            <div className="pl-7 sm:pl-12 pr-3 sm:pr-6 pb-4 pt-1 bg-slate-50/50 border-t border-slate-100">
                              {korwil.korcamList.length === 0 ? (
                                <p className="py-3 pl-4 text-xs text-slate-500">
                                  Belum ada Korcam terdaftar di bawah {korwil.nama}.
                                </p>
                              ) : (
                                <div className="relative pl-5 space-y-2.5 before:content-[''] before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                                  {korwil.korcamList.map((korcam: KorcamNode) => {
                                    const isKorcamOpen =
                                      isSearching || expandedKorcam.has(korcam.id);
                                    const kcBarPct =
                                      (korcam.totalCount / maxKorcamInKorwil) * 100;

                                    return (
                                      <div
                                        key={korcam.id}
                                        className="relative bg-white rounded-xl border border-slate-200/90 overflow-hidden"
                                      >
                                        {/* Branch horizontal tick */}
                                        <span
                                          aria-hidden="true"
                                          className="absolute -left-3.5 top-6 w-3.5 h-px bg-slate-200"
                                        />

                                        <div className="px-3.5 sm:px-4 py-3 flex flex-col lg:flex-row lg:items-center gap-3 hover:bg-slate-50/60 transition-colors">
                                          <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                toggleSetItem(setExpandedKorcam, korcam.id)
                                              }
                                              aria-expanded={isKorcamOpen}
                                              aria-label={
                                                isKorcamOpen
                                                  ? `Tutup daftar Relawan ${korcam.nama}`
                                                  : `Buka daftar Relawan ${korcam.nama}`
                                              }
                                              className="mt-0.5 w-6 h-6 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
                                            >
                                              {isKorcamOpen ? (
                                                <ChevronDown className="w-3.5 h-3.5" />
                                              ) : (
                                                <ChevronRight className="w-3.5 h-3.5" />
                                              )}
                                            </button>

                                            <div className="min-w-0 flex-1">
                                              <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    toggleSetItem(setExpandedKorcam, korcam.id)
                                                  }
                                                  className="text-sm font-bold text-slate-900 hover:text-sky-700 text-left cursor-pointer"
                                                >
                                                  {korcam.nama}
                                                </button>
                                                <span
                                                  className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase ${
                                                    korcam.isVirtual
                                                      ? 'bg-slate-100 text-slate-600 border border-slate-200'
                                                      : 'bg-sky-50 text-sky-700 border border-sky-200'
                                                  }`}
                                                >
                                                  {korcam.isVirtual ? 'GRUP UMUM' : 'KORCAM'}
                                                </span>
                                              </div>

                                              <p className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                                <span>Kec. {korcam.kecamatan}</span>
                                                <span
                                                  aria-hidden="true"
                                                  className="text-slate-300"
                                                >
                                                  ·
                                                </span>
                                                <span className="tabular-nums">
                                                  {fmtId(korcam.relawanList.length)} Relawan
                                                </span>
                                                <span
                                                  aria-hidden="true"
                                                  className="text-slate-300"
                                                >
                                                  ·
                                                </span>
                                                <span className="tabular-nums">
                                                  Terakhir:{' '}
                                                  {formatIndonesianDateTime(korcam.lastActivityMs)}
                                                </span>
                                              </p>
                                            </div>
                                          </div>

                                          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pl-8 lg:pl-0 shrink-0">
                                            <div className="sm:text-right min-w-[180px]">
                                              <p className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                                                {fmtId(korcam.totalCount)} Data
                                              </p>
                                              <p className="text-[11px] text-slate-500 tabular-nums">
                                                Pribadi: {fmtId(korcam.personalCount)} • Tim:{' '}
                                                {fmtId(korcam.teamCount)}
                                              </p>
                                              <div className="mt-1 w-full sm:w-36 sm:ml-auto h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                                <div
                                                  className={`h-full rounded-full transition-all duration-300 ${
                                                    korcam.isVirtual
                                                      ? 'bg-slate-400'
                                                      : 'bg-sky-500'
                                                  }`}
                                                  style={{
                                                    width: `${Math.min(100, kcBarPct)}%`,
                                                  }}
                                                />
                                              </div>
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() =>
                                                openActivityDrawer({
                                                  title: korcam.nama,
                                                  roleLabel: korcam.isVirtual
                                                    ? 'Grup Umum'
                                                    : 'Korcam',
                                                  subtitle: `Kec. ${korcam.kecamatan} · ${wilayah.label}`,
                                                  totalCount: korcam.totalCount,
                                                  entries: korcam.activities,
                                                })
                                              }
                                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                              <Eye className="w-3.5 h-3.5" />
                                              <span>Aktivitas</span>
                                            </button>
                                          </div>
                                        </div>

                                        {/* LEVEL 4 — DAFTAR RELAWAN */}
                                        {isKorcamOpen && (
                                          <div className="border-t border-slate-100 bg-slate-50/40 px-3 sm:px-4 py-3">
                                            {korcam.relawanList.length === 0 ? (
                                              <p className="text-xs text-slate-500 py-1">
                                                Belum ada Relawan terhubung di bawah{' '}
                                                {korcam.nama}.
                                              </p>
                                            ) : (
                                              <>
                                                {/* Desktop Compact Table */}
                                                <div className="hidden md:block overflow-x-auto">
                                                  <table className="w-full text-left border-collapse text-xs">
                                                    <thead>
                                                      <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                                                        <th className="py-2 pr-3">Nama Relawan</th>
                                                        <th className="py-2 px-3">Kelurahan Tugas</th>
                                                        <th className="py-2 px-3 text-right">
                                                          Konstituen Terkumpul
                                                        </th>
                                                        <th className="py-2 px-3">
                                                          Waktu Input Terakhir
                                                        </th>
                                                        <th className="py-2 pl-3 text-right">
                                                          Aksi
                                                        </th>
                                                      </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100">
                                                      {korcam.relawanList.map((rel) => (
                                                        <tr
                                                          key={rel.id}
                                                          className="hover:bg-white/90 transition-colors"
                                                        >
                                                          <td className="py-2.5 pr-3">
                                                            <div className="flex items-center gap-2">
                                                              <span className="font-semibold text-slate-900">
                                                                {rel.nama}
                                                              </span>
                                                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase bg-teal-50 text-teal-700 border border-teal-200">
                                                                RELAWAN
                                                              </span>
                                                            </div>
                                                          </td>
                                                          <td className="py-2.5 px-3 text-slate-600">
                                                            {rel.kelurahan !== '-'
                                                              ? rel.kelurahan
                                                              : formatWilayahTitle(rel.kecamatan)}
                                                          </td>
                                                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                                                            {fmtId(rel.totalCount)}
                                                          </td>
                                                          <td className="py-2.5 px-3 text-slate-500 tabular-nums">
                                                            {formatIndonesianDateTime(
                                                              rel.lastActivityMs
                                                            )}
                                                          </td>
                                                          <td className="py-2.5 pl-3 text-right">
                                                            <button
                                                              type="button"
                                                              onClick={() =>
                                                                openActivityDrawer({
                                                                  title: rel.nama,
                                                                  roleLabel: 'Relawan',
                                                                  subtitle: `Kel. ${
                                                                    rel.kelurahan
                                                                  } · Kec. ${rel.kecamatan}`,
                                                                  totalCount: rel.totalCount,
                                                                  entries: rel.activities,
                                                                })
                                                              }
                                                              className="h-7 px-2.5 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                                            >
                                                              <Eye className="w-3 h-3" />
                                                              <span>Lihat Aktivitas</span>
                                                            </button>
                                                          </td>
                                                        </tr>
                                                      ))}
                                                    </tbody>
                                                  </table>
                                                </div>

                                                {/* Mobile Clean Stacked List */}
                                                <div className="md:hidden divide-y divide-slate-200/80">
                                                  {korcam.relawanList.map((rel) => (
                                                    <div
                                                      key={rel.id}
                                                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                                                    >
                                                      <div className="min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                          <span className="text-xs font-bold text-slate-900 truncate">
                                                            {rel.nama}
                                                          </span>
                                                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200">
                                                            RELAWAN
                                                          </span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                                          Kel. {rel.kelurahan} ·{' '}
                                                          <span className="font-mono font-bold text-slate-800 tabular-nums">
                                                            {fmtId(rel.totalCount)} data
                                                          </span>
                                                        </p>
                                                        <p className="text-[10px] text-slate-400 tabular-nums mt-0.5">
                                                          {formatIndonesianDateTime(
                                                            rel.lastActivityMs
                                                          )}
                                                        </p>
                                                      </div>

                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          openActivityDrawer({
                                                            title: rel.nama,
                                                            roleLabel: 'Relawan',
                                                            subtitle: `Kel. ${rel.kelurahan} · Kec. ${rel.kecamatan}`,
                                                            totalCount: rel.totalCount,
                                                            entries: rel.activities,
                                                          })
                                                        }
                                                        className="h-8 px-2.5 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                                      >
                                                        Lihat Aktivitas
                                                      </button>
                                                    </div>
                                                  ))}
                                                </div>
                                              </>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* 4. DRAWER SAMPING: LOG AKTIVITAS PENDATAAN KONSTITUEN */}
      {drawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Aktivitas pendataan ${drawer.title}`}
          onClick={() => setDrawer(null)}
        >
          <div
            className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 bg-slate-50/70">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#0B1E4A]">
                    {drawer.roleLabel}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    Total {fmtId(drawer.totalCount)} data
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5 truncate">
                  {drawer.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{drawer.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                aria-label="Tutup panel aktivitas"
                className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                <span>Menampilkan maksimal 20 aktivitas terbaru</span>
                <span className="font-mono font-semibold text-slate-700 tabular-nums">
                  {fmtId(drawer.entries.length)} catatan
                </span>
              </div>

              {drawer.entries.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    Belum ada aktivitas pendataan pada periode ini
                  </p>
                  <p className="text-xs text-slate-500">
                    Coba ubah filter Rentang Aktivitas menjadi &ldquo;Semua Waktu&rdquo;.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {drawer.entries.map((item) => (
                    <li key={item.id} className="py-3 first:pt-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{item.nama}</p>
                          <p className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">
                            NIK: {item.nikMaskedLast4}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 border ${
                            item.statusOcr === 'Terverifikasi OCR'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {item.statusOcr}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="truncate">
                          Kel. {item.kelurahan} / Kec. {item.kecamatan}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap shrink-0">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {item.waktuDisplay}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
