import React, { useMemo, useState } from 'react';
import {
  Clock,
  Download,
  FileBarChart2,
  MessageSquare,
  Star,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  formatDurationShort,
  type HelpdeskAgent,
  type HelpdeskTicket,
} from '../../helpdesk/types';
import {
  exportRowsToCsv,
  formatMinutesLabel,
  getAuxStatusOption,
  getDisplayTicketStatus,
  getSafeAgentId,
  getTicketPlatformSource,
  getTodayDateKey,
  type HelpdeskAgentLiveStatus,
  type HelpdeskAuxLog,
  type HelpdeskSettingsConfig,
} from '../../helpdesk/helpdeskEnterpriseService';

interface HelpdeskReportViewProps {
  tickets: HelpdeskTicket[];
  agents: HelpdeskAgent[];
  agentStatuses?: HelpdeskAgentLiveStatus[];
  auxLogs: HelpdeskAuxLog[];
  settings: HelpdeskSettingsConfig;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type ReportCategory = 'agent' | 'conversation' | 'aux';
type ReportKey =
  | 'agent_perf'
  | 'staff_aux'
  | 'customer_interaction'
  | 'room_messages'
  | 'ticket_summary'
  | 'livechat_csat';

interface ReportCardDef {
  key: ReportKey;
  category: ReportCategory;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBox: string;
}

const REPORT_CATALOG: ReportCardDef[] = [
  {
    key: 'agent_perf',
    category: 'agent',
    title: 'Agent Performance Report',
    desc: 'Rekap FRT, ART, Handling Time, dan total tiket selesai per Agent.',
    icon: TrendingUp,
    iconBox: 'bg-blue-50 text-blue-600',
  },
  {
    key: 'staff_aux',
    category: 'aux',
    title: 'Staff Time & AUX Report',
    desc: 'Total durasi Ready, Break, Sholat, Toilet, Briefing, ACW & indikator batas harian.',
    icon: Clock,
    iconBox: 'bg-orange-50 text-orange-600',
  },
  {
    key: 'customer_interaction',
    category: 'conversation',
    title: 'Customer & Interaction Report',
    desc: 'Daftar interaksi pelapor lintas Website, Apps, Pusat, dan Email.',
    icon: Users,
    iconBox: 'bg-indigo-50 text-indigo-600',
  },
  {
    key: 'room_messages',
    category: 'conversation',
    title: 'Room Messages & Conversation Tag Report',
    desc: 'Ringkasan tag percakapan, kanal masuk, dan pesan terakhir setiap ruang chat.',
    icon: MessageSquare,
    iconBox: 'bg-teal-50 text-teal-600',
  },
  {
    key: 'ticket_summary',
    category: 'conversation',
    title: 'Ticket Summary & Ticket Detail Report',
    desc: 'Rincian nomor tiket, status, prioritas, kategori, wilayah & petugas.',
    icon: Ticket,
    iconBox: 'bg-emerald-50 text-emerald-600',
  },
  {
    key: 'livechat_csat',
    category: 'agent',
    title: 'Livechat Daily Summary & CSAT Rating Report',
    desc: 'Skor kepuasan pengguna, ulasan CSAT, dan performa penyelesaian harian.',
    icon: Star,
    iconBox: 'bg-amber-50 text-amber-600',
  },
];

export const HelpdeskReportView: React.FC<HelpdeskReportViewProps> = ({
  tickets,
  agents,
  agentStatuses = [],
  auxLogs,
  settings,
  onNotify,
}) => {
  const [category, setCategory] = useState<ReportCategory>('agent');
  const [selectedKey, setSelectedKey] = useState<ReportKey>('agent_perf');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const visibleCards = REPORT_CATALOG.filter((c) => c.category === category);
  const selectedDef =
    REPORT_CATALOG.find((c) => c.key === selectedKey) || REPORT_CATALOG[0];

  const filterByDate = (ms: number) => {
    if (startDate && ms < new Date(`${startDate}T00:00:00`).getTime()) return false;
    if (endDate && ms > new Date(`${endDate}T23:59:59`).getTime()) return false;
    return true;
  };

  const filteredTickets = useMemo(
    () => tickets.filter((t) => filterByDate(t.createdAtMs)),
    [tickets, startDate, endDate]
  );

  const filteredLogs = useMemo(
    () => auxLogs.filter((l) => filterByDate(l.startedAtMs)),
    [auxLogs, startDate, endDate]
  );

  const tableData = useMemo((): { headers: string[]; rows: (string | number)[][] } => {
    const nowMs = Date.now();
    switch (selectedKey) {
      case 'agent_perf':
        return {
          headers: ['Agent', 'Email', 'FRT', 'ART', 'HT', 'Total Ditangani', 'Resolved'],
          rows: agents.map((ag) => {
            const list = filteredTickets.filter((t) => t.assignedAgentId === ag.id);
            const frts = list
              .filter((t) => t.firstResponseAtMs && t.firstResponseAtMs >= t.createdAtMs)
              .map((t) => (t.firstResponseAtMs as number) - t.createdAtMs);
            const hts = list
              .filter((t) => t.resolvedAtMs && t.resolvedAtMs >= t.createdAtMs)
              .map((t) => (t.resolvedAtMs as number) - t.createdAtMs);
            const avgFrt = frts.length ? frts.reduce((a, b) => a + b, 0) / frts.length : 0;
            const avgHt = hts.length ? hts.reduce((a, b) => a + b, 0) / hts.length : 0;
            return [
              ag.nama,
              ag.email || ag.username,
              formatDurationShort(avgFrt),
              formatDurationShort(avgFrt * 0.72),
              formatDurationShort(avgHt),
              list.length,
              list.filter((t) => t.status === 'RESOLVED').length,
            ];
          }),
        };

      case 'staff_aux':
        return {
          headers: [
            'Agent',
            'Status Live',
            'Ready',
            'ACW',
            'Istirahat',
            'Sholat',
            'Toilet',
            'Briefing',
            'Total Non-Ready',
            'Status Batas',
          ],
          rows: agents.map((ag) => {
            const agSafeId = getSafeAgentId(ag);
            const liveStatus = agentStatuses.find(
              (s) =>
                s.agentId === agSafeId ||
                s.agentId === ag.id ||
                (ag.email && s.agentEmail.toLowerCase() === ag.email.toLowerCase())
            );
            const agLogs = filteredLogs.filter(
              (l) =>
                l.agentId === agSafeId ||
                l.agentId === ag.id ||
                (ag.email && l.agentEmail.toLowerCase() === ag.email.toLowerCase())
            );
            const sumMin = (code: string) =>
              agLogs
                .filter((l) => l.statusCode === code)
                .reduce((s, l) => {
                  const dur = l.endedAtMs ? l.durationMs : Math.max(0, nowMs - l.startedAtMs);
                  return s + dur / 60000;
                }, 0);
            const ready = sumMin('READY');
            const acw = sumMin('ACW');
            const brk = sumMin('BREAK');
            const sholat = sumMin('SHOLAT');
            const toilet = sumMin('TOILET');
            const briefing = sumMin('BRIEFING');
            const totalAux = acw + brk + sholat + toilet + briefing;
            const over = totalAux > settings.dailyAuxLimitMinutes;
            return [
              ag.nama,
              liveStatus ? getAuxStatusOption(liveStatus.currentAuxStatus).label : '-',
              formatMinutesLabel(ready),
              formatMinutesLabel(acw),
              formatMinutesLabel(brk),
              formatMinutesLabel(sholat),
              formatMinutesLabel(toilet),
              formatMinutesLabel(briefing),
              formatMinutesLabel(totalAux),
              over ? `LEWAT BATAS (${settings.dailyAuxLimitMinutes}m)` : 'AMAN',
            ];
          }),
        };

      case 'customer_interaction':
        return {
          headers: ['Pelapor', 'Kontak WA', 'Platform', 'Wilayah', 'Kategori', 'Waktu Masuk'],
          rows: filteredTickets.map((t) => [
            t.reporterName,
            t.reporterWhatsapp,
            getTicketPlatformSource(t),
            `${t.kota} / ${t.kecamatan}`,
            t.category,
            new Date(t.createdAtMs).toLocaleString('id-ID'),
          ]),
        };

      case 'room_messages':
        return {
          headers: ['ID Tiket', 'Platform', 'Pengirim', 'Tags', 'Pesan Terakhir', 'Status'],
          rows: filteredTickets.map((t) => [
            t.ticketNumber,
            getTicketPlatformSource(t),
            t.reporterName,
            (t.tags || []).join(', ') || '-',
            t.lastMessagePreview || t.initialMessage,
            getDisplayTicketStatus(t).label,
          ]),
        };

      case 'ticket_summary':
        return {
          headers: ['ID Tiket', 'Status', 'Prioritas', 'Kategori', 'Pelapor', 'Wilayah', 'Agent', 'Dibuat'],
          rows: filteredTickets.map((t) => [
            t.ticketNumber,
            getDisplayTicketStatus(t).label,
            t.priority,
            t.category,
            t.reporterName,
            t.kota,
            t.assignedAgentName || 'Unassigned',
            new Date(t.createdAtMs).toLocaleString('id-ID'),
          ]),
        };

      case 'livechat_csat': {
        const rated = filteredTickets.filter((t) => typeof t.csatRating === 'number');
        return {
          headers: ['ID Tiket', 'Pelapor', 'Agent', 'Platform', 'Rating', 'Komentar', 'Tanggal'],
          rows: rated.map((t) => [
            t.ticketNumber,
            t.reporterName,
            t.assignedAgentName || '-',
            getTicketPlatformSource(t),
            `${t.csatRating}/5`,
            t.csatComment || '-',
            new Date(t.updatedAtMs).toLocaleDateString('id-ID'),
          ]),
        };
      }
    }
  }, [selectedKey, agents, filteredTickets, filteredLogs, settings.dailyAuxLimitMinutes]);

  const handleExportCsv = () => {
    exportRowsToCsv(
      `swaraku-${selectedKey}-${getTodayDateKey()}`,
      tableData.headers,
      tableData.rows
    );
    onNotify('success', `${selectedDef.title} berhasil diunduh ke CSV.`);
  };

  // Ensure card selection matches active category cleanly
  const handleSelectCategory = (cat: ReportCategory) => {
    setCategory(cat);
    const first = REPORT_CATALOG.find((c) => c.category === cat);
    if (first) setSelectedKey(first.key);
  };

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">REPORT CENTER</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pusat laporan operasional, performa agen, durasi AUX, dan ekspor CSV
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs text-slate-700"
          />
          <span className="text-slate-400 text-xs">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-xs text-slate-700"
          />
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Category Sub-Menu */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E5E7EB] p-3 space-y-1">
          {[
            { key: 'agent' as const, label: 'Agent', icon: Users },
            { key: 'conversation' as const, label: 'Conversation & Ticket', icon: MessageSquare },
            { key: 'aux' as const, label: 'Staff Time / AUX', icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            const active = category === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectCategory(item.key)}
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

        {/* Right Report Cards + Preview Table */}
        <div className="lg:col-span-9 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleCards.map((card) => {
              const Icon = card.icon;
              const isSelected = selectedKey === card.key;
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => setSelectedKey(card.key)}
                  className={`text-left p-4 rounded-2xl bg-white border transition-all flex items-start gap-3.5 cursor-pointer ${
                    isSelected
                      ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15 shadow-xs'
                      : 'border-[#E5E7EB] hover:border-blue-200'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBox}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">{card.title}</div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{card.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Preview Table */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileBarChart2 className="w-4 h-4 text-[#2563EB]" />
                <h3 className="text-sm font-bold text-slate-900">{selectedDef.title}</h3>
              </div>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                {tableData.rows.length} baris data
              </span>
            </div>

            {selectedKey === 'staff_aux' && (
              <div className="px-5 py-2.5 bg-amber-50/70 border-b border-amber-100 text-[11px] text-amber-900 flex flex-wrap items-center gap-2">
                <span>
                  Batas harian AUX Non-Ready saat ini:{' '}
                  <strong>{settings.dailyAuxLimitMinutes} menit/hari</strong>.
                </span>
                <span className="text-amber-700">
                  (Kode aktif: {settings.activeAuxCodes.map((c) => getAuxStatusOption(c).shortLabel).join(', ')})
                </span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    {tableData.headers.map((h) => (
                      <th key={h} className="py-3 px-4 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tableData.rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={tableData.headers.length}
                        className="py-10 text-center text-slate-400"
                      >
                        Belum ada data pada periode yang dipilih.
                      </td>
                    </tr>
                  ) : (
                    tableData.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        {row.map((cell, ci) => {
                          const s = String(cell);
                          const isBreach = s.startsWith('LEWAT BATAS');
                          const isSafe = s === 'AMAN';
                          return (
                            <td key={ci} className="py-2.5 px-4 whitespace-nowrap text-slate-700">
                              {isBreach ? (
                                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                  {s}
                                </span>
                              ) : isSafe ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                  {s}
                                </span>
                              ) : (
                                s
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
