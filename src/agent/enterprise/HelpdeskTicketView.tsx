import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Kanban,
  List,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import {
  claimHelpdeskTicketAtomic,
  createHelpdeskTicket,
  escalateHelpdeskTicket,
  resolveHelpdeskTicket,
  sendHelpdeskMessage,
  subscribeTicketMessages,
  transferHelpdeskTicket,
  updateHelpdeskTicketMeta,
  updateTicketStatusPendingOrActive,
} from '../../helpdesk/helpdeskService';
import {
  HELPDESK_CATEGORIES,
  HELPDESK_PRIORITIES,
  formatDurationShort,
  type AgentPortalSession,
  type HelpdeskAgent,
  type HelpdeskCategory,
  type HelpdeskMessage,
  type HelpdeskPriority,
  type HelpdeskTicket,
  type HelpdeskTicketStatus,
} from '../../helpdesk/types';
import {
  getDisplayPriority,
  getDisplayTicketStatus,
  getTicketDueInfo,
  getTicketPlatformSource,
  type HelpdeskSettingsConfig,
} from '../../helpdesk/helpdeskEnterpriseService';

interface HelpdeskTicketViewProps {
  session: AgentPortalSession;
  isManager: boolean;
  tickets: HelpdeskTicket[];
  agents: HelpdeskAgent[];
  settings: HelpdeskSettingsConfig;
  globalSearch: string;
  externalDrawerTicketId?: string | null;
  onClearExternalDrawer?: () => void;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

function isOwnedByAgent(ticket: HelpdeskTicket, session: AgentPortalSession): boolean {
  if (ticket.assignedAgentId && ticket.assignedAgentId === session.id) return true;
  if (
    ticket.assignedAgentName &&
    ticket.assignedAgentName.trim().toLowerCase() === session.nama.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export const HelpdeskTicketView: React.FC<HelpdeskTicketViewProps> = ({
  session,
  isManager,
  tickets,
  agents,
  settings,
  globalSearch,
  externalDrawerTicketId,
  onClearExternalDrawer,
  onNotify,
}) => {
  const [layout, setLayout] = useState<'table' | 'board'>('table');
  const [agentTab, setAgentTab] = useState<'active' | 'done'>('active');
  const [showFilters, setShowFilters] = useState(true);
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [agentFilter, setAgentFilter] = useState('ALL');

  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);
  const [drawerMessages, setDrawerMessages] = useState<HelpdeskMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [replyVisibility, setReplyVisibility] = useState<'public' | 'internal_note'>('public');
  const [escalateReason, setEscalateReason] = useState('');

  // Create Ticket modal
  const [createOpen, setCreateOpen] = useState(false);
  const [ctName, setCtName] = useState('');
  const [ctPhone, setCtPhone] = useState('');
  const [ctKota, setCtKota] = useState('Jakarta Selatan');
  const [ctCategory, setCtCategory] = useState<HelpdeskCategory>('Teknis Aplikasi');
  const [ctPriority, setCtPriority] = useState<HelpdeskPriority>('Normal');
  const [ctMessage, setCtMessage] = useState('');

  useEffect(() => {
    if (externalDrawerTicketId) {
      setDrawerTicketId(externalDrawerTicketId);
      onClearExternalDrawer?.();
    }
  }, [externalDrawerTicketId, onClearExternalDrawer]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  // RBAC: Agent ONLY sees tickets assigned to them
  const scopedTickets = useMemo(() => {
    if (isManager) return tickets;
    return tickets.filter((t) => isOwnedByAgent(t, session));
  }, [tickets, isManager, session]);

  const filteredTickets = useMemo(() => {
    return scopedTickets.filter((t) => {
      if (!isManager) {
        if (agentTab === 'active' && t.status === 'RESOLVED') return false;
        if (agentTab === 'done' && t.status !== 'RESOLVED') return false;
      }
      if (platformFilter !== 'ALL' && getTicketPlatformSource(t) !== platformFilter) return false;
      if (statusFilter !== 'ALL' && getDisplayTicketStatus(t).label !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (isManager && agentFilter !== 'ALL') {
        if (agentFilter === 'UNASSIGNED' && t.assignedAgentId) return false;
        if (agentFilter !== 'UNASSIGNED' && t.assignedAgentId !== agentFilter) return false;
      }
      if (effectiveSearch) {
        const hay = `${t.ticketNumber} ${t.reporterName} ${t.category} ${t.kota} ${t.initialMessage} ${t.assignedAgentName || ''}`.toLowerCase();
        if (!hay.includes(effectiveSearch)) return false;
      }
      return true;
    });
  }, [
    scopedTickets,
    isManager,
    agentTab,
    platformFilter,
    statusFilter,
    priorityFilter,
    agentFilter,
    effectiveSearch,
  ]);

  const drawerTicket = useMemo(
    () => scopedTickets.find((t) => t.id === drawerTicketId) || null,
    [scopedTickets, drawerTicketId]
  );

  useEffect(() => {
    if (!drawerTicket) {
      setDrawerMessages([]);
      return;
    }
    const unsub = subscribeTicketMessages(drawerTicket.id, setDrawerMessages);
    return () => unsub();
  }, [drawerTicket?.id]);

  const handleResetFilters = () => {
    setSearch('');
    setPlatformFilter('ALL');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setAgentFilter('ALL');
  };

  const handleInlineAssign = async (ticket: HelpdeskTicket, nextAgentId: string) => {
    if (!isManager || !nextAgentId) return;
    const target = agents.find((a) => a.id === nextAgentId);
    if (!target) return;
    try {
      await transferHelpdeskTicket(
        ticket,
        { id: session.id, nama: session.nama, role: session.role },
        target
      );
      onNotify('success', `${ticket.ticketNumber} ditugaskan ke ${target.nama}.`);
    } catch {
      onNotify('error', 'Gagal memindahkan penugasan tiket.');
    }
  };

  const handleStatusChange = async (ticket: HelpdeskTicket, nextStatus: HelpdeskTicketStatus) => {
    try {
      if (nextStatus === 'RESOLVED') {
        await resolveHelpdeskTicket(
          ticket,
          {
            id: session.id,
            nama: session.nama,
            role: session.role,
          },
          'Tiket diselesaikan dari daftar tiket.'
        );
      } else {
        await updateTicketStatusPendingOrActive(
          ticket,
          { id: session.id, nama: session.nama, role: session.role },
          nextStatus === 'PENDING' ? 'PENDING' : 'IN_PROGRESS'
        );
      }
      onNotify('success', `Status ${ticket.ticketNumber} diperbarui.`);
    } catch {
      onNotify('error', 'Gagal memperbarui status tiket.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctName.trim() || !ctMessage.trim()) return;
    try {
      const created = await createHelpdeskTicket({
        reporterName: ctName.trim(),
        reporterWhatsapp: ctPhone.trim() || '-',
        kota: ctKota.trim() || '-',
        kecamatan: '-',
        category: ctCategory,
        initialMessage: ctMessage.trim(),
      });
      if (ctPriority !== 'Normal') {
        await updateHelpdeskTicketMeta(
          created,
          { id: session.id, nama: session.nama, role: session.role },
          { priority: ctPriority }
        ).catch(() => {});
      }
      // Agent-created tickets auto-assign to self
      if (!isManager) {
        await claimHelpdeskTicketAtomic(created.id, {
          id: session.id,
          nama: session.nama,
          role: session.role,
        });
      }
      setCreateOpen(false);
      setCtName('');
      setCtPhone('');
      setCtMessage('');
      onNotify('success', `Tiket ${created.ticketNumber} berhasil dibuat.`);
    } catch {
      onNotify('error', 'Gagal membuat tiket baru.');
    }
  };

  const handleDrawerReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerTicket || !replyText.trim()) return;
    try {
      await sendHelpdeskMessage({
        ticket: drawerTicket,
        senderType: 'agent',
        senderId: session.id,
        senderName: session.nama,
        visibility: replyVisibility,
        text: replyText.trim(),
      });
      setReplyText('');
    } catch {
      onNotify('error', 'Gagal mengirim balasan tiket.');
    }
  };

  const activeCount = scopedTickets.filter((t) => t.status !== 'RESOLVED').length;
  const doneCount = scopedTickets.filter((t) => t.status === 'RESOLVED').length;

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">TICKET LIST</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isManager
              ? 'Pantau dan kelola seluruh tiket masuk lintas Platform & Agent'
              : 'Daftar tiket yang sedang Anda tangani dan riwayat yang telah selesai'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-[#E5E7EB] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setLayout('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                layout === 'table' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-slate-500'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table View
            </button>
            <button
              type="button"
              onClick={() => setLayout('board')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                layout === 'board' ? 'bg-[#EFF6FF] text-[#2563EB]' : 'text-slate-500'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              Board View
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className="h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Ticket</span>
          </button>
        </div>
      </div>

      {/* Agent KPI + 2 Main Tabs */}
      {!isManager && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 bg-white border border-[#E5E7EB] rounded-xl p-1">
            <button
              type="button"
              onClick={() => setAgentTab('active')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                agentTab === 'active' ? 'bg-[#2563EB] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Sedang Ditangani ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setAgentTab('done')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                agentTab === 'done' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Sudah Selesai ({doneCount})
            </button>
          </div>
          <div className="text-xs text-slate-500">
            Menampilkan khusus tiket atas nama <strong>{session.nama}</strong>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      {showFilters && (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-3.5 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ID tiket, pelapor, judul..."
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F5F7FA] text-xs outline-none focus:bg-white focus:ring-1 focus:ring-[#2563EB]"
            />
          </div>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="ALL">Semua Platform</option>
            <option value="Live Chat Website">Website</option>
            <option value="Helpdesk Apps">Apps</option>
            <option value="Helpdesk Pusat">Pusat</option>
            <option value="Email">Email</option>
          </select>
          {isManager && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            >
              <option value="ALL">Semua Status</option>
              <option value="NEW">NEW</option>
              <option value="OPEN">OPEN</option>
              <option value="IN PROGRESS">IN PROGRESS</option>
              <option value="PENDING">PENDING</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="SOLVED">SOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          )}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="ALL">Semua Priority</option>
            {HELPDESK_PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {isManager && (
            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            >
              <option value="ALL">Semua Agent</option>
              <option value="UNASSIGNED">Belum Ditugaskan</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.nama}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleResetFilters}
            className="h-9 px-3 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      )}

      {/* TABLE VIEW */}
      {layout === 'table' ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-3">ID Tiket</th>
                  <th className="py-3 px-3 min-w-[200px]">Title &amp; Waktu</th>
                  <th className="py-3 px-3">Channel/Media</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Due Date / SLA</th>
                  <th className="py-3 px-3">Assigned To</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Category</th>
                  {!isManager && agentTab === 'done' && (
                    <th className="py-3 px-3">Durasi &amp; CSAT</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      Tidak ada tiket yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((t) => {
                    const st = getDisplayTicketStatus(t);
                    const pr = getDisplayPriority(t.priority);
                    const due = getTicketDueInfo(t, settings);
                    const dueCls =
                      due.state === 'breach'
                        ? 'text-rose-700 bg-rose-50 border-rose-200'
                        : due.state === 'warning'
                        ? 'text-amber-700 bg-amber-50 border-amber-200'
                        : due.state === 'done'
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-slate-600 bg-slate-50 border-slate-200';
                    const resolveMs =
                      t.resolvedAtMs && t.resolvedAtMs >= t.createdAtMs
                        ? t.resolvedAtMs - t.createdAtMs
                        : null;
                    return (
                      <tr
                        key={t.id}
                        onClick={() => setDrawerTicketId(t.id)}
                        className="hover:bg-blue-50/35 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.badgeClass}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#0B1E4A] whitespace-nowrap">
                          {t.ticketNumber}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 line-clamp-1">
                            {t.initialMessage}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Dibuat {new Date(t.createdAtMs).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} &bull; Upd {new Date(t.updatedAtMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                          {getTicketPlatformSource(t)}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-800">{t.reporterName}</div>
                          <div className="text-[10px] text-slate-400">{t.kota}</div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold font-mono ${dueCls}`}>
                            {due.label}
                          </span>
                        </td>
                        <td
                          className="py-3 px-3 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isManager ? (
                            <select
                              value={t.assignedAgentId || ''}
                              onChange={(e) => void handleInlineAssign(t, e.target.value)}
                              className="h-7 px-2 rounded-md border border-slate-200 bg-white text-[11px] text-slate-700"
                            >
                              <option value="">Unassigned</option>
                              {agents.map((a) => (
                                <option key={a.id} value={a.id}>{a.nama}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-semibold text-slate-700">
                              {t.assignedAgentName || session.nama}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${pr.badgeClass}`}>
                            {pr.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                          {t.category}
                        </td>
                        {!isManager && agentTab === 'done' && (
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="font-mono text-slate-700">{formatDurationShort(resolveMs)}</div>
                            {t.csatRating ? (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {t.csatRating}/5
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">-</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* BOARD VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {(['OPEN', 'IN_PROGRESS', 'PENDING', 'RESOLVED'] as HelpdeskTicketStatus[]).map((col) => {
            const colTickets = filteredTickets.filter((t) =>
              col === 'OPEN' ? t.status === 'OPEN' || t.status === 'ESCALATED' : t.status === col
            );
            const title =
              col === 'OPEN'
                ? 'New / Open'
                : col === 'IN_PROGRESS'
                ? 'In Progress'
                : col === 'PENDING'
                ? 'Pending'
                : 'Solved / Closed';
            return (
              <div key={col} className="bg-slate-100/80 rounded-2xl border border-[#E5E7EB] p-3 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold text-slate-700">{title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-mono font-bold text-slate-600">
                    {colTickets.length}
                  </span>
                </div>
                <div className="space-y-2 max-h-[520px] overflow-y-auto">
                  {colTickets.map((t) => {
                    const pr = getDisplayPriority(t.priority);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setDrawerTicketId(t.id)}
                        className="w-full text-left bg-white rounded-xl border border-slate-200 p-3 space-y-1.5 hover:border-[#2563EB] cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono font-bold text-[#0B1E4A]">
                            {t.ticketNumber}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${pr.badgeClass}`}>
                            {pr.label}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 line-clamp-2">
                          {t.initialMessage}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span className="truncate">{t.reporterName}</span>
                          <span>{t.assignedAgentName || 'Unassigned'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Slide-Over Drawer */}
      {drawerTicket && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setDrawerTicketId(null)}
          />
          <div className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-extrabold text-[#2563EB]">
                    {drawerTicket.ticketNumber}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getDisplayTicketStatus(drawerTicket).badgeClass}`}>
                    {getDisplayTicketStatus(drawerTicket).label}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                  {drawerTicket.reporterName} &bull; {drawerTicket.kota}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTicketId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Meta Controls */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Status</label>
                <select
                  value={drawerTicket.status}
                  onChange={(e) =>
                    void handleStatusChange(drawerTicket, e.target.value as HelpdeskTicketStatus)
                  }
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="PENDING">Pending</option>
                  <option value="RESOLVED">Solved / Closed</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Priority</label>
                <select
                  value={drawerTicket.priority}
                  onChange={async (e) => {
                    await updateHelpdeskTicketMeta(
                      drawerTicket,
                      { id: session.id, nama: session.nama, role: session.role },
                      { priority: e.target.value as HelpdeskPriority }
                    );
                    onNotify('success', 'Prioritas diperbarui.');
                  }}
                  className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                >
                  {HELPDESK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              {isManager && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 block mb-0.5">Assigned To</label>
                  <select
                    value={drawerTicket.assignedAgentId || ''}
                    onChange={(e) => void handleInlineAssign(drawerTicket, e.target.value)}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.nama}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Conversation history inside drawer */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8FAFC]">
              {drawerMessages.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-3 text-xs text-slate-700">
                  {drawerTicket.initialMessage}
                </div>
              ) : (
                drawerMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3 text-xs ${
                      msg.visibility === 'internal_note'
                        ? 'bg-amber-50 border border-amber-200 text-amber-950'
                        : msg.senderType === 'agent'
                        ? 'bg-[#EFF6FF] border border-blue-200 text-slate-900 ml-8'
                        : 'bg-white border border-slate-200 text-slate-800 mr-8'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-slate-500 mb-1 flex items-center gap-1">
                      {msg.visibility === 'internal_note' && <Lock className="w-3 h-3 text-amber-600" />}
                      {msg.senderName} &bull; {new Date(msg.createdAtMs).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                ))
              )}

              {!isManager && drawerTicket.status !== 'RESOLVED' && (
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Alasan eskalasi ke SPV..."
                      value={escalateReason}
                      onChange={(e) => setEscalateReason(e.target.value)}
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!escalateReason.trim()) return;
                        await escalateHelpdeskTicket(
                          drawerTicket,
                          {
                            id: session.id,
                            nama: session.nama,
                            role: session.role,
                          },
                          escalateReason.trim()
                        );
                        setEscalateReason('');
                        onNotify('success', 'Tiket dieskalasi ke SPV.');
                      }}
                      className="h-8 px-3 rounded-lg bg-purple-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Eskalasi SPV
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Reply form */}
            <form onSubmit={handleDrawerReply} className="p-4 border-t border-slate-200 bg-white space-y-2">
              <div className="flex items-center justify-between">
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setReplyVisibility('public')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      replyVisibility === 'public' ? 'bg-white text-[#2563EB]' : 'text-slate-500'
                    }`}
                  >
                    Balas
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplyVisibility('internal_note')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer ${
                      replyVisibility === 'internal_note' ? 'bg-amber-100 text-amber-800' : 'text-slate-500'
                    }`}
                  >
                    Internal Note
                  </button>
                </div>
                {drawerTicket.status !== 'RESOLVED' && (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(drawerTicket, 'RESOLVED')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Solved / Closed
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis balasan atau catatan..."
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Ticket Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTicket}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Create Ticket Baru</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <input
              required
              placeholder="Nama Customer / Pelapor"
              value={ctName}
              onChange={(e) => setCtName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="No. WhatsApp"
                value={ctPhone}
                onChange={(e) => setCtPhone(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
              />
              <input
                placeholder="Kota / Wilayah"
                value={ctKota}
                onChange={(e) => setCtKota(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={ctCategory}
                onChange={(e) => setCtCategory(e.target.value as HelpdeskCategory)}
                className="h-9 px-2 rounded-lg border border-slate-200 text-xs bg-white"
              >
                {HELPDESK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={ctPriority}
                onChange={(e) => setCtPriority(e.target.value as HelpdeskPriority)}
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
              placeholder="Deskripsi / kendala tiket..."
              value={ctMessage}
              onChange={(e) => setCtMessage(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-200 text-xs"
            />
            {!isManager && (
              <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-100 rounded-lg px-2.5 py-1.5">
                Tiket ini akan otomatis ditugaskan ke akun Anda ({session.nama}).
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
              >
                Buat Tiket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
