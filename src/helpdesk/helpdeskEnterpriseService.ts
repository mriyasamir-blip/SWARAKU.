import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, ensureFirebaseAuthSession } from '../lib/firebase';
import {
  HELPDESK_CATEGORIES,
  HELPDESK_QUICK_REPLIES,
  type AgentPortalSession,
  type AgentPresenceStatus,
  type HelpdeskAgent,
  type HelpdeskPriority,
  type HelpdeskQuickReply,
  type HelpdeskTicket,
} from './types';

export const ENTERPRISE_COLLECTIONS = {
  AUX_LOGS: 'helpdesk_aux_logs',
  SETTINGS: 'helpdesk_settings',
} as const;

export const GLOBAL_SETTINGS_DOC_ID = 'global';

export type AuxStatusCode =
  | 'READY'
  | 'ACW'
  | 'BREAK'
  | 'SHOLAT'
  | 'TOILET'
  | 'BRIEFING'
  | 'OFFLINE';

export interface AuxStatusOption {
  code: AuxStatusCode;
  label: string;
  shortLabel: string;
  description: string;
  dotColor: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  cardBorderActive: string;
  cardBgActive: string;
  presenceStatus: AgentPresenceStatus;
  countsAsNonReadyAux: boolean;
}

export const AUX_STATUS_OPTIONS: AuxStatusOption[] = [
  {
    code: 'READY',
    label: 'Ready / Online',
    shortLabel: 'Ready',
    description: 'Siap menerima chat & tiket baru secara otomatis',
    dotColor: '#10B981',
    pillBg: 'bg-emerald-50',
    pillText: 'text-emerald-800',
    pillBorder: 'border-emerald-200',
    cardBorderActive: 'border-emerald-500 ring-2 ring-emerald-500/20',
    cardBgActive: 'bg-emerald-50/70',
    presenceStatus: 'Online',
    countsAsNonReadyAux: false,
  },
  {
    code: 'ACW',
    label: 'ACW / Follow Up',
    shortLabel: 'ACW',
    description: 'Penanganan lanjutan tiket, catatan & pelaporan',
    dotColor: '#2563EB',
    pillBg: 'bg-blue-50',
    pillText: 'text-blue-800',
    pillBorder: 'border-blue-200',
    cardBorderActive: 'border-blue-500 ring-2 ring-blue-500/20',
    cardBgActive: 'bg-blue-50/70',
    presenceStatus: 'Busy',
    countsAsNonReadyAux: true,
  },
  {
    code: 'BREAK',
    label: 'Istirahat / Break',
    shortLabel: 'Break',
    description: 'Waktu istirahat atau makan siang terjadwal',
    dotColor: '#F97316',
    pillBg: 'bg-orange-50',
    pillText: 'text-orange-800',
    pillBorder: 'border-orange-200',
    cardBorderActive: 'border-orange-500 ring-2 ring-orange-500/20',
    cardBgActive: 'bg-orange-50/70',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'SHOLAT',
    label: 'Sholat / Ibadah',
    shortLabel: 'Sholat',
    description: 'Menunaikan waktu ibadah harian',
    dotColor: '#14B8A6',
    pillBg: 'bg-teal-50',
    pillText: 'text-teal-800',
    pillBorder: 'border-teal-200',
    cardBorderActive: 'border-teal-500 ring-2 ring-teal-500/20',
    cardBgActive: 'bg-teal-50/70',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'TOILET',
    label: 'Toilet',
    shortLabel: 'Toilet',
    description: 'Keperluan singkat di luar meja kerja',
    dotColor: '#EAB308',
    pillBg: 'bg-amber-50',
    pillText: 'text-amber-800',
    pillBorder: 'border-amber-200',
    cardBorderActive: 'border-amber-500 ring-2 ring-amber-500/20',
    cardBgActive: 'bg-amber-50/70',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'BRIEFING',
    label: 'Briefing / Coaching',
    shortLabel: 'Briefing',
    description: 'Sesi koordinasi tim, evaluasi, atau coaching SPV',
    dotColor: '#8B5CF6',
    pillBg: 'bg-violet-50',
    pillText: 'text-violet-800',
    pillBorder: 'border-violet-200',
    cardBorderActive: 'border-violet-500 ring-2 ring-violet-500/20',
    cardBgActive: 'bg-violet-50/70',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'OFFLINE',
    label: 'Offline / Selesai Shift',
    shortLabel: 'Offline',
    description: 'Tidak bertugas atau telah menyelesaikan shift',
    dotColor: '#64748B',
    pillBg: 'bg-slate-100',
    pillText: 'text-slate-700',
    pillBorder: 'border-slate-300',
    cardBorderActive: 'border-slate-500 ring-2 ring-slate-400/25',
    cardBgActive: 'bg-slate-100',
    presenceStatus: 'Offline',
    countsAsNonReadyAux: false,
  },
];

export function getAuxStatusOption(code?: string | null): AuxStatusOption {
  const norm = String(code || '').trim().toUpperCase();
  return (
    AUX_STATUS_OPTIONS.find((opt) => opt.code === norm) ||
    AUX_STATUS_OPTIONS[0]
  );
}

export function deriveAuxCodeFromAgent(
  agent?: Partial<HelpdeskAgent> & { currentAuxStatus?: string | null }
): AuxStatusCode {
  if (agent?.currentAuxStatus) {
    const found = AUX_STATUS_OPTIONS.find(
      (o) => o.code === String(agent.currentAuxStatus).toUpperCase()
    );
    if (found) return found.code;
  }
  switch (agent?.presenceStatus) {
    case 'Busy':
      return 'ACW';
    case 'AUX':
      return 'BREAK';
    case 'Offline':
      return 'OFFLINE';
    default:
      return 'READY';
  }
}

export interface HelpdeskAuxLog {
  id: string;
  agentId: string;
  agentName: string;
  agentEmail: string;
  statusCode: AuxStatusCode;
  statusLabel: string;
  startedAtMs: number;
  endedAtMs: number | null;
  durationMs: number;
  note: string;
  dateKey: string;
}

export interface HelpdeskGroupConfig {
  id: string;
  name: string;
  description: string;
}

export interface HelpdeskSettingsConfig {
  workspaceName: string;
  operatingHours: string;
  enabledChannels: {
    website: boolean;
    apps: boolean;
    pusat: boolean;
    email: boolean;
  };
  autoAssignEnabled: boolean;
  antiClaimLockEnabled: boolean;
  welcomeMessage: string;
  quickReplies: HelpdeskQuickReply[];
  categories: string[];
  slaTargets: {
    frtMinutes: number;
    artMinutes: number;
    htMinutes: number;
    dueHoursByPriority: Record<HelpdeskPriority, number>;
  };
  groups: HelpdeskGroupConfig[];
  activeAuxCodes: AuxStatusCode[];
  dailyAuxLimitMinutes: number;
  updatedAt?: string;
}

export const DEFAULT_HELPDESK_SETTINGS: HelpdeskSettingsConfig = {
  workspaceName: 'SWARAKU Helpdesk',
  operatingHours: 'Senin–Minggu, 07:00–22:00 WIB (24/7 Hari-H)',
  enabledChannels: {
    website: true,
    apps: true,
    pusat: true,
    email: true,
  },
  autoAssignEnabled: true,
  antiClaimLockEnabled: true,
  welcomeMessage:
    'Halo! Terima kasih telah menghubungi Layanan Helpdesk SWARAKU. Tim kami siap membantu Anda.',
  quickReplies: HELPDESK_QUICK_REPLIES,
  categories: [...HELPDESK_CATEGORIES],
  slaTargets: {
    frtMinutes: 5,
    artMinutes: 3,
    htMinutes: 15,
    dueHoursByPriority: {
      Urgent: 1,
      High: 3,
      Normal: 8,
      Low: 24,
    },
  },
  groups: [
    {
      id: 'grp-l1',
      name: 'L1 Teknis',
      description: 'Penanganan awal Live Chat, login, dan pertanyaan umum.',
    },
    {
      id: 'grp-l2',
      name: 'L2 Eskalasi',
      description: 'Investigasi lanjutan data DPT, verifikasi e-KTP & approval.',
    },
    {
      id: 'grp-cc',
      name: 'Command Center',
      description: 'Koordinasi cepat Hari-H dan eskalasi strategis SPV/Admin.',
    },
  ],
  activeAuxCodes: ['READY', 'ACW', 'BREAK', 'SHOLAT', 'TOILET', 'BRIEFING', 'OFFLINE'],
  dailyAuxLimitMinutes: 75,
};

export function getTodayDateKey(ms: number = Date.now()): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatStopwatch(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function formatMinutesLabel(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs > 0 && mins > 0) return `${hrs}j ${mins}m`;
  if (hrs > 0) return `${hrs}j`;
  return `${mins}m`;
}

export function getUserInitials(name?: string | null): string {
  const clean = String(name || '').trim();
  if (!clean) return 'SW';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isHelpdeskSupervisorOrAdminRole(role?: string | null): boolean {
  const norm = String(role || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  return (
    norm === 'helpdeskspv' ||
    norm === 'supervisor' ||
    norm === 'helpdeskadmin' ||
    norm === 'superadmin' ||
    norm === 'admin'
  );
}

export type PlatformSourceKey =
  | 'Live Chat Website'
  | 'Helpdesk Apps'
  | 'Helpdesk Pusat'
  | 'Email';

export function getTicketPlatformSource(
  ticket: HelpdeskTicket & { channel?: string }
): PlatformSourceKey {
  const rawChannel = String(ticket.channel || '').trim().toLowerCase();
  if (rawChannel === 'email') return 'Email';
  const tagsJoined = (ticket.tags || []).join(' ').toLowerCase();
  const msg = String(ticket.initialMessage || '').toLowerCase();
  if (tagsJoined.includes('pusat') || msg.includes('[pusat]')) return 'Helpdesk Pusat';
  if (tagsJoined.includes('apps') || tagsJoined.includes('lapangan') || msg.includes('[apps]')) {
    return 'Helpdesk Apps';
  }
  if (tagsJoined.includes('email')) return 'Email';
  return 'Live Chat Website';
}

export type DisplayTicketStatus =
  | 'NEW'
  | 'OPEN'
  | 'IN PROGRESS'
  | 'PENDING'
  | 'ESCALATED'
  | 'SOLVED'
  | 'CLOSED';

export function getDisplayTicketStatus(ticket: HelpdeskTicket): {
  label: DisplayTicketStatus;
  badgeClass: string;
} {
  if (ticket.status === 'RESOLVED') {
    const isClosed = Boolean(ticket.csatRating) || (Date.now() - (ticket.resolvedAtMs || ticket.updatedAtMs) > 1000 * 60 * 60 * 24);
    return isClosed
      ? { label: 'CLOSED', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' }
      : { label: 'SOLVED', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (ticket.status === 'ESCALATED') {
    return { label: 'ESCALATED', badgeClass: 'bg-purple-50 text-purple-700 border-purple-200' };
  }
  if (ticket.status === 'PENDING') {
    return { label: 'PENDING', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  if (ticket.status === 'IN_PROGRESS') {
    return { label: 'IN PROGRESS', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  if (!ticket.assignedAgentId) {
    return { label: 'NEW', badgeClass: 'bg-sky-50 text-sky-700 border-sky-200' };
  }
  return { label: 'OPEN', badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
}

export function getDisplayPriority(priority: HelpdeskPriority): {
  label: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  badgeClass: string;
} {
  switch (priority) {
    case 'Urgent':
      return { label: 'URGENT', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'High':
      return { label: 'HIGH', badgeClass: 'bg-orange-50 text-orange-700 border-orange-200' };
    case 'Low':
      return { label: 'LOW', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' };
    default:
      return { label: 'MEDIUM', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
}

export function getTicketDueInfo(
  ticket: HelpdeskTicket,
  settings: HelpdeskSettingsConfig,
  nowMs: number = Date.now()
): { dueAtMs: number; state: 'done' | 'safe' | 'warning' | 'breach'; label: string } {
  const hours = settings.slaTargets.dueHoursByPriority[ticket.priority] ?? 8;
  const dueAtMs = ticket.createdAtMs + hours * 3600 * 1000;
  if (ticket.status === 'RESOLVED') {
    return {
      dueAtMs,
      state: 'done',
      label: new Date(ticket.resolvedAtMs || ticket.updatedAtMs).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
      }),
    };
  }
  const remainMs = dueAtMs - nowMs;
  if (remainMs <= 0) {
    return {
      dueAtMs,
      state: 'breach',
      label: `Lewat ${formatMinutesLabel(Math.abs(remainMs) / 60000)}`,
    };
  }
  if (remainMs <= 30 * 60 * 1000) {
    return {
      dueAtMs,
      state: 'warning',
      label: `Sisa ${formatMinutesLabel(remainMs / 60000)}`,
    };
  }
  return {
    dueAtMs,
    state: 'safe',
    label: new Date(dueAtMs).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  if (typeof window === 'undefined') return;
  const escapeCell = (v: string | number | null | undefined) => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function subscribeAuxLogs(
  onUpdate: (logs: HelpdeskAuxLog[]) => void
): Unsubscribe {
  let unsub: Unsubscribe = () => {};
  let cancelled = false;

  void ensureFirebaseAuthSession().then((user) => {
    if (cancelled) return;
    if (!user && !auth.currentUser) {
      console.error(
        `[Helpdesk Firestore Error] Sesi Firebase Auth belum aktif untuk membaca koleksi "${ENTERPRISE_COLLECTIONS.AUX_LOGS}". Menggunakan daftar kosong sementara.`
      );
      onUpdate([]);
      return;
    }
    unsub = onSnapshot(
      collection(db, ENTERPRISE_COLLECTIONS.AUX_LOGS),
      (snap) => {
        const list: HelpdeskAuxLog[] = [];
        snap.forEach((d) => {
          const raw = d.data() as Partial<HelpdeskAuxLog>;
          if (!raw.agentId || !raw.startedAtMs) return;
          list.push({
            id: raw.id || d.id,
            agentId: raw.agentId,
            agentName: raw.agentName || 'Agent',
            agentEmail: raw.agentEmail || '',
            statusCode: (raw.statusCode as AuxStatusCode) || 'READY',
            statusLabel: raw.statusLabel || getAuxStatusOption(raw.statusCode).label,
            startedAtMs: Number(raw.startedAtMs),
            endedAtMs: raw.endedAtMs ? Number(raw.endedAtMs) : null,
            durationMs: Number(raw.durationMs || 0),
            note: String(raw.note || ''),
            dateKey: raw.dateKey || getTodayDateKey(Number(raw.startedAtMs)),
          });
        });
        list.sort((a, b) => b.startedAtMs - a.startedAtMs);
        onUpdate(list);
      },
      (err) => {
        console.error(
          `[Helpdesk Firestore Permission/Listener Error] collection="${ENTERPRISE_COLLECTIONS.AUX_LOGS}":`,
          err
        );
        onUpdate([]);
      }
    );
  });

  return () => {
    cancelled = true;
    unsub();
  };
}

export async function switchAgentAuxStatus(input: {
  session: AgentPortalSession;
  nextCode: AuxStatusCode;
  note?: string;
  activeLog?: HelpdeskAuxLog | null;
}): Promise<HelpdeskAuxLog> {
  await ensureFirebaseAuthSession();
  const nowMs = Date.now();
  const opt = getAuxStatusOption(input.nextCode);

  // Close previous active log if open
  if (input.activeLog && !input.activeLog.endedAtMs) {
    try {
      const durationMs = Math.max(0, nowMs - input.activeLog.startedAtMs);
      await updateDoc(
        doc(db, ENTERPRISE_COLLECTIONS.AUX_LOGS, input.activeLog.id),
        {
          endedAtMs: nowMs,
          durationMs,
        }
      );
    } catch (err) {
      console.warn('[Helpdesk] Close previous AUX log notice:', err);
    }
  }

  // Create new log doc
  const logId = `aux_${input.session.id}_${nowMs}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const newLog: HelpdeskAuxLog = {
    id: logId,
    agentId: input.session.id,
    agentName: input.session.nama,
    agentEmail: input.session.email || '',
    statusCode: input.nextCode,
    statusLabel: opt.label,
    startedAtMs: nowMs,
    endedAtMs: null,
    durationMs: 0,
    note: String(input.note || '').trim().slice(0, 280),
    dateKey: getTodayDateKey(nowMs),
  };

  try {
    await setDoc(doc(db, ENTERPRISE_COLLECTIONS.AUX_LOGS, logId), newLog);
  } catch (err) {
    console.error(
      `[Helpdesk Firestore Write Error] collection="${ENTERPRISE_COLLECTIONS.AUX_LOGS}":`,
      err
    );
    throw err;
  }

  // Update helpdesk_agents doc (only if agent account belongs to helpdesk_agents)
  try {
    await updateDoc(doc(db, 'helpdesk_agents', input.session.id), {
      presenceStatus: opt.presenceStatus,
      presenceUpdatedAtMs: nowMs,
      currentAuxStatus: input.nextCode,
      auxChangedAt: nowMs,
      auxNote: newLog.note || null,
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch {
    // Fallback for older deployed rules that don't yet include currentAuxStatus
    try {
      await updateDoc(doc(db, 'helpdesk_agents', input.session.id), {
        presenceStatus: opt.presenceStatus,
        presenceUpdatedAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      });
    } catch {
      // Ignore if session is a non-helpdesk_agents super_admin account
    }
  }

  return newLog;
}

export function subscribeHelpdeskSettings(
  onUpdate: (settings: HelpdeskSettingsConfig) => void
): Unsubscribe {
  let unsub: Unsubscribe = () => {};
  let cancelled = false;

  void ensureFirebaseAuthSession().then((user) => {
    if (cancelled) return;
    if (!user && !auth.currentUser) {
      console.error(
        `[Helpdesk Firestore Error] Sesi Firebase Auth belum aktif untuk membaca koleksi "${ENTERPRISE_COLLECTIONS.SETTINGS}". Menggunakan pengaturan bawaan.`
      );
      onUpdate(DEFAULT_HELPDESK_SETTINGS);
      return;
    }
    unsub = onSnapshot(
      doc(db, ENTERPRISE_COLLECTIONS.SETTINGS, GLOBAL_SETTINGS_DOC_ID),
      (snap) => {
        if (!snap.exists()) {
          onUpdate(DEFAULT_HELPDESK_SETTINGS);
          return;
        }
        const data = snap.data() as Partial<HelpdeskSettingsConfig>;
        onUpdate({
          ...DEFAULT_HELPDESK_SETTINGS,
          ...data,
          enabledChannels: {
            ...DEFAULT_HELPDESK_SETTINGS.enabledChannels,
            ...(data.enabledChannels || {}),
          },
          slaTargets: {
            ...DEFAULT_HELPDESK_SETTINGS.slaTargets,
            ...(data.slaTargets || {}),
            dueHoursByPriority: {
              ...DEFAULT_HELPDESK_SETTINGS.slaTargets.dueHoursByPriority,
              ...(data.slaTargets?.dueHoursByPriority || {}),
            },
          },
          quickReplies:
            Array.isArray(data.quickReplies) && data.quickReplies.length > 0
              ? data.quickReplies
              : DEFAULT_HELPDESK_SETTINGS.quickReplies,
          categories:
            Array.isArray(data.categories) && data.categories.length > 0
              ? data.categories
              : DEFAULT_HELPDESK_SETTINGS.categories,
          groups:
            Array.isArray(data.groups) && data.groups.length > 0
              ? data.groups
              : DEFAULT_HELPDESK_SETTINGS.groups,
          activeAuxCodes:
            Array.isArray(data.activeAuxCodes) && data.activeAuxCodes.length > 0
              ? data.activeAuxCodes
              : DEFAULT_HELPDESK_SETTINGS.activeAuxCodes,
        });
      },
      (err) => {
        console.error(
          `[Helpdesk Firestore Permission/Listener Error] collection="${ENTERPRISE_COLLECTIONS.SETTINGS}":`,
          err
        );
        onUpdate(DEFAULT_HELPDESK_SETTINGS);
      }
    );
  });

  return () => {
    cancelled = true;
    unsub();
  };
}

export async function saveHelpdeskSettings(
  settings: HelpdeskSettingsConfig
): Promise<void> {
  await ensureFirebaseAuthSession();
  try {
    await setDoc(
      doc(db, ENTERPRISE_COLLECTIONS.SETTINGS, GLOBAL_SETTINGS_DOC_ID),
      {
        ...settings,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    console.error(
      `[Helpdesk Firestore Write Error] collection="${ENTERPRISE_COLLECTIONS.SETTINGS}":`,
      err
    );
    throw err;
  }
}
