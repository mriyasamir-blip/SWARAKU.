import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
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
  AGENT_STATUS: 'helpdesk_agent_status',
  AUX_LOGS: 'helpdesk_aux_logs',
  SETTINGS: 'helpdesk_settings',
} as const;

export function getSafeAgentId(user: {
  id?: string | null;
  email?: string | null;
  nama?: string | null;
  name?: string | null;
}): string {
  const raw = String(user.id || user.email || user.nama || user.name || 'agent');
  return raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
}

export interface HelpdeskAgentLiveStatus {
  agentId: string;
  agentName: string;
  agentEmail: string;
  role: string;
  currentAuxStatus: AuxStatusCode;
  auxNote: string;
  auxChangedAtMs: number;
}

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
    label: 'Ready',
    shortLabel: 'Ready',
    description: 'Siap layani chat & tiket',
    dotColor: '#10B981',
    pillBg: 'bg-emerald-50',
    pillText: 'text-emerald-800',
    pillBorder: 'border-emerald-200',
    cardBorderActive: 'border-emerald-500 ring-2 ring-emerald-500/30',
    cardBgActive: 'bg-emerald-50/80',
    presenceStatus: 'Online',
    countsAsNonReadyAux: false,
  },
  {
    code: 'ACW',
    label: 'ACW / Follow Up',
    shortLabel: 'ACW',
    description: 'Penanganan lanjutan tiket & catatan',
    dotColor: '#2563EB',
    pillBg: 'bg-blue-50',
    pillText: 'text-blue-800',
    pillBorder: 'border-blue-200',
    cardBorderActive: 'border-blue-500 ring-2 ring-blue-500/30',
    cardBgActive: 'bg-blue-50/80',
    presenceStatus: 'Busy',
    countsAsNonReadyAux: true,
  },
  {
    code: 'BREAK',
    label: 'Istirahat',
    shortLabel: 'Istirahat',
    description: 'Waktu istirahat atau makan siang terjadwal',
    dotColor: '#F97316',
    pillBg: 'bg-orange-50',
    pillText: 'text-orange-800',
    pillBorder: 'border-orange-200',
    cardBorderActive: 'border-orange-500 ring-2 ring-orange-500/30',
    cardBgActive: 'bg-orange-50/80',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'SHOLAT',
    label: 'Sholat',
    shortLabel: 'Sholat',
    description: 'Menunaikan waktu ibadah harian',
    dotColor: '#14B8A6',
    pillBg: 'bg-teal-50',
    pillText: 'text-teal-800',
    pillBorder: 'border-teal-200',
    cardBorderActive: 'border-teal-500 ring-2 ring-teal-500/30',
    cardBgActive: 'bg-teal-50/80',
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
    cardBorderActive: 'border-amber-500 ring-2 ring-amber-500/30',
    cardBgActive: 'bg-amber-50/80',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'BRIEFING',
    label: 'Briefing',
    shortLabel: 'Briefing',
    description: 'Sesi koordinasi tim atau coaching SPV',
    dotColor: '#8B5CF6',
    pillBg: 'bg-violet-50',
    pillText: 'text-violet-800',
    pillBorder: 'border-violet-200',
    cardBorderActive: 'border-violet-500 ring-2 ring-violet-500/30',
    cardBgActive: 'bg-violet-50/80',
    presenceStatus: 'AUX',
    countsAsNonReadyAux: true,
  },
  {
    code: 'OFFLINE',
    label: 'Offline',
    shortLabel: 'Offline',
    description: 'Tidak bertugas / selesai shift',
    dotColor: '#64748B',
    pillBg: 'bg-slate-100',
    pillText: 'text-slate-700',
    pillBorder: 'border-slate-300',
    cardBorderActive: 'border-slate-500 ring-2 ring-slate-400/35',
    cardBgActive: 'bg-slate-100',
    presenceStatus: 'Offline',
    countsAsNonReadyAux: false,
  },
];

export function getAuxStatusOption(code?: string | null): AuxStatusOption {
  const norm = String(code || '').trim().toUpperCase();
  if (!norm) return AUX_STATUS_OPTIONS[0];
  const byCode = AUX_STATUS_OPTIONS.find((opt) => opt.code === norm);
  if (byCode) return byCode;
  if (norm.includes('READY') || norm.includes('ONLINE')) return AUX_STATUS_OPTIONS[0];
  if (norm.includes('ACW') || norm.includes('FOLLOW')) return AUX_STATUS_OPTIONS[1];
  if (norm.includes('BREAK') || norm.includes('ISTIRAHAT')) return AUX_STATUS_OPTIONS[2];
  if (norm.includes('SHOLAT') || norm.includes('IBADAH')) return AUX_STATUS_OPTIONS[3];
  if (norm.includes('TOILET')) return AUX_STATUS_OPTIONS[4];
  if (norm.includes('BRIEFING') || norm.includes('COACHING')) return AUX_STATUS_OPTIONS[5];
  if (norm.includes('OFFLINE')) return AUX_STATUS_OPTIONS[6];
  return AUX_STATUS_OPTIONS[0];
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

export function subscribeAgentLiveStatuses(
  onUpdate: (statuses: HelpdeskAgentLiveStatus[]) => void
): Unsubscribe {
  let unsub: Unsubscribe = () => {};
  let cancelled = false;

  void ensureFirebaseAuthSession().then((user) => {
    if (cancelled) return;
    if (!user && !auth.currentUser) {
      console.error(
        `[Helpdesk Firestore Error] Sesi Firebase Auth belum aktif untuk membaca koleksi "${ENTERPRISE_COLLECTIONS.AGENT_STATUS}".`
      );
      onUpdate([]);
      return;
    }
    unsub = onSnapshot(
      collection(db, ENTERPRISE_COLLECTIONS.AGENT_STATUS),
      (snap) => {
        const list: HelpdeskAgentLiveStatus[] = [];
        snap.forEach((d) => {
          const raw = d.data() as Record<string, unknown>;
          const opt = getAuxStatusOption(
            typeof raw.currentAuxStatus === 'string' ? raw.currentAuxStatus : 'READY'
          );
          const tsObj = raw.auxChangedAt as { toMillis?: () => number } | undefined;
          const auxChangedAtMs =
            typeof raw.auxChangedAtMs === 'number' && raw.auxChangedAtMs > 0
              ? raw.auxChangedAtMs
              : typeof tsObj?.toMillis === 'function'
                ? tsObj.toMillis()
                : Date.now();
          list.push({
            agentId: String(raw.agentId || d.id),
            agentName: String(raw.agentName || 'Agent'),
            agentEmail: String(raw.agentEmail || ''),
            role: String(raw.role || 'Agent'),
            currentAuxStatus: opt.code,
            auxNote: String(raw.auxNote || ''),
            auxChangedAtMs,
          });
        });
        list.sort((a, b) => b.auxChangedAtMs - a.auxChangedAtMs);
        onUpdate(list);
      },
      (err) => {
        console.error(
          `[Helpdesk Firestore Permission/Listener Error] collection="${ENTERPRISE_COLLECTIONS.AGENT_STATUS}":`,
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
          const raw = d.data() as Record<string, unknown>;
          if (!raw.agentId) return;
          const startedTs = raw.startedAt as { toMillis?: () => number } | undefined;
          const endedTs = raw.endedAt as { toMillis?: () => number } | undefined;
          const startedAtMs =
            typeof raw.startedAtMs === 'number' && raw.startedAtMs > 0
              ? raw.startedAtMs
              : typeof startedTs?.toMillis === 'function'
                ? startedTs.toMillis()
                : Date.now();
          const endedAtMs =
            typeof raw.endedAtMs === 'number' && raw.endedAtMs > 0
              ? raw.endedAtMs
              : typeof endedTs?.toMillis === 'function'
                ? endedTs.toMillis()
                : null;
          const durationMs =
            typeof raw.durationMs === 'number' && raw.durationMs > 0
              ? raw.durationMs
              : typeof raw.durationSeconds === 'number' && raw.durationSeconds > 0
                ? raw.durationSeconds * 1000
                : 0;
          const opt = getAuxStatusOption(
            String(raw.statusCode || raw.status || 'READY')
          );
          list.push({
            id: String(raw.id || d.id),
            agentId: String(raw.agentId),
            agentName: String(raw.agentName || 'Agent'),
            agentEmail: String(raw.agentEmail || ''),
            statusCode: opt.code,
            statusLabel: String(raw.statusLabel || raw.status || opt.label),
            startedAtMs,
            endedAtMs,
            durationMs,
            note: String(raw.note || ''),
            dateKey: String(raw.dateKey || getTodayDateKey(startedAtMs)),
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
  startedAtMsOverride?: number;
}): Promise<HelpdeskAuxLog> {
  const user = await ensureFirebaseAuthSession();
  if (!user && !auth.currentUser) {
    throw new Error(
      'Sesi Firebase Auth belum aktif. Pastikan Anonymous Sign-In aktif di Firebase Console.'
    );
  }

  const nowMs = input.startedAtMsOverride || Date.now();
  const opt = getAuxStatusOption(input.nextCode);
  const safeAgentId = getSafeAgentId(input.session);
  const cleanNote = String(input.note || '').trim().slice(0, 280);

  // 1. Write live Agent status using setDoc(..., { merge: true }) -> anti "No document to update"
  try {
    await setDoc(
      doc(db, ENTERPRISE_COLLECTIONS.AGENT_STATUS, safeAgentId),
      {
        agentId: safeAgentId,
        agentName: input.session.nama || input.session.email || 'Agent',
        agentEmail: input.session.email || '',
        role: input.session.role || 'agent',
        currentAuxStatus: opt.label,
        currentAuxCode: opt.code,
        auxNote: cleanNote,
        auxChangedAt: serverTimestamp(),
        auxChangedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.error(
      `[Helpdesk Firestore Write Error] collection="${ENTERPRISE_COLLECTIONS.AGENT_STATUS}":`,
      err
    );
    throw err;
  }

  // 2. Close previous open log in helpdesk_aux_logs (if exists)
  if (input.activeLog && !input.activeLog.endedAtMs) {
    try {
      const durationMs = Math.max(0, nowMs - input.activeLog.startedAtMs);
      const durationSeconds = Math.floor(durationMs / 1000);
      await updateDoc(
        doc(db, ENTERPRISE_COLLECTIONS.AUX_LOGS, input.activeLog.id),
        {
          endedAt: serverTimestamp(),
          endedAtMs: nowMs,
          durationSeconds,
          durationMs,
        }
      );
    } catch (err) {
      console.error(
        `[Helpdesk Firestore Close Log Error] collection="${ENTERPRISE_COLLECTIONS.AUX_LOGS}":`,
        err
      );
    }
  }

  // 3. Add new session log document via addDoc
  const newLogPayload = {
    agentId: safeAgentId,
    agentName: input.session.nama || input.session.email || 'Agent',
    agentEmail: input.session.email || '',
    status: opt.label,
    statusCode: opt.code,
    statusLabel: opt.label,
    note: cleanNote,
    dateKey: getTodayDateKey(nowMs),
    startedAt: serverTimestamp(),
    startedAtMs: nowMs,
    endedAt: null,
    endedAtMs: null,
    durationSeconds: 0,
    durationMs: 0,
  };

  let createdId = `aux_${safeAgentId}_${nowMs}`;
  try {
    const ref = await addDoc(
      collection(db, ENTERPRISE_COLLECTIONS.AUX_LOGS),
      newLogPayload
    );
    createdId = ref.id;
  } catch (err) {
    console.error(
      `[Helpdesk Firestore Write Error] collection="${ENTERPRISE_COLLECTIONS.AUX_LOGS}":`,
      err
    );
    throw err;
  }

  // 4. Best-effort sync to legacy helpdesk_agents doc (non-fatal)
  try {
    await setDoc(
      doc(db, 'helpdesk_agents', input.session.id),
      {
        presenceStatus: opt.presenceStatus,
        presenceUpdatedAtMs: nowMs,
        currentAuxStatus: opt.code,
        auxChangedAt: nowMs,
        auxNote: cleanNote || null,
        updatedAt: new Date(nowMs).toISOString(),
      },
      { merge: true }
    );
  } catch {
    // Non-fatal: primary live status is stored in helpdesk_agent_status
  }

  return {
    id: createdId,
    agentId: safeAgentId,
    agentName: newLogPayload.agentName,
    agentEmail: newLogPayload.agentEmail,
    statusCode: opt.code,
    statusLabel: opt.label,
    startedAtMs: nowMs,
    endedAtMs: null,
    durationMs: 0,
    note: cleanNote,
    dateKey: newLogPayload.dateKey,
  };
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
