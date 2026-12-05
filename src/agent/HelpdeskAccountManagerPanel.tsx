import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  KeyRound,
  Power,
  Trash2,
  X,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Globe,
  MapPin,
} from 'lucide-react';
import { WILAYAH_INDONESIA } from '../data/wilayahIndonesia';
import {
  formatHelpdeskRoleLabel,
  type AgentPortalSession,
  type HelpdeskAccountRole,
  type HelpdeskAgent,
  type HelpdeskTicket,
} from '../helpdesk/types';
import {
  deleteHelpdeskAgent,
  resetHelpdeskAccountPassword,
  saveHelpdeskAgent,
  toggleHelpdeskAgentStatus,
} from '../helpdesk/helpdeskService';

interface HelpdeskAccountManagerPanelProps {
  session: AgentPortalSession;
  accounts: HelpdeskAgent[];
  tickets: HelpdeskTicket[];
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type RoleFilter = 'ALL' | 'agent' | 'helpdesk_spv';
type StatusFilter = 'ALL' | 'Aktif' | 'Nonaktif';

function summarizeRegion(acc: HelpdeskAgent): string {
  if (acc.isGlobal) return 'Semua Wilayah (Global)';
  const parts: string[] = [];
  if (acc.assignedCities?.length) {
    parts.push(
      acc.assignedCities.slice(0, 2).join(', ') +
        (acc.assignedCities.length > 2 ? ` +${acc.assignedCities.length - 2}` : '')
    );
  } else if (acc.assignedProvinces?.length) {
    parts.push(
      acc.assignedProvinces.slice(0, 2).join(', ') +
        (acc.assignedProvinces.length > 2 ? ` +${acc.assignedProvinces.length - 2}` : '')
    );
  }
  if (acc.assignedDistricts?.length) {
    parts.push(`${acc.assignedDistricts.length} Kec.`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Belum diatur';
}

export const HelpdeskAccountManagerPanel: React.FC<HelpdeskAccountManagerPanelProps> = ({
  session,
  accounts,
  tickets,
  onNotify,
}) => {
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  // Create / Edit Modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<HelpdeskAgent | null>(null);
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [role, setRole] = useState<HelpdeskAccountRole>('agent');
  const [isGlobal, setIsGlobal] = useState(false);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>([]);
  const [maxConcurrentTickets, setMaxConcurrentTickets] = useState<number>(5);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<HelpdeskAgent | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<HelpdeskAgent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const provinceList = useMemo(() => {
    const set = new Set<string>();
    WILAYAH_INDONESIA.forEach((k) => set.add(k.provinsi));
    return Array.from(set).sort();
  }, []);

  const availableCities = useMemo(() => {
    if (selectedProvinces.length === 0) return WILAYAH_INDONESIA;
    return WILAYAH_INDONESIA.filter((k) => selectedProvinces.includes(k.provinsi));
  }, [selectedProvinces]);

  const availableDistricts = useMemo(() => {
    const list: { kota: string; kecamatan: string }[] = [];
    WILAYAH_INDONESIA.filter((k) => selectedCities.includes(k.nama)).forEach((k) => {
      k.kecamatan.forEach((kc) => list.push({ kota: k.nama, kecamatan: kc.nama }));
    });
    return list;
  }, [selectedCities]);

  // Live active ticket counts per agent
  const activeCountByAgent = useMemo(() => {
    const map = new Map<string, number>();
    tickets.forEach((t) => {
      if (
        t.assignedAgentId &&
        (t.status === 'IN_PROGRESS' || t.status === 'PENDING' || t.status === 'ESCALATED')
      ) {
        map.set(t.assignedAgentId, (map.get(t.assignedAgentId) || 0) + 1);
      }
    });
    return map;
  }, [tickets]);

  // Available region filter options from accounts
  const regionFilterOptions = useMemo(() => {
    const set = new Set<string>();
    accounts.forEach((acc) => {
      (acc.assignedProvinces || []).forEach((p) => set.add(p));
      (acc.assignedCities || []).forEach((c) => set.add(c));
    });
    return Array.from(set).sort();
  }, [accounts]);

  // Summary KPIs
  const summary = useMemo(() => {
    const total = accounts.length;
    const activeAgents = accounts.filter(
      (a) => (a.role === 'agent' || !a.role) && a.status === 'Aktif'
    ).length;
    const activeSpv = accounts.filter(
      (a) => a.role === 'helpdesk_spv' && a.status === 'Aktif'
    ).length;
    const inactive = accounts.filter((a) => a.status === 'Nonaktif').length;
    return { total, activeAgents, activeSpv, inactive };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      const normalizedRole = acc.role || 'agent';
      if (roleFilter === 'agent' && normalizedRole !== 'agent') return false;
      if (roleFilter === 'helpdesk_spv' && normalizedRole !== 'helpdesk_spv') return false;
      if (statusFilter !== 'ALL' && acc.status !== statusFilter) return false;
      if (regionFilter === 'GLOBAL' && !acc.isGlobal) return false;
      if (regionFilter !== 'ALL' && regionFilter !== 'GLOBAL') {
        const matchesRegion =
          (acc.assignedProvinces || []).includes(regionFilter) ||
          (acc.assignedCities || []).includes(regionFilter);
        if (!matchesRegion) return false;
      }
      if (q) {
        const hay = `${acc.nama} ${acc.username} ${acc.email || ''} ${summarizeRegion(acc)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, searchQuery, roleFilter, regionFilter, statusFilter]);

  const toggleItem = (
    item: string,
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const openCreateModal = () => {
    setEditingAccount(null);
    setNama('');
    setUsername('');
    setEmail('');
    setPassword('');
    setShowFormPassword(false);
    setRole('agent');
    setIsGlobal(false);
    setSelectedProvinces(['DKI Jakarta']);
    setSelectedCities(['Jakarta Selatan']);
    setSelectedDistricts([]);
    setMaxConcurrentTickets(5);
    setAutoAssignEnabled(true);
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (acc: HelpdeskAgent) => {
    setEditingAccount(acc);
    setNama(acc.nama);
    setUsername(acc.username);
    setEmail(acc.email || '');
    setPassword(acc.password || '');
    setShowFormPassword(false);
    setRole(acc.role || 'agent');
    setIsGlobal(Boolean(acc.isGlobal));
    setSelectedProvinces(acc.assignedProvinces || []);
    setSelectedCities(acc.assignedCities || []);
    setSelectedDistricts(acc.assignedDistricts || []);
    setMaxConcurrentTickets(acc.maxConcurrentTickets || 5);
    setAutoAssignEnabled(acc.autoAssignEnabled ?? true);
    setFormError(null);
    setShowFormModal(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNama = nama.trim();
    const cleanUser = username.trim().toLowerCase().replace(/\s+/g, '');
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (cleanNama.length < 2) {
      setFormError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (cleanUser.length < 3) {
      setFormError('Username minimal 3 karakter tanpa spasi.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Masukkan alamat email yang valid.');
      return;
    }
    if (!editingAccount && cleanPass.length < 4) {
      setFormError('Kata sandi minimal 4 karakter.');
      return;
    }
    if (editingAccount && cleanPass && cleanPass.length < 4) {
      setFormError('Kata sandi minimal 4 karakter.');
      return;
    }
    if (
      !isGlobal &&
      selectedProvinces.length === 0 &&
      selectedCities.length === 0 &&
      selectedDistricts.length === 0
    ) {
      setFormError('Pilih minimal 1 wilayah penugasan atau aktifkan Semua Wilayah (Global).');
      return;
    }

    // Strict Anti-Duplicate Validation (Username & Email)
    const dupUsername = accounts.find(
      (a) =>
        a.id !== editingAccount?.id &&
        (a.username || '').trim().toLowerCase() === cleanUser
    );
    if (dupUsername) {
      setFormError(`Username "${cleanUser}" sudah digunakan oleh akun ${dupUsername.nama}.`);
      return;
    }

    const dupEmail = accounts.find(
      (a) =>
        a.id !== editingAccount?.id &&
        (a.email || '').trim().toLowerCase() === cleanEmail
    );
    if (dupEmail) {
      setFormError(`Email "${cleanEmail}" sudah terdaftar pada akun ${dupEmail.nama}.`);
      return;
    }

    setIsSaving(true);
    try {
      const payload: HelpdeskAgent = {
        id: editingAccount?.id || '',
        role,
        nama: cleanNama,
        username: cleanUser,
        email: cleanEmail,
        password: cleanPass || editingAccount?.password || 'agent123',
        status: editingAccount?.status || 'Aktif',
        isGlobal,
        assignedProvinces: isGlobal ? [] : selectedProvinces,
        assignedCities: isGlobal ? [] : selectedCities,
        assignedDistricts: isGlobal ? [] : selectedDistricts,
        maxConcurrentTickets:
          role === 'agent' ? Math.min(50, Math.max(1, Number(maxConcurrentTickets) || 5)) : 1,
        presenceStatus: editingAccount?.presenceStatus || 'Offline',
        presenceUpdatedAtMs: editingAccount?.presenceUpdatedAtMs || Date.now(),
        autoAssignEnabled: role === 'agent' ? autoAssignEnabled : false,
        activeTicketCount: editingAccount?.activeTicketCount || 0,
        lastAssignedAtMs: editingAccount?.lastAssignedAtMs || 0,
        createdAt: editingAccount?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveHelpdeskAgent(payload);
      setShowFormModal(false);
      onNotify(
        'success',
        editingAccount
          ? `Akun ${cleanNama} (${formatHelpdeskRoleLabel(role)}) berhasil diperbarui.`
          : `Akun baru ${cleanNama} (${formatHelpdeskRoleLabel(role)}) berhasil dibuat.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan akun Helpdesk.');
    } finally {
      setIsSaving(false);
    }
  };

  const openResetPasswordModal = (acc: HelpdeskAgent) => {
    setResetTarget(acc);
    setNewPassword('');
    setConfirmPassword('');
    setShowResetPassword(false);
    setResetError(null);
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    const cleanNew = newPassword.trim();
    if (cleanNew.length < 4) {
      setResetError('Kata sandi baru minimal 4 karakter.');
      return;
    }
    if (cleanNew !== confirmPassword.trim()) {
      setResetError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsResetting(true);
    try {
      await resetHelpdeskAccountPassword(resetTarget.id, cleanNew);
      onNotify('success', `Kata sandi akun ${resetTarget.nama} berhasil direset.`);
      setResetTarget(null);
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Gagal mereset kata sandi.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleToggleStatus = async (acc: HelpdeskAgent) => {
    if (acc.id === session.id) {
      onNotify('error', 'Anda tidak dapat menonaktifkan akun yang sedang digunakan.');
      return;
    }
    const next = acc.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    try {
      await toggleHelpdeskAgentStatus(acc.id, next);
      onNotify('success', `Status akun ${acc.nama} diubah menjadi ${next}.`);
    } catch {
      onNotify('error', 'Gagal mengubah status akun.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.id === session.id) {
      onNotify('error', 'Anda tidak dapat menghapus akun yang sedang aktif digunakan.');
      setDeleteTarget(null);
      return;
    }
    setIsDeleting(true);
    try {
      await deleteHelpdeskAgent(deleteTarget.id);
      onNotify('success', `Akun ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch {
      onNotify('error', 'Gagal menghapus akun.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Kelola Akun Helpdesk
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tambah, ubah cakupan wilayah, reset kata sandi, dan kelola status akses Agent serta Supervisor (SPV).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Akun Baru
        </button>
      </div>

      {/* Flat Single-Elevation KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Total Akun Helpdesk</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {summary.total}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Terdaftar di portal internal</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Agent Aktif</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-teal-700 mt-1">
            {summary.activeAgents}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Siap menangani live chat</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Supervisor (SPV) Aktif</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-indigo-700 mt-1">
            {summary.activeSpv}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Akses monitoring & report</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Akun Nonaktif</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-600 mt-1">
            {summary.inactive}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Akses login ditangguhkan</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, username, email, atau wilayah..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Role Segmented Filter */}
          <div className="flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'agent', label: 'Agent' },
                { id: 'helpdesk_spv', label: 'SPV' },
              ] as { id: RoleFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRoleFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  roleFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Wilayah Select */}
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Filter Wilayah"
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="ALL">Semua Wilayah</option>
            <option value="GLOBAL">Global (Semua Wilayah)</option>
            {regionFilterOptions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          {/* Status Select */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            aria-label="Filter Status"
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="ALL">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Accounts Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama &amp; Kredensial</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Cakupan Wilayah</th>
                <th className="py-3 px-4 text-right">Beban / Kapasitas</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-slate-500">
                    Tidak ada akun yang cocok dengan filter pencarian saat ini.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const normalizedRole = acc.role || 'agent';
                  const liveActive = activeCountByAgent.get(acc.id) ?? 0;
                  const isSelf = acc.id === session.id;

                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">
                          {acc.nama}
                          {isSelf && (
                            <span className="ml-2 text-xs font-normal text-teal-700">
                              (Anda)
                            </span>
                          )}
                        </p>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <span className="font-mono">@{acc.username}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[210px]">{acc.email || '-'}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            normalizedRole === 'helpdesk_admin'
                              ? 'text-slate-900'
                              : normalizedRole === 'helpdesk_spv'
                              ? 'text-indigo-700'
                              : 'text-teal-700'
                          }`}
                        >
                          {formatHelpdeskRoleLabel(normalizedRole)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-700 max-w-[260px]">
                        <span className="inline-flex items-center gap-1.5">
                          {acc.isGlobal ? (
                            <Globe className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{summarizeRegion(acc)}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {normalizedRole === 'agent' ? (
                          <div>
                            <span className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                              {liveActive} / {acc.maxConcurrentTickets || 5}
                            </span>
                            <p className="text-[11px] text-slate-500">
                              {acc.autoAssignEnabled !== false ? 'Auto-Assign Aktif' : 'Manual Claim'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold">
                          <span
                            className={
                              acc.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-500'
                            }
                          >
                            {acc.status}
                          </span>
                          {normalizedRole === 'agent' && acc.status === 'Aktif' && (
                            <span className="text-slate-400 font-normal">
                              {' '}
                              · {acc.presenceStatus}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                            title="Edit Data Akun"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openResetPasswordModal(acc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                            title="Reset Kata Sandi"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">Reset Sandi</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleStatus(acc)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              acc.status === 'Aktif'
                                ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                                : 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                            }`}
                            title={acc.status === 'Aktif' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span className="hidden xl:inline">
                              {acc.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeleteTarget(acc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            title="Hapus Akun"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal 1: Create / Edit Account */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveAccount}
            className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl my-8 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingAccount ? 'Edit Akun Helpdesk' : 'Tambah Akun Helpdesk Baru'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Atur kredensial, peran internal, cakupan wilayah, dan kapasitas penanganan tiket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Role Internal
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as HelpdeskAccountRole)}
                    disabled={editingAccount?.role === 'helpdesk_admin'}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100"
                  >
                    <option value="agent">Agent Live Chat</option>
                    <option value="helpdesk_spv">Supervisor (SPV)</option>
                    {editingAccount?.role === 'helpdesk_admin' && (
                      <option value="helpdesk_admin">Admin Helpdesk</option>
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Username (Unik)
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: agent.bandung"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Email (Unik)
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@swaraku.online"
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {editingAccount ? 'Kata Sandi (Kosongkan jika tetap)' : 'Kata Sandi'}
                  </label>
                  <div className="relative">
                    <input
                      type={showFormPassword ? 'text' : 'password'}
                      required={!editingAccount}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 4 karakter"
                      className="w-full min-h-[40px] pl-3 pr-10 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowFormPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Toggle visibilitas sandi"
                    >
                      {showFormPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {role === 'agent' && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Batas Kapasitas Tiket Aktif
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={maxConcurrentTickets}
                      onChange={(e) => setMaxConcurrentTickets(Number(e.target.value) || 5)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                  </div>
                )}
              </div>

              {role === 'agent' && (
                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoAssignEnabled}
                    onChange={(e) => setAutoAssignEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Aktifkan Smart Routing Auto-Assign untuk Agent ini</span>
                </label>
              )}

              {/* Regional Scope Section */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Cakupan Wilayah Penugasan
                    </p>
                    <p className="text-xs text-slate-500">
                      Pilih Semua Wilayah (Global) atau tentukan Provinsi, Kota, dan Kecamatan tertentu.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isGlobal}
                      onChange={(e) => setIsGlobal(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    <span>Semua Wilayah (Global)</span>
                  </label>
                </div>

                {!isGlobal && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Provinsi */}
                    <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Provinsi ({selectedProvinces.length})
                      </p>
                      <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                        {provinceList.map((prov) => (
                          <label
                            key={prov}
                            className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-0.5"
                          >
                            <input
                              type="checkbox"
                              checked={selectedProvinces.includes(prov)}
                              onChange={() =>
                                toggleItem(prov, selectedProvinces, setSelectedProvinces)
                              }
                              className="w-3.5 h-3.5 rounded border-slate-300 text-teal-700"
                            />
                            <span className="truncate">{prov}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Kota / Kab */}
                    <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Kota / Kabupaten ({selectedCities.length})
                      </p>
                      <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                        {availableCities.map((kota) => (
                          <label
                            key={`${kota.provinsi}-${kota.nama}`}
                            className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-0.5"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCities.includes(kota.nama)}
                              onChange={() =>
                                toggleItem(kota.nama, selectedCities, setSelectedCities)
                              }
                              className="w-3.5 h-3.5 rounded border-slate-300 text-teal-700"
                            />
                            <span className="truncate">{kota.nama}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Kecamatan */}
                    <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-700">
                        Kecamatan ({selectedDistricts.length})
                      </p>
                      {availableDistricts.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          Pilih Kota terlebih dahulu untuk memilih kecamatan spesifik (opsional).
                        </p>
                      ) : (
                        <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                          {availableDistricts.map((d) => (
                            <label
                              key={`${d.kota}-${d.kecamatan}`}
                              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer py-0.5"
                            >
                              <input
                                type="checkbox"
                                checked={selectedDistricts.includes(d.kecamatan)}
                                onChange={() =>
                                  toggleItem(
                                    d.kecamatan,
                                    selectedDistricts,
                                    setSelectedDistricts
                                  )
                                }
                                className="w-3.5 h-3.5 rounded border-slate-300 text-teal-700"
                              />
                              <span className="truncate">{d.kecamatan}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer"
              >
                {isSaving
                  ? 'Menyimpan...'
                  : editingAccount
                  ? 'Simpan Perubahan'
                  : 'Buat Akun'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmResetPassword}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Reset Kata Sandi</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {resetTarget.nama} · @{resetTarget.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Tutup modal reset sandi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {resetError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{resetError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 4 karakter"
                    className="w-full min-h-[40px] pl-3 pr-10 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Toggle sandi"
                  >
                    {showResetPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type={showResetPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isResetting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isResetting ? 'Menyimpan...' : 'Simpan Sandi Baru'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Delete Account Confirmation (No browser confirm()) */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Hapus Akun Helpdesk</h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Tutup konfirmasi hapus"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-sm text-slate-700">
                Apakah Anda yakin ingin menghapus akun{' '}
                <span className="font-semibold text-slate-900">{deleteTarget.nama}</span> (
                <span className="font-mono text-xs">@{deleteTarget.username}</span> ·{' '}
                {formatHelpdeskRoleLabel(deleteTarget.role || 'agent')})?
              </p>
              <p className="text-xs text-slate-500">
                Akses login akun ini ke portal Helpdesk akan langsung dicabut. Riwayat tiket dan audit log yang sudah tersimpan tetap aman.
              </p>
            </div>
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer"
              >
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus Akun'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
