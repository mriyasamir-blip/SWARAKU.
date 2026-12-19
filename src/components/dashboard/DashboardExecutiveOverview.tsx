import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Settings,
  User,
  Users,
  X,
} from 'lucide-react';
import type { FormC1Upload, UserAccount, VoterOcrRecord } from '../../types/vore';
import {
  DEFAULT_DASHBOARD_TARGETS,
  saveDashboardTargets,
  subscribeDashboardTargets,
  type DashboardTargetsConfig,
  type PaslonComparisonEntry,
} from '../../services/dashboardTargetsService';

export interface DashboardExecutiveOverviewProps {
  staffUser: UserAccount;
  scopedVoters: VoterOcrRecord[];
  scopedUsers: UserAccount[];
  allUsers: UserAccount[];
  c1Records: FormC1Upload[];
  isAdminOrSuper: boolean;
  isSuperAdminOnly: boolean;
  isKorwil: boolean;
  isKorcam: boolean;
  isRelawan: boolean;
  onNotify?: (msg: string) => void;
}

function fmtNum(val: number): string {
  return Math.round(Number.isFinite(val) ? val : 0).toLocaleString('id-ID');
}

function fmtPct(val: number): string {
  const safe = Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : 0;
  return `${safe.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function normalizeGenderFromVoter(voter: VoterOcrRecord): 'male' | 'female' | 'unknown' {
  const raw = String(voter.jenisKelamin || '').trim().toLowerCase();
  if (raw.includes('laki') || raw === 'l' || raw === 'pria' || raw === 'male') return 'male';
  if (raw.includes('perempuan') || raw === 'p' || raw === 'wanita' || raw === 'female') {
    return 'female';
  }
  const digits = String(voter.nik || '').replace(/\D/g, '');
  if (digits.length >= 8) {
    const dd = parseInt(digits.slice(6, 8), 10);
    if (dd > 40 && dd <= 71) return 'female';
    if (dd >= 1 && dd <= 31) return 'male';
  }
  return 'unknown';
}

function computeAgeFromVoter(voter: VoterOcrRecord): number | null {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();
  const currentYY = currentYear % 100;

  // Primary: NIK digits 7-12 (DDMMYY, subtract 40 for female)
  const digits = String(voter.nik || '').replace(/\D/g, '');
  if (digits.length >= 12) {
    const rawDay = parseInt(digits.slice(6, 8), 10);
    const day = rawDay > 40 ? rawDay - 40 : rawDay;
    const month = parseInt(digits.slice(8, 10), 10);
    const yy = parseInt(digits.slice(10, 12), 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && !Number.isNaN(yy)) {
      const birthYear = yy <= currentYY ? 2000 + yy : 1900 + yy;
      let age = currentYear - birthYear;
      if (currentMonth < month || (currentMonth === month && currentDay < day)) {
        age -= 1;
      }
      if (age >= 0 && age <= 120) return age;
    }
  }

  // Fallback: tanggalLahir string
  const dob = String(voter.tanggalLahir || '').trim();
  if (dob) {
    let y = 0;
    let m = 1;
    let d = 1;
    const iso = dob.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const dmy = dob.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (iso) {
      y = parseInt(iso[1], 10);
      m = parseInt(iso[2], 10);
      d = parseInt(iso[3], 10);
    } else if (dmy) {
      d = parseInt(dmy[1], 10);
      m = parseInt(dmy[2], 10);
      y = parseInt(dmy[3], 10);
    }
    if (y >= 1900 && y <= currentYear) {
      let age = currentYear - y;
      if (currentMonth < m || (currentMonth === m && currentDay < d)) {
        age -= 1;
      }
      if (age >= 0 && age <= 120) return age;
    }
  }

  return null;
}

function isAdminPusatRole(user: UserAccount, isSuperAdminOnly: boolean): boolean {
  if (isSuperAdminOnly) return true;
  if (user.role !== 'admin') return false;
  const jab = `${user.jabatan || ''} ${user.wilayah || ''}`.toLowerCase();
  if (jab.includes('daerah') && !jab.includes('pusat')) return false;
  return true;
}

interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

interface DonutCardProps {
  title: string;
  subtitle?: string;
  slices: DonutSlice[];
}

const DonutCard: React.FC<DonutCardProps> = ({ title, subtitle = 'Real-Time', slices }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = useMemo(() => slices.reduce((s, item) => s + item.value, 0), [slices]);

  const size = 128;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    if (total <= 0) return [];
    let offset = 0;
    return slices.map((slice, idx) => {
      const ratio = slice.value / total;
      const dash = ratio * circumference;
      const seg = {
        ...slice,
        idx,
        ratio,
        dash,
        offset,
      };
      offset += dash;
      return seg;
    });
  }, [slices, total, circumference]);

  const activeSlice = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3 h-full">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
          {title}
        </h4>
        <span className="text-[10px] font-semibold text-slate-400 shrink-0 whitespace-nowrap">
          {subtitle}
        </span>
      </div>

      <div className="relative flex items-center justify-center my-1">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Grafik donat ${title}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
              strokeDashoffset={-seg.offset}
              className="transition-all duration-200 cursor-pointer"
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          {activeSlice ? (
            <>
              <span className="text-sm font-extrabold font-mono tabular-nums text-slate-900 leading-tight">
                {fmtPct(activeSlice.ratio * 100)}
              </span>
              <span className="text-[9px] font-semibold text-slate-500 truncate max-w-[70px]">
                {activeSlice.label}
              </span>
            </>
          ) : (
            <>
              <span className="text-sm font-extrabold font-mono tabular-nums text-slate-900 leading-tight">
                {fmtNum(total)}
              </span>
              <span className="text-[9px] font-semibold text-slate-400">Total</span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-1.5 pt-1 border-t border-slate-100">
        {slices.map((slice, idx) => {
          const pct = total > 0 ? (slice.value / total) * 100 : 0;
          return (
            <div
              key={slice.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`flex items-center justify-between gap-2 text-[11px] rounded-md px-1 py-0.5 transition-colors ${
                hoveredIdx === idx ? 'bg-slate-50' : ''
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-slate-600 font-medium truncate">{slice.label}</span>
              </span>
              <span className="font-mono tabular-nums text-slate-900 font-bold whitespace-nowrap shrink-0">
                {fmtNum(slice.value)}{' '}
                <span className="text-slate-400 font-semibold">({fmtPct(pct)})</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SemiCircleGaugeProps {
  percent: number;
  label?: string;
}

const SemiCircleGauge: React.FC<SemiCircleGaugeProps> = ({ percent, label = 'Capaian Target' }) => {
  const safePct = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const r = 70;
  const halfCirc = Math.PI * r;
  const dashOffset = halfCirc * (1 - safePct / 100);

  return (
    <div className="relative flex flex-col items-center justify-center pt-1">
      <svg
        viewBox="0 0 180 106"
        className="w-full max-w-[210px] h-auto overflow-visible"
        role="img"
        aria-label={`Progress Pemenangan ${fmtPct(safePct)}`}
      >
        <path
          d="M 20 92 A 70 70 0 0 1 160 92"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M 20 92 A 70 70 0 0 1 160 92"
          fill="none"
          stroke="#2A7B6F"
          strokeWidth="18"
          strokeLinecap="round"
          strokeDasharray={halfCirc}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="-mt-12 text-center space-y-0.5">
        <p className="text-2xl sm:text-[28px] font-extrabold font-mono tabular-nums text-slate-900 leading-none">
          {fmtPct(safePct)}
        </p>
        <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      </div>
    </div>
  );
};

export const DashboardExecutiveOverview: React.FC<DashboardExecutiveOverviewProps> = ({
  staffUser,
  scopedVoters,
  scopedUsers,
  allUsers,
  c1Records,
  isAdminOrSuper,
  isSuperAdminOnly,
  isKorwil,
  isKorcam,
  isRelawan,
  onNotify,
}) => {
  const [targets, setTargets] = useState<DashboardTargetsConfig>(DEFAULT_DASHBOARD_TARGETS);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const chartSvgRef = useRef<SVGSVGElement>(null);

  // Modal form drafts
  const [draftName, setDraftName] = useState(DEFAULT_DASHBOARD_TARGETS.candidateName);
  const [draftTargetVotes, setDraftTargetVotes] = useState('0');
  const [draftTotalDpt, setDraftTotalDpt] = useState('0');
  const [draftTotalTps, setDraftTotalTps] = useState('0');
  const [draftUseRealCount, setDraftUseRealCount] = useState(false);
  const [draftRealCountVotes, setDraftRealCountVotes] = useState('0');
  const [draftTpsReported, setDraftTpsReported] = useState('0');
  const [draftPaslon, setDraftPaslon] = useState<PaslonComparisonEntry[]>(
    DEFAULT_DASHBOARD_TARGETS.paslonComparison
  );

  const canEditTargets = useMemo(
    () => isAdminPusatRole(staffUser, isSuperAdminOnly),
    [staffUser, isSuperAdminOnly]
  );

  useEffect(() => {
    const unsub = subscribeDashboardTargets((cfg) => {
      setTargets(cfg);
    });
    return () => unsub();
  }, []);

  const openConfigModal = () => {
    setDraftName(targets.candidateName || 'Kandidat SWARAKU');
    setDraftTargetVotes(String(targets.targetVotes || 0));
    setDraftTotalDpt(String(targets.totalDpt || 0));
    setDraftTotalTps(String(targets.totalTps || 0));
    setDraftUseRealCount(Boolean(targets.useRealCount));
    setDraftRealCountVotes(String(targets.realCountVotes || 0));
    setDraftTpsReported(String(targets.tpsReported || 0));
    setDraftPaslon(
      targets.paslonComparison && targets.paslonComparison.length > 0
        ? targets.paslonComparison.map((p) => ({ ...p }))
        : DEFAULT_DASHBOARD_TARGETS.paslonComparison.map((p) => ({ ...p }))
    );
    setConfigError(null);
    setConfigModalOpen(true);
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigError(null);
    setIsSavingConfig(true);
    try {
      await saveDashboardTargets({
        candidateName: draftName.trim() || 'Kandidat SWARAKU',
        targetVotes: Math.max(0, Number(draftTargetVotes) || 0),
        totalDpt: Math.max(0, Number(draftTotalDpt) || 0),
        totalTps: Math.max(0, Number(draftTotalTps) || 0),
        useRealCount: draftUseRealCount,
        realCountVotes: Math.max(0, Number(draftRealCountVotes) || 0),
        tpsReported: Math.max(0, Number(draftTpsReported) || 0),
        paslonComparison: draftPaslon,
        updatedByUid: staffUser.id,
        updatedByName: staffUser.nama,
      });
      setConfigModalOpen(false);
      onNotify?.('Target & konfigurasi Hasil Utama berhasil disimpan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi target.';
      setConfigError(
        msg.includes('permission')
          ? 'Izin ditolak. Pastikan akun Superadmin/Admin Pusat aktif di database.'
          : msg
      );
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Core RBAC-scoped aggregations
  const analytics = useMemo(() => {
    const totalPendukung = scopedVoters.length;

    let malePendukung = 0;
    let femalePendukung = 0;
    let ageUnder30 = 0;
    let age30Plus = 0;

    const kecSet = new Set<string>();
    const kelSet = new Set<string>();
    const tpsSet = new Set<string>();
    const regionMap = new Map<string, number>();
    const jobMap = new Map<string, { label: string; count: number }>();

    // Determine Bar Chart grouping level from RBAC role
    const isNationalScope = isSuperAdminOnly || (isAdminOrSuper && isAdminPusatRole(staffUser, isSuperAdminOnly));
    const regionLevelLabel = isNationalScope
      ? 'Kota / Kabupaten'
      : isKorwil || (isAdminOrSuper && !isNationalScope)
        ? 'Kecamatan'
        : 'Kelurahan';

    scopedVoters.forEach((v) => {
      const g = normalizeGenderFromVoter(v);
      if (g === 'male') malePendukung += 1;
      else if (g === 'female') femalePendukung += 1;

      const age = computeAgeFromVoter(v);
      if (age !== null) {
        if (age < 30) ageUnder30 += 1;
        else age30Plus += 1;
      }

      const kec = String(v.kecamatan || '').trim();
      const kel = String(v.kelurahan || '').trim();
      const kota = String(v.kabupatenKota || '').trim();
      const prov = String(v.provinsi || '').trim();
      const tps = String(v.tps || '').trim();

      if (kec && kec !== '-') kecSet.add(kec.toLowerCase());
      if (kel && kel !== '-') kelSet.add(kel.toLowerCase());
      if (tps && tps !== '-') tpsSet.add(`${kec.toLowerCase()}_${tps.toLowerCase()}`);

      let regionKey = '';
      if (isNationalScope) {
        regionKey = kota && kota !== '-' ? kota : prov && prov !== '-' ? prov : kec || 'Belum Terpetakan';
      } else if (isKorwil || (isAdminOrSuper && !isNationalScope)) {
        regionKey = kec && kec !== '-' ? kec : kel && kel !== '-' ? kel : 'Belum Terpetakan';
      } else {
        regionKey = kel && kel !== '-' ? kel : kec && kec !== '-' ? kec : 'Belum Terpetakan';
      }
      regionMap.set(regionKey, (regionMap.get(regionKey) || 0) + 1);

      const rawJob = String(v.pekerjaan || '').trim();
      const jobLabel = rawJob && rawJob !== '-' ? rawJob : 'Lainnya';
      const jobKey = jobLabel.toLowerCase();
      const prevJob = jobMap.get(jobKey);
      if (prevJob) {
        prevJob.count += 1;
      } else {
        jobMap.set(jobKey, { label: jobLabel, count: 1 });
      }
    });

    // Bar chart sorted descending (top 10 regions)
    const allRegionsSorted = Array.from(regionMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    const barChartData = allRegionsSorted.slice(0, 10);
    const top3Regions = allRegionsSorted.slice(0, 3);

    // Pekerjaan donut (top 3 + Lainnya)
    const sortedJobs = Array.from(jobMap.values()).sort((a, b) => b.count - a.count);
    const jobPalette = ['#7C3AED', '#A78BFA', '#C4B5FD', '#DDD6FE'];
    const jobSlices: DonutSlice[] = [];
    if (sortedJobs.length <= 4) {
      sortedJobs.forEach((j, idx) => {
        jobSlices.push({ label: j.label, value: j.count, color: jobPalette[idx % jobPalette.length] });
      });
    } else {
      const top3Jobs = sortedJobs.slice(0, 3);
      const restCount = sortedJobs.slice(3).reduce((sum, j) => sum + j.count, 0);
      top3Jobs.forEach((j, idx) => {
        jobSlices.push({ label: j.label, value: j.count, color: jobPalette[idx] });
      });
      if (restCount > 0) {
        jobSlices.push({ label: 'Lainnya', value: restCount, color: jobPalette[3] });
      }
    }

    // Active field team counts in RBAC scope
    const sourceTeam = isAdminOrSuper ? allUsers : scopedUsers;
    const activeFieldTeam = sourceTeam.filter(
      (u) =>
        (!u.status || u.status.trim().toLowerCase() === 'aktif') &&
        (u.role === 'tim_sukses' || u.role === 'kader' || u.role === 'relawan')
    );
    const totalRelawanTeam = isRelawan ? Math.max(1, activeFieldTeam.length) : activeFieldTeam.length;
    const koordinatorCount = activeFieldTeam.filter(
      (u) => u.role === 'tim_sukses' || u.role === 'kader'
    ).length;
    const relawanOnlyCount = isRelawan
      ? Math.max(1, activeFieldTeam.filter((u) => u.role === 'relawan').length)
      : activeFieldTeam.filter((u) => u.role === 'relawan').length;

    // Optional gender breakdown on team accounts (only used if explicitly recorded via NIK)
    let teamMale = 0;
    let teamFemale = 0;
    activeFieldTeam.forEach((u) => {
      const digits = String(u.nik || '').replace(/\D/g, '');
      if (digits.length >= 8) {
        const dd = parseInt(digits.slice(6, 8), 10);
        if (dd > 40 && dd <= 71) teamFemale += 1;
        else if (dd >= 1 && dd <= 31) teamMale += 1;
      }
    });
    const hasTeamGender = teamMale + teamFemale > 0;

    return {
      totalPendukung,
      malePendukung,
      femalePendukung,
      ageUnder30,
      age30Plus,
      uniqueKecamatan: kecSet.size,
      uniqueKelurahan: kelSet.size,
      uniqueTps: tpsSet.size,
      regionLevelLabel,
      barChartData,
      allRegionsSorted,
      top3Regions,
      jobSlices,
      totalRelawanTeam,
      koordinatorCount,
      relawanOnlyCount,
      teamMale,
      teamFemale,
      hasTeamGender,
    };
  }, [scopedVoters, scopedUsers, allUsers, isAdminOrSuper, isSuperAdminOnly, isKorwil, isRelawan, staffUser]);

  // Row 1 Headline Calculations
  const activeRealCount = targets.useRealCount && targets.realCountVotes > 0;
  const primaryVotes = activeRealCount ? targets.realCountVotes : analytics.totalPendukung;
  const totalDptDisplay = targets.totalDpt > 0 ? targets.totalDpt : 0;

  // Kartu 1 ("Hasil Utama Perolehan Suara") — dikosongkan sampai Real Count C1 benar-benar diisi
  const paslonTotal = useMemo(
    () => (targets.paslonComparison || []).reduce((sum, p) => sum + Math.max(0, p.votes), 0),
    [targets.paslonComparison]
  );
  const usePaslonBars = targets.useRealCount && paslonTotal > 0;
  const hasRealCountVotes = activeRealCount || usePaslonBars;
  const realCountVotesDisplay = activeRealCount
    ? targets.realCountVotes
    : usePaslonBars && targets.paslonComparison[0]
      ? targets.paslonComparison[0].votes
      : 0;

  // Kartu 2 ("Progres Suara Masuk / Cakupan TPS") — hanya dari laporan Real Count TPS / Form C1 nyata
  const tpsFilledCount =
    targets.useRealCount && targets.tpsReported > 0 ? targets.tpsReported : c1Records.length;
  const totalTpsTarget = targets.totalTps > 0 ? targets.totalTps : 0;
  const hasTpsData = tpsFilledCount > 0 || totalTpsTarget > 0;
  const tpsProgressPct =
    totalTpsTarget > 0 ? Math.min(100, (tpsFilledCount / totalTpsTarget) * 100) : 0;

  const effectiveTargetVotes =
    targets.targetVotes > 0 ? targets.targetVotes : Math.max(analytics.totalPendukung, 1000);
  const targetAchievementPct = Math.min(
    100,
    (primaryVotes / Math.max(1, effectiveTargetVotes)) * 100
  );

  const headlinePct = useMemo(() => {
    if (!hasRealCountVotes) return 0;
    if (usePaslonBars && targets.paslonComparison[0]) {
      return (targets.paslonComparison[0].votes / paslonTotal) * 100;
    }
    if (totalDptDisplay > 0) {
      return Math.min(100, (realCountVotesDisplay / totalDptDisplay) * 100);
    }
    if (targets.targetVotes > 0) {
      return Math.min(100, (realCountVotesDisplay / targets.targetVotes) * 100);
    }
    return 0;
  }, [
    hasRealCountVotes,
    usePaslonBars,
    targets.paslonComparison,
    targets.targetVotes,
    paslonTotal,
    totalDptDisplay,
    realCountVotesDisplay,
  ]);

  const isLeadingStatus = hasRealCountVotes && headlinePct >= 50;

  const comparisonRows = useMemo(() => {
    if (usePaslonBars) {
      return targets.paslonComparison.slice(0, 3).map((p) => ({
        label: p.label,
        value: p.votes,
        pct: (p.votes / paslonTotal) * 100,
        color: p.color || '#0D9488',
      }));
    }
    const baseTotal = Math.max(analytics.totalPendukung, 1);
    const barColors = ['#0D9488', '#2563EB', '#64748B'];
    return analytics.top3Regions.map((r, idx) => ({
      label: r.name,
      value: r.count,
      pct: (r.count / baseTotal) * 100,
      color: barColors[idx % barColors.length],
    }));
  }, [usePaslonBars, targets.paslonComparison, paslonTotal, analytics.top3Regions, analytics.totalPendukung]);

  // CSV Export for Bar Chart
  const handleExportCsv = () => {
    const header = `"Wilayah (${analytics.regionLevelLabel})","Jumlah"\n`;
    const rows = analytics.allRegionsSorted
      .map((r) => `"${r.name.replace(/"/g, '""')}",${r.count}`)
      .join('\n');
    const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swaraku-data-wilayah-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('Data Wilayah berhasil diunduh (CSV).');
  };

  // PNG Export for Bar Chart
  const handleExportPng = () => {
    const svg = chartSvgRef.current;
    if (!svg) return;
    try {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 680;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
        ctx.fillText(`Data Wilayah (${analytics.regionLevelLabel}) - SWARAKU`, 40, 52);
        ctx.drawImage(img, 40, 80, canvas.width - 80, canvas.height - 110);
        URL.revokeObjectURL(url);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `swaraku-grafik-wilayah-${new Date().toISOString().slice(0, 10)}.png`;
        a.click();
        onNotify?.('Grafik Data Wilayah berhasil diunduh (PNG).');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        handleExportCsv();
      };
      img.src = url;
    } catch {
      handleExportCsv();
    }
  };

  // Bar Chart layout geometry
  const barMaxVal = Math.max(1, ...analytics.barChartData.map((d) => d.count));
  const chartW = 620;
  const chartH = 260;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 82;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const barCount = Math.max(analytics.barChartData.length, 1);
  const slotW = innerW / barCount;
  const barW = Math.min(36, Math.max(14, slotW * 0.56));

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* BARIS 1 — PANEL "HASIL UTAMA (REAL COUNT & ESTIMASI PEMENANGAN)" */}
      <section className="bg-[#FFFDF7] border border-[#F3E5AB] rounded-2xl p-4 sm:p-5 lg:p-6 shadow-[0_1px_3px_rgba(180,130,30,0.06)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 uppercase">
              HASIL UTAMA (REAL COUNT &amp; ESTIMASI PEMENANGAN)
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold whitespace-nowrap">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Live Data &bull; Terverifikasi
            </span>
          </div>

          {canEditTargets && (
            <button
              type="button"
              onClick={openConfigModal}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-[#E8D58E] text-slate-800 text-xs font-bold transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <Settings className="w-3.5 h-3.5 text-amber-700" />
              <span>Atur Target</span>
            </button>
          )}
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4 items-stretch">
          {/* KPI 1: Hasil Utama Perolehan Suara */}
          <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-600 leading-snug">
                Hasil Utama Perolehan Suara
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap border ${
                  !hasRealCountVotes
                    ? 'bg-slate-50 text-slate-500 border-slate-200'
                    : isLeadingStatus
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {!hasRealCountVotes
                  ? 'MENUNGGU DATA'
                  : isLeadingStatus
                    ? 'UNGGUL / AMAN'
                    : 'PERLU PENGUATAN'}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                  {hasRealCountVotes ? fmtPct(headlinePct) : '-'}
                </span>
                <span
                  className={`text-xs font-bold font-mono tabular-nums ${
                    hasRealCountVotes ? 'text-teal-700' : 'text-slate-400'
                  }`}
                >
                  {hasRealCountVotes ? `${fmtNum(realCountVotesDisplay)} suara` : '0 suara'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium leading-snug">
                {hasRealCountVotes
                  ? `${targets.candidateName} (Suara Tervalidasi)`
                  : 'Belum ada data Real Count C1'}
              </p>
            </div>
          </div>

          {/* KPI 2: Progres Suara Masuk / Cakupan TPS */}
          <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-3">
            <span className="text-[11px] font-bold text-slate-600 leading-snug">
              Progres Suara Masuk / Cakupan TPS
            </span>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                  {hasTpsData ? fmtPct(tpsProgressPct) : '-'}
                </span>
                <span className="text-[11px] font-semibold font-mono tabular-nums text-slate-500">
                  {fmtNum(tpsFilledCount)} / {fmtNum(totalTpsTarget)} TPS
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all duration-700 ease-out"
                  style={{ width: `${tpsProgressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                {tpsFilledCount > 0
                  ? `${fmtNum(tpsFilledCount)} laporan TPS masuk`
                  : 'Belum ada laporan TPS masuk'}
              </p>
            </div>
          </div>

          {/* KPI 3: Capaian Target Suara */}
          <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-3">
            <span className="text-[11px] font-bold text-slate-600 leading-snug">
              Capaian Target Suara
            </span>
            <div className="space-y-2">
              <span className="block text-2xl font-extrabold font-mono tabular-nums text-slate-900 leading-none">
                {fmtPct(targetAchievementPct)}
              </span>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-700 ease-out"
                  style={{ width: `${targetAchievementPct}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold font-mono tabular-nums text-slate-600">
                Target: {fmtNum(effectiveTargetVotes)} | Tercapai: {fmtNum(primaryVotes)}
              </p>
            </div>
          </div>

          {/* KPI 4: Perbandingan Suara / Sebaran Dukungan */}
          <div className="bg-white rounded-xl border border-[#EFE3B5] p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-600 leading-snug">
                {usePaslonBars ? 'Perbandingan Suara Paslon' : 'Top 3 Sebaran Dukungan'}
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                {usePaslonBars ? 'Real Count' : 'Firestore'}
              </span>
            </div>

            {comparisonRows.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-3">
                Belum ada data sebaran suara pada cakupan wilayah ini.
              </p>
            ) : (
              <div className="space-y-2">
                {comparisonRows.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-slate-700 truncate">{row.label}</span>
                      <span className="font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {fmtNum(row.value)} ({fmtPct(row.pct)})
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${Math.max(4, Math.min(100, row.pct))}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BARIS 2 — 4 KARTU RINGKASAN EKSEKUTIF */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4 items-stretch">
        {/* Kartu 1: Progress Pemenangan (Semi-Circle Gauge) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-[13px] font-bold text-slate-900">
              Progress Pemenangan
            </h3>
            <CheckCircle2 className="w-4 h-4 text-[#2A7B6F] shrink-0" />
          </div>
          <SemiCircleGauge percent={targetAchievementPct} label="Rasio dari Target Aman" />
          <p className="text-[11px] text-center text-slate-500 font-mono tabular-nums">
            {fmtNum(primaryVotes)} / {fmtNum(effectiveTargetVotes)} suara
          </p>
        </div>

        {/* Kartu 2: Ringkasan Wilayah & DPT (2x2 internal grid) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <h3 className="text-xs sm:text-[13px] font-bold text-slate-900">
            Ringkasan Wilayah &amp; DPT
          </h3>
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 rounded-xl border border-slate-100 overflow-hidden">
            <div className="p-3 bg-slate-50/50">
              <p className="text-[10px] font-semibold text-slate-500">Data DPT</p>
              <p className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                {totalDptDisplay > 0 ? fmtNum(totalDptDisplay) : '-'}
              </p>
            </div>
            <div className="p-3 bg-slate-50/50">
              <p className="text-[10px] font-semibold text-slate-500">Total Kecamatan</p>
              <p className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                {fmtNum(analytics.uniqueKecamatan)}
              </p>
            </div>
            <div className="p-3 bg-white">
              <p className="text-[10px] font-semibold text-slate-500">Jumlah TPS</p>
              <p className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                {fmtNum(targets.totalTps > 0 ? targets.totalTps : analytics.uniqueTps)}
              </p>
            </div>
            <div className="p-3 bg-white">
              <p className="text-[10px] font-semibold text-slate-500">Total Kelurahan</p>
              <p className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                {fmtNum(analytics.uniqueKelurahan)}
              </p>
            </div>
          </div>
        </div>

        {/* Kartu 3: Jumlah Pendukung */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className="text-xs sm:text-[13px] font-bold text-slate-900">
              Jumlah Pendukung
            </h3>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none pt-1">
              {fmtNum(analytics.totalPendukung)}
            </p>
          </div>
          <div className="grid grid-cols-2 divide-x divide-slate-200 pt-3 border-t border-slate-100">
            <div className="pr-3 space-y-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                <User className="w-3.5 h-3.5" />
                <span>Laki-Laki</span>
              </span>
              <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900">
                {fmtNum(analytics.malePendukung)}
              </p>
            </div>
            <div className="pl-3 space-y-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-600">
                <User className="w-3.5 h-3.5" />
                <span>Perempuan</span>
              </span>
              <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900">
                {fmtNum(analytics.femalePendukung)}
              </p>
            </div>
          </div>
        </div>

        {/* Kartu 4: Jumlah Relawan */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-[13px] font-bold text-slate-900">
                Jumlah Relawan
              </h3>
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-slate-900 leading-none pt-1">
              {fmtNum(analytics.totalRelawanTeam)}
            </p>
          </div>
          {analytics.hasTeamGender ? (
            <div className="grid grid-cols-2 divide-x divide-slate-200 pt-3 border-t border-slate-100">
              <div className="pr-3 space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                  <User className="w-3.5 h-3.5" />
                  <span>Laki-Laki</span>
                </span>
                <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900">
                  {fmtNum(analytics.teamMale)}
                </p>
              </div>
              <div className="pl-3 space-y-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-600">
                  <User className="w-3.5 h-3.5" />
                  <span>Perempuan</span>
                </span>
                <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900">
                  {fmtNum(analytics.teamFemale)}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 divide-x divide-slate-200 pt-3 border-t border-slate-100">
              <div className="pr-3 space-y-0.5">
                <span className="text-[11px] font-semibold text-teal-700 block">
                  Korwil / Korcam
                </span>
                <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900">
                  {fmtNum(analytics.koordinatorCount)}
                </p>
              </div>
              <div className="pl-3 space-y-0.5">
                <span className="text-[11px] font-semibold text-amber-700 block">
                  Relawan Aktif
                </span>
                <p className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-slate-900">
                  {fmtNum(analytics.relawanOnlyCount)}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BARIS 3 — GRAFIK "DATA WILAYAH" (~58%) & 4 GRAFIK DONAT DEMOGRAFI (~42%) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* A. Sisi Kiri — Data Wilayah (Vertical Bar Chart) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                Data Wilayah
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribusi pendukung per {analytics.regionLevelLabel} (Real-Time)
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={analytics.allRegionsSorted.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-[11px] font-bold text-slate-700 cursor-pointer transition-colors"
                title="Unduh CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={handleExportPng}
                disabled={analytics.barChartData.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-[11px] font-bold text-slate-700 cursor-pointer transition-colors"
                title="Unduh PNG"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>
            </div>
          </div>

          {analytics.barChartData.length === 0 ? (
            <div className="flex-1 min-h-[260px] flex items-center justify-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs font-semibold text-slate-500">
              Belum ada data wilayah pada cakupan akun Anda.
            </div>
          ) : (
            <div className="relative flex-1 flex flex-col justify-center overflow-x-auto">
              <svg
                ref={chartSvgRef}
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full min-w-[380px] h-auto"
                role="img"
                aria-label="Grafik batang vertikal Data Wilayah"
              >
                {/* Horizontal gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = padT + innerH * (1 - frac);
                  const val = Math.round(barMaxVal * frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={chartW - padR}
                        y2={y}
                        stroke={frac === 0 ? '#CBD5E1' : '#F1F5F9'}
                        strokeWidth={frac === 0 ? 1.5 : 1}
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="ui-monospace, monospace"
                      >
                        {fmtNum(val)}
                      </text>
                    </g>
                  );
                })}

                {/* Bars */}
                {analytics.barChartData.map((d, idx) => {
                  const h = Math.max(3, (d.count / barMaxVal) * innerH);
                  const x = padL + idx * slotW + (slotW - barW) / 2;
                  const y = padT + innerH - h;
                  const isHovered = hoveredBarIdx === idx;
                  const shortLabel = d.name.length > 16 ? `${d.name.slice(0, 15)}…` : d.name;

                  return (
                    <g
                      key={d.name}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredBarIdx(idx)}
                      onMouseLeave={() => setHoveredBarIdx(null)}
                    >
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx="6"
                        fill={isHovered ? '#1F9A8A' : '#2A7B6F'}
                        className="transition-colors duration-150"
                      />
                      <text
                        x={x + barW / 2}
                        y={y - 5}
                        textAnchor="middle"
                        fill={isHovered ? '#0F172A' : '#475569'}
                        fontSize="9.5"
                        fontWeight="700"
                        fontFamily="ui-monospace, monospace"
                      >
                        {fmtNum(d.count)}
                      </text>
                      <g transform={`translate(${x + barW / 2}, ${padT + innerH + 10})`}>
                        <text
                          transform="rotate(-45)"
                          textAnchor="end"
                          fill="#475569"
                          fontSize="10"
                          fontWeight="600"
                        >
                          {shortLabel}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Floating Hover Tooltip */}
              {hoveredBarIdx !== null && analytics.barChartData[hoveredBarIdx] && (
                <div className="mt-1 self-start inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs shadow-md">
                  <span className="font-bold">
                    {analytics.barChartData[hoveredBarIdx].name}
                  </span>
                  <span className="text-teal-300 font-mono tabular-nums font-bold">
                    {fmtNum(analytics.barChartData[hoveredBarIdx].count)} suara
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* B. Sisi Kanan — Grid 2x2 Kartu Grafik Donat Demografi */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
          <DonutCard
            title="Pendukung vs. Relawan"
            slices={[
              { label: 'Pendukung', value: analytics.totalPendukung, color: '#2563EB' },
              { label: 'Relawan', value: analytics.totalRelawanTeam, color: '#93C5FD' },
            ]}
          />
          <DonutCard
            title="Jenis Kelamin"
            slices={[
              { label: 'Laki-Laki', value: analytics.malePendukung, color: '#0D9488' },
              { label: 'Perempuan', value: analytics.femalePendukung, color: '#5EEAD4' },
            ]}
          />
          <DonutCard
            title="Kelompok Usia"
            slices={[
              { label: 'Usia < 30 Tahun', value: analytics.ageUnder30, color: '#EA580C' },
              { label: 'Usia >= 30 Tahun', value: analytics.age30Plus, color: '#FDBA74' },
            ]}
          />
          <DonutCard
            title="Sebaran Pekerjaan"
            slices={
              analytics.jobSlices.length > 0
                ? analytics.jobSlices
                : [{ label: 'Lainnya', value: 0, color: '#C4B5FD' }]
            }
          />
        </div>
      </section>

      {/* MODAL PENGATURAN TARGET & REAL COUNT (Khusus Superadmin / Admin Pusat) */}
      {configModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfigModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Atur Target &amp; Real Count
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Tersimpan terpusat di Firestore (settings/dashboard_targets)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfigModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup pengaturan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTargets} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Kandidat / Label Utama
                </label>
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={120}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target Suara Aman
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={draftTargetVotes}
                    onChange={(e) => setDraftTargetVotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Total DPT
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={draftTotalDpt}
                    onChange={(e) => setDraftTotalDpt(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Total TPS
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={draftTotalTps}
                    onChange={(e) => setDraftTotalTps(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftUseRealCount}
                    onChange={(e) => setDraftUseRealCount(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Aktifkan Mode Real Count C1 (gunakan angka paslon di bawah)
                  </span>
                </label>

                {draftUseRealCount && (
                  <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Suara Real Count C1
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draftRealCountVotes}
                          onChange={(e) => setDraftRealCountVotes(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          TPS Sudah Masuk
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={draftTpsReported}
                          onChange={(e) => setDraftTpsReported(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-slate-600">
                        Perbandingan Perolehan Suara Paslon
                      </p>
                      {draftPaslon.slice(0, 3).map((p, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={p.label}
                            onChange={(e) => {
                              const next = [...draftPaslon];
                              next[idx] = { ...next[idx], label: e.target.value };
                              setDraftPaslon(next);
                            }}
                            placeholder={`Paslon ${idx + 1}`}
                            className="col-span-7 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            value={p.votes}
                            onChange={(e) => {
                              const next = [...draftPaslon];
                              next[idx] = {
                                ...next[idx],
                                votes: Math.max(0, Number(e.target.value) || 0),
                              };
                              setDraftPaslon(next);
                            }}
                            className="col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono tabular-nums"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {configError && (
                <p className="text-xs font-semibold text-red-600">{configError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setConfigModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingConfig}
                  className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {isSavingConfig ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
