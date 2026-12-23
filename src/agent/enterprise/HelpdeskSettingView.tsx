import React, { useEffect, useState } from 'react';
import {
  Clock,
  KeyRound,
  MessageSquare,
  Plus,
  Save,
  Search,
  Settings,
  Shield,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import {
  deleteHelpdeskAgent,
  resetHelpdeskAccountPassword,
  saveHelpdeskAgent,
  toggleHelpdeskAgentStatus,
} from '../../helpdesk/helpdeskService';
import {
  formatHelpdeskRoleLabel,
  type HelpdeskAccountRole,
  type HelpdeskAgent,
} from '../../helpdesk/types';
import {
  AUX_STATUS_OPTIONS,
  saveHelpdeskSettings,
  type AuxStatusCode,
  type HelpdeskSettingsConfig,
} from '../../helpdesk/helpdeskEnterpriseService';

interface HelpdeskSettingViewProps {
  agents: HelpdeskAgent[];
  settings: HelpdeskSettingsConfig;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type SettingCategory = 'general' | 'team' | 'chat' | 'ticketing' | 'aux';

export const HelpdeskSettingView: React.FC<HelpdeskSettingViewProps> = ({
  agents,
  settings,
  onNotify,
}) => {
  const [category, setCategory] = useState<SettingCategory>('general');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<HelpdeskSettingsConfig>(settings);
  const [saving, setSaving] = useState(false);

  // Team Management Modal State
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<HelpdeskAgent | null>(null);
  const [formNama, setFormNama] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<HelpdeskAccountRole>('agent');
  const [formIsGlobal, setFormIsGlobal] = useState(true);
  const [formGroup, setFormGroup] = useState('L1 Teknis');
  const [formMaxTickets, setFormMaxTickets] = useState(5);

  // Inline quick additions
  const [newQuickCmd, setNewQuickCmd] = useState('');
  const [newQuickLabel, setNewQuickLabel] = useState('');
  const [newQuickBody, setNewQuickBody] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');

  // Reset Password inline state
  const [resetTarget, setResetTarget] = useState<HelpdeskAgent | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSaveSettings = async (next: HelpdeskSettingsConfig = draft) => {
    setSaving(true);
    try {
      await saveHelpdeskSettings(next);
      onNotify('success', 'Pengaturan Helpdesk berhasil disimpan.');
    } catch {
      onNotify('error', 'Gagal menyimpan pengaturan ke Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const openCreateAgent = () => {
    setEditingAgent(null);
    setFormNama('');
    setFormUsername('');
    setFormEmail('');
    setFormPassword('');
    setFormRole('agent');
    setFormIsGlobal(true);
    setFormGroup(draft.groups[0]?.name || 'L1 Teknis');
    setFormMaxTickets(5);
    setAgentModalOpen(true);
  };

  const openEditAgent = (ag: HelpdeskAgent) => {
    const ext = ag as HelpdeskAgent & { groupName?: string };
    setEditingAgent(ag);
    setFormNama(ag.nama);
    setFormUsername(ag.username);
    setFormEmail(ag.email || '');
    setFormPassword(ag.password || '');
    setFormRole(ag.role);
    setFormIsGlobal(ag.isGlobal);
    setFormGroup(ext.groupName || draft.groups[0]?.name || 'L1 Teknis');
    setFormMaxTickets(ag.maxConcurrentTickets || 5);
    setAgentModalOpen(true);
  };

  const handleSubmitAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim() || !formUsername.trim()) {
      onNotify('error', 'Nama dan username wajib diisi.');
      return;
    }
    if (!editingAgent && formPassword.trim().length < 4) {
      onNotify('error', 'Password minimal 4 karakter.');
      return;
    }
    try {
      const payload: HelpdeskAgent & { groupName?: string } = {
        id: editingAgent?.id || `agent-${Date.now()}`,
        role: formRole,
        nama: formNama.trim(),
        username: formUsername.trim().toLowerCase(),
        email: formEmail.trim().toLowerCase(),
        password: formPassword.trim() || editingAgent?.password || 'agent123',
        status: editingAgent?.status || 'Aktif',
        isGlobal: formIsGlobal,
        assignedProvinces: editingAgent?.assignedProvinces || [],
        assignedCities: editingAgent?.assignedCities || [],
        assignedDistricts: editingAgent?.assignedDistricts || [],
        maxConcurrentTickets: Math.max(1, Number(formMaxTickets) || 5),
        presenceStatus: editingAgent?.presenceStatus || 'Offline',
        autoAssignEnabled: editingAgent?.autoAssignEnabled ?? true,
        activeTicketCount: editingAgent?.activeTicketCount || 0,
        lastAssignedAtMs: editingAgent?.lastAssignedAtMs || 0,
        createdAt: editingAgent?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        groupName: formGroup,
      };
      const saved = await saveHelpdeskAgent(payload);
      if (formGroup.trim()) {
        try {
          await updateDoc(doc(db, 'helpdesk_agents', saved.id), {
            groupName: formGroup.trim().slice(0, 80),
          });
        } catch {
          // Non-blocking fallback
        }
      }
      setAgentModalOpen(false);
      onNotify(
        'success',
        editingAgent
          ? `Akun ${payload.nama} berhasil diperbarui.`
          : `Akun ${payload.nama} berhasil ditambahkan.`
      );
    } catch {
      onNotify('error', 'Gagal menyimpan akun Helpdesk.');
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!resetTarget || resetPassValue.trim().length < 4) {
      onNotify('error', 'Password baru minimal 4 karakter.');
      return;
    }
    try {
      await resetHelpdeskAccountPassword(resetTarget.id, resetPassValue.trim());
      onNotify('success', `Password ${resetTarget.nama} berhasil direset.`);
      setResetTarget(null);
      setResetPassValue('');
    } catch {
      onNotify('error', 'Gagal mereset password.');
    }
  };

  const filteredAgents = agents.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      a.nama.toLowerCase().includes(q) ||
      a.username.toLowerCase().includes(q) ||
      (a.email || '').toLowerCase().includes(q)
    );
  });

  const toggleAuxCode = (code: AuxStatusCode) => {
    if (code === 'READY' || code === 'OFFLINE') return;
    setDraft((prev) => {
      const exists = prev.activeAuxCodes.includes(code);
      const nextCodes = exists
        ? prev.activeAuxCodes.filter((c) => c !== code)
        : [...prev.activeAuxCodes, code];
      return { ...prev, activeAuxCodes: nextCodes };
    });
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">SETTINGS</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Konfigurasi workspace, tim Helpdesk, channel, SLA tiket &amp; aturan AUX harian
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSaveSettings()}
          disabled={saving}
          className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sub-Menu */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E5E7EB] p-3 space-y-1">
          {[
            { key: 'general' as const, label: 'General Setting', icon: Settings },
            { key: 'team' as const, label: 'Agent & Team', icon: Users },
            { key: 'chat' as const, label: 'Chat', icon: MessageSquare },
            { key: 'ticketing' as const, label: 'Ticketing', icon: Ticket },
            { key: 'aux' as const, label: 'AUX Settings', icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            const active = category === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setCategory(item.key)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Right Panel */}
        <div className="lg:col-span-9 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pengaturan atau nama akun..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-white border border-[#E5E7EB] text-xs sm:text-sm outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* 1. GENERAL SETTING */}
          {category === 'general' && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
              <h3 className="text-sm font-bold text-slate-900">General Workspace</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nama Workspace</label>
                  <input
                    type="text"
                    value={draft.workspaceName}
                    onChange={(e) => setDraft({ ...draft, workspaceName: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Jam Operasional</label>
                  <input
                    type="text"
                    value={draft.operatingHours}
                    onChange={(e) => setDraft({ ...draft, operatingHours: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Integrasi Sumber Channel Aktif
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'website' as const, label: 'Live Chat Website', desc: 'Widget layanan pada ?mode=website' },
                    { key: 'apps' as const, label: 'Helpdesk Apps', desc: 'Widget dari Platform Kelola Operasi Lapangan' },
                    { key: 'pusat' as const, label: 'Helpdesk Pusat', desc: 'Widget dari Platform Kelola Partai' },
                    { key: 'email' as const, label: 'Email Support', desc: 'Tiket masuk melalui kanal email resmi' },
                  ].map((ch) => (
                    <label
                      key={ch.key}
                      className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer"
                    >
                      <div>
                        <div className="text-xs font-bold text-slate-900">{ch.label}</div>
                        <div className="text-[11px] text-slate-500">{ch.desc}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.enabledChannels[ch.key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            enabledChannels: {
                              ...draft.enabledChannels,
                              [ch.key]: e.target.checked,
                            },
                          })
                        }
                        className="mt-0.5 w-4 h-4 accent-[#2563EB]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. AGENT & TEAM */}
          {category === 'team' && (
            <div className="space-y-5">
              {/* Team Management */}
              <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Team Management</h3>
                    <p className="text-[11px] text-slate-500">
                      Tambah, edit, reset password, atau nonaktifkan akun Helpdesk di Firestore
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openCreateAgent}
                    className="h-8 px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Akun</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Nama &amp; Email</th>
                        <th className="py-2.5 px-3">Role</th>
                        <th className="py-2.5 px-3">Group</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAgents.map((ag) => {
                        const ext = ag as HelpdeskAgent & { groupName?: string };
                        return (
                          <tr key={ag.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900">{ag.nama}</div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {ag.username} &bull; {ag.email || '-'}
                              </div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#0B1E4A] border border-blue-200 text-[10px] font-bold">
                                {formatHelpdeskRoleLabel(ag.role)}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                              {ext.groupName || (ag.isGlobal ? 'Command Center' : 'L1 Teknis')}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={async () => {
                                  const next = ag.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
                                  await toggleHelpdeskAgentStatus(ag.id, next);
                                  onNotify('success', `Status ${ag.nama} diubah ke ${next}.`);
                                }}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${
                                  ag.status === 'Aktif'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-300'
                                }`}
                              >
                                {ag.status}
                              </button>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                              <button
                                type="button"
                                onClick={() => openEditAgent(ag)}
                                className="px-2 py-1 rounded-md border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(ag);
                                  setResetPassValue('');
                                }}
                                className="px-2 py-1 rounded-md border border-amber-200 bg-amber-50 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <KeyRound className="w-3 h-3" />
                                Reset
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteHelpdeskAgent(ag.id);
                                  onNotify('success', `Akun ${ag.nama} dihapus.`);
                                }}
                                className="p-1 rounded-md text-rose-500 hover:bg-rose-50 cursor-pointer align-middle"
                                title="Hapus akun"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Group Management */}
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Group Management</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {draft.groups.map((grp) => (
                    <div
                      key={grp.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1 relative"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            groups: draft.groups.filter((g) => g.id !== grp.id),
                          })
                        }
                        className="absolute top-2.5 right-2.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div className="text-xs font-bold text-slate-900 pr-5">{grp.name}</div>
                      <p className="text-[11px] text-slate-500 leading-relaxed">{grp.description}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    placeholder="Nama group baru"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs flex-1 min-w-[140px]"
                  />
                  <input
                    type="text"
                    placeholder="Deskripsi singkat"
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs flex-[2] min-w-[180px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newGroupName.trim()) return;
                      setDraft({
                        ...draft,
                        groups: [
                          ...draft.groups,
                          {
                            id: `grp-${Date.now()}`,
                            name: newGroupName.trim(),
                            description: newGroupDesc.trim() || 'Group penanganan layanan Helpdesk.',
                          },
                        ],
                      });
                      setNewGroupName('');
                      setNewGroupDesc('');
                    }}
                    className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    + Group
                  </button>
                </div>
              </div>

              {/* Role Management Overview */}
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#2563EB]" />
                  <h3 className="text-sm font-bold text-slate-900">Role Management (RBAC)</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    { role: 'Admin Helpdesk / Superadmin', menus: 'Analytics, Message, Ticket, Report, Setting' },
                    { role: 'Supervisor (SPV)', menus: 'Analytics, Message, Ticket, Report, Setting' },
                    { role: 'Agent / Tim Support', menus: 'Message, Ticket (Milik Sendiri), AUX' },
                  ].map((r) => (
                    <div key={r.role} className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1">
                      <div className="font-bold text-[#0B1E4A]">{r.role}</div>
                      <p className="text-[11px] text-slate-600">{r.menus}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. CHAT */}
          {category === 'chat' && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
              <h3 className="text-sm font-bold text-slate-900">Pengaturan Live Chat &amp; Quick Replies</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Auto-Assignment</div>
                    <div className="text-[11px] text-slate-500">Distribusikan chat masuk ke Agent berstatus Ready</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.autoAssignEnabled}
                    onChange={(e) => setDraft({ ...draft, autoAssignEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                </label>
                <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Anti-Claim Lock</div>
                    <div className="text-[11px] text-slate-500">Cegah dua Agent mengambil tiket antrean yang sama</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.antiClaimLockEnabled}
                    onChange={(e) => setDraft({ ...draft, antiClaimLockEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#2563EB]"
                  />
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Pesan Sambutan Otomatis</label>
                <textarea
                  rows={3}
                  value={draft.welcomeMessage}
                  onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs sm:text-sm outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Template Balasan Cepat (Quick Replies)
                </h4>
                <div className="space-y-2">
                  {draft.quickReplies.map((qr, i) => (
                    <div
                      key={`${qr.command}-${i}`}
                      className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <div className="text-xs">
                        <span className="font-mono font-bold text-[#2563EB]">{qr.command}</span>{' '}
                        <span className="font-bold text-slate-800">&bull; {qr.label}</span>
                        <p className="text-slate-600 mt-0.5">{qr.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            quickReplies: draft.quickReplies.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="/perintah"
                    value={newQuickCmd}
                    onChange={(e) => setNewQuickCmd(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Label template"
                    value={newQuickLabel}
                    onChange={(e) => setNewQuickLabel(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newQuickCmd.trim() || !newQuickBody.trim()) return;
                      const cmd = newQuickCmd.trim().startsWith('/')
                        ? newQuickCmd.trim()
                        : `/${newQuickCmd.trim()}`;
                      setDraft({
                        ...draft,
                        quickReplies: [
                          ...draft.quickReplies,
                          {
                            command: cmd,
                            label: newQuickLabel.trim() || cmd,
                            body: newQuickBody.trim(),
                          },
                        ],
                      });
                      setNewQuickCmd('');
                      setNewQuickLabel('');
                      setNewQuickBody('');
                    }}
                    className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    + Tambah Template
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Isi pesan balasan cepat..."
                  value={newQuickBody}
                  onChange={(e) => setNewQuickBody(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                />
              </div>
            </div>
          )}

          {/* 4. TICKETING */}
          {category === 'ticketing' && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
              <h3 className="text-sm font-bold text-slate-900">Aturan SLA &amp; Kategori Tiket</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Target FRT (Menit)', key: 'frtMinutes' as const },
                  { label: 'Target ART (Menit)', key: 'artMinutes' as const },
                  { label: 'Target HT (Menit)', key: 'htMinutes' as const },
                ].map((f) => (
                  <div key={f.key} className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">{f.label}</label>
                    <input
                      type="number"
                      min={1}
                      value={draft.slaTargets[f.key]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          slaTargets: {
                            ...draft.slaTargets,
                            [f.key]: Math.max(1, Number(e.target.value) || 1),
                          },
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Batas Due Date per Prioritas (Jam)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(['Urgent', 'High', 'Normal', 'Low'] as const).map((prio) => (
                    <div key={prio} className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">{prio}</label>
                      <input
                        type="number"
                        min={1}
                        value={draft.slaTargets.dueHoursByPriority[prio]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            slaTargets: {
                              ...draft.slaTargets,
                              dueHoursByPriority: {
                                ...draft.slaTargets.dueHoursByPriority,
                                [prio]: Math.max(1, Number(e.target.value) || 1),
                              },
                            },
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Daftar Kategori Tiket
                </h4>
                <div className="flex flex-wrap gap-2">
                  {draft.categories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200"
                    >
                      {cat}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            categories: draft.categories.filter((c) => c !== cat),
                          })
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Tambah kategori tiket baru..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-slate-200 text-xs flex-1 max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCategoryName.trim()) return;
                      if (!draft.categories.includes(newCategoryName.trim())) {
                        setDraft({
                          ...draft,
                          categories: [...draft.categories, newCategoryName.trim()],
                        });
                      }
                      setNewCategoryName('');
                    }}
                    className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    + Tambah
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 5. AUX SETTINGS */}
          {category === 'aux' && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pengaturan Kode &amp; Batas AUX Harian</h3>
                  <p className="text-[11px] text-slate-500">
                    Batas ini otomatis dipakai pada progress bar Agent dan indikator Report AUX
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-700 whitespace-nowrap">
                    Batas Maks. Harian:
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={480}
                    value={draft.dailyAuxLimitMinutes}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        dailyAuxLimitMinutes: Math.max(15, Number(e.target.value) || 75),
                      })
                    }
                    className="w-20 h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono font-bold text-center"
                  />
                  <span className="text-xs text-slate-500">menit/hari</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AUX_STATUS_OPTIONS.map((opt) => {
                  const locked = opt.code === 'READY' || opt.code === 'OFFLINE';
                  const active = draft.activeAuxCodes.includes(opt.code);
                  return (
                    <label
                      key={opt.code}
                      className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border transition-colors ${
                        active ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200/70 opacity-70'
                      } ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: opt.dotColor }}
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {opt.label}{' '}
                            {locked && (
                              <span className="text-[10px] font-normal text-slate-400">(Wajib)</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500">{opt.description}</div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={locked}
                        onChange={() => toggleAuxCode(opt.code)}
                        className="w-4 h-4 accent-[#2563EB] mt-0.5"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Agent Modal */}
      {agentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitAgent}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingAgent ? 'Edit Akun Helpdesk' : 'Tambah Akun Helpdesk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setAgentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Nama Lengkap</label>
                <input
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Username</label>
                  <input
                    required
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Role</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as HelpdeskAccountRole)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="agent">Agent</option>
                    <option value="helpdesk_spv">Supervisor (SPV)</option>
                    <option value="helpdesk_admin">Admin Helpdesk</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Email</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Password {editingAgent ? '(kosongkan jika tidak diubah)' : '(wajib)'}
                </label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Group</label>
                  <select
                    value={formGroup}
                    onChange={(e) => setFormGroup(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    {draft.groups.map((g) => (
                      <option key={g.id} value={g.name}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Maks. Tiket Aktif</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={formMaxTickets}
                    onChange={(e) => setFormMaxTickets(Number(e.target.value) || 5)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsGlobal}
                  onChange={(e) => setFormIsGlobal(e.target.checked)}
                  className="accent-[#2563EB]"
                />
                <span className="text-slate-700 font-semibold">Akses Global (Semua Wilayah)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAgentModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                Simpan Akun
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900">
              Reset Password &bull; {resetTarget.nama}
            </h3>
            <input
              type="password"
              placeholder="Masukkan password baru (min. 4 karakter)"
              value={resetPassValue}
              onChange={(e) => setResetPassValue(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="h-8 px-3 rounded-lg border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmResetPassword()}
                className="h-8 px-3 rounded-lg bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
