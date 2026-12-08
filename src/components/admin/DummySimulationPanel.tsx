import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FlaskConical,
  KeyRound,
  Loader2,
  MapPin,
  Play,
  Shield,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { UserAccount, UserRole, VoterOcrRecord } from '../../types/vore';
import { isSuperAdminRole } from '../../utils/hierarchyAccess';
import {
  buildDummyTestAccounts,
  deleteAllDummyData,
  DUMMY_REGION_OPTIONS,
  DUMMY_TEST_PASSWORD,
  runDummySimulation,
  type DummyCountOption,
  type DummySimulationProgress,
} from '../../services/dummySimulationService';

interface DummySimulationPanelProps {
  currentUser: UserAccount;
  voterOcrRecords: VoterOcrRecord[];
  userAccounts: UserAccount[];
  onRefreshUsers?: () => Promise<void>;
  onNotify?: (msg: string) => void;
}

const ROLE_DISPLAY: Record<UserRole, { label: string; pill: string; order: number }> = {
  super_admin: {
    label: 'Super Admin',
    pill: 'bg-purple-100 text-purple-800 border-purple-200',
    order: 1,
  },
  admin: {
    label: 'Admin',
    pill: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    order: 2,
  },
  tim_sukses: {
    label: 'Korwil',
    pill: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    order: 3,
  },
  kader: {
    label: 'Korcam',
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    order: 4,
  },
  relawan: {
    label: 'Relawan',
    pill: 'bg-amber-100 text-amber-800 border-amber-200',
    order: 5,
  },
};

export const DummySimulationPanel: React.FC<DummySimulationPanelProps> = ({
  currentUser,
  voterOcrRecords,
  userAccounts,
  onRefreshUsers,
  onNotify,
}) => {
  const [selectedCount, setSelectedCount] = useState<DummyCountOption>(1000);
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [createTestAccounts, setCreateTestAccounts] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [progress, setProgress] = useState<DummySimulationProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [lastGeneratedAccounts, setLastGeneratedAccounts] = useState<UserAccount[]>([]);

  // Strict defensive guard: ONLY Super Admin / Zuper Admin may view this panel
  if (!isSuperAdminRole(currentUser?.role)) {
    return null;
  }

  const dummyVotersCount = useMemo(
    () => voterOcrRecords.filter((v) => v.isDummy === true).length,
    [voterOcrRecords]
  );
  const realVotersCount = useMemo(
    () => voterOcrRecords.filter((v) => v.isDummy !== true).length,
    [voterOcrRecords]
  );

  const activeDummyAccounts = useMemo(() => {
    const cloudDummies = userAccounts.filter((u) => u.isDummy === true);
    const source = cloudDummies.length > 0 ? cloudDummies : lastGeneratedAccounts;
    return [...source].sort((a, b) => {
      const orderDiff = (ROLE_DISPLAY[a.role]?.order || 9) - (ROLE_DISPLAY[b.role]?.order || 9);
      if (orderDiff !== 0) return orderDiff;
      return (a.email || '').localeCompare(b.email || '', 'id-ID', { numeric: true });
    });
  }, [userAccounts, lastGeneratedAccounts]);

  const previewAccounts = useMemo(
    () => (activeDummyAccounts.length > 0 ? activeDummyAccounts : buildDummyTestAccounts()),
    [activeDummyAccounts]
  );

  const isAccountsAlreadyCreated = activeDummyAccounts.length > 0;

  const filteredDisplayAccounts = useMemo(() => {
    if (roleFilter === 'ALL') return previewAccounts;
    return previewAccounts.filter((acc) => acc.role === roleFilter);
  }, [previewAccounts, roleFilter]);

  const handleCopyText = async (text: string, key: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      onNotify?.('Gagal menyalin ke clipboard.');
    }
  };

  const handleRunSimulation = async () => {
    if (isRunning || isDeleting) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsRunning(true);

    try {
      const result = await runDummySimulation({
        count: selectedCount,
        regionSelection: selectedRegion,
        createTestAccounts,
        onProgress: (p) => setProgress(p),
      });

      if (result.accounts.length > 0) {
        setLastGeneratedAccounts(result.accounts);
      }
      if (onRefreshUsers) {
        await onRefreshUsers().catch(() => {});
      }

      const msg = `Berhasil membuat ${result.votersCreated.toLocaleString('id-ID')} data warga dummy${
        result.accountsCreated > 0 ? ` dan ${result.accountsCreated} akun uji coba aktif` : ''
      }!`;
      setSuccessMessage(msg);
      onNotify?.(msg);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kendala saat menyimpan data dummy ke Cloud Firestore.';
      setErrorMessage(msg);
      onNotify?.(msg);
    } finally {
      setIsRunning(false);
    }
  };

  const handleConfirmDeleteAllDummy = async () => {
    if (isRunning || isDeleting) return;
    setConfirmDeleteOpen(false);
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsDeleting(true);

    try {
      const res = await deleteAllDummyData({
        onProgress: (p) => setProgress(p),
      });
      setLastGeneratedAccounts([]);
      if (onRefreshUsers) {
        await onRefreshUsers().catch(() => {});
      }

      const msg = `Berhasil menghapus ${res.votersDeleted.toLocaleString(
        'id-ID'
      )} data warga dummy & ${res.accountsDeleted} akun uji coba. Data warga asli tetap aman.`;
      setSuccessMessage(msg);
      onNotify?.(msg);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menghapus data dummy dari Cloud Firestore.';
      setErrorMessage(msg);
      onNotify?.(msg);
    } finally {
      setIsDeleting(false);
    }
  };

  const countLabel = selectedCount.toLocaleString('id-ID');

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white p-5 sm:p-7 border border-purple-500/30 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200 text-[10px] font-black uppercase tracking-wider font-mono">
                <Shield className="w-3 h-3" />
                KHUSUS SUPER ADMIN / ZUPER ADMIN
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold">
                Aman &amp; Terisolasi (Flag isDummy: true)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2.5">
              <FlaskConical className="w-6 h-6 text-purple-300 shrink-0" />
              <span>Simulasi &amp; Uji Coba Data Dummy</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Buat hingga 1.000 data warga dummy realistis beserta 19 akun uji coba lintas jabatan &amp; wilayah (DKI Jakarta, Jawa Barat, Jawa Timur) untuk menguji Peta Suara, Database, Statistik, Poin Relawan, dan pembagian hak akses tanpa menyentuh data warga asli.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 text-center">
              <span className="text-[10px] font-bold text-amber-300 uppercase block">Warga Dummy</span>
              <span className="text-xl font-black font-mono tabular-nums">
                {dummyVotersCount.toLocaleString('id-ID')}
              </span>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 text-center">
              <span className="text-[10px] font-bold text-purple-200 uppercase block">Akun Uji Coba</span>
              <span className="text-xl font-black font-mono tabular-nums">
                {activeDummyAccounts.length}
              </span>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-center">
              <span className="text-[10px] font-bold text-emerald-300 uppercase block">Warga Asli</span>
              <span className="text-xl font-black font-mono tabular-nums">
                {realVotersCount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-black text-slate-900">
              Konfigurasi Generator Data Dummy
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Penyimpanan &amp; penghapusan dilakukan bertahap (400 data per batch) agar cepat dan tidak membebani browser maupun database.
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 self-start sm:self-auto">
            Batch Size: 400 / transaksi
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* a. Pilihan Jumlah Data Warga */}
          <div className="space-y-2">
            <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-purple-600" />
              <span>1. Jumlah Data Warga Dummy</span>
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {([100, 500, 1000] as DummyCountOption[]).map((qty) => {
                const active = selectedCount === qty;
                return (
                  <button
                    key={qty}
                    type="button"
                    disabled={isRunning || isDeleting}
                    onClick={() => setSelectedCount(qty)}
                    className={`min-h-[52px] px-3 py-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-purple-50 border-purple-600 text-purple-900 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <span className="text-base font-black font-mono block tabular-nums">
                      {qty.toLocaleString('id-ID')}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {qty === 1000 ? 'Default (Uji Penuh)' : 'Data Warga'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* b. Pilihan Wilayah */}
          <div className="space-y-2">
            <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-cyan-600" />
              <span>2. Pilihan Sebaran Wilayah</span>
            </label>
            <select
              value={selectedRegion}
              disabled={isRunning || isDeleting}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full min-h-[52px] px-3.5 py-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-purple-500 focus:outline-hidden text-xs sm:text-sm font-bold text-slate-800 disabled:opacity-50"
            >
              <optgroup label="Distribusi Otomatis (Rekomendasi)">
                {DUMMY_REGION_OPTIONS.filter((o) => o.group === 'auto').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Per Provinsi">
                {DUMMY_REGION_OPTIONS.filter((o) => o.group === 'provinsi').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Per Kecamatan">
                {DUMMY_REGION_OPTIONS.filter((o) => o.group === 'kecamatan').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Per Kelurahan Spesifik">
                {DUMMY_REGION_OPTIONS.filter((o) => o.group === 'kelurahan').map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>

        {/* c. Checkbox Akun Uji Coba */}
        <label className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:border-purple-300 transition-colors cursor-pointer">
          <input
            type="checkbox"
            checked={createTestAccounts}
            disabled={isRunning || isDeleting}
            onChange={(e) => setCreateTestAccounts(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 shrink-0"
          />
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-extrabold text-slate-900 block">
              Sekalian buat akun uji coba untuk semua jabatan (Super Admin, Admin, Korwil, Korcam, Relawan)
            </span>
            <span className="text-[11px] text-slate-600 block">
              Otomatis membuat 19 akun aktif (1 Super Admin, 2 Admin, 2 Korwil, 4 Korcam, 10 Relawan) dengan password{' '}
              <code className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-900 font-mono font-bold">
                {DUMMY_TEST_PASSWORD}
              </code>{' '}
              serta menghitung poin relawan secara otomatis.
            </span>
          </div>
        </label>

        {/* Progress Indicator */}
        {progress && (isRunning || isDeleting || progress.phase === 'done') && (
          <div
            className={`p-4 rounded-2xl border space-y-2 ${
              progress.phase === 'done'
                ? 'bg-emerald-50 border-emerald-200'
                : progress.phase === 'deleting'
                ? 'bg-rose-50 border-rose-200'
                : 'bg-purple-50 border-purple-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="flex items-center gap-2 text-slate-900">
                {isRunning || isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <span>{progress.message}</span>
              </span>
              <span className="font-mono tabular-nums text-slate-700 shrink-0">
                {progress.percent}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white overflow-hidden border border-slate-200/80">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  progress.phase === 'done'
                    ? 'bg-emerald-500'
                    : progress.phase === 'deleting'
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-purple-600 to-cyan-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(2, progress.percent))}%` }}
              />
            </div>
          </div>
        )}

        {/* Alerts */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && !isRunning && !isDeleting && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={isRunning || isDeleting}
            onClick={handleRunSimulation}
            className="min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-800 hover:to-indigo-800 disabled:opacity-50 text-white font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-purple-700/20 cursor-pointer transition-all active:scale-[0.99]"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sedang Memproses Simulasi...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Mulai Buat {countLabel} Data Dummy</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isRunning || isDeleting || (dummyVotersCount === 0 && activeDummyAccounts.length === 0)}
            onClick={() => setConfirmDeleteOpen(true)}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {isDeleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menghapus Data Dummy...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Hapus Semua Data Dummy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* e. Tabel Daftar 19 Akun Uji Coba + Tombol Salin */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-600" />
                <span>Daftar 19 Akun Uji Coba Multi-Jabatan &amp; Wilayah</span>
              </h3>
              {isAccountsAlreadyCreated ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold">
                  Aktif di Cloud ({activeDummyAccounts.length} Akun)
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                  Pratinjau — Klik &quot;Mulai Buat&quot; untuk Mengaktifkan
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Password semua akun uji coba sama:{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-900 font-mono font-bold border border-slate-200">
                {DUMMY_TEST_PASSWORD}
              </code>
              . Klik <b>Salin</b> untuk mempercepat uji coba login bergantian lintas jabatan.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleCopyText(DUMMY_TEST_PASSWORD, 'global-password')}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            {copiedKey === 'global-password' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Password Tersalin!</span>
              </>
            ) : (
              <>
                <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                <span>Salin Password ({DUMMY_TEST_PASSWORD})</span>
              </>
            )}
          </button>
        </div>

        {/* Role Filter Pills */}
        <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-100 flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `Semua (${previewAccounts.length})` },
              { id: 'super_admin', label: 'Super Admin (1)' },
              { id: 'admin', label: 'Admin (2)' },
              { id: 'tim_sukses', label: 'Korwil (2)' },
              { id: 'kader', label: 'Korcam (4)' },
              { id: 'relawan', label: 'Relawan (10)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                roleFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
              <tr>
                <th className="py-3 px-4">Jabatan</th>
                <th className="py-3 px-4">Nama &amp; Cakupan Wilayah</th>
                <th className="py-3 px-4">Email Login</th>
                <th className="py-3 px-4">Password</th>
                <th className="py-3 px-4 text-center">Poin</th>
                <th className="py-3 px-4 text-right">Aksi Cepat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDisplayAccounts.map((acc) => {
                const meta = ROLE_DISPLAY[acc.role] || ROLE_DISPLAY.relawan;
                const pass = acc.password || DUMMY_TEST_PASSWORD;
                const emailKey = `email-${acc.id}`;
                const credKey = `cred-${acc.id}`;
                return (
                  <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[10px] font-extrabold ${meta.pill}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-slate-900">{acc.nama}</span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[9px] font-black uppercase">
                          DUMMY
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        {acc.kelurahan
                          ? `Kel. ${acc.kelurahan}, Kec. ${acc.kecamatan}, ${acc.kota}`
                          : acc.kecamatan
                          ? `Kec. ${acc.kecamatan}, ${acc.kota} (${acc.provinsi})`
                          : acc.wilayah}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-800 font-bold whitespace-nowrap">
                      {acc.email}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {pass}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-mono font-bold text-[11px]">
                        <Award className="w-3 h-3" />
                        {(acc.points || 0).toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyText(acc.email, emailKey)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            copiedKey === emailKey
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                          title="Salin Email"
                        >
                          {copiedKey === emailKey ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(`Email: ${acc.email}\nPassword: ${pass}`, credKey)
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            copiedKey === credKey
                              ? 'bg-purple-600 border-purple-600 text-white'
                              : 'bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-800'
                          }`}
                          title="Salin Email & Password"
                        >
                          {copiedKey === credKey ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <KeyRound className="w-3 h-3" />
                              <span>Salin Akun</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal for Deleting ONLY Dummy Data */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">
                    Hapus Semua Data Dummy?
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Tindakan ini akan menghapus seluruh data simulasi berpenanda{' '}
                    <code className="px-1 py-0.5 rounded bg-slate-100 font-mono font-bold">
                      isDummy: true
                    </code>{' '}
                    dari Cloud Firestore secara bertahap (400 data/batch):
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                aria-label="Tutup konfirmasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] font-bold text-rose-700 uppercase block">
                  Warga Dummy Dihapus
                </span>
                <span className="text-lg font-black font-mono text-rose-900">
                  {dummyVotersCount.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                <span className="text-[10px] font-bold text-rose-700 uppercase block">
                  Akun Uji Coba Dihapus
                </span>
                <span className="text-lg font-black font-mono text-rose-900">
                  {activeDummyAccounts.length}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {realVotersCount.toLocaleString('id-ID')} data warga asli dan akun operasional Anda <b>tidak akan disentuh</b>.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteAllDummy}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Hapus Semua Dummy</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
