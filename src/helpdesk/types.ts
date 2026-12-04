export type HelpdeskCategory =
  | 'Teknis Aplikasi'
  | 'Akun & Approval'
  | 'Data/KTP'
  | 'Aspirasi/Umum';

export type HelpdeskPriority = 'Low' | 'Normal' | 'High' | 'Urgent';

export type HelpdeskTicketStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'PENDING'
  | 'ESCALATED'
  | 'RESOLVED';

export type AgentPresenceStatus = 'Online' | 'Busy' | 'AUX' | 'Offline';

export type AgentAccountStatus = 'Aktif' | 'Nonaktif';

export type HelpdeskMessageVisibility = 'public' | 'internal_note' | 'system';

export type HelpdeskSenderType = 'visitor' | 'agent' | 'system';

export interface HelpdeskAgent {
  id: string;
  role: 'agent';
  nama: string;
  username: string;
  email: string;
  password: string;
  status: AgentAccountStatus;
  isGlobal: boolean;
  assignedProvinces: string[];
  assignedCities: string[];
  assignedDistricts: string[];
  maxConcurrentTickets: number;
  presenceStatus: AgentPresenceStatus;
  autoAssignEnabled: boolean;
  activeTicketCount: number;
  lastAssignedAtMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgentPortalSession {
  id: string;
  role: 'agent' | 'admin' | 'super_admin';
  nama: string;
  username: string;
  email: string;
  isGlobal: boolean;
  assignedProvinces: string[];
  assignedCities: string[];
  assignedDistricts: string[];
  maxConcurrentTickets: number;
  presenceStatus: AgentPresenceStatus;
  autoAssignEnabled: boolean;
}

export interface HelpdeskTicket {
  id: string;
  ticketNumber: string;
  sessionToken: string;
  reporterName: string;
  reporterWhatsapp: string;
  provinsi: string;
  kota: string;
  kecamatan: string;
  category: HelpdeskCategory;
  priority: HelpdeskPriority;
  status: HelpdeskTicketStatus;
  tags: string[];
  initialMessage: string;
  lastMessagePreview: string;
  lastMessageSender: HelpdeskSenderType;
  unreadByAgent: number;
  unreadByVisitor: number;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  escalatedReason: string | null;
  escalatedBy: string | null;
  resolutionSummary: string | null;
  csatRating: number | null;
  csatComment: string | null;
  createdAtMs: number;
  firstResponseAtMs: number | null;
  resolvedAtMs: number | null;
  updatedAtMs: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface HelpdeskMessage {
  id: string;
  ticketId: string;
  senderType: HelpdeskSenderType;
  senderId?: string | null;
  senderName: string;
  visibility: HelpdeskMessageVisibility;
  text: string;
  createdAtMs: number;
  createdAt?: string;
}

export interface HelpdeskAuditLog {
  id: string;
  ticketId: string;
  action: string;
  actorId?: string | null;
  actorName: string;
  actorRole?: string | null;
  detail: string;
  createdAtMs: number;
  createdAt?: string;
}

export interface HelpdeskQuickReply {
  command: string;
  label: string;
  body: string;
}

export const HELPDESK_CATEGORIES: HelpdeskCategory[] = [
  'Teknis Aplikasi',
  'Akun & Approval',
  'Data/KTP',
  'Aspirasi/Umum',
];

export const HELPDESK_PRIORITIES: HelpdeskPriority[] = [
  'Low',
  'Normal',
  'High',
  'Urgent',
];

export const HELPDESK_QUICK_REPLIES: HelpdeskQuickReply[] = [
  {
    command: '/salam',
    label: 'Salam Pembuka',
    body: 'Halo Bapak/Ibu, terima kasih telah menghubungi Helpdesk SWARAKU. Saya siap membantu kendala Anda hari ini.',
  },
  {
    command: '/tunggu',
    label: 'Mohon Tunggu',
    body: 'Baik, mohon tunggu sebentar ya. Saya sedang memeriksa data dan detail laporan Anda di sistem.',
  },
  {
    command: '/proses',
    label: 'Sedang Diproses',
    body: 'Laporan Anda sudah kami verifikasi dan saat ini sedang dalam proses tindak lanjut oleh tim terkait.',
  },
  {
    command: '/selesai',
    label: 'Konfirmasi Selesai',
    body: 'Kendala Anda telah berhasil kami selesaikan. Apakah masih ada hal lain yang bisa kami bantu sebelum tiket ini kami tutup?',
  },
];

export const PRESET_HELPDESK_AGENTS: HelpdeskAgent[] = [
  {
    id: 'agent-jaksel-01',
    role: 'agent',
    nama: 'Raka Pratama',
    username: 'agent.jaksel',
    email: 'raka.agent@swaraku.online',
    password: 'agent123',
    status: 'Aktif',
    isGlobal: false,
    assignedProvinces: ['DKI Jakarta'],
    assignedCities: ['Jakarta Selatan'],
    assignedDistricts: ['Cilandak', 'Kebayoran Baru', 'Tebet', 'Pasar Minggu'],
    maxConcurrentTickets: 5,
    presenceStatus: 'Online',
    autoAssignEnabled: true,
    activeTicketCount: 0,
    lastAssignedAtMs: 0,
    createdAt: '2026-01-10T08:00:00.000Z',
    updatedAt: '2026-01-10T08:00:00.000Z',
  },
  {
    id: 'agent-global-01',
    role: 'agent',
    nama: 'Nadia Kusuma',
    username: 'agent.global',
    email: 'nadia.agent@swaraku.online',
    password: 'agent123',
    status: 'Aktif',
    isGlobal: true,
    assignedProvinces: [],
    assignedCities: [],
    assignedDistricts: [],
    maxConcurrentTickets: 5,
    presenceStatus: 'Online',
    autoAssignEnabled: true,
    activeTicketCount: 0,
    lastAssignedAtMs: 0,
    createdAt: '2026-01-10T08:05:00.000Z',
    updatedAt: '2026-01-10T08:05:00.000Z',
  },
];

export const VISITOR_SESSION_STORAGE_KEY = 'swaraku_helpdesk_visitor_session_v1';
export const AGENT_SESSION_STORAGE_KEY = 'swaraku_helpdesk_agent_session_v1';

export interface VisitorChatSession {
  ticketId: string;
  ticketNumber: string;
  sessionToken: string;
  reporterName: string;
  reporterWhatsapp: string;
  kota: string;
  kecamatan: string;
}

function normRegion(value?: string | null): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^(kota\s+adm\.?|kota\s+administrasi|kota|kab\.?|kabupaten|kec\.?|kecamatan|prov\.?|provinsi)\s+/i, '')
    .replace(/\s+/g, ' ');
}

/**
 * Returns regional match score:
 * 3 = Kecamatan match, 2 = Kota match, 1 = Provinsi match, 0 = no regional match.
 */
export function getAgentRegionalMatchScore(
  agent: Pick<HelpdeskAgent, 'isGlobal' | 'assignedProvinces' | 'assignedCities' | 'assignedDistricts'>,
  wilayah: { provinsi?: string; kota?: string; kecamatan?: string }
): number {
  const nKec = normRegion(wilayah.kecamatan);
  const nKota = normRegion(wilayah.kota);
  const nProv = normRegion(wilayah.provinsi);

  if (
    nKec &&
    (agent.assignedDistricts || []).some((d) => normRegion(d) === nKec)
  ) {
    return 3;
  }
  if (
    nKota &&
    (agent.assignedCities || []).some((c) => normRegion(c) === nKota)
  ) {
    return 2;
  }
  if (
    nProv &&
    (agent.assignedProvinces || []).some((p) => normRegion(p) === nProv)
  ) {
    return 1;
  }
  return 0;
}

export function doesTicketMatchAgentScope(
  session: Pick<AgentPortalSession, 'isGlobal' | 'assignedProvinces' | 'assignedCities' | 'assignedDistricts'>,
  ticket: Pick<HelpdeskTicket, 'provinsi' | 'kota' | 'kecamatan'>
): boolean {
  if (session.isGlobal) return true;
  return getAgentRegionalMatchScore(session, ticket) > 0;
}

export type SlaSeverity = 'normal' | 'warning' | 'breach';

export function getTicketSlaSeverity(
  ticket: Pick<HelpdeskTicket, 'status' | 'createdAtMs'>,
  nowMs: number = Date.now()
): SlaSeverity {
  if (ticket.status !== 'OPEN') return 'normal';
  const elapsedMin = (nowMs - ticket.createdAtMs) / 60000;
  if (elapsedMin >= 15) return 'breach';
  if (elapsedMin >= 5) return 'warning';
  return 'normal';
}

export function formatDurationShort(ms: number | null | undefined): string {
  if (ms == null || ms < 0 || !Number.isFinite(ms)) return '-';
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}j ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}d`;
  return `${secs}d`;
}

export function formatWaitClock(createdAtMs: number, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}
