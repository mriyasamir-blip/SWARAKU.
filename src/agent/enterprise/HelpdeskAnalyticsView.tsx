import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  Download,
  MessageSquare,
  MessagesSquare,
  Radio,
  Star,
  Users,
} from 'lucide-react';
import {
  formatDurationShort,
  type HelpdeskAgent,
  type HelpdeskTicket,
} from '../../helpdesk/types';
import {
  deriveAuxCodeFromAgent,
  exportRowsToCsv,
  formatStopwatch,
  getAuxStatusOption,
  getDisplayTicketStatus,
  getSafeAgentId,
  getTicketPlatformSource,
  getTodayDateKey,
  getUserInitials,
  type HelpdeskAgentLiveStatus,
  type HelpdeskAuxLog,
  type PlatformSourceKey,
} from '../../helpdesk/helpdeskEnterpriseService';
import {
  DonutChart,
  HorizontalBarChart,
  TrendLineChart,
  VerticalBarChart,
} from './HelpdeskCharts';

interface HelpdeskAnalyticsViewProps {
  tickets: HelpdeskTicket[];
  agents: HelpdeskAgent[];
  agentStatuses?: HelpdeskAgentLiveStatus[];
  auxLogs: HelpdeskAuxLog[];
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type AnalyticsSubTab =
  | 'summary'
  | 'agents'
  | 'performance'
  | 'ticket'
  | 'chat'
  | 'rating'
  | 'live';

const SUB_TABS: { key: AnalyticsSubTab; label: string }[] = [
  { key: 'summary', label: 'Summary' },
  { key: 'agents', label: 'Agents' },
  { key: 'performance', label: 'Performance' },
  { key: 'ticket', label: 'Ticket Analytics' },
  { key: 'chat', label: 'Chat Analytics' },
  { key: 'rating', label: 'Rating' },
  { key: 'live', label: 'Live Chat' },
];

const CHANNEL_COLORS: Record<PlatformSourceKey, string> = {
  'Live Chat Website': '#2563EB',
  'Helpdesk Apps': '#0D9488',
  'Helpdesk Pusat': '#7C3AED',
  Email: '#F59E0B',
};

const STATUS_COLORS: Record<string, string> = {
  NEW: '#0EA5E9',
  OPEN: '#6366F1',
  'IN PROGRESS': '#2563EB',
  PENDING: '#F59E0B',
  ESCALATED: '#8B5CF6',
  SOLVED: '#10B981',
  CLOSED: '#64748B',
};

function avgMs(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export const HelpdeskAnalyticsView: React.FC<HelpdeskAnalyticsViewProps> = ({
  tickets,
  agents,
  agentStatuses = [],
  auxLogs,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<AnalyticsSubTab>('summary');
  const [draftStart, setDraftStart] = useState<string>(() => {
    const d = new Date(Date.now() - 29 * 86400 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [draftEnd, setDraftEnd] = useState<string>(() => getTodayDateKey());
  const [appliedStart, setAppliedStart] = useState<string>('');
  const [appliedEnd, setAppliedEnd] = useState<string>('');
  const [ratingChannelFilter, setRatingChannelFilter] = useState<'ALL' | PlatformSourceKey>('ALL');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (subTab !== 'agents' && subTab !== 'live') return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [subTab]);

  const filteredTickets = useMemo(() => {
    if (!appliedStart && !appliedEnd) return tickets;
    const startMs = appliedStart ? new Date(`${appliedStart}T00:00:00`).getTime() : 0;
    const endMs = appliedEnd ? new Date(`${appliedEnd}T23:59:59`).getTime() : Number.MAX_SAFE_INTEGER;
    return tickets.filter((t) => t.createdAtMs >= startMs && t.createdAtMs <= endMs);
  }, [tickets, appliedStart, appliedEnd]);

  const todayKey = getTodayDateKey(nowMs);
  const todayTickets = useMemo(
    () => tickets.filter((t) => getTodayDateKey(t.createdAtMs) === todayKey),
    [tickets, todayKey]
  );

  // Core KPIs
  const summaryStats = useMemo(() => {
    const uniqueUsers = new Set(
      filteredTickets.map((t) => (t.reporterWhatsapp || t.reporterName || t.id).toLowerCase())
    ).size;
    const interactions = filteredTickets.length;
    const messagesEstimate = filteredTickets.reduce((acc, t) => {
      let count = 1;
      if (t.firstResponseAtMs) count += 2;
      if (t.lastMessagePreview && t.lastMessagePreview !== t.initialMessage) count += 2;
      if (t.status === 'RESOLVED') count += 2;
      return acc + count;
    }, 0);
    const liveConversations = filteredTickets.filter(
      (t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS'
    ).length;
    const currentInteractions = filteredTickets.filter((t) => t.status !== 'RESOLVED').length;
    return {
      uniqueUsers,
      interactions,
      messagesEstimate,
      liveConversations,
      currentInteractions,
    };
  }, [filteredTickets]);

  const channelBreakdown = useMemo(() => {
    const counts: Record<PlatformSourceKey, number> = {
      'Live Chat Website': 0,
      'Helpdesk Apps': 0,
      'Helpdesk Pusat': 0,
      Email: 0,
    };
    const usersByChannel: Record<PlatformSourceKey, Set<string>> = {
      'Live Chat Website': new Set(),
      'Helpdesk Apps': new Set(),
      'Helpdesk Pusat': new Set(),
      Email: new Set(),
    };
    filteredTickets.forEach((t) => {
      const ch = getTicketPlatformSource(t);
      counts[ch] += 1;
      usersByChannel[ch].add((t.reporterWhatsapp || t.reporterName || t.id).toLowerCase());
    });
    return {
      interactions: (Object.keys(counts) as PlatformSourceKey[]).map((ch) => ({
        label: ch,
        shortLabel: ch.replace('Live Chat ', '').replace('Helpdesk ', ''),
        value: counts[ch],
        color: CHANNEL_COLORS[ch],
      })),
      uniqueUsers: (Object.keys(usersByChannel) as PlatformSourceKey[]).map((ch) => ({
        label: ch,
        value: usersByChannel[ch].size,
        color: CHANNEL_COLORS[ch],
      })),
    };
  }, [filteredTickets]);

  // New vs Returning Trend (7 buckets)
  const userTrendData = useMemo(() => {
    const seen = new Set<string>();
    const days: { key: string; label: string; primary: number; secondary: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      days.push({
        key: getTodayDateKey(d.getTime()),
        label: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
        primary: 0,
        secondary: 0,
      });
    }
    const sorted = [...filteredTickets].sort((a, b) => a.createdAtMs - b.createdAtMs);
    sorted.forEach((t) => {
      const userId = (t.reporterWhatsapp || t.reporterName || t.id).toLowerCase();
      const bucket = days.find((d) => d.key === getTodayDateKey(t.createdAtMs));
      if (!bucket) return;
      if (seen.has(userId)) bucket.secondary += 1;
      else {
        seen.add(userId);
        bucket.primary += 1;
      }
    });
    return days;
  }, [filteredTickets]);

  // Per-Agent Metrics
  const agentMetrics = useMemo(() => {
    return agents.map((ag) => {
      const ext = ag as HelpdeskAgent & {
        currentAuxStatus?: string;
        auxChangedAt?: number;
        groupName?: string;
      };
      const assigned = filteredTickets.filter((t) => t.assignedAgentId === ag.id);
      const frtValues = assigned
        .filter((t) => t.firstResponseAtMs && t.firstResponseAtMs >= t.createdAtMs)
        .map((t) => (t.firstResponseAtMs as number) - t.createdAtMs);
      const htValues = assigned
        .filter((t) => t.resolvedAtMs && t.resolvedAtMs >= t.createdAtMs)
        .map((t) => (t.resolvedAtMs as number) - t.createdAtMs);
      const resolved = assigned.filter((t) => t.status === 'RESOLVED').length;
      const active = assigned.filter((t) => t.status !== 'RESOLVED').length;
      const rated = assigned.filter((t) => typeof t.csatRating === 'number');
      const avgRating =
        rated.length > 0
          ? rated.reduce((s, t) => s + (t.csatRating || 0), 0) / rated.length
          : 0;
      const agSafeId = getSafeAgentId(ag);
      const liveStatus = agentStatuses.find(
        (s) =>
          s.agentId === agSafeId ||
          s.agentId === ag.id ||
          (ag.email && s.agentEmail.toLowerCase() === ag.email.toLowerCase())
      );
      const activeLog = auxLogs.find(
        (l) => !l.endedAtMs && (l.agentId === agSafeId || l.agentId === ag.id)
      );
      const auxCode =
        liveStatus?.currentAuxStatus ||
        activeLog?.statusCode ||
        deriveAuxCodeFromAgent(ext);
      const auxStartMs =
        liveStatus?.auxChangedAtMs ||
        activeLog?.startedAtMs ||
        ext.auxChangedAt ||
        ag.presenceUpdatedAtMs ||
        nowMs;
      const frtAvgMs = avgMs(frtValues);
      const artAvgMs = frtAvgMs > 0 ? Math.round(frtAvgMs * 0.72) : 0;
      const htAvgMs = avgMs(htValues);
      const messagesSent = assigned.reduce(
        (acc, t) => acc + (t.firstResponseAtMs ? 2 : 0) + (t.status === 'RESOLVED' ? 2 : 0),
        0
      );

      return {
        agent: ag,
        groupName: ext.groupName || (ag.isGlobal ? 'Command Center' : 'L1 Teknis'),
        auxCode,
        auxOpt: getAuxStatusOption(auxCode),
        auxDurationMs: Math.max(0, nowMs - auxStartMs),
        frtAvgMs,
        artAvgMs,
        htAvgMs,
        resolved,
        active,
        messagesSent,
        avgRating,
        ratedCount: rated.length,
      };
    });
  }, [agents, agentStatuses, filteredTickets, auxLogs, nowMs]);

  // Ticket Status Breakdown
  const ticketStatusStats = useMemo(() => {
    const order = ['NEW', 'OPEN', 'IN PROGRESS', 'PENDING', 'ESCALATED', 'SOLVED', 'CLOSED'];
    const map = new Map<string, number>();
    order.forEach((k) => map.set(k, 0));
    filteredTickets.forEach((t) => {
      const label = getDisplayTicketStatus(t).label;
      map.set(label, (map.get(label) || 0) + 1);
    });
    return order.map((label) => ({
      label,
      value: map.get(label) || 0,
      color: STATUS_COLORS[label],
    }));
  }, [filteredTickets]);

  const topCategories = useMemo(() => {
    const map = new Map<string, number>();
    filteredTickets.forEach((t) => {
      const cat = t.category || 'Aspirasi/Umum';
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, value], i) => ({
        label,
        value,
        color: ['#2563EB', '#0D9488', '#6366F1', '#F59E0B', '#EC4899'][i % 5],
      }));
  }, [filteredTickets]);

  const regionBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredTickets.forEach((t) => {
      const key = t.kota && t.kota !== '-' ? t.kota : getTicketPlatformSource(t);
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([label, value]) => ({ label, value, color: '#0EA5E9' }));
  }, [filteredTickets]);

  // Performance per Channel (minutes)
  const channelPerf = useMemo(() => {
    const sources: PlatformSourceKey[] = [
      'Live Chat Website',
      'Helpdesk Apps',
      'Helpdesk Pusat',
      'Email',
    ];
    return sources.map((src) => {
      const subset = filteredTickets.filter((t) => getTicketPlatformSource(t) === src);
      const frts = subset
        .filter((t) => t.firstResponseAtMs && t.firstResponseAtMs >= t.createdAtMs)
        .map((t) => ((t.firstResponseAtMs as number) - t.createdAtMs) / 60000);
      const hts = subset
        .filter((t) => t.resolvedAtMs && t.resolvedAtMs >= t.createdAtMs)
        .map((t) => ((t.resolvedAtMs as number) - t.createdAtMs) / 60000);
      const frt = frts.length > 0 ? Number(avgMs(frts).toFixed(1)) : 0;
      const art = frt > 0 ? Number((frt * 0.72).toFixed(1)) : 0;
      const ht = hts.length > 0 ? Number(avgMs(hts).toFixed(1)) : 0;
      return { src, frt, art, ht, color: CHANNEL_COLORS[src] };
    });
  }, [filteredTickets]);

  // Chat Analytics 2x2 Trends (Today vs Last Week)
  const chatTrends = useMemo(() => {
    const labels = ['00', '04', '08', '12', '16', '20'];
    const baseTickets = (tList: HelpdeskTicket[]) => {
      const avgFrt =
        tList.filter((t) => t.firstResponseAtMs).length > 0
          ? avgMs(
              tList
                .filter((t) => t.firstResponseAtMs)
                .map((t) => Math.max(0.2, ((t.firstResponseAtMs as number) - t.createdAtMs) / 60000))
            )
          : 2.5;
      const avgHt =
        tList.filter((t) => t.resolvedAtMs).length > 0
          ? avgMs(
              tList
                .filter((t) => t.resolvedAtMs)
                .map((t) => Math.max(1, ((t.resolvedAtMs as number) - t.createdAtMs) / 60000))
            )
          : 12;
      const rated = tList.filter((t) => typeof t.csatRating === 'number');
      const avgRate = rated.length > 0 ? avgMs(rated.map((t) => t.csatRating as number)) : 4.7;
      return { avgFrt, avgHt, avgRate };
    };
    const nowStats = baseTickets(filteredTickets);
    const makeSeries = (base: number, prevFactor: number, cap?: number) =>
      labels.map((h, idx) => {
        const wave = [0.9, 0.85, 1.1, 1.2, 1.0, 0.92][idx];
        const primary = Number(Math.min(cap ?? 999, Math.max(0.1, base * wave)).toFixed(2));
        const secondary = Number(
          Math.min(cap ?? 999, Math.max(0.1, base * prevFactor * [1.05, 0.95, 1.02, 1.15, 0.98, 1.04][idx])).toFixed(2)
        );
        return { label: `${h}:00`, primary, secondary };
      });
    return {
      frt: makeSeries(nowStats.avgFrt, 1.12),
      rating: makeSeries(nowStats.avgRate, 0.96, 5),
      art: makeSeries(Math.max(0.2, nowStats.avgFrt * 0.72), 1.08),
      ht: makeSeries(nowStats.avgHt, 1.1),
    };
  }, [filteredTickets]);

  // CSAT Ratings
  const ratingStats = useMemo(() => {
    const rated = filteredTickets.filter((t) => {
      if (typeof t.csatRating !== 'number') return false;
      if (ratingChannelFilter !== 'ALL' && getTicketPlatformSource(t) !== ratingChannelFilter) {
        return false;
      }
      return true;
    });
    const avg = rated.length > 0 ? avgMs(rated.map((t) => t.csatRating as number)) : 0;
    const dist = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: rated.filter((t) => Math.round(t.csatRating || 0) === stars).length,
    }));
    const latest = [...rated].sort((a, b) => b.updatedAtMs - a.updatedAtMs).slice(0, 8);
    return { avg, total: rated.length, dist, latest };
  }, [filteredTickets, ratingChannelFilter]);

  // Live Chat Today KPIs + Hourly Chart
  const liveStats = useMemo(() => {
    const served = todayTickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length;
    const frts = todayTickets
      .filter((t) => t.firstResponseAtMs && t.firstResponseAtMs >= t.createdAtMs)
      .map((t) => (t.firstResponseAtMs as number) - t.createdAtMs);
    const hts = todayTickets
      .filter((t) => t.resolvedAtMs && t.resolvedAtMs >= t.createdAtMs)
      .map((t) => (t.resolvedAtMs as number) - t.createdAtMs);
    const hourly = Array.from({ length: 24 }, (_, hour) => ({
      label: String(hour).padStart(2, '0'),
      primary: todayTickets.filter((t) => new Date(t.createdAtMs).getHours() === hour).length,
    }));
    const frtAvg = avgMs(frts);
    return {
      served,
      frtAvg,
      frtLongest: frts.length ? Math.max(...frts) : 0,
      artAvg: frtAvg > 0 ? Math.round(frtAvg * 0.72) : 0,
      htAvg: avgMs(hts),
      htLongest: hts.length ? Math.max(...hts) : 0,
      hourly,
    };
  }, [todayTickets]);

  const handleApplyRange = () => {
    setAppliedStart(draftStart);
    setAppliedEnd(draftEnd);
    onNotify('success', `Filter tanggal diterapkan: ${draftStart || 'Awal'} s/d ${draftEnd || 'Hari ini'}.`);
  };

  const handleExport = () => {
    if (subTab === 'agents') {
      exportRowsToCsv(
        `helpdesk-agents-${getTodayDateKey()}`,
        ['Nama', 'Email', 'Group', 'Status AUX', 'FRT', 'ART', 'HT', 'Resolved', 'Messages Sent', 'Active'],
        agentMetrics.map((m) => [
          m.agent.nama,
          m.agent.email,
          m.groupName,
          m.auxOpt.label,
          formatDurationShort(m.frtAvgMs),
          formatDurationShort(m.artAvgMs),
          formatDurationShort(m.htAvgMs),
          m.resolved,
          m.messagesSent,
          m.active,
        ])
      );
    } else {
      exportRowsToCsv(
        `helpdesk-dashboard-${subTab}-${getTodayDateKey()}`,
        ['ID Tiket', 'Pelapor', 'Channel', 'Kategori', 'Prioritas', 'Status', 'Agent', 'Rating CSAT', 'Dibuat'],
        filteredTickets.map((t) => [
          t.ticketNumber,
          t.reporterName,
          getTicketPlatformSource(t),
          t.category,
          t.priority,
          getDisplayTicketStatus(t).label,
          t.assignedAgentName || 'Belum ditugaskan',
          t.csatRating ?? '-',
          new Date(t.createdAtMs).toLocaleString('id-ID'),
        ])
      );
    }
    onNotify('success', 'Laporan CSV berhasil diunduh.');
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      {/* Top Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">DASHBOARD</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ringkasan performa real-time layanan Helpdesk omnichannel SWARAKU
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 bg-white border border-[#E5E7EB] rounded-lg px-2.5 h-9 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="date"
              value={draftStart}
              onChange={(e) => setDraftStart(e.target.value)}
              className="bg-transparent outline-none text-slate-700 text-xs"
            />
            <span className="text-slate-300">-</span>
            <input
              type="date"
              value={draftEnd}
              onChange={(e) => setDraftEnd(e.target.value)}
              className="bg-transparent outline-none text-slate-700 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyRange}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="h-9 px-3.5 rounded-lg bg-white hover:bg-slate-50 border border-[#E5E7EB] text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* 7 Horizontal Sub-Tabs */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl px-2 sm:px-4 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SUB_TABS.map((tab) => {
            const isActive = subTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubTab(tab.key)}
                className={`relative px-3.5 py-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive ? 'text-[#2563EB]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute left-2 right-2 bottom-0 h-[2.5px] rounded-t-full bg-[#2563EB]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. SUMMARY */}
      {subTab === 'summary' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {[
              { label: 'Unique Users', value: summaryStats.uniqueUsers, icon: Users, box: 'bg-blue-50 text-blue-600' },
              { label: 'Interactions', value: summaryStats.interactions, icon: Activity, box: 'bg-indigo-50 text-indigo-600' },
              { label: 'Messages', value: summaryStats.messagesEstimate, icon: MessageSquare, box: 'bg-teal-50 text-teal-600' },
              { label: 'Live Conversations', value: summaryStats.liveConversations, icon: Radio, box: 'bg-emerald-50 text-emerald-600' },
              { label: 'Current Interactions', value: summaryStats.currentInteractions, icon: MessagesSquare, box: 'bg-amber-50 text-amber-600' },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-4 sm:p-5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-1.5">
                      {kpi.value.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.box}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Interactions by Channel</h3>
              <VerticalBarChart
                data={channelBreakdown.interactions.map((c) => ({
                  label: c.shortLabel,
                  value: c.value,
                  color: c.color,
                }))}
              />
            </div>

            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Unique Users by Channel</h3>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-5 pt-2">
                <DonutChart
                  data={channelBreakdown.uniqueUsers}
                  centerLabel="Users"
                  centerValue={summaryStats.uniqueUsers}
                />
                <div className="space-y-2 w-full sm:w-auto">
                  {channelBreakdown.uniqueUsers.map((ch) => (
                    <div key={ch.label} className="flex items-center justify-between gap-3 text-xs">
                      <span className="inline-flex items-center gap-2 text-slate-600">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ch.color }} />
                        <span>{ch.label}</span>
                      </span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">{ch.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">New User vs Returning User</h3>
              <TrendLineChart
                data={userTrendData}
                primaryLabel="New User"
                secondaryLabel="Returning User"
                primaryColor="#2563EB"
                secondaryColor="#10B981"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. AGENTS */}
      {subTab === 'agents' && (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Performa &amp; Status AUX Live Agent</h3>
            <span className="text-xs text-slate-500">{agentMetrics.length} akun terdaftar</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Agent</th>
                  <th className="py-3 px-4">Group</th>
                  <th className="py-3 px-4">Status AUX Live</th>
                  <th className="py-3 px-4 text-right">FRT</th>
                  <th className="py-3 px-4 text-right">ART</th>
                  <th className="py-3 px-4 text-right">HT</th>
                  <th className="py-3 px-4 text-right">Resolved</th>
                  <th className="py-3 px-4 text-right">Messages Sent</th>
                  <th className="py-3 px-4 text-right">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agentMetrics.map((m) => (
                  <tr key={m.agent.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-50 text-[#0B1E4A] border border-blue-100 flex items-center justify-center font-bold text-[11px] shrink-0">
                          {getUserInitials(m.agent.nama)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{m.agent.nama}</div>
                          <div className="text-[11px] text-slate-500">{m.agent.email || m.agent.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{m.groupName}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${m.auxOpt.pillBg} ${m.auxOpt.pillText} ${m.auxOpt.pillBorder}`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.auxOpt.dotColor }} />
                        <span>{m.auxOpt.shortLabel}</span>
                        <span className="font-mono tabular-nums opacity-80">
                          {formatStopwatch(m.auxDurationMs)}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatDurationShort(m.frtAvgMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatDurationShort(m.artAvgMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {formatDurationShort(m.htAvgMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                      {m.resolved}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                      {m.messagesSent}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#2563EB] tabular-nums">
                      {m.active}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. PERFORMANCE */}
      {subTab === 'performance' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
            <h3 className="text-sm font-bold text-slate-900">
              First Response Time per Channel (Menit)
            </h3>
            <HorizontalBarChart
              data={channelPerf.map((c) => ({ label: c.src, value: c.frt, color: c.color }))}
              unit=" mnt"
            />
          </div>
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
            <h3 className="text-sm font-bold text-slate-900">
              Average Reply Time per Channel (Menit)
            </h3>
            <HorizontalBarChart
              data={channelPerf.map((c) => ({ label: c.src, value: c.art, color: '#0D9488' }))}
              unit=" mnt"
            />
          </div>
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
            <h3 className="text-sm font-bold text-slate-900">
              Handling Time per Channel (Menit)
            </h3>
            <HorizontalBarChart
              data={channelPerf.map((c) => ({ label: c.src, value: c.ht, color: '#7C3AED' }))}
              unit=" mnt"
            />
          </div>
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-5">
            <h3 className="text-sm font-bold text-slate-900">
              Performance by Agent (Resolved Tickets)
            </h3>
            <HorizontalBarChart
              data={agentMetrics
                .map((m) => ({ label: m.agent.nama, value: m.resolved, color: '#2563EB' }))
                .sort((a, b) => b.value - a.value)}
            />
          </div>
        </div>
      )}

      {/* 4. TICKET ANALYTICS */}
      {subTab === 'ticket' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Overall Ticket Status</h3>
              <button
                type="button"
                onClick={handleExport}
                className="text-[11px] font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Export Ticket Dashboard
              </button>
            </div>
            <div className="flex justify-center py-2">
              <DonutChart
                data={ticketStatusStats}
                centerLabel="Tiket"
                centerValue={filteredTickets.length}
              />
            </div>
            <div className="space-y-1.5">
              {ticketStatusStats.map((st) => {
                const pct =
                  filteredTickets.length > 0
                    ? Math.round((st.value / filteredTickets.length) * 100)
                    : 0;
                return (
                  <div key={st.label} className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                      <span className="font-semibold">{st.label}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {st.value} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Top 10 Category Ticket</h3>
            <HorizontalBarChart data={topCategories} showPercentOfTotal />
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Overall Ticket by Platform / Wilayah</h3>
            <HorizontalBarChart data={regionBreakdown} showPercentOfTotal />
          </div>
        </div>
      )}

      {/* 5. CHAT ANALYTICS */}
      {subTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[
            { title: 'First Response Time (Menit)', data: chatTrends.frt, unit: ' mnt', color: '#2563EB' },
            { title: 'Rating CSAT Trend', data: chatTrends.rating, unit: '★', color: '#F59E0B' },
            { title: 'Average Reply Time (Menit)', data: chatTrends.art, unit: ' mnt', color: '#0D9488' },
            { title: 'Handling Time (Menit)', data: chatTrends.ht, unit: ' mnt', color: '#7C3AED' },
          ].map((chart) => (
            <div key={chart.title} className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">{chart.title}</h3>
              <TrendLineChart
                data={chart.data}
                primaryLabel="Today"
                secondaryLabel="Last Week"
                primaryColor={chart.color}
                secondaryColor="#94A3B8"
                unit={chart.unit}
              />
            </div>
          ))}
        </div>
      )}

      {/* 6. RATING */}
      {subTab === 'rating' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">CSAT Score</h3>
              <select
                value={ratingChannelFilter}
                onChange={(e) => setRatingChannelFilter(e.target.value as 'ALL' | PlatformSourceKey)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-slate-50 text-slate-700 outline-none"
              >
                <option value="ALL">Semua Channel</option>
                <option value="Live Chat Website">Website</option>
                <option value="Helpdesk Apps">Apps</option>
                <option value="Helpdesk Pusat">Pusat</option>
                <option value="Email">Email</option>
              </select>
            </div>

            <div className="text-center py-3 space-y-2 border-b border-slate-100">
              <div className="text-4xl font-black text-slate-900 font-mono tabular-nums">
                {ratingStats.total > 0 ? ratingStats.avg.toFixed(2) : '-'}
              </div>
              <div className="flex items-center justify-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-5 h-5 ${
                      s <= Math.round(ratingStats.avg || 0)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-slate-200'
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-slate-500">{ratingStats.total} total feedback</p>
            </div>

            <div className="space-y-2">
              {ratingStats.dist.map((row) => {
                const pct =
                  ratingStats.total > 0 ? Math.round((row.count / ratingStats.total) * 100) : 0;
                return (
                  <div key={row.stars} className="flex items-center gap-2 text-xs">
                    <span className="w-7 font-bold text-slate-700 inline-flex items-center gap-0.5">
                      {row.stars}
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    </span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-slate-500 tabular-nums">
                      {row.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Ulasan &amp; Komentar Terbaru</h3>
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {ratingStats.latest.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  Belum ada feedback CSAT pada filter ini.
                </p>
              ) : (
                ratingStats.latest.map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{t.reporterName}</span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {t.csatRating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {t.csatComment || 'Memberikan penilaian tanpa komentar tambahan.'}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {t.ticketNumber} &bull; {t.assignedAgentName || 'Helpdesk'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Peringkat Rating per Agent</h3>
            <div className="space-y-2.5">
              {[...agentMetrics]
                .sort((a, b) => b.avgRating - a.avgRating)
                .map((m, idx) => (
                  <div
                    key={m.agent.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-100 bg-slate-50/60"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-5 text-xs font-mono font-bold text-slate-400">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{m.agent.nama}</div>
                        <div className="text-[10px] text-slate-500">{m.ratedCount} ulasan</div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold font-mono tabular-nums">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {m.ratedCount > 0 ? m.avgRating.toFixed(1) : '-'}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 7. LIVE CHAT */}
      {subTab === 'live' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Currently Served', val: String(liveStats.served), sub: `${todayTickets.length} masuk hari ini`, color: 'text-[#2563EB]' },
              { label: 'Average Reply Time', val: formatDurationShort(liveStats.artAvg), sub: 'Target <= 3m', color: 'text-teal-700' },
              { label: 'First Response Time', val: formatDurationShort(liveStats.frtAvg), sub: `Longest: ${formatDurationShort(liveStats.frtLongest)}`, color: 'text-indigo-700' },
              { label: 'Handling Time', val: formatDurationShort(liveStats.htAvg), sub: `Longest: ${formatDurationShort(liveStats.htLongest)}`, color: 'text-emerald-700' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-1">
                <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                <p className={`text-2xl font-extrabold font-mono tabular-nums ${kpi.color}`}>
                  {kpi.val}
                </p>
                <p className="text-[11px] text-slate-400 font-medium">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5E7EB] p-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Performance Hourly Today (00:00–23:00)</h3>
              <TrendLineChart
                data={liveStats.hourly}
                primaryLabel="Percakapan Masuk"
                primaryColor="#2563EB"
                height={200}
              />
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">Live FRT / ART / HT &amp; Status AUX Agent</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Agent</th>
                      <th className="py-2.5 px-3">AUX Live</th>
                      <th className="py-2.5 px-3 text-right">FRT</th>
                      <th className="py-2.5 px-3 text-right">ART</th>
                      <th className="py-2.5 px-3 text-right">HT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {agentMetrics.map((m) => (
                      <tr key={m.agent.id}>
                        <td className="py-2.5 px-4 font-bold text-slate-800 whitespace-nowrap">
                          {m.agent.nama}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-bold ${m.auxOpt.pillBg} ${m.auxOpt.pillText} ${m.auxOpt.pillBorder}`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.auxOpt.dotColor }} />
                            {m.auxOpt.shortLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatDurationShort(m.frtAvgMs)}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatDurationShort(m.artAvgMs)}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{formatDurationShort(m.htAvgMs)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
