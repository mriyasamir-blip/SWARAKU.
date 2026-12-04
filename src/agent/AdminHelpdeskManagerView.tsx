import React, { useEffect, useMemo, useState } from 'react';
import {
  Headphones,
  Plus,
  Pencil,
  Power,
  Trash2,
  ShieldAlert,
  Star,
  Globe,
  MapPin,
  CheckCircle2,
  X,
  Users,
  Ticket,
  Copy,
  Check,
} from 'lucide-react';
import { WILAYAH_INDONESIA } from '../data/wilayahIndonesia';
import {
  formatDurationShort,
  type HelpdeskAgent,
  type HelpdeskTicket,
} from '../helpdesk/types';
import {
  deleteHelpdeskAgent,
  resolveHelpdeskTicket,
  saveHelpdeskAgent,
  subscribeAllHelpdeskTickets,
  subscribeHelpdeskAgents,
  toggleHelpdeskAgentStatus,
} from '../helpdesk/helpdeskService';

interface AdminHelpdeskManagerViewProps {
  adminUser: {
    id: string;
    nama: string;
    role: string;
  };
  onNotify?: (msg: string) => void;
}

type AdminSubTab = 'agents' | 'tickets';

export const AdminHelpdeskManagerView: React.FC<AdminHelpdeskManagerViewProps> = ({
  adminUser,
  onNotify,
}) => {
  const [agents, setAgents] = useState<HelpdeskAgent[]>([]);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [subTab, setSubTab] = useState<AdminSubTab>('agents');
  const [ticketFilter, setTicketFilter] = useState<'ESCALATED' | 'OPEN' | 'ACTIVE' | 'RESOLVED' | 'ALL'>(
    'ESCALATED'
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Agent Create/Edit Modal State
  const [showAgentModal, setShowAgentModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<HelpdeskAgent | null>(null);
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isGlobal, setIsGlobal] = useState(false);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>([]);
  const [maxConcurrentTickets, setMaxConcurrentTickets] = useState<number>(5);
  const [autoAssignEnabled, setAutoAssignEnabled] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Quick Resolve Escalated Ticket Modal
  const [resolveTarget, setResolveTarget] = useState<HelpdeskTicket | null>(null);
  const [resolveSummary, setResolveSummary] = useState('');
  const [isResolving, setIsResolving] = useState(false);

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

  useEffect(() => {
    const unsubAgents = subscribeHelpdeskAgents(setAgents);
    const unsubTickets = subscribeAllHelpdeskTickets(setTickets);
    return () => {
      unsubAgents();
      unsubTickets();
    };
  }, []);

  const summary = useMemo(() => {
    const totalTickets = tickets.length;
    const escalatedTickets = tickets.filter((t) => t.status === 'ESCALATED').length;
    const openTickets = tickets.filter((t) => t.status === 'OPEN').length;
    const rated = tickets.filter((t) => typeof t.csatRating === 'number' && t.csatRating > 0);
    const avgCsat =
      rated.length > 0
        ? rated.reduce((sum, t) => sum + (t.csatRating || 0), 0) / rated.length
        : null;
    const onlineAgents = agents.filter(
      (a) => a.status === 'Aktif' && a.presenceStatus === 'Online'
    ).length;
    const activeAgents = agents.filter((a) => a.status === 'Aktif').length;

    return {
      totalTickets,
      escalatedTickets,
      openTickets,
      avgCsat,
      ratedCount: rated.length,
      onlineAgents,
      activeAgents,
    };
  }, [tickets, agents]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (ticketFilter === 'ALL') return true;
      if (ticketFilter === 'ACTIVE') return t.status === 'IN_PROGRESS' || t.status === 'PENDING';
      return t.status === ticketFilter;
    });
  }, [tickets, ticketFilter]);

  const agentPortalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?mode=agent`
      : 'https://swaraku.online/?mode=agent';

  const handleCopyUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(agentPortalUrl).catch(() => {});
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    }
  };

  const openCreateModal = () => {
    setEditingAgent(null);
    setNama('');
    setUsername('');
    setEmail('');
    setPassword('agent123');
    setIsGlobal(false);
    setSelectedProvinces(['DKI Jakarta']);
    setSelectedCities(['Jakarta Selatan']);
    setSelectedDistricts([]);
    setMaxConcurrentTickets(5);
    setAutoAssignEnabled(true);
    setFormError(null);
    setShowAgentModal(true);
  };

  const openEditModal = (agent: HelpdeskAgent) => {
    setEditingAgent(agent);
    setNama(agent.nama);
    setUsername(agent.username);
    setEmail(agent.email || '');
    setPassword(agent.password || 'agent123');
    setIsGlobal(agent.isGlobal);
    setSelectedProvinces(agent.assignedProvinces || []);
    setSelectedCities(agent.assignedCities || []);
    setSelectedDistricts(agent.assignedDistricts || []);
    setMaxConcurrentTickets(agent.maxConcurrentTickets || 5);
    setAutoAssignEnabled(agent.autoAssignEnabled ?? true);
    setFormError(null);
    setShowAgentModal(true);
  };

  const toggleItemInList = (
    list: string[],
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanNama = nama.trim();
    const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (cleanNama.length < 2) {
      setFormError('Nama Agent minimal 2 karakter.');
      return;
    }
    if (cleanUsername.length < 2) {
      setFormError('Username Agent minimal 2 karakter.');
      return;
    }
    if (cleanPassword.length < 4) {
      setFormError('Kata sandi minimal 4 karakter.');
      return;
    }
    if (
      !isGlobal &&
      selectedProvinces.length === 0 &&
      selectedCities.length === 0 &&
      selectedDistricts.length === 0
    ) {
      setFormError('Pilih minimal 1 wilayah penugasan atau aktifkan opsi Semua Wilayah (Global).');
      return;
    }

    const dup = agents.find(
      (a) =>
        a.id !== editingAgent?.id &&
        (a.username.toLowerCase() === cleanUsername ||
          (cleanEmail && a.email.toLowerCase() === cleanEmail))
    );
    if (dup) {
      setFormError('Username atau Email sudah digunakan oleh akun Agent lain.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: HelpdeskAgent = {
        id: editingAgent?.id || `agent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: 'agent',
        nama: cleanNama,
        username: cleanUsername,
        email: cleanEmail,
        password: cleanPassword,
        status: editingAgent?.status || 'Aktif',
        isGlobal,
        assignedProvinces: isGlobal ? [] : selectedProvinces,
        assignedCities: isGlobal ? [] : selectedCities,
        assignedDistricts: isGlobal ? [] : selectedDistricts,
        maxConcurrentTickets: Math.min(50, Math.max(1, Number(maxConcurrentTickets) || 5)),
        presenceStatus: editingAgent?.presenceStatus || 'Offline',
        autoAssignEnabled,
        activeTicketCount: editingAgent?.activeTicketCount || 0,
        lastAssignedAtMs: editingAgent?.lastAssignedAtMs || 0,
        createdAt: editingAgent?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await saveHelpdeskAgent(payload);
      setShowAgentModal(false);
      onNotify?.(
        editingAgent
          ? `Akun Agent ${cleanNama} berhasil diperbarui.`
          : `Akun Agent ${cleanNama} berhasil ditambahkan.`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan akun Agent.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleAgentActive = async (agent: HelpdeskAgent) => {
    const nextStatus = agent.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    try {
      await toggleHelpdeskAgentStatus(agent.id, nextStatus);
      onNotify?.(`Status Agent ${agent.nama} diubah menjadi ${nextStatus}.`);
    } catch {
      onNotify?.('Gagal memperbarui status Agent.');
    }
  };

  const handleDeleteAgent = async (agent: HelpdeskAgent) => {
    try {
      await deleteHelpdeskAgent(agent.id);
      onNotify?.(`Akun Agent ${agent.nama} telah dihapus.`);
    } catch {
      onNotify?.('Gagal menghapus akun Agent.');
    }
  };

  const handleAdminResolveTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolveTarget || !resolveSummary.trim() || isResolving) return;
    setIsResolving(true);
    try {
      await resolveHelpdeskTicket(
        resolveTarget,
        {
          id: adminUser.id,
          nama: adminUser.nama,
          role: adminUser.role === 'super_admin' ? 'super_admin' : 'admin',
        },
        resolveSummary
      );
      setResolveTarget(null);
      setResolveSummary('');
      onNotify?.(`Tiket ${resolveTarget.ticketNumber} telah diselesaikan oleh Admin.`);
    } catch {
      onNotify?.('Gagal menyelesaikan tiket.');
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                Kelola Agent &amp; Helpdesk
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manajemen akun Agent terisolasi, cakupan wilayah, kapasitas tiket, dan pemantauan eskalasi.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {copiedUrl ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-500" />
            )}
            <span>{copiedUrl ? 'URL Portal Agent Disalin' : 'Salin Link ?mode=agent'}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Agent Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 bg-white rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Total Tiket Helpdesk</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {summary.totalTickets}
          </p>
          <span className="text-xs text-slate-500">
            {summary.openTickets} menunggu di antrean OPEN
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Tiket Eskalasi (ESCALATED)</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1">
            {summary.escalatedTickets}
          </p>
          <span className="text-xs text-rose-600">Memerlukan perhatian Admin</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Rata-rata CSAT</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1 flex items-center gap-1.5">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            <span>{summary.avgCsat != null ? summary.avgCsat.toFixed(1) : '-'}</span>
            <span className="text-sm font-normal text-slate-400">/ 5.0</span>
          </p>
          <span className="text-xs text-slate-500">
            Dari {summary.ratedCount} penilaian pelapor
          </span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500">Status Agent Online</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
            {summary.onlineAgents}
            <span className="text-sm font-normal text-slate-400"> / {summary.activeAgents}</span>
          </p>
          <span className="text-xs text-slate-500">Agent aktif siap menerima tiket</span>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('agents')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === 'agents'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Daftar Akun Agent ({agents.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('tickets')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === 'tickets'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Ticket className="w-4 h-4" />
          <span>
            Monitor Tiket &amp; Eskalasi
            {summary.escalatedTickets > 0 ? ` (${summary.escalatedTickets} Eskalasi)` : ''}
          </span>
        </button>
      </div>

      {/* SUB-TAB 1: AGENT MANAGEMENT TABLE */}
      {subTab === 'agents' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Nama &amp; Kredensial</th>
                  <th className="py-3 px-4 font-semibold">Cakupan Wilayah</th>
                  <th className="py-3 px-4 font-semibold">Kapasitas Tiket</th>
                  <th className="py-3 px-4 font-semibold">Presence &amp; Akun</th>
                  <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      Belum ada akun Agent terdaftar.
                    </td>
                  </tr>
                ) : (
                  agents.map((ag) => {
                    const liveLoad = tickets.filter(
                      (t) =>
                        t.assignedAgentId === ag.id &&
                        (t.status === 'IN_PROGRESS' || t.status === 'PENDING')
                    ).length;

                    const wilayahText = ag.isGlobal
                      ? 'Semua Wilayah (Global)'
                      : [
                          ag.assignedDistricts?.length
                            ? `Kec: ${ag.assignedDistricts.join(', ')}`
                            : '',
                          ag.assignedCities?.length ? `Kota: ${ag.assignedCities.join(', ')}` : '',
                          ag.assignedProvinces?.length
                            ? `Prov: ${ag.assignedProvinces.join(', ')}`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '-';

                    return (
                      <tr key={ag.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900 text-sm">{ag.nama}</p>
                          <p className="text-slate-500 font-mono">
                            @{ag.username} {ag.email ? `· ${ag.email}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="flex items-start gap-1.5 text-slate-700">
                            {ag.isGlobal ? (
                              <Globe className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span className="leading-relaxed">{wilayahText}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          <span className="font-bold text-slate-900">
                            {liveLoad} / {ag.maxConcurrentTickets || 5}
                          </span>
                          <span className="block text-[11px] font-sans text-slate-500">
                            Auto-Assign: {ag.autoAssignEnabled !== false ? 'Aktif' : 'Manual'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`font-semibold ${
                              ag.presenceStatus === 'Online'
                                ? 'text-emerald-700'
                                : ag.presenceStatus === 'Busy'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {ag.presenceStatus}
                          </span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span
                            className={`font-semibold ${
                              ag.status === 'Aktif' ? 'text-teal-700' : 'text-rose-700'
                            }`}
                          >
                            {ag.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(ag)}
                              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                              title="Edit Agent"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleAgentActive(ag)}
                              className={`p-2 rounded-lg border cursor-pointer ${
                                ag.status === 'Aktif'
                                  ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                              title={ag.status === 'Aktif' ? 'Nonaktifkan Agent' : 'Aktifkan Agent'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAgent(ag)}
                              className="p-2 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                              title="Hapus Agent"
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
      )}

      {/* SUB-TAB 2: TICKET & ESCALATION MONITORING */}
      {subTab === 'tickets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ESCALATED', label: `Eskalasi (${summary.escalatedTickets})` },
                { id: 'OPEN', label: `Antrean OPEN (${summary.openTickets})` },
                { id: 'ACTIVE', label: 'Sedang Ditangani' },
                { id: 'RESOLVED', label: 'Selesai' },
                { id: 'ALL', label: `Semua (${summary.totalTickets})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTicketFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  ticketFilter === f.id
                    ? 'bg-teal-700 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Tiket &amp; Pelapor</th>
                    <th className="py-3 px-4 font-semibold">Wilayah &amp; Kategori</th>
                    <th className="py-3 px-4 font-semibold">Status &amp; Agent</th>
                    <th className="py-3 px-4 font-semibold">FRT / CSAT</th>
                    <th className="py-3 px-4 font-semibold text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTickets.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        Tidak ada tiket untuk filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredTickets.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <p className="font-mono tabular-nums font-bold text-slate-900">
                            {t.ticketNumber}
                          </p>
                          <p className="font-semibold text-slate-800">{t.reporterName}</p>
                          <p className="text-slate-500 font-mono">{t.reporterWhatsapp}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-900">
                            {t.kecamatan}, {t.kota}
                          </p>
                          <p className="text-slate-500">
                            {t.category} · Prioritas {t.priority}
                          </p>
                          {t.escalatedReason && (
                            <p className="text-rose-700 mt-1 flex items-start gap-1">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>Alasan Eskalasi: {t.escalatedReason}</span>
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`font-bold ${
                              t.status === 'ESCALATED'
                                ? 'text-rose-700'
                                : t.status === 'RESOLVED'
                                ? 'text-emerald-700'
                                : t.status === 'OPEN'
                                ? 'text-amber-700'
                                : 'text-teal-700'
                            }`}
                          >
                            {t.status}
                          </span>
                          <p className="text-slate-500 mt-0.5">
                            Agent: {t.assignedAgentName || 'Belum diklaim'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums">
                          <p className="text-slate-800">
                            FRT:{' '}
                            {t.firstResponseAtMs
                              ? formatDurationShort(t.firstResponseAtMs - t.createdAtMs)
                              : '-'}
                          </p>
                          <p className="text-amber-700">
                            CSAT: {t.csatRating ? `${t.csatRating}/5` : '-'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {t.status !== 'RESOLVED' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setResolveTarget(t);
                                setResolveSummary('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Selesaikan</span>
                            </button>
                          ) : (
                            <span className="text-slate-400">Tertutup</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Create / Edit Agent */}
      {showAgentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveAgent}
            className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">
                {editingAgent ? `Edit Agent: ${editingAgent.nama}` : 'Tambah Akun Agent Helpdesk'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAgentModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Raka Pratama"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Username *</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Contoh: agent.jaksel"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  maxLength={150}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="agent@swaraku.online"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Kata Sandi *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            {/* Kapasitas & Auto-Assign */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Batas Kapasitas Tiket Aktif (Default: 5)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={maxConcurrentTickets}
                  onChange={(e) => setMaxConcurrentTickets(Number(e.target.value) || 5)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="flex items-end pb-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoAssignEnabled}
                    onChange={(e) => setAutoAssignEnabled(e.target.checked)}
                    className="w-4 h-4 accent-teal-700"
                  />
                  <span>Izinkan Auto-Assign (Smart Routing)</span>
                </label>
              </div>
            </div>

            {/* Cakupan Wilayah Penugasan */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  Cakupan Wilayah Penugasan
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-teal-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isGlobal}
                    onChange={(e) => setIsGlobal(e.target.checked)}
                    className="w-4 h-4 accent-teal-700"
                  />
                  <span>Semua Wilayah / Global</span>
                </label>
              </div>

              {!isGlobal && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  {/* Multi-select Provinsi */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      1. Provinsi ({selectedProvinces.length} dipilih)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {provinceList.map((prov) => {
                        const checked = selectedProvinces.includes(prov);
                        return (
                          <button
                            key={prov}
                            type="button"
                            onClick={() =>
                              toggleItemInList(selectedProvinces, prov, setSelectedProvinces)
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {prov}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Multi-select Kota */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 block">
                      2. Kota / Kabupaten ({selectedCities.length} dipilih)
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {availableCities.map((city) => {
                        const checked = selectedCities.includes(city.nama);
                        return (
                          <button
                            key={city.nama}
                            type="button"
                            onClick={() =>
                              toggleItemInList(selectedCities, city.nama, setSelectedCities)
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-teal-700 text-white border-teal-700'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {city.nama}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Multi-select Kecamatan (from chosen cities) */}
                  {availableDistricts.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-slate-600 block">
                        3. Kecamatan Spesifik (Opsional · {selectedDistricts.length} dipilih)
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                        {availableDistricts.map((item) => {
                          const checked = selectedDistricts.includes(item.kecamatan);
                          return (
                            <button
                              key={`${item.kota}-${item.kecamatan}`}
                              type="button"
                              onClick={() =>
                                toggleItemInList(
                                  selectedDistricts,
                                  item.kecamatan,
                                  setSelectedDistricts
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                checked
                                  ? 'bg-slate-900 text-white border-slate-900'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {item.kecamatan}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowAgentModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer"
              >
                {isSaving ? 'Menyimpan...' : editingAgent ? 'Simpan Perubahan' : 'Simpan Akun Agent'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Admin Quick Resolve Ticket */}
      {resolveTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAdminResolveTicket}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Selesaikan Tiket {resolveTarget.ticketNumber}
              </h3>
              <button
                type="button"
                onClick={() => setResolveTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Ringkasan Penyelesaian Admin *
              </label>
              <textarea
                required
                rows={3}
                maxLength={1000}
                value={resolveSummary}
                onChange={(e) => setResolveSummary(e.target.value)}
                placeholder="Tuliskan hasil tindak lanjut eskalasi / solusi akhir..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResolveTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!resolveSummary.trim() || isResolving}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
              >
                {isResolving ? 'Menyimpan...' : 'Tandai Selesai'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
