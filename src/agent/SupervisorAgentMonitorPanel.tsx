import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Clock,
  ArrowRightLeft,
  Eye,
  X,
  Lock,
  AlertTriangle,
  CheckCircle2,
  Globe,
  MapPin,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import {
  formatDurationShort,
  formatWaitClock,
  type AgentPortalSession,
  type AgentPresenceStatus,
  type HelpdeskAgent,
  type HelpdeskMessage,
  type HelpdeskTicket,
} from '../helpdesk/types';
import {
  subscribeTicketMessages,
  transferHelpdeskTicket,
} from '../helpdesk/helpdeskService';

interface SupervisorAgentMonitorPanelProps {
  session: AgentPortalSession;
  accounts: HelpdeskAgent[];
  tickets: HelpdeskTicket[];
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type PresenceFilter = 'ALL' | AgentPresenceStatus;

function summarizeAgentWilayah(agent: HelpdeskAgent): string {
  if (agent.isGlobal) return 'Semua Wilayah (Global)';
  const parts: string[] = [];
  if (agent.assignedCities?.length) {
    parts.push(
      agent.assignedCities.slice(0, 2).join(', ') +
        (agent.assignedCities.length > 2 ? ` +${agent.assignedCities.length - 2}` : '')
    );
  } else if (agent.assignedProvinces?.length) {
    parts.push(agent.assignedProvinces.slice(0, 2).join(', '));
  }
  if (agent.assignedDistricts?.length) {
    parts.push(`${agent.assignedDistricts.length} Kec.`);
  }
  return parts.length > 0 ? parts.join(' · ') : '-';
}

function getPresenceMeta(status: AgentPresenceStatus): {
  label: string;
  textClass: string;
  dotClass: string;
} {
  switch (status) {
    case 'Online':
      return { label: 'Online', textClass: 'text-emerald-700', dotClass: 'bg-emerald-600' };
    case 'Busy':
      return { label: 'Busy', textClass: 'text-amber-700', dotClass: 'bg-amber-500' };
    case 'AUX':
      return { label: 'AUX / Istirahat', textClass: 'text-rose-700', dotClass: 'bg-rose-500' };
    default:
      return { label: 'Offline', textClass: 'text-slate-500', dotClass: 'bg-slate-400' };
  }
}

function getTicketStatusLabel(status: HelpdeskTicket['status']): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'OPEN':
      return { label: 'Open', textClass: 'text-amber-700' };
    case 'IN_PROGRESS':
      return { label: 'In Progress', textClass: 'text-teal-700' };
    case 'PENDING':
      return { label: 'Pending', textClass: 'text-indigo-700' };
    case 'ESCALATED':
      return { label: 'Escalated', textClass: 'text-rose-700' };
    case 'RESOLVED':
      return { label: 'Resolved', textClass: 'text-emerald-700' };
    default:
      return { label: status, textClass: 'text-slate-600' };
  }
}

function getTicketSlaFlag(
  ticket: HelpdeskTicket,
  nowMs: number
): { breached: boolean; warning: boolean; elapsedMs: number } {
  if (ticket.status === 'RESOLVED') {
    return { breached: false, warning: false, elapsedMs: 0 };
  }
  // Check wait time before first response OR open duration
  const baseMs = ticket.firstResponseAtMs ? ticket.updatedAtMs : ticket.createdAtMs;
  const elapsedMs = Math.max(0, nowMs - baseMs);
  const elapsedMin = elapsedMs / 60000;
  return {
    breached: (!ticket.firstResponseAtMs && elapsedMin >= 15) || ticket.status === 'ESCALATED',
    warning: !ticket.firstResponseAtMs && elapsedMin >= 5 && elapsedMin < 15,
    elapsedMs,
  };
}

export const SupervisorAgentMonitorPanel: React.FC<SupervisorAgentMonitorPanelProps> = ({
  session,
  accounts,
  tickets,
  onNotify,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [searchQuery, setSearchQuery] = useState('');
  const [presenceFilter, setPresenceFilter] = useState<PresenceFilter>('ALL');

  // Selected agent for ticket inspection drawer
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [inspectTicketFilter, setInspectTicketFilter] = useState<'ACTIVE' | 'TODAY_RESOLVED'>(
    'ACTIVE'
  );
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketMessages, setTicketMessages] = useState<HelpdeskMessage[]>([]);

  // Quick Reassign Modal
  const [reassignTicket, setReassignTicket] = useState<HelpdeskTicket | null>(null);
  const [targetAgentId, setTargetAgentId] = useState<string>('');
  const [isReassigning, setIsReassigning] = useState(false);

  // Live 1-second clock for real-time presence & SLA duration timers
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Only monitor accounts with role === 'agent'
  const agentAccounts = useMemo(
    () =>
      accounts.filter(
        (a) => (a.role === 'agent' || !a.role) && a.status === 'Aktif'
      ),
    [accounts]
  );

  // Start of today (local time)
  const startOfTodayMs = useMemo(() => {
    const d = new Date(nowMs);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, [Math.floor(nowMs / 60000)]);

  // Live presence counts
  const presenceCounts = useMemo(() => {
    let online = 0;
    let busy = 0;
    let aux = 0;
    let offline = 0;
    agentAccounts.forEach((a) => {
      if (a.presenceStatus === 'Online') online += 1;
      else if (a.presenceStatus === 'Busy') busy += 1;
      else if (a.presenceStatus === 'AUX') aux += 1;
      else offline += 1;
    });
    return { online, busy, aux, offline, total: agentAccounts.length };
  }, [agentAccounts]);

  // Compute real-time per-agent daily metrics from tickets
  const agentMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        activeCount: number;
        breachedCount: number;
        resolvedToday: number;
        avgFrtMs: number | null;
        avgResolutionMs: number | null;
        avgCsat: number | null;
        csatCount: number;
      }
    >();

    agentAccounts.forEach((agent) => {
      const assigned = tickets.filter((t) => t.assignedAgentId === agent.id);
      const activeTickets = assigned.filter(
        (t) =>
          t.status === 'IN_PROGRESS' || t.status === 'PENDING' || t.status === 'ESCALATED'
      );
      const breachedCount = activeTickets.filter(
        (t) => getTicketSlaFlag(t, nowMs).breached
      ).length;

      const todayTickets = assigned.filter(
        (t) => t.createdAtMs >= startOfTodayMs || (t.resolvedAtMs && t.resolvedAtMs >= startOfTodayMs)
      );
      const resolvedTodayList = assigned.filter(
        (t) => t.status === 'RESOLVED' && t.resolvedAtMs && t.resolvedAtMs >= startOfTodayMs
      );

      // Daily metrics (fall back to all handled tickets if none today so metrics stay informative)
      const frtSource = todayTickets.filter((t) => t.firstResponseAtMs && t.firstResponseAtMs >= t.createdAtMs);
      const effectiveFrt =
        frtSource.length > 0
          ? frtSource
          : assigned.filter((t) => t.firstResponseAtMs && t.firstResponseAtMs >= t.createdAtMs);
      const avgFrtMs =
        effectiveFrt.length > 0
          ? effectiveFrt.reduce((sum, t) => sum + ((t.firstResponseAtMs || 0) - t.createdAtMs), 0) /
            effectiveFrt.length
          : null;

      const resSource =
        resolvedTodayList.length > 0
          ? resolvedTodayList
          : assigned.filter((t) => t.status === 'RESOLVED' && t.resolvedAtMs && t.resolvedAtMs >= t.createdAtMs);
      const avgResolutionMs =
        resSource.length > 0
          ? resSource.reduce((sum, t) => sum + ((t.resolvedAtMs || 0) - t.createdAtMs), 0) /
            resSource.length
          : null;

      const rated = assigned.filter(
        (t) => typeof t.csatRating === 'number' && t.csatRating >= 1
      );
      const avgCsat =
        rated.length > 0
          ? rated.reduce((sum, t) => sum + (t.csatRating || 0), 0) / rated.length
          : null;

      map.set(agent.id, {
        activeCount: activeTickets.length,
        breachedCount,
        resolvedToday: resolvedTodayList.length,
        avgFrtMs,
        avgResolutionMs,
        avgCsat,
        csatCount: rated.length,
      });
    });

    return map;
  }, [agentAccounts, tickets, startOfTodayMs, nowMs]);

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const presenceRank: Record<AgentPresenceStatus, number> = {
      Online: 0,
      Busy: 1,
      AUX: 2,
      Offline: 3,
    };

    return agentAccounts
      .filter((a) => {
        if (presenceFilter !== 'ALL' && a.presenceStatus !== presenceFilter) return false;
        if (q) {
          const hay = `${a.nama} ${a.username} ${summarizeAgentWilayah(a)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pDiff = presenceRank[a.presenceStatus] - presenceRank[b.presenceStatus];
        if (pDiff !== 0) return pDiff;
        const aLoad = agentMetricsMap.get(a.id)?.activeCount || 0;
        const bLoad = agentMetricsMap.get(b.id)?.activeCount || 0;
        if (bLoad !== aLoad) return bLoad - aLoad;
        return a.nama.localeCompare(b.nama);
      });
  }, [agentAccounts, presenceFilter, searchQuery, agentMetricsMap]);

  const selectedAgent = useMemo(
    () => agentAccounts.find((a) => a.id === selectedAgentId) || null,
    [agentAccounts, selectedAgentId]
  );

  const selectedAgentTickets = useMemo(() => {
    if (!selectedAgent) return [];
    const list = tickets.filter((t) => {
      if (t.assignedAgentId !== selectedAgent.id) return false;
      if (inspectTicketFilter === 'ACTIVE') {
        return (
          t.status === 'IN_PROGRESS' || t.status === 'PENDING' || t.status === 'ESCALATED'
        );
      }
      return (
        t.status === 'RESOLVED' && t.resolvedAtMs && t.resolvedAtMs >= startOfTodayMs
      );
    });
    return list.sort((a, b) => {
      const aBreach = getTicketSlaFlag(a, nowMs).breached ? 1 : 0;
      const bBreach = getTicketSlaFlag(b, nowMs).breached ? 1 : 0;
      if (bBreach !== aBreach) return bBreach - aBreach;
      return b.updatedAtMs - a.updatedAtMs;
    });
  }, [selectedAgent, tickets, inspectTicketFilter, startOfTodayMs, nowMs]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  // Subscribe live to messages of inspected ticket (Read-Only preview including internal notes)
  useEffect(() => {
    if (!selectedTicketId) {
      setTicketMessages([]);
      return;
    }
    const unsub = subscribeTicketMessages(selectedTicketId, setTicketMessages);
    return () => unsub();
  }, [selectedTicketId]);

  // Eligible Online agents for quick Reassign
  const onlineReassignCandidates = useMemo(() => {
    if (!reassignTicket) return [];
    return agentAccounts
      .filter(
        (a) =>
          a.status === 'Aktif' &&
          a.presenceStatus === 'Online' &&
          a.id !== reassignTicket.assignedAgentId
      )
      .sort((a, b) => {
        const aLoad = agentMetricsMap.get(a.id)?.activeCount || 0;
        const bLoad = agentMetricsMap.get(b.id)?.activeCount || 0;
        return aLoad - bLoad;
      });
  }, [agentAccounts, reassignTicket, agentMetricsMap]);

  const handleOpenReassign = (ticket: HelpdeskTicket) => {
    setReassignTicket(ticket);
    const firstOnline = agentAccounts.find(
      (a) =>
        a.status === 'Aktif' &&
        a.presenceStatus === 'Online' &&
        a.id !== ticket.assignedAgentId
    );
    setTargetAgentId(firstOnline?.id || '');
  };

  const handleConfirmReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignTicket || !targetAgentId) return;
    const target = agentAccounts.find((a) => a.id === targetAgentId);
    if (!target) return;

    setIsReassigning(true);
    try {
      await transferHelpdeskTicket(
        reassignTicket,
        { id: session.id, nama: session.nama, role: session.role },
        target
      );
      onNotify(
        'success',
        `Tiket ${reassignTicket.ticketNumber} berhasil dipindahkan ke Agent ${target.nama}.`
      );
      setReassignTicket(null);
      setTargetAgentId('');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memindahkan tiket ke Agent lain.'
      );
    } finally {
      setIsReassigning(false);
    }
  };

  // Also allow SPV to inspect un-assigned SLA-breached OPEN tickets if any
  const slaAlertTicketsCount = useMemo(
    () =>
      tickets.filter(
        (t) => t.status !== 'RESOLVED' && getTicketSlaFlag(t, nowMs).breached
      ).length,
    [tickets, nowMs]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Monitoring Agent Aktif Real-Time
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Pantau status kehadiran, durasi AUX, beban kapasitas tiket, performa harian, serta lakukan reassign cepat.
          </p>
        </div>
        {slaAlertTicketsCount > 0 && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-mono tabular-nums">{slaAlertTicketsCount}</span>
            <span>tiket butuh perhatian SLA / eskalasi</span>
          </div>
        )}
      </div>

      {/* 4 Live Presence Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <button
          type="button"
          onClick={() => setPresenceFilter(presenceFilter === 'Online' ? 'ALL' : 'Online')}
          className={`p-4 text-left transition-colors cursor-pointer ${
            presenceFilter === 'Online' ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Online</span>
            <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {presenceCounts.online}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Siap menerima &amp; balas tiket</p>
        </button>

        <button
          type="button"
          onClick={() => setPresenceFilter(presenceFilter === 'Busy' ? 'ALL' : 'Busy')}
          className={`p-4 text-left transition-colors cursor-pointer ${
            presenceFilter === 'Busy' ? 'bg-amber-50/60' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">Busy</span>
            <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {presenceCounts.busy}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Sedang fokus penanganan penuh</p>
        </button>

        <button
          type="button"
          onClick={() => setPresenceFilter(presenceFilter === 'AUX' ? 'ALL' : 'AUX')}
          className={`p-4 text-left transition-colors cursor-pointer ${
            presenceFilter === 'AUX' ? 'bg-rose-50/60' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">AUX / Istirahat</span>
            <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {presenceCounts.aux}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Jeda istirahat / briefing</p>
        </button>

        <button
          type="button"
          onClick={() => setPresenceFilter(presenceFilter === 'Offline' ? 'ALL' : 'Offline')}
          className={`p-4 text-left transition-colors cursor-pointer ${
            presenceFilter === 'Offline' ? 'bg-slate-100/80' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Offline</span>
            <span className="w-2 h-2 rounded-full bg-slate-400" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {presenceCounts.offline}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Tidak sedang bertugas</p>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama Agent atau wilayah penugasan..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="flex items-center p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'ALL', label: `Semua (${presenceCounts.total})` },
              { id: 'Online', label: 'Online' },
              { id: 'Busy', label: 'Busy' },
              { id: 'AUX', label: 'AUX' },
              { id: 'Offline', label: 'Offline' },
            ] as { id: PresenceFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPresenceFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                presenceFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Real-Time Agent Monitoring Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Agent &amp; Wilayah Penugasan</th>
                <th className="py-3 px-4">Status &amp; Durasi Berjalan</th>
                <th className="py-3 px-4">Beban Tiket Aktif</th>
                <th className="py-3 px-4 text-right">Selesai Hari Ini</th>
                <th className="py-3 px-4 text-right">Avg FRT</th>
                <th className="py-3 px-4 text-right">Avg Resolution</th>
                <th className="py-3 px-4 text-right">CSAT</th>
                <th className="py-3 px-4 text-right">Pantau</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredAgents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 px-4 text-center text-sm text-slate-500">
                    Tidak ada Agent aktif yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredAgents.map((agent) => {
                  const metrics = agentMetricsMap.get(agent.id) || {
                    activeCount: 0,
                    breachedCount: 0,
                    resolvedToday: 0,
                    avgFrtMs: null,
                    avgResolutionMs: null,
                    avgCsat: null,
                    csatCount: 0,
                  };
                  const maxCap = Math.max(1, agent.maxConcurrentTickets || 5);
                  const loadPct = Math.min(100, Math.round((metrics.activeCount / maxCap) * 100));
                  const barColor =
                    loadPct >= 100
                      ? 'bg-rose-600'
                      : loadPct >= 70
                      ? 'bg-amber-500'
                      : 'bg-teal-600';

                  const pMeta = getPresenceMeta(agent.presenceStatus);
                  const statusStartMs =
                    agent.presenceUpdatedAtMs && agent.presenceUpdatedAtMs > 0
                      ? agent.presenceUpdatedAtMs
                      : Date.parse(agent.updatedAt || '') || nowMs;
                  const statusClock = formatWaitClock(statusStartMs, nowMs);
                  const isAuxLong =
                    agent.presenceStatus === 'AUX' && nowMs - statusStartMs >= 15 * 60 * 1000;
                  const isSelected = selectedAgentId === agent.id;

                  return (
                    <tr
                      key={agent.id}
                      onClick={() => {
                        setSelectedAgentId(agent.id);
                        setSelectedTicketId(null);
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelected ? 'bg-teal-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{agent.nama}</span>
                          {metrics.breachedCount > 0 && (
                            <span className="text-[11px] font-semibold text-rose-700">
                              · {metrics.breachedCount} SLA Alert
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          {agent.isGlobal ? (
                            <Globe className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                          ) : (
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate max-w-[230px]">
                            {summarizeAgentWilayah(agent)}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${pMeta.dotClass}`}
                            aria-hidden="true"
                          />
                          <span className={`text-xs font-semibold ${pMeta.textClass}`}>
                            {pMeta.label}
                          </span>
                        </div>
                        <div
                          className={`flex items-center gap-1 text-xs font-mono tabular-nums mt-0.5 ${
                            isAuxLong ? 'text-rose-700 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{statusClock}</span>
                          {isAuxLong && <span className="font-sans">(AUX &gt;15m)</span>}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 min-w-[155px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {metrics.activeCount} / {maxCap}
                          </span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {loadPct}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${barColor}`}
                            style={{ width: `${loadPct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {metrics.resolvedToday}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                        {formatDurationShort(metrics.avgFrtMs)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                        {formatDurationShort(metrics.avgResolutionMs)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">
                        {metrics.avgCsat != null ? (
                          <span className="font-semibold text-slate-900">
                            {metrics.avgCsat.toFixed(1)}
                            <span className="text-slate-400 font-normal"> / 5</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                          Detail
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
      </div>

      {/* Selected Agent Inspection Panel: Active Tickets + Read-Only Chat Preview + Quick Reassign */}
      {selectedAgent && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Pantau Tiket: {selectedAgent.nama}
                </h2>
                <span className="text-xs text-slate-500">
                  · {getPresenceMeta(selectedAgent.presenceStatus).label}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik tiket untuk membaca percakapan &amp; catatan internal (read-only), atau pindahkan tiket ke Agent Online lain.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setInspectTicketFilter('ACTIVE');
                    setSelectedTicketId(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    inspectTicketFilter === 'ACTIVE'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Tiket Aktif
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInspectTicketFilter('TODAY_RESOLVED');
                    setSelectedTicketId(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    inspectTicketFilter === 'TODAY_RESOLVED'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Selesai Hari Ini
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedAgentId(null);
                  setSelectedTicketId(null);
                }}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
                aria-label="Tutup panel pantau"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 min-h-[380px]">
            {/* Left: Ticket list of selected Agent */}
            <div className="lg:col-span-5 divide-y divide-slate-200 max-h-[500px] overflow-y-auto">
              {selectedAgentTickets.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  {inspectTicketFilter === 'ACTIVE'
                    ? 'Agent ini sedang tidak menangani tiket aktif.'
                    : 'Belum ada tiket yang diselesaikan hari ini.'}
                </div>
              ) : (
                selectedAgentTickets.map((t) => {
                  const sla = getTicketSlaFlag(t, nowMs);
                  const st = getTicketStatusLabel(t.status);
                  const isActiveRow = selectedTicketId === t.id;

                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicketId(t.id)}
                      className={`p-4 transition-colors cursor-pointer space-y-2 ${
                        isActiveRow ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-slate-900">
                              {t.ticketNumber}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className={`font-semibold ${st.textClass}`}>{st.label}</span>
                          </div>
                          <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                            {t.reporterName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {t.kecamatan}, {t.kota} · {t.category}
                          </p>
                        </div>

                        {t.status !== 'RESOLVED' && (
                          <div className="text-right shrink-0">
                            <span
                              className={`text-xs font-mono tabular-nums font-semibold ${
                                sla.breached
                                  ? 'text-rose-700'
                                  : sla.warning
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                              }`}
                            >
                              {formatWaitClock(t.createdAtMs, nowMs)}
                            </span>
                            {sla.breached && (
                              <p className="text-[11px] font-semibold text-rose-700">
                                Lewat SLA
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2">
                        {t.lastMessagePreview || t.initialMessage}
                      </p>

                      <div className="flex items-center justify-between pt-1">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                          <Eye className="w-3.5 h-3.5" />
                          Pratinjau Chat
                        </span>

                        {t.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenReassign(t);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            Pindahkan Tiket
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right: Read-Only Conversation & Internal Notes Viewer */}
            <div className="lg:col-span-7 flex flex-col max-h-[500px] bg-slate-50/50">
              {!selectedTicket ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
                  <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-700">
                    Pilih tiket di sebelah kiri untuk memantau percakapan
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Supervisor dapat membaca seluruh chat publik serta catatan internal Agent secara read-only.
                  </p>
                </div>
              ) : (
                <>
                  <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-slate-900">
                          {selectedTicket.ticketNumber}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-semibold text-slate-700 truncate">
                          {selectedTicket.reporterName}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500 font-mono">
                          {selectedTicket.reporterWhatsapp}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Mode Pantau Supervisor (Read-Only) · Tag:{' '}
                        {selectedTicket.tags?.length ? selectedTicket.tags.join(', ') : '-'}
                      </p>
                    </div>

                    {selectedTicket.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        onClick={() => handleOpenReassign(selectedTicket)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        Reassign
                      </button>
                    )}
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {ticketMessages.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-6">
                        Memuat riwayat percakapan...
                      </p>
                    ) : (
                      ticketMessages.map((msg) => {
                        if (msg.visibility === 'system') {
                          return (
                            <div key={msg.id} className="text-center">
                              <span className="inline-block text-[11px] text-slate-500 bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1">
                                {msg.text}
                              </span>
                            </div>
                          );
                        }

                        if (msg.visibility === 'internal_note') {
                          return (
                            <div
                              key={msg.id}
                              className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1"
                            >
                              <div className="flex items-center justify-between text-[11px] font-semibold text-amber-800">
                                <span className="inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  Catatan Internal · {msg.senderName}
                                </span>
                                <span className="font-mono tabular-nums font-normal">
                                  {new Date(msg.createdAtMs).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="text-xs whitespace-pre-wrap leading-relaxed">
                                {msg.text}
                              </p>
                            </div>
                          );
                        }

                        const isAgentMsg = msg.senderType === 'agent';
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${isAgentMsg ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-xl px-3.5 py-2.5 space-y-1 ${
                                isAgentMsg
                                  ? 'bg-teal-700 text-white'
                                  : 'bg-white border border-slate-200 text-slate-900'
                              }`}
                            >
                              <div
                                className={`flex items-center justify-between gap-3 text-[11px] ${
                                  isAgentMsg ? 'text-teal-100' : 'text-slate-500'
                                }`}
                              >
                                <span className="font-semibold">{msg.senderName}</span>
                                <span className="font-mono tabular-nums">
                                  {new Date(msg.createdAtMs).toLocaleTimeString('id-ID', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="text-xs whitespace-pre-wrap leading-relaxed">
                                {msg.text}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="px-4 py-2.5 bg-white border-t border-slate-200 text-xs text-slate-500 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Tampilan pratinjau read-only — Supervisor tidak mengubah isi chat pelapor secara langsung.
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Reassign Modal */}
      {reassignTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReassign}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pindahkan Tiket (Reassign)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono">
                  {reassignTicket.ticketNumber} · {reassignTicket.reporterName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassignTicket(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Tutup modal reassign"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-xs text-slate-600 space-y-1">
                <p>
                  Saat ini ditangani oleh:{' '}
                  <span className="font-semibold text-slate-900">
                    {reassignTicket.assignedAgentName || 'Belum ditugaskan'}
                  </span>
                </p>
                <p>
                  Wilayah pelapor:{' '}
                  <span className="font-semibold text-slate-900">
                    {reassignTicket.kecamatan}, {reassignTicket.kota}
                  </span>
                </p>
              </div>

              {onlineReassignCandidates.length === 0 ? (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  Saat ini belum ada Agent lain yang berstatus <strong>Online</strong> untuk menerima pemindahan tiket.
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Pilih Agent Tujuan (Online)
                  </label>
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {onlineReassignCandidates.map((cand) => {
                      const candLoad = agentMetricsMap.get(cand.id)?.activeCount || 0;
                      const candMax = cand.maxConcurrentTickets || 5;
                      const isChecked = targetAgentId === cand.id;
                      return (
                        <label
                          key={cand.id}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                            isChecked
                              ? 'border-teal-600 bg-teal-50/70'
                              : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="radio"
                              name="reassignTarget"
                              value={cand.id}
                              checked={isChecked}
                              onChange={() => setTargetAgentId(cand.id)}
                              className="text-teal-700 focus:ring-teal-600"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {cand.nama}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {summarizeAgentWilayah(cand)}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 shrink-0 ml-2">
                            {candLoad}/{candMax}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignTicket(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!targetAgentId || isReassigning}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isReassigning ? 'Memindahkan...' : 'Konfirmasi Reassign'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
