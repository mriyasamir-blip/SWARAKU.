import React, { useMemo, useState } from 'react';
import {
  Download,
  Printer,
  FileSpreadsheet,
  Calendar,
  Tag,
  BarChart3,
  RotateCcw,
} from 'lucide-react';
import {
  HELPDESK_CATEGORIES,
  formatDurationShort,
  type AgentPortalSession,
  type HelpdeskAgent,
  type HelpdeskTicket,
  type HelpdeskTicketStatus,
} from '../helpdesk/types';

interface HelpdeskAnalyticsReportPanelProps {
  session: AgentPortalSession;
  accounts: HelpdeskAgent[];
  tickets: HelpdeskTicket[];
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type DateRangePreset = 'today' | '7d' | '30d' | 'custom';
type StatusFilter = 'ALL' | HelpdeskTicketStatus;

const SLA_TARGET_MS = 15 * 60 * 1000; // 15 menit batas SLA respons awal

function toLocalDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayKey(ms: number): string {
  const d = new Date(ms);
  return toLocalDateInputValue(d);
}

function formatDayLabel(dayKey: string): string {
  const parts = dayKey.split('-');
  if (parts.length !== 3) return dayKey;
  return `${parts[2]}/${parts[1]}`;
}

function safePercent(part: number, total: number): number {
  if (!total || total <= 0 || !Number.isFinite(part)) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function formatPercent(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '0%';
  return Number.isInteger(val) ? `${val}%` : `${val.toFixed(1)}%`;
}

function csvEscape(val: string | number | null | undefined): string {
  const str = val == null ? '' : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, headers: string[], rows: (string | number)[][]): void {
  const lines = [
    headers.map(csvEscape).join(','),
    ...rows.map((r) => r.map(csvEscape).join(',')),
  ];
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function summarizeRegion(agent?: HelpdeskAgent): string {
  if (!agent) return '-';
  if (agent.isGlobal) return 'Global';
  if (agent.assignedCities?.length) return agent.assignedCities.slice(0, 2).join(', ');
  if (agent.assignedProvinces?.length) return agent.assignedProvinces.slice(0, 2).join(', ');
  return '-';
}

export const HelpdeskAnalyticsReportPanel: React.FC<HelpdeskAnalyticsReportPanelProps> = ({
  session,
  accounts,
  tickets,
  onNotify,
}) => {
  const [datePreset, setDatePreset] = useState<DateRangePreset>('30d');
  const [customStart, setCustomStart] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return toLocalDateInputValue(d);
  });
  const [customEnd, setCustomEnd] = useState<string>(() => toLocalDateInputValue(new Date()));
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [agentFilter, setAgentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const agentOnlyAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'agent' || !a.role),
    [accounts]
  );

  // Compute startMs & endMs from active date range
  const { startMs, endMs, rangeLabel } = useMemo(() => {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (datePreset === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      return {
        startMs: start.getTime(),
        endMs: endOfToday.getTime(),
        rangeLabel: `Hari Ini (${toLocalDateInputValue(start)})`,
      };
    }
    if (datePreset === '7d') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
      return {
        startMs: start.getTime(),
        endMs: endOfToday.getTime(),
        rangeLabel: `7 Hari Terakhir (${toLocalDateInputValue(start)} s.d. ${toLocalDateInputValue(now)})`,
      };
    }
    if (datePreset === '30d') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
      return {
        startMs: start.getTime(),
        endMs: endOfToday.getTime(),
        rangeLabel: `30 Hari Terakhir (${toLocalDateInputValue(start)} s.d. ${toLocalDateInputValue(now)})`,
      };
    }

    // Custom date range
    const parsedStart = customStart ? new Date(`${customStart}T00:00:00`) : new Date(now.getTime() - 29 * 86400000);
    const parsedEnd = customEnd ? new Date(`${customEnd}T23:59:59.999`) : endOfToday;
    const s = Number.isFinite(parsedStart.getTime()) ? parsedStart.getTime() : 0;
    const e = Number.isFinite(parsedEnd.getTime()) ? parsedEnd.getTime() : endOfToday.getTime();
    return {
      startMs: Math.min(s, e),
      endMs: Math.max(s, e),
      rangeLabel: `Periode ${customStart || '-'} s.d. ${customEnd || '-'}`,
    };
  }, [datePreset, customStart, customEnd]);

  // Unique region options (Kota)
  const regionOptions = useMemo(() => {
    const set = new Set<string>();
    tickets.forEach((t) => {
      if (t.kota) set.add(t.kota);
      if (t.provinsi) set.add(t.provinsi);
    });
    return Array.from(set).sort();
  }, [tickets]);

  // Filtered tickets
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (t.createdAtMs < startMs || t.createdAtMs > endMs) return false;
      if (regionFilter !== 'ALL') {
        if (t.kota !== regionFilter && t.provinsi !== regionFilter) return false;
      }
      if (agentFilter !== 'ALL') {
        if (agentFilter === 'UNASSIGNED') {
          if (t.assignedAgentId) return false;
        } else if (t.assignedAgentId !== agentFilter) {
          return false;
        }
      }
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tickets, startMs, endMs, regionFilter, agentFilter, statusFilter]);

  // 1. Main KPI Metrics (Zero NaN / Safe Divide-by-Zero)
  const kpis = useMemo(() => {
    const total = filteredTickets.length;
    const solved = filteredTickets.filter((t) => t.status === 'RESOLVED').length;
    const solvedPct = safePercent(solved, total);
    const openPending = filteredTickets.filter(
      (t) => t.status === 'OPEN' || t.status === 'PENDING' || t.status === 'IN_PROGRESS'
    ).length;
    const strictOpenPending = filteredTickets.filter(
      (t) => t.status === 'OPEN' || t.status === 'PENDING'
    ).length;
    const inProgress = filteredTickets.filter((t) => t.status === 'IN_PROGRESS').length;
    const escalated = filteredTickets.filter(
      (t) => t.status === 'ESCALATED' || Boolean(t.escalatedReason)
    ).length;

    const frtItems = filteredTickets.filter(
      (t) => typeof t.firstResponseAtMs === 'number' && t.firstResponseAtMs >= t.createdAtMs
    );
    const avgFrtMs =
      frtItems.length > 0
        ? frtItems.reduce((sum, t) => sum + ((t.firstResponseAtMs || 0) - t.createdAtMs), 0) /
          frtItems.length
        : null;

    const resItems = filteredTickets.filter(
      (t) =>
        t.status === 'RESOLVED' &&
        typeof t.resolvedAtMs === 'number' &&
        t.resolvedAtMs >= t.createdAtMs
    );
    const avgResMs =
      resItems.length > 0
        ? resItems.reduce((sum, t) => sum + ((t.resolvedAtMs || 0) - t.createdAtMs), 0) /
          resItems.length
        : null;

    // SLA Compliance: percentage of tickets that met FRT <= 15 minutes
    const slaEvaluated = filteredTickets.filter(
      (t) =>
        (typeof t.firstResponseAtMs === 'number' && t.firstResponseAtMs >= t.createdAtMs) ||
        Date.now() - t.createdAtMs > SLA_TARGET_MS
    );
    const slaMet = slaEvaluated.filter(
      (t) =>
        typeof t.firstResponseAtMs === 'number' &&
        t.firstResponseAtMs - t.createdAtMs <= SLA_TARGET_MS
    ).length;
    const slaCompliancePct =
      slaEvaluated.length > 0 ? safePercent(slaMet, slaEvaluated.length) : 0;

    const rated = filteredTickets.filter(
      (t) => typeof t.csatRating === 'number' && t.csatRating >= 1
    );
    const avgCsat =
      rated.length > 0
        ? rated.reduce((sum, t) => sum + (t.csatRating || 0), 0) / rated.length
        : null;

    return {
      total,
      solved,
      solvedPct,
      openPending,
      strictOpenPending,
      inProgress,
      escalated,
      avgFrtMs,
      avgResMs,
      slaCompliancePct,
      slaEvaluatedCount: slaEvaluated.length,
      avgCsat,
      ratedCount: rated.length,
    };
  }, [filteredTickets]);

  // 2. Tagging Distribution & Matrix
  const tagAnalysis = useMemo(() => {
    const map = new Map<
      string,
      {
        tag: string;
        total: number;
        solved: number;
        openPending: number;
        escalated: number;
        resSumMs: number;
        resCount: number;
        csatSum: number;
        csatCount: number;
      }
    >();

    const addTicketToTag = (tagLabel: string, t: HelpdeskTicket) => {
      const existing = map.get(tagLabel) || {
        tag: tagLabel,
        total: 0,
        solved: 0,
        openPending: 0,
        escalated: 0,
        resSumMs: 0,
        resCount: 0,
        csatSum: 0,
        csatCount: 0,
      };
      existing.total += 1;
      if (t.status === 'RESOLVED') existing.solved += 1;
      if (t.status === 'OPEN' || t.status === 'PENDING' || t.status === 'IN_PROGRESS') {
        existing.openPending += 1;
      }
      if (t.status === 'ESCALATED' || Boolean(t.escalatedReason)) {
        existing.escalated += 1;
      }
      if (
        t.status === 'RESOLVED' &&
        typeof t.resolvedAtMs === 'number' &&
        t.resolvedAtMs >= t.createdAtMs
      ) {
        existing.resSumMs += t.resolvedAtMs - t.createdAtMs;
        existing.resCount += 1;
      }
      if (typeof t.csatRating === 'number' && t.csatRating >= 1) {
        existing.csatSum += t.csatRating;
        existing.csatCount += 1;
      }
      map.set(tagLabel, existing);
    };

    filteredTickets.forEach((t) => {
      const cleanTags = (t.tags || [])
        .map((x) => String(x || '').trim())
        .filter(Boolean);
      if (cleanTags.length === 0) {
        addTicketToTag('Tanpa Tag', t);
      } else {
        const uniqueTags = Array.from(new Set(cleanTags));
        uniqueTags.forEach((tg) => addTicketToTag(tg, t));
      }
    });

    const totalTagOccurrences = Array.from(map.values()).reduce((s, r) => s + r.total, 0);

    return Array.from(map.values())
      .map((row) => ({
        tag: row.tag,
        total: row.total,
        sharePct: safePercent(row.total, totalTagOccurrences),
        solved: row.solved,
        openPending: row.openPending,
        escalated: row.escalated,
        solvedPct: safePercent(row.solved, row.total),
        avgResMs: row.resCount > 0 ? row.resSumMs / row.resCount : null,
        avgCsat: row.csatCount > 0 ? row.csatSum / row.csatCount : null,
      }))
      .sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return a.tag.localeCompare(b.tag);
      });
  }, [filteredTickets]);

  // 3. Category Distribution
  const categoryDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    HELPDESK_CATEGORIES.forEach((c) => counts.set(c, 0));
    filteredTickets.forEach((t) => {
      counts.set(t.category, (counts.get(t.category) || 0) + 1);
    });
    const total = filteredTickets.length;
    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        count,
        pct: safePercent(count, total),
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredTickets]);

  // 4. Daily Trend (Incoming vs Resolved)
  const dailyTrend = useMemo(() => {
    const days: { key: string; label: string; incoming: number; resolved: number }[] = [];
    const spanDays = Math.max(1, Math.min(31, Math.round((endMs - startMs) / 86400000) + 1));
    const endDate = new Date(endMs);
    const map = new Map<string, { incoming: number; resolved: number }>();

    for (let i = spanDays - 1; i >= 0; i -= 1) {
      const d = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - i);
      const key = toLocalDateInputValue(d);
      map.set(key, { incoming: 0, resolved: 0 });
      days.push({ key, label: formatDayLabel(key), incoming: 0, resolved: 0 });
    }

    filteredTickets.forEach((t) => {
      const cKey = formatDayKey(t.createdAtMs);
      const bucket = map.get(cKey);
      if (bucket) bucket.incoming += 1;

      if (t.status === 'RESOLVED' && t.resolvedAtMs) {
        const rKey = formatDayKey(t.resolvedAtMs);
        const rBucket = map.get(rKey);
        if (rBucket) rBucket.resolved += 1;
      }
    });

    return days.map((d) => {
      const b = map.get(d.key) || { incoming: 0, resolved: 0 };
      return { ...d, incoming: b.incoming, resolved: b.resolved };
    });
  }, [filteredTickets, startMs, endMs]);

  const maxDailyValue = useMemo(() => {
    const m = dailyTrend.reduce((acc, d) => Math.max(acc, d.incoming, d.resolved), 0);
    return Math.max(4, m);
  }, [dailyTrend]);

  // 5. Agent Performance Recap Table
  const agentPerformanceRows = useMemo(() => {
    const agentById = new Map<string, HelpdeskAgent>();
    accounts.forEach((a) => agentById.set(a.id, a));

    const map = new Map<
      string,
      {
        agentId: string;
        nama: string;
        wilayah: string;
        total: number;
        solved: number;
        escalated: number;
        frtSum: number;
        frtCount: number;
        resSum: number;
        resCount: number;
        csatSum: number;
        csatCount: number;
      }
    >();

    // Pre-seed all active Agent accounts so agents with 0 tickets in range still appear cleanly
    agentOnlyAccounts.forEach((a) => {
      if (agentFilter !== 'ALL' && agentFilter !== a.id) return;
      map.set(a.id, {
        agentId: a.id,
        nama: a.nama,
        wilayah: summarizeRegion(a),
        total: 0,
        solved: 0,
        escalated: 0,
        frtSum: 0,
        frtCount: 0,
        resSum: 0,
        resCount: 0,
        csatSum: 0,
        csatCount: 0,
      });
    });

    filteredTickets.forEach((t) => {
      if (!t.assignedAgentId) return;
      const agentObj = agentById.get(t.assignedAgentId);
      const existing = map.get(t.assignedAgentId) || {
        agentId: t.assignedAgentId,
        nama: t.assignedAgentName || agentObj?.nama || t.assignedAgentId,
        wilayah: summarizeRegion(agentObj),
        total: 0,
        solved: 0,
        escalated: 0,
        frtSum: 0,
        frtCount: 0,
        resSum: 0,
        resCount: 0,
        csatSum: 0,
        csatCount: 0,
      };

      existing.total += 1;
      if (t.status === 'RESOLVED') existing.solved += 1;
      if (t.status === 'ESCALATED' || Boolean(t.escalatedReason)) existing.escalated += 1;
      if (typeof t.firstResponseAtMs === 'number' && t.firstResponseAtMs >= t.createdAtMs) {
        existing.frtSum += t.firstResponseAtMs - t.createdAtMs;
        existing.frtCount += 1;
      }
      if (
        t.status === 'RESOLVED' &&
        typeof t.resolvedAtMs === 'number' &&
        t.resolvedAtMs >= t.createdAtMs
      ) {
        existing.resSum += t.resolvedAtMs - t.createdAtMs;
        existing.resCount += 1;
      }
      if (typeof t.csatRating === 'number' && t.csatRating >= 1) {
        existing.csatSum += t.csatRating;
        existing.csatCount += 1;
      }
      map.set(t.assignedAgentId, existing);
    });

    return Array.from(map.values())
      .map((r) => ({
        ...r,
        solvedPct: safePercent(r.solved, r.total),
        avgFrtMs: r.frtCount > 0 ? r.frtSum / r.frtCount : null,
        avgResMs: r.resCount > 0 ? r.resSum / r.resCount : null,
        avgCsat: r.csatCount > 0 ? r.csatSum / r.csatCount : null,
      }))
      .sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return a.nama.localeCompare(b.nama);
      });
  }, [accounts, agentOnlyAccounts, filteredTickets, agentFilter]);

  // Export CSV 1: Rekap Tiket Lengkap
  const handleExportTicketsCsv = () => {
    const headers = [
      'Nomor Tiket',
      'Tanggal',
      'Pelapor',
      'WhatsApp',
      'Wilayah',
      'Kategori',
      'Tag Tiket',
      'Agent',
      'Status',
      'Prioritas',
      'FRT',
      'Resolution Time',
      'CSAT',
      'Ringkasan Penyelesaian',
    ];

    const rows = filteredTickets.map((t) => {
      const frtMs =
        typeof t.firstResponseAtMs === 'number' && t.firstResponseAtMs >= t.createdAtMs
          ? t.firstResponseAtMs - t.createdAtMs
          : null;
      const resMs =
        t.status === 'RESOLVED' &&
        typeof t.resolvedAtMs === 'number' &&
        t.resolvedAtMs >= t.createdAtMs
          ? t.resolvedAtMs - t.createdAtMs
          : null;
      return [
        t.ticketNumber,
        new Date(t.createdAtMs).toLocaleString('id-ID'),
        t.reporterName,
        t.reporterWhatsapp,
        `${t.kecamatan}, ${t.kota}${t.provinsi ? ` (${t.provinsi})` : ''}`,
        t.category,
        t.tags?.length ? t.tags.join('; ') : '-',
        t.assignedAgentName || 'Belum Ditugaskan',
        t.status,
        t.priority,
        formatDurationShort(frtMs),
        formatDurationShort(resMs),
        t.csatRating != null ? `${t.csatRating}/5` : '-',
        t.resolutionSummary || '-',
      ];
    });

    const stamp = toLocalDateInputValue(new Date());
    downloadCsvFile(`rekap-tiket-helpdesk-${stamp}.csv`, headers, rows);
    onNotify('success', `Berhasil mengekspor ${rows.length} data tiket ke file CSV/Excel.`);
  };

  // Export CSV 2: Analisa per Tagging
  const handleExportTagAnalysisCsv = () => {
    const headers = [
      'Nama Tag',
      'Total Tiket',
      'Solved',
      'Open/Pending',
      'Escalated',
      '% Solved',
      'Rata-rata Resolution Time',
      'Rata-rata CSAT',
    ];

    const rows = tagAnalysis.map((row) => [
      row.tag,
      row.total,
      row.solved,
      row.openPending,
      row.escalated,
      formatPercent(row.solvedPct),
      formatDurationShort(row.avgResMs),
      row.avgCsat != null ? row.avgCsat.toFixed(1) : '-',
    ]);

    const stamp = toLocalDateInputValue(new Date());
    downloadCsvFile(`analisa-tagging-helpdesk-${stamp}.csv`, headers, rows);
    onNotify('success', 'Berhasil mengekspor rekap analisa tagging ke file CSV/Excel.');
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleResetFilters = () => {
    setDatePreset('30d');
    setRegionFilter('ALL');
    setAgentFilter('ALL');
    setStatusFilter('ALL');
  };

  const maxTagCount = Math.max(1, tagAnalysis[0]?.total || 1);
  const maxCategoryCount = Math.max(1, categoryDistribution[0]?.count || 1);

  return (
    <div className="space-y-6 bg-white print:bg-white">
      {/* Print-Only Formal Header */}
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-xl font-bold text-slate-900">
          Laporan Analisa Tagging &amp; Performa Helpdesk SWARAKU
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Periode: {rangeLabel} · Wilayah: {regionFilter === 'ALL' ? 'Semua Wilayah' : regionFilter} · Dicetak oleh: {session.nama} ({new Date().toLocaleString('id-ID')})
        </p>
      </div>

      {/* Screen Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Dashboard Tagging Tiket &amp; Analisa Report
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Ringkasan KPI layanan, distribusi tag kendala, tren harian, performa Agent, serta ekspor laporan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportTicketsCsv}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-teal-700" />
            Export Tiket (CSV)
          </button>
          <button
            type="button"
            onClick={handleExportTagAnalysisCsv}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" />
            Export Analisa Tag (CSV)
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>

      {/* Global Report Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Date Range Segmented Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'today', label: 'Hari Ini' },
                  { id: '7d', label: '7 Hari Terakhir' },
                  { id: '30d', label: '30 Hari Terakhir' },
                  { id: 'custom', label: 'Custom Date' },
                ] as { id: DateRangePreset; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDatePreset(opt.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    datePreset === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {datePreset === 'custom' && (
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  aria-label="Tanggal Mulai"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                />
                <span className="text-xs text-slate-400">s.d.</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  aria-label="Tanggal Akhir"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filter
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-500">Wilayah</label>
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="ALL">Semua Wilayah</option>
              {regionOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-500">Agent Penangan</label>
            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="ALL">Semua Agent</option>
              <option value="UNASSIGNED">Belum Ditugaskan (Antrean OPEN)</option>
              {agentOnlyAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-500">Status Tiket</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="ALL">Semua Status</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN PROGRESS</option>
              <option value="PENDING">PENDING</option>
              <option value="ESCALATED">ESCALATED</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
        </div>
      </div>

      {/* 8 Main KPI Summary Cards (Flat Clean Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:grid-cols-4 print:break-inside-avoid">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Tiket Masuk</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {kpis.total}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">{rangeLabel}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Solved &amp; % Solved</p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {kpis.solved}
            </p>
            <span className="text-sm font-mono tabular-nums font-semibold text-emerald-700">
              ({formatPercent(kpis.solvedPct)})
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Rasio tiket selesai</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Tiket Open / Pending</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
            {kpis.strictOpenPending}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            In Progress: <span className="font-mono tabular-nums">{kpis.inProgress}</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Eskalasi</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-rose-700 mt-1">
            {kpis.escalated}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {formatPercent(safePercent(kpis.escalated, kpis.total))} dari total tiket
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Rata-rata FRT</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatDurationShort(kpis.avgFrtMs)}
          </p>
          <p className="text-xs text-slate-500 mt-1">First Response Time</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Rata-rata Resolution Time</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {formatDurationShort(kpis.avgResMs)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Waktu hingga selesai</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">% SLA Compliance</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-teal-700 mt-1">
            {formatPercent(kpis.slaCompliancePct)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Target FRT ≤ 15 menit</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Rata-rata CSAT</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {kpis.avgCsat != null ? `${kpis.avgCsat.toFixed(1)} / 5` : '-'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Dari <span className="font-mono tabular-nums">{kpis.ratedCount}</span> ulasan pelapor
          </p>
        </div>
      </div>

      {/* Horizontal Bar Charts: Tag Distribution & Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:break-inside-avoid">
        {/* Horizontal Bar Chart 1: Tag Tiket Terbanyak */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Distribusi Tag Tiket Terbanyak
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Urut dari frekuensi tertinggi ke terendah beserta persentase
              </p>
            </div>
            <Tag className="w-4 h-4 text-teal-700 shrink-0" />
          </div>

          {tagAnalysis.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Belum ada data tiket pada rentang filter yang dipilih.
            </p>
          ) : (
            <div className="space-y-3">
              {tagAnalysis.slice(0, 10).map((item) => {
                const widthPct = Math.max(4, Math.round((item.total / maxTagCount) * 100));
                return (
                  <div key={item.tag} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-800 truncate">
                        {item.tag}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 shrink-0">
                        <strong className="text-slate-900">{item.total}</strong> ({formatPercent(item.sharePct)})
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.tag === 'Tanpa Tag' ? 'bg-slate-400' : 'bg-teal-600'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Horizontal Bar Chart 2: Kategori Kendala */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Distribusi Kategori Kendala
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Proporsi laporan berdasarkan kategori tiket
              </p>
            </div>
            <BarChart3 className="w-4 h-4 text-indigo-700 shrink-0" />
          </div>

          <div className="space-y-3.5">
            {categoryDistribution.map((cat) => {
              const widthPct =
                cat.count > 0 ? Math.max(4, Math.round((cat.count / maxCategoryCount) * 100)) : 0;
              return (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-800">{cat.category}</span>
                    <span className="font-mono tabular-nums text-slate-600 shrink-0">
                      <strong className="text-slate-900">{cat.count}</strong> ({formatPercent(cat.pct)})
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tagging Analysis Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print:break-inside-avoid">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Matriks Analisa per Tagging Tiket
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Rincian tingkat penyelesaian, eskalasi, waktu resolusi, dan CSAT untuk setiap tag kendala.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Tag</th>
                <th className="py-3 px-4 text-right">Total Tiket</th>
                <th className="py-3 px-4 text-right">Solved</th>
                <th className="py-3 px-4 text-right">Open/Pending</th>
                <th className="py-3 px-4 text-right">Escalated</th>
                <th className="py-3 px-4 text-right">% Solved</th>
                <th className="py-3 px-4 text-right">Rata-rata Resolution Time</th>
                <th className="py-3 px-4 text-right">Rata-rata CSAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {tagAnalysis.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 px-4 text-center text-slate-500">
                    Tidak ada data tagging untuk periode ini.
                  </td>
                </tr>
              ) : (
                tagAnalysis.map((row) => (
                  <tr key={row.tag} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.tag}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {row.total}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                      {row.solved}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-700">
                      {row.openPending}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700">
                      {row.escalated}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                      {formatPercent(row.solvedPct)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatDurationShort(row.avgResMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.avgCsat != null ? `${row.avgCsat.toFixed(1)} / 5` : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Daily Volume Trend Chart (Incoming vs Resolved) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 print:break-inside-avoid">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Tren Volume Tiket Harian (Tiket Masuk vs. Tiket Selesai)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan jumlah tiket masuk harian terhadap tiket yang diselesaikan
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-slate-800 inline-block" />
              Tiket Masuk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-teal-600 inline-block" />
              Tiket Selesai
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[520px]">
            <svg
              viewBox="0 0 800 220"
              className="w-full h-56"
              role="img"
              aria-label="Grafik tren volume tiket harian masuk dan selesai"
            >
              {/* Horizontal Gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 185 - ratio * 155;
                const val = Math.round(maxDailyValue * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={40}
                      y1={y}
                      x2={785}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={32}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#64748B"
                      fontFamily="monospace"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Grouped Bars per Day */}
              {dailyTrend.map((day, idx) => {
                const plotWidth = 740;
                const slotW = plotWidth / Math.max(1, dailyTrend.length);
                const centerX = 45 + idx * slotW + slotW / 2;
                const barW = Math.max(4, Math.min(14, slotW * 0.32));
                const inH = (day.incoming / maxDailyValue) * 155;
                const resH = (day.resolved / maxDailyValue) * 155;
                const showLabel =
                  dailyTrend.length <= 14 ||
                  idx % Math.ceil(dailyTrend.length / 10) === 0 ||
                  idx === dailyTrend.length - 1;

                return (
                  <g key={day.key}>
                    <rect
                      x={centerX - barW - 1}
                      y={185 - inH}
                      width={barW}
                      height={Math.max(0, inH)}
                      rx="2"
                      fill="#1E293B"
                    >
                      <title>{`${day.key} — Tiket Masuk: ${day.incoming}`}</title>
                    </rect>
                    <rect
                      x={centerX + 1}
                      y={185 - resH}
                      width={barW}
                      height={Math.max(0, resH)}
                      rx="2"
                      fill="#0D9488"
                    >
                      <title>{`${day.key} — Tiket Selesai: ${day.resolved}`}</title>
                    </rect>
                    {showLabel && (
                      <text
                        x={centerX}
                        y={204}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#64748B"
                        fontFamily="monospace"
                      >
                        {day.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Agent Performance Recap Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print:break-inside-avoid">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">
            Tabel Rekap Performa per Agent
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluasi beban penanganan, tingkat penyelesaian, eskalasi, FRT, waktu resolusi, dan CSAT per Agent.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Nama Agent</th>
                <th className="py-3 px-4">Wilayah</th>
                <th className="py-3 px-4 text-right">Total Ditangani</th>
                <th className="py-3 px-4 text-right">Solved</th>
                <th className="py-3 px-4 text-right">% Solved</th>
                <th className="py-3 px-4 text-right">Eskalasi</th>
                <th className="py-3 px-4 text-right">Rata-rata FRT</th>
                <th className="py-3 px-4 text-right">Rata-rata Resolution</th>
                <th className="py-3 px-4 text-right">CSAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {agentPerformanceRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 px-4 text-center text-slate-500">
                    Belum ada data performa Agent pada rentang filter ini.
                  </td>
                </tr>
              ) : (
                agentPerformanceRows.map((row) => (
                  <tr key={row.agentId} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.nama}</td>
                    <td className="py-3 px-4 text-slate-600">{row.wilayah}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {row.total}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {row.solved}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                      {formatPercent(row.solvedPct)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700">
                      {row.escalated}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatDurationShort(row.avgFrtMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {formatDurationShort(row.avgResMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.avgCsat != null ? `${row.avgCsat.toFixed(1)} / 5` : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
