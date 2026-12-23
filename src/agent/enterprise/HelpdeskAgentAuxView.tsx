import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Coffee,
  History,
} from 'lucide-react';
import type { AgentPortalSession } from '../../helpdesk/types';
import {
  AUX_STATUS_OPTIONS,
  formatMinutesLabel,
  formatStopwatch,
  getAuxStatusOption,
  getSafeAgentId,
  getTodayDateKey,
  type AuxStatusCode,
  type HelpdeskAuxLog,
  type HelpdeskSettingsConfig,
} from '../../helpdesk/helpdeskEnterpriseService';

interface HelpdeskAgentAuxViewProps {
  session: AgentPortalSession;
  currentAuxCode: AuxStatusCode;
  auxChangedAtMs: number;
  auxLogs: HelpdeskAuxLog[];
  settings: HelpdeskSettingsConfig;
  isUpdatingAux?: boolean;
  auxError?: string | null;
  onSwitchAux: (code: AuxStatusCode, note: string) => Promise<void>;
}

export const HelpdeskAgentAuxView: React.FC<HelpdeskAgentAuxViewProps> = ({
  session,
  currentAuxCode,
  auxChangedAtMs,
  auxLogs,
  settings,
  isUpdatingAux = false,
  auxError = null,
  onSwitchAux,
}) => {
  const [note, setNote] = useState('');
  const [switching, setSwitching] = useState<AuxStatusCode | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const safeAgentId = useMemo(() => getSafeAgentId(session), [session]);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const todayKey = getTodayDateKey(nowMs);
  const activeOpt = getAuxStatusOption(currentAuxCode);
  const elapsedMs = Math.max(0, nowMs - auxChangedAtMs);

  const myTodayLogs = useMemo(() => {
    return auxLogs
      .filter(
        (l) =>
          (l.agentId === safeAgentId || l.agentId === session.id) &&
          l.dateKey === todayKey
      )
      .sort((a, b) => b.startedAtMs - a.startedAtMs);
  }, [auxLogs, safeAgentId, session.id, todayKey]);

  const dailySummary = useMemo(() => {
    let readyMs = 0;
    let nonReadyAuxMs = 0;
    const hasOpenLog = myTodayLogs.some((l) => !l.endedAtMs);
    myTodayLogs.forEach((l) => {
      const dur = l.endedAtMs ? l.durationMs : Math.max(0, nowMs - l.startedAtMs);
      const opt = getAuxStatusOption(l.statusCode);
      if (l.statusCode === 'READY') readyMs += dur;
      else if (opt.countsAsNonReadyAux) nonReadyAuxMs += dur;
    });
    // Include active optimistic elapsed time when open log has not arrived yet
    if (!hasOpenLog && elapsedMs > 0) {
      if (currentAuxCode === 'READY') readyMs += elapsedMs;
      else if (activeOpt.countsAsNonReadyAux) nonReadyAuxMs += elapsedMs;
    }
    const limitMin = settings.dailyAuxLimitMinutes || 75;
    const usedMin = nonReadyAuxMs / 60000;
    const pct = Math.min(100, Math.round((usedMin / Math.max(1, limitMin)) * 100));
    const isOver = usedMin > limitMin;
    const isWarn = pct >= 80 && !isOver;
    return { readyMs, nonReadyAuxMs, usedMin, limitMin, pct, isOver, isWarn };
  }, [myTodayLogs, nowMs, elapsedMs, currentAuxCode, activeOpt.countsAsNonReadyAux, settings.dailyAuxLimitMinutes]);

  const availableOptions = AUX_STATUS_OPTIONS.filter((opt) =>
    settings.activeAuxCodes.includes(opt.code)
  );

  const handleSelectAux = async (code: AuxStatusCode) => {
    if (switching || isUpdatingAux || code === currentAuxCode) return;
    setSwitching(code);
    try {
      await onSwitchAux(code, note.trim());
      setNote('');
    } finally {
      setSwitching(null);
    }
  };

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
          AUX &amp; STATUS KERJA
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Kontrol status operasional, timer berjalan, serta riwayat aktivitas harian Anda
        </p>
      </div>

      {auxError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>Gagal menyimpan perubahan status AUX ke Firestore: {auxError}</span>
        </div>
      )}

      {/* Top Row: Active Status Stopwatch + Daily Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Active Status & Live Stopwatch */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center border shadow-xs"
                style={{
                  backgroundColor: `${activeOpt.dotColor}18`,
                  borderColor: `${activeOpt.dotColor}45`,
                }}
              >
                <span
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: activeOpt.dotColor }}
                />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Status Saat Ini
                </p>
                <h2 className="text-lg font-extrabold text-slate-900">{activeOpt.label}</h2>
                <p className="text-xs text-slate-500">
                  Dimulai pukul{' '}
                  {new Date(auxChangedAtMs).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}{' '}
                  WIB
                </p>
              </div>
            </div>

            <div className="bg-[#F5F7FA] border border-[#E5E7EB] rounded-2xl px-5 py-3 text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Durasi Berjalan
              </p>
              <p className="text-2xl sm:text-3xl font-black text-[#0B1E4A] font-mono tabular-nums">
                {formatStopwatch(elapsedMs)}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-700">
              Catatan Singkat Saat Pindah Status (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Follow up tiket KTP / Briefing pagi dengan SPV..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200 focus:bg-white focus:border-[#2563EB] text-xs sm:text-sm outline-none"
            />
          </div>

          {/* 7-Button AUX Selector Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {availableOptions.map((opt) => {
              const isSelected = opt.code === currentAuxCode;
              const isBusy = switching === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  disabled={Boolean(isUpdatingAux || switching)}
                  onClick={() => void handleSelectAux(opt.code)}
                  className={`relative p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 disabled:cursor-wait ${
                    isSelected
                      ? `${opt.cardBgActive} ${opt.cardBorderActive}`
                      : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: opt.dotColor }}
                      />
                      {opt.label}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/90 border border-slate-200 text-[10px] font-bold text-[#0B1E4A] shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-[#2563EB]" />
                        Aktif
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {isBusy ? 'Menyimpan...' : opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Duration Summary & Limit */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7EB] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              Ringkasan Durasi Hari Ini
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1">
                <p className="text-[11px] font-bold text-emerald-800">Ready / Online</p>
                <p className="text-xl font-black text-emerald-900 font-mono tabular-nums">
                  {formatMinutesLabel(dailySummary.readyMs / 60000)}
                </p>
              </div>
              <div className="rounded-xl bg-orange-50/70 border border-orange-200 p-4 space-y-1">
                <p className="text-[11px] font-bold text-orange-800">AUX Non-Ready</p>
                <p className="text-xl font-black text-orange-900 font-mono tabular-nums">
                  {formatMinutesLabel(dailySummary.usedMin)}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">Pemakaian Batas AUX Harian</span>
                <span
                  className={`font-mono tabular-nums ${
                    dailySummary.isOver
                      ? 'text-rose-600'
                      : dailySummary.isWarn
                      ? 'text-amber-600'
                      : 'text-emerald-700'
                  }`}
                >
                  {Math.round(dailySummary.usedMin)} / {dailySummary.limitMin} menit
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    dailySummary.isOver
                      ? 'bg-rose-500'
                      : dailySummary.isWarn
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${dailySummary.pct}%` }}
                />
              </div>
              {dailySummary.isOver ? (
                <p className="text-[11px] text-rose-700 flex items-center gap-1.5 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Batas harian AUX ({dailySummary.limitMin} menit) telah terlewati.
                </p>
              ) : dailySummary.isWarn ? (
                <p className="text-[11px] text-amber-700 flex items-center gap-1.5 font-semibold">
                  <Coffee className="w-3.5 h-3.5 shrink-0" />
                  Mendekati batas harian ({dailySummary.pct}% terpakai).
                </p>
              ) : (
                <p className="text-[11px] text-slate-500">
                  Sisa kuota AUX hari ini:{' '}
                  <strong>{Math.max(0, Math.round(dailySummary.limitMin - dailySummary.usedMin))} menit</strong>.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#F5F7FA] border border-slate-200 p-3.5 text-[11px] text-slate-600 leading-relaxed">
            Setiap perpindahan status langsung disinkronkan dengan tombol AUX di header atas dan
            tercatat otomatis pada laporan SPV/Admin Helpdesk.
          </div>
        </div>
      </div>

      {/* Today's AUX Log Table */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#2563EB]" />
            <h3 className="text-sm font-bold text-slate-900">Riwayat Aktivitas AUX Hari Ini</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {myTodayLogs.length} catatan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Jam Mulai</th>
                <th className="py-3 px-4">Jam Selesai</th>
                <th className="py-3 px-4">Durasi</th>
                <th className="py-3 px-4">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myTodayLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-400">
                    Belum ada perpindahan status AUX hari ini. Klik salah satu status di atas untuk
                    mulai mencatat.
                  </td>
                </tr>
              ) : (
                myTodayLogs.map((log) => {
                  const opt = getAuxStatusOption(log.statusCode);
                  const durMs = log.endedAtMs
                    ? log.durationMs
                    : Math.max(0, nowMs - log.startedAtMs);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${opt.pillBg} ${opt.pillText} ${opt.pillBorder}`}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: opt.dotColor }}
                          />
                          {opt.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {new Date(log.startedAtMs).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {log.endedAtMs ? (
                          new Date(log.endedAtMs).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        ) : (
                          <span className="text-emerald-600 font-bold">Berjalan</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                        {formatStopwatch(durMs)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{log.note || '-'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
