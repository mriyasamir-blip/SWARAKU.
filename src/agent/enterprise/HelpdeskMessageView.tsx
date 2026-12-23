import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Inbox,
  Lock,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Ticket as TicketIcon,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  claimHelpdeskTicketAtomic,
  createHelpdeskTicket,
  escalateHelpdeskTicket,
  markTicketRead,
  resolveHelpdeskTicket,
  sendHelpdeskMessage,
  subscribeTicketMessages,
  transferHelpdeskTicket,
  updateHelpdeskTicketMeta,
} from '../../helpdesk/helpdeskService';
import {
  HELPDESK_CATEGORIES,
  HELPDESK_PRIORITIES,
  type AgentPortalSession,
  type HelpdeskAgent,
  type HelpdeskCategory,
  type HelpdeskMessage,
  type HelpdeskPriority,
  type HelpdeskTicket,
} from '../../helpdesk/types';
import {
  getAuxStatusOption,
  getDisplayTicketStatus,
  getTicketPlatformSource,
  getUserInitials,
  type AuxStatusCode,
  type HelpdeskSettingsConfig,
  type PlatformSourceKey,
} from '../../helpdesk/helpdeskEnterpriseService';

interface HelpdeskMessageViewProps {
  session: AgentPortalSession;
  isManager: boolean;
  tickets: HelpdeskTicket[];
  agents: HelpdeskAgent[];
  settings: HelpdeskSettingsConfig;
  globalSearch: string;
  selectedTicketId: string | null;
  onSelectTicketId: (id: string | null) => void;
  currentAuxCode: AuxStatusCode;
  onQuickBackToReady: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
  onOpenTicketDrawer?: (ticketId: string) => void;
}

type ManagerMailbox = 'all' | 'inbox' | 'sent' | 'unassigned';
type AgentQueueTab = 'mine' | 'queue' | 'resolved';

function isOwnedBySession(ticket: HelpdeskTicket, session: AgentPortalSession): boolean {
  if (!ticket.assignedAgentId && !ticket.assignedAgentName) return false;
  if (ticket.assignedAgentId && ticket.assignedAgentId === session.id) return true;
  if (
    ticket.assignedAgentName &&
    ticket.assignedAgentName.trim().toLowerCase() === session.nama.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

function formatClock(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const HelpdeskMessageView: React.FC<HelpdeskMessageViewProps> = ({
  session,
  isManager,
  tickets,
  agents,
  settings,
  globalSearch,
  selectedTicketId,
  onSelectTicketId,
  currentAuxCode,
  onQuickBackToReady,
  onNotify,
  onOpenTicketDrawer,
}) => {
  const [channelFilter, setChannelFilter] = useState<'ALL' | PlatformSourceKey>('ALL');
  const [mailbox, setMailbox] = useState<ManagerMailbox>('all');
  const [agentTab, setAgentTab] = useState<AgentQueueTab>('mine');
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'PENDING' | 'ESCALATED' | 'RESOLVED'>('ALL');
  const [messages, setMessages] = useState<HelpdeskMessage[]>([]);
  const [composerMode, setComposerMode] = useState<'public' | 'internal_note'>('public');
  const [draftText, setDraftText] = useState('');
  const [sending, setSending] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [newMsgModalOpen, setNewMsgModalOpen] = useState(false);
  const [nmName, setNmName] = useState('');
  const [nmPhone, setNmPhone] = useState('');
  const [nmKota, setNmKota] = useState('Jakarta Selatan');
  const [nmCategory, setNmCategory] = useState<HelpdeskCategory>('Teknis Aplikasi');
  const [nmPriority, setNmPriority] = useState<HelpdeskPriority>('Normal');
  const [nmBody, setNmBody] = useState('');
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const effectiveSearch = (localSearch || globalSearch).trim().toLowerCase();

  const filteredList = useMemo(() => {
    return tickets.filter((t) => {
      if (channelFilter !== 'ALL' && getTicketPlatformSource(t) !== channelFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;

      if (isManager) {
        if (mailbox === 'inbox' && t.status === 'RESOLVED') return false;
        if (mailbox === 'sent' && t.lastMessageSender !== 'agent') return false;
        if (mailbox === 'unassigned' && (t.assignedAgentId || t.status === 'RESOLVED')) return false;
      } else {
        const mine = isOwnedBySession(t, session);
        if (agentTab === 'mine' && (!mine || t.status === 'RESOLVED')) return false;
        if (agentTab === 'queue' && (t.assignedAgentId || t.status === 'RESOLVED')) return false;
        if (agentTab === 'resolved' && (!mine || t.status !== 'RESOLVED')) return false;
      }

      if (effectiveSearch) {
        const hay = `${t.ticketNumber} ${t.reporterName} ${t.reporterWhatsapp} ${t.kota} ${t.lastMessagePreview} ${t.initialMessage}`.toLowerCase();
        if (!hay.includes(effectiveSearch)) return false;
      }
      return true;
    });
  }, [tickets, channelFilter, statusFilter, isManager, mailbox, agentTab, session, effectiveSearch]);

  const activeTicket = useMemo(
    () =>
      filteredList.find((t) => t.id === selectedTicketId) ||
      tickets.find((t) => t.id === selectedTicketId && (isManager || isOwnedBySession(t, session) || !t.assignedAgentId)) ||
      null,
    [filteredList, tickets, selectedTicketId, isManager, session]
  );

  // Subscribe messages for active ticket
  useEffect(() => {
    if (!activeTicket) {
      setMessages([]);
      return;
    }
    const unsub = subscribeTicketMessages(activeTicket.id, (list) => {
      setMessages(list);
    });
    if (activeTicket.unreadByAgent > 0 && (isManager || isOwnedBySession(activeTicket, session))) {
      void markTicketRead(activeTicket.id, 'agent').catch(() => {});
    }
    return () => unsub();
  }, [activeTicket?.id, isManager, session]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeTicket?.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !draftText.trim() || sending) return;
    setSending(true);
    try {
      await sendHelpdeskMessage({
        ticket: activeTicket,
        senderType: 'agent',
        senderId: session.id,
        senderName: session.nama,
        visibility: composerMode,
        text: draftText.trim(),
      });
      setDraftText('');
      setShowQuickReplies(false);
    } catch {
      onNotify('error', 'Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  const handleClaim = async (ticket: HelpdeskTicket) => {
    setClaimingId(ticket.id);
    try {
      await claimHelpdeskTicketAtomic(ticket.id, {
        id: session.id,
        nama: session.nama,
        role: session.role,
      });
      onNotify('success', `Tiket ${ticket.ticketNumber} berhasil diklaim.`);
      setAgentTab('mine');
      onSelectTicketId(ticket.id);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Tiket sudah ditangani oleh Agent lain.';
      onNotify('error', msg);
    } finally {
      setClaimingId(null);
    }
  };

  const handleAssignAgent = async (agentId: string) => {
    if (!activeTicket || !agentId) return;
    const target = agents.find((a) => a.id === agentId);
    if (!target) return;
    try {
      await transferHelpdeskTicket(
        activeTicket,
        { id: session.id, nama: session.nama, role: session.role },
        target
      );
      onNotify('success', `Percakapan ditugaskan ke ${target.nama}.`);
    } catch {
      onNotify('error', 'Gagal menugaskan Agent.');
    }
  };

  const handleResolve = async () => {
    if (!activeTicket) return;
    try {
      await resolveHelpdeskTicket(
        activeTicket,
        { id: session.id, nama: session.nama, role: session.role },
        'Sesi percakapan telah diselesaikan.'
      );
      onNotify('success', `Sesi ${activeTicket.ticketNumber} ditandai selesai.`);
    } catch {
      onNotify('error', 'Gagal menyelesaikan sesi.');
    }
  };

  const handleEscalateSubmit = async () => {
    if (!activeTicket || !escalateReason.trim()) return;
    try {
      await escalateHelpdeskTicket(
        activeTicket,
        {
          id: session.id,
          nama: session.nama,
          role: session.role,
        },
        escalateReason.trim()
      );
      setEscalateModalOpen(false);
      setEscalateReason('');
      onNotify('success', `Tiket ${activeTicket.ticketNumber} dieskalasi ke SPV.`);
    } catch {
      onNotify('error', 'Gagal melakukan eskalasi.');
    }
  };

  const handleCreateNewMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nmName.trim() || !nmBody.trim()) return;
    try {
      const created = await createHelpdeskTicket({
        reporterName: nmName.trim(),
        reporterWhatsapp: nmPhone.trim() || '-',
        kota: nmKota.trim() || '-',
        kecamatan: '-',
        category: nmCategory,
        initialMessage: nmBody.trim(),
      });
      if (nmPriority !== 'Normal') {
        await updateHelpdeskTicketMeta(
          created,
          { id: session.id, nama: session.nama, role: session.role },
          { priority: nmPriority }
        ).catch(() => {});
      }
      setNewMsgModalOpen(false);
      setNmName('');
      setNmPhone('');
      setNmBody('');
      onSelectTicketId(created.id);
      onNotify('success', `Percakapan baru ${created.ticketNumber} dibuat.`);
    } catch {
      onNotify('error', 'Gagal membuat percakapan baru.');
    }
  };

  const activeAuxOpt = getAuxStatusOption(currentAuxCode);
  const unassignedCount = tickets.filter((t) => !t.assignedAgentId && t.status !== 'RESOLVED').length;
  const mineCount = tickets.filter((t) => isOwnedBySession(t, session) && t.status !== 'RESOLVED').length;
  const resolvedCount = tickets.filter((t) => isOwnedBySession(t, session) && t.status === 'RESOLVED').length;

  return (
    <div className="space-y-3 max-w-[1440px] mx-auto">
      {/* Banner AUX Kuning Halus untuk Agent jika status BUKAN Ready */}
      {!isManager && currentAuxCode !== 'READY' && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Anda sedang dalam mode AUX <strong>{activeAuxOpt.label}</strong>. Antrean baru
              ditahan sementara agar tidak terlewat.
            </span>
          </span>
          <button
            type="button"
            onClick={onQuickBackToReady}
            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer transition-colors"
          >
            Kembali ke Ready
          </button>
        </div>
      )}

      {/* 3-Column Enterprise Omnichannel Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden min-h-[calc(100vh-148px)]">
        {/* Column 1: Channel / Queue Filter Rail */}
        <aside className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] p-3.5 space-y-4 bg-slate-50/50">
          {isManager ? (
            <>
              <button
                type="button"
                onClick={() => setNewMsgModalOpen(true)}
                className="w-full h-9 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Message</span>
              </button>

              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Kotak Masuk
                </p>
                {[
                  { key: 'all' as const, label: 'Semua' },
                  { key: 'inbox' as const, label: 'Inbox' },
                  { key: 'sent' as const, label: 'Sent' },
                  { key: 'unassigned' as const, label: 'Belum Diambil', count: unassignedCount },
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMailbox(m.key)}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      mailbox === m.key
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'text-slate-600 hover:bg-white'
                    }`}
                  >
                    <span className="truncate">{m.label}</span>
                    {typeof m.count === 'number' && m.count > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                        {m.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-1">
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Antrean Saya
              </p>
              {[
                { key: 'mine' as const, label: 'Pesan Saya', count: mineCount },
                { key: 'queue' as const, label: 'Antrean Masuk', count: unassignedCount },
                { key: 'resolved' as const, label: 'Riwayat Selesai', count: resolvedCount },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setAgentTab(tab.key)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    agentTab === tab.key
                      ? 'bg-[#EFF6FF] text-[#2563EB]'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-[10px] font-mono">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="space-y-1 pt-2 border-t border-slate-200/80">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Channel
            </p>
            {(
              [
                'ALL',
                'Live Chat Website',
                'Helpdesk Apps',
                'Helpdesk Pusat',
                'Email',
              ] as const
            ).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  channelFilter === ch
                    ? 'bg-white text-[#0B1E4A] shadow-2xs border border-slate-200'
                    : 'text-slate-600 hover:bg-white/70'
                }`}
              >
                {ch === 'Email' ? (
                  <Mail className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : ch === 'ALL' ? (
                  <Inbox className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <MessageSquare className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                )}
                <span className="truncate">{ch === 'ALL' ? 'Semua Channel' : ch}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Column 2: Conversations List */}
        <div className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col max-h-[420px] lg:max-h-[calc(100vh-148px)]">
          <div className="p-3 border-b border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900">Conversations</h2>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {filteredList.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Cari percakapan..."
                  className="w-full h-8 pl-8 pr-2 rounded-lg bg-[#F5F7FA] text-xs outline-none focus:bg-white focus:ring-1 focus:ring-[#2563EB]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="h-8 px-2 rounded-lg bg-[#F5F7FA] text-[11px] font-semibold text-slate-700 outline-none"
              >
                <option value="ALL">Semua</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">Progress</option>
                <option value="PENDING">Pending</option>
                <option value="ESCALATED">Escalated</option>
                <option value="RESOLVED">Solved</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Tidak ada percakapan pada filter ini.
              </div>
            ) : (
              filteredList.map((ticket) => {
                const st = getDisplayTicketStatus(ticket);
                const source = getTicketPlatformSource(ticket);
                const isSelected = activeTicket?.id === ticket.id;
                const hasUnread = ticket.unreadByAgent > 0;
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => onSelectTicketId(ticket.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer space-y-1.5 ${
                      isSelected ? 'bg-[#EFF6FF]/90 border-l-[3px] border-l-[#2563EB]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-slate-100 text-[#0B1E4A] flex items-center justify-center text-[11px] font-extrabold shrink-0">
                          {getUserInitials(ticket.reporterName)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {ticket.reporterName}
                          </div>
                          <div className="text-[10px] font-semibold text-[#2563EB] truncate">
                            {source}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono shrink-0">
                        {formatClock(ticket.updatedAtMs)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1 pl-10">
                      {ticket.lastMessagePreview || ticket.initialMessage}
                    </p>
                    <div className="flex items-center justify-between gap-2 pl-10">
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                      {hasUnread && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center">
                          {ticket.unreadByAgent}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Column 3: Active Chat & Actions */}
        <div className="lg:col-span-6 xl:col-span-7 flex flex-col max-h-[calc(100vh-148px)] min-h-[460px]">
          {!activeTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-2 text-slate-400">
              <MessageSquare className="w-10 h-10 opacity-40" />
              <p className="text-sm font-bold text-slate-600">Pilih percakapan untuk mulai membalas</p>
              <p className="text-xs">
                Semua pesan dari Website, Apps, dan Pusat masuk secara real-time di sini.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-blue-50 text-[#0B1E4A] border border-blue-100 flex items-center justify-center text-xs font-extrabold shrink-0">
                    {getUserInitials(activeTicket.reporterName)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900 truncate">
                        {activeTicket.reporterName}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {activeTicket.ticketNumber}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {getTicketPlatformSource(activeTicket)} &bull; {activeTicket.kota} &bull;{' '}
                      {activeTicket.reporterWhatsapp}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {isManager && (
                    <select
                      value={activeTicket.assignedAgentId || ''}
                      onChange={(e) => void handleAssignAgent(e.target.value)}
                      className="h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 outline-none"
                    >
                      <option value="">Assign ke Agent...</option>
                      {agents
                        .filter((a) => a.status === 'Aktif')
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nama}
                          </option>
                        ))}
                    </select>
                  )}

                  {!isManager && !activeTicket.assignedAgentId && activeTicket.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      disabled={claimingId === activeTicket.id}
                      onClick={() => void handleClaim(activeTicket)}
                      className="h-8 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Klaim &amp; Tangani</span>
                    </button>
                  )}

                  {onOpenTicketDrawer && (
                    <button
                      type="button"
                      onClick={() => onOpenTicketDrawer(activeTicket.id)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <TicketIcon className="w-3.5 h-3.5" />
                      <span>Detail Tiket</span>
                    </button>
                  )}

                  {!isManager && activeTicket.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      onClick={() => setEscalateModalOpen(true)}
                      className="h-8 px-2.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Eskalasi</span>
                    </button>
                  )}

                  {activeTicket.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      onClick={() => void handleResolve()}
                      className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Selesaikan</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
                {messages.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-700 max-w-md">
                    <div className="text-[10px] font-bold text-slate-400 mb-1">
                      {activeTicket.reporterName} &bull; Pesan Awal
                    </div>
                    {activeTicket.initialMessage}
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.visibility === 'system') {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <span className="px-3 py-1 rounded-full bg-slate-200/70 text-[10px] font-semibold text-slate-600">
                            {msg.text}
                          </span>
                        </div>
                      );
                    }
                    const isNote = msg.visibility === 'internal_note';
                    const isAgent = msg.senderType === 'agent';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isAgent && !isNote ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs space-y-1 ${
                            isNote
                              ? 'bg-amber-50 border border-amber-200 text-amber-950'
                              : isAgent
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-bold flex items-center gap-1 ${
                              isNote
                                ? 'text-amber-700'
                                : isAgent
                                ? 'text-blue-100'
                                : 'text-slate-400'
                            }`}
                          >
                            {isNote && <Lock className="w-3 h-3" />}
                            <span>
                              {isNote ? `Catatan Internal • ${msg.senderName}` : msg.senderName}
                            </span>
                            <span>&bull; {formatClock(msg.createdAtMs)}</span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-slate-200 bg-white space-y-2 relative"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setComposerMode('public')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        composerMode === 'public'
                          ? 'bg-white text-[#2563EB] shadow-2xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Balas Pelapor
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerMode('internal_note')}
                      className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                        composerMode === 'internal_note'
                          ? 'bg-amber-100 text-amber-800 shadow-2xs'
                          : 'text-slate-500'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      Internal Notes
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowQuickReplies((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-amber-500" />
                    Quick Replies
                  </button>
                </div>

                {showQuickReplies && (
                  <div className="absolute bottom-24 left-3 right-3 bg-white border border-slate-200 rounded-xl shadow-lg p-2 max-h-44 overflow-y-auto space-y-1 z-20">
                    {settings.quickReplies.map((qr) => (
                      <button
                        key={qr.command}
                        type="button"
                        onClick={() => {
                          setDraftText(qr.body);
                          setShowQuickReplies(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-50 text-xs cursor-pointer"
                      >
                        <span className="font-mono font-bold text-[#2563EB]">{qr.command}</span>{' '}
                        <span className="font-semibold text-slate-800">{qr.label}</span>
                        <p className="text-[11px] text-slate-500 truncate">{qr.body}</p>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={
                      composerMode === 'internal_note'
                        ? 'Tulis catatan internal (tidak terlihat pelapor)...'
                        : 'Ketik balasan untuk pelapor...'
                    }
                    className={`flex-1 p-2.5 rounded-xl border text-xs sm:text-sm outline-none resize-none ${
                      composerMode === 'internal_note'
                        ? 'bg-amber-50/50 border-amber-200 focus:border-amber-400'
                        : 'bg-[#F5F7FA] border-slate-200 focus:bg-white focus:border-[#2563EB]'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={sending || !draftText.trim()}
                    className="h-11 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Kirim</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      {/* New Message Modal (Manager) */}
      {newMsgModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateNewMessage}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Buat Percakapan / Pesan Baru</h3>
              <button type="button" onClick={() => setNewMsgModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <input
              required
              placeholder="Nama Pelapor / Kontak"
              value={nmName}
              onChange={(e) => setNmName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="No. WhatsApp / Email"
                value={nmPhone}
                onChange={(e) => setNmPhone(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
              />
              <input
                placeholder="Kota / Wilayah"
                value={nmKota}
                onChange={(e) => setNmKota(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={nmCategory}
                onChange={(e) => setNmCategory(e.target.value as HelpdeskCategory)}
                className="h-9 px-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                {HELPDESK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={nmPriority}
                onChange={(e) => setNmPriority(e.target.value as HelpdeskPriority)}
                className="h-9 px-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                {HELPDESK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Isi pesan..."
              value={nmBody}
              onChange={(e) => setNmBody(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewMsgModalOpen(false)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                Kirim &amp; Buat
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Escalation Modal */}
      {escalateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900">Eskalasi ke SPV</h3>
            <textarea
              rows={3}
              placeholder="Jelaskan alasan eskalasi..."
              value={escalateReason}
              onChange={(e) => setEscalateReason(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEscalateModalOpen(false)}
                className="h-8 px-3 rounded-lg border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleEscalateSubmit()}
                className="h-8 px-3 rounded-lg bg-purple-600 text-white text-xs font-bold cursor-pointer"
              >
                Eskalasi Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
