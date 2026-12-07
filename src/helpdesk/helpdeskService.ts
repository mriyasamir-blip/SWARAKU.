import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  deleteDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { getProvinsiByKota } from '../data/wilayahIndonesia';
import { loginUserOnCloud } from '../services/userApiService';
import {
  PRESET_HELPDESK_AGENTS,
  getAgentRegionalMatchScore,
  type AgentAccountStatus,
  type AgentPortalSession,
  type AgentPresenceStatus,
  type HelpdeskAgent,
  type HelpdeskAuditLog,
  type HelpdeskCategory,
  type HelpdeskChannel,
  type HelpdeskMessage,
  type HelpdeskMessageVisibility,
  type HelpdeskPriority,
  type HelpdeskSenderType,
  type HelpdeskTicket,
  type HelpdeskTicketStatus,
} from './types';

export const HELPDESK_COLLECTIONS = {
  AGENTS: 'helpdesk_agents',
  TICKETS: 'helpdesk_tickets',
} as const;

const EMAIL_WEBHOOK_URL =
  import.meta.env.VITE_HELPDESK_EMAIL_WEBHOOK_URL ||
  'https://script.google.com/macros/s/AKfycbzkYfRlOqJEUC3LSg2cscGWyj9lbIZuT4kCA36kM3fBtng5tlLNcpOJtSdG1Zs6d8yX6g/exec';

const EMAIL_WEBHOOK_TOKEN =
  import.meta.env.VITE_HELPDESK_EMAIL_WEBHOOK_TOKEN || 'SWARAKU_RAHASIA_2026';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function makeDocId(prefix: string): string {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rnd}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function generateTicketNumber(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `TKT-${y}${m}${d}-${suffix}`;
}

export function generateVisitorSessionToken(): string {
  return `vst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function clampStr(val: string | null | undefined, maxLen: number): string {
  return String(val || '').trim().slice(0, maxLen);
}

function normalizeTimestampMs(val: unknown, fallbackMs: number): number {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return val;
  if (val && typeof val === 'object') {
    const maybeTs = val as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      const ms = maybeTs.toMillis();
      if (Number.isFinite(ms) && ms > 0) return ms;
    }
    if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
      return maybeTs.seconds * 1000;
    }
  }
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed) && parsed > 0) return parsed;
  }
  return fallbackMs;
}

function normalizeTicketStatus(val: unknown): HelpdeskTicketStatus {
  const upper = String(val || 'OPEN').trim().toUpperCase();
  if (upper === 'IN_PROGRESS') return 'IN_PROGRESS';
  if (upper === 'PENDING') return 'PENDING';
  if (upper === 'ESCALATED') return 'ESCALATED';
  if (upper === 'RESOLVED' || upper === 'CLOSED') return 'RESOLVED';
  return 'OPEN';
}

function normalizeHelpdeskTicket(
  docId: string,
  raw: Record<string, unknown>
): HelpdeskTicket {
  const nowFallback = Date.now();
  const createdAtMs = normalizeTimestampMs(
    raw.createdAtMs ?? raw.createdAt ?? raw.timestamp,
    nowFallback
  );
  const updatedAtMs = normalizeTimestampMs(
    raw.updatedAtMs ?? raw.updatedAt ?? raw.lastMessageAt,
    createdAtMs
  );
  const channel: HelpdeskChannel =
    String(raw.channel || '').trim().toLowerCase() === 'email' ? 'email' : 'live_chat';
  const senderName = raw.senderName ? String(raw.senderName).trim() : undefined;
  const senderEmail = raw.senderEmail ? String(raw.senderEmail).trim() : undefined;
  const subject = raw.subject ? String(raw.subject).trim() : undefined;
  const reporterName =
    String(raw.reporterName || senderName || senderEmail || 'Pelapor').trim() || 'Pelapor';
  const initialMessage = String(
    raw.initialMessage || raw.message || raw.body || subject || ''
  ).trim();
  const lastMessagePreview = String(
    raw.lastMessagePreview || initialMessage || subject || ''
  )
    .trim()
    .slice(0, 280);
  const ticketNumber = String(
    raw.ticketNumber || `EML-${docId.slice(-6).toUpperCase()}`
  );
  const rawCategory = String(raw.category || '').trim();
  const category: HelpdeskCategory =
    rawCategory === 'Teknis Aplikasi' ||
    rawCategory === 'Akun & Approval' ||
    rawCategory === 'Data/KTP' ||
    rawCategory === 'Aspirasi/Umum'
      ? rawCategory
      : 'Aspirasi/Umum';
  const rawPriority = String(raw.priority || '').trim();
  const priority: HelpdeskPriority =
    rawPriority === 'Low' ||
    rawPriority === 'Normal' ||
    rawPriority === 'High' ||
    rawPriority === 'Urgent'
      ? rawPriority
      : 'Normal';
  const rawLastSender = String(raw.lastMessageSender || '').trim();
  const lastMessageSender: HelpdeskSenderType =
    rawLastSender === 'agent' || rawLastSender === 'system' ? rawLastSender : 'visitor';

  return {
    id: String(raw.id || docId),
    ticketNumber,
    sessionToken: String(raw.sessionToken || `email_${docId}`),
    channel,
    senderName,
    senderEmail,
    subject,
    gmailThreadId:
      typeof raw.gmailThreadId === 'string'
        ? raw.gmailThreadId
        : channel === 'email'
        ? ''
        : undefined,
    reporterName,
    reporterWhatsapp: String(raw.reporterWhatsapp || '-'),
    provinsi: String(raw.provinsi || ''),
    kota: String(raw.kota || (channel === 'email' ? 'Email' : '-')),
    kecamatan: String(raw.kecamatan || (channel === 'email' ? 'Kanal Email' : '-')),
    category,
    priority,
    status: normalizeTicketStatus(raw.status),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t)).filter(Boolean)
      : channel === 'email'
      ? ['Email']
      : [],
    initialMessage,
    lastMessagePreview,
    lastMessageSender,
    unreadByAgent:
      typeof raw.unreadByAgent === 'number'
        ? raw.unreadByAgent
        : normalizeTicketStatus(raw.status) === 'OPEN'
        ? 1
        : 0,
    unreadByVisitor: typeof raw.unreadByVisitor === 'number' ? raw.unreadByVisitor : 0,
    assignedAgentId:
      typeof raw.assignedAgentId === 'string' && raw.assignedAgentId.trim()
        ? raw.assignedAgentId
        : null,
    assignedAgentName:
      typeof raw.assignedAgentName === 'string' && raw.assignedAgentName.trim()
        ? raw.assignedAgentName
        : null,
    escalatedReason:
      typeof raw.escalatedReason === 'string' ? raw.escalatedReason : null,
    escalatedBy: typeof raw.escalatedBy === 'string' ? raw.escalatedBy : null,
    resolutionSummary:
      typeof raw.resolutionSummary === 'string' ? raw.resolutionSummary : null,
    csatRating: typeof raw.csatRating === 'number' ? raw.csatRating : null,
    csatComment: typeof raw.csatComment === 'string' ? raw.csatComment : null,
    createdAtMs,
    firstResponseAtMs:
      typeof raw.firstResponseAtMs === 'number' ? raw.firstResponseAtMs : null,
    resolvedAtMs: typeof raw.resolvedAtMs === 'number' ? raw.resolvedAtMs : null,
    updatedAtMs,
    createdAt:
      typeof raw.createdAt === 'string'
        ? raw.createdAt
        : new Date(createdAtMs).toISOString(),
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt
        : new Date(updatedAtMs).toISOString(),
  };
}

function normalizeHelpdeskMessage(
  docId: string,
  ticketId: string,
  raw: Record<string, unknown>
): HelpdeskMessage {
  const createdAtMs = normalizeTimestampMs(
    raw.createdAtMs ?? raw.createdAt ?? raw.timestamp,
    Date.now()
  );
  const rawSender = String(raw.senderType || raw.sender || 'visitor')
    .trim()
    .toLowerCase();
  const senderType: HelpdeskSenderType =
    rawSender === 'agent'
      ? 'agent'
      : rawSender === 'system'
      ? 'system'
      : 'visitor';
  const rawVis = String(raw.visibility || 'public').trim();
  const visibility: HelpdeskMessageVisibility =
    rawVis === 'internal_note' || rawVis === 'system' ? rawVis : 'public';

  return {
    id: String(raw.id || docId),
    ticketId: String(raw.ticketId || ticketId),
    senderType,
    senderId: typeof raw.senderId === 'string' ? raw.senderId : null,
    senderName: String(
      raw.senderName || raw.from || (senderType === 'agent' ? 'Agent' : 'Pengirim')
    ),
    visibility,
    text: String(raw.text ?? raw.message ?? raw.body ?? '').trim(),
    createdAtMs,
    createdAt:
      typeof raw.createdAt === 'string'
        ? raw.createdAt
        : new Date(createdAtMs).toISOString(),
  };
}

let hasVerifiedPresetHelpdeskAccounts = false;

/**
 * Ensure demo fallback accounts (Agent Regional, Agent Global, SPV, Admin Helpdesk) exist in Firestore helpdesk_agents.
 */
export async function ensureDemoHelpdeskAgentsSeeded(): Promise<HelpdeskAgent[]> {
  const path = HELPDESK_COLLECTIONS.AGENTS;
  try {
    const snap = await getDocs(collection(db, path));
    const map = new Map<string, HelpdeskAgent>();
    snap.forEach((d) => {
      const data = d.data() as HelpdeskAgent;
      if (data?.id) map.set(data.id, data);
    });

    if (!hasVerifiedPresetHelpdeskAccounts) {
      hasVerifiedPresetHelpdeskAccounts = true;
      for (const preset of PRESET_HELPDESK_AGENTS) {
        if (!map.has(preset.id)) {
          const seededPreset: HelpdeskAgent = {
            ...preset,
            presenceUpdatedAtMs: preset.presenceUpdatedAtMs || Date.now(),
          };
          await setDoc(doc(db, path, seededPreset.id), seededPreset, { merge: true });
          map.set(seededPreset.id, seededPreset);
        }
      }
    }
    return Array.from(map.values());
  } catch (err) {
    console.warn('[Helpdesk] Seed/fetch agents notice, falling back to presets:', err);
    return PRESET_HELPDESK_AGENTS;
  }
}

export function subscribeHelpdeskAgents(
  onUpdate: (agents: HelpdeskAgent[]) => void
): Unsubscribe {
  const path = HELPDESK_COLLECTIONS.AGENTS;
  if (!hasVerifiedPresetHelpdeskAccounts) {
    ensureDemoHelpdeskAgentsSeeded().catch(() => {});
  }
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const list: HelpdeskAgent[] = [];
      snap.forEach((d) => {
        const data = d.data() as HelpdeskAgent;
        if (data?.id) list.push(data);
      });
      if (list.length === 0) {
        onUpdate(PRESET_HELPDESK_AGENTS);
      } else {
        list.sort((a, b) => a.nama.localeCompare(b.nama));
        onUpdate(list);
      }
    },
    (error) => {
      console.warn('[Helpdesk] Agents listener error:', error);
      onUpdate(PRESET_HELPDESK_AGENTS);
    }
  );
}

export async function saveHelpdeskAgent(agent: HelpdeskAgent): Promise<HelpdeskAgent> {
  const validRole =
    agent.role === 'helpdesk_spv' || agent.role === 'helpdesk_admin' ? agent.role : 'agent';
  const nowMs = Date.now();
  const cleanAgent: HelpdeskAgent = {
    id: clampStr(agent.id || makeDocId(validRole === 'agent' ? 'agent' : validRole), 128),
    role: validRole,
    nama: clampStr(agent.nama, 120),
    username: clampStr(agent.username, 80).toLowerCase(),
    email: clampStr(agent.email, 150).toLowerCase(),
    password: clampStr(agent.password || 'agent123', 120),
    status: agent.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
    isGlobal: Boolean(agent.isGlobal),
    assignedProvinces: (agent.assignedProvinces || []).slice(0, 50),
    assignedCities: (agent.assignedCities || []).slice(0, 100),
    assignedDistricts: (agent.assignedDistricts || []).slice(0, 200),
    maxConcurrentTickets:
      validRole === 'agent'
        ? Math.min(50, Math.max(1, Number(agent.maxConcurrentTickets) || 5))
        : 1,
    presenceStatus: agent.presenceStatus || 'Offline',
    presenceUpdatedAtMs:
      typeof agent.presenceUpdatedAtMs === 'number' && agent.presenceUpdatedAtMs > 0
        ? agent.presenceUpdatedAtMs
        : nowMs,
    autoAssignEnabled: validRole === 'agent' ? (agent.autoAssignEnabled ?? true) : false,
    activeTicketCount: Math.max(0, Number(agent.activeTicketCount) || 0),
    lastAssignedAtMs: Math.max(0, Number(agent.lastAssignedAtMs) || 0),
    createdAt: agent.createdAt || new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };

  const path = `${HELPDESK_COLLECTIONS.AGENTS}/${cleanAgent.id}`;
  try {
    await setDoc(doc(db, HELPDESK_COLLECTIONS.AGENTS, cleanAgent.id), cleanAgent, { merge: true });
    return cleanAgent;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetHelpdeskAccountPassword(
  agentId: string,
  newPassword: string
): Promise<void> {
  const cleanPass = clampStr(newPassword, 120);
  if (cleanPass.length < 4) {
    throw new Error('Kata sandi baru minimal 4 karakter.');
  }
  const path = `${HELPDESK_COLLECTIONS.AGENTS}/${agentId}`;
  try {
    await updateDoc(doc(db, HELPDESK_COLLECTIONS.AGENTS, agentId), {
      password: cleanPass,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAgentPresenceAndSettings(
  agentId: string,
  patch: Partial<
    Pick<HelpdeskAgent, 'presenceStatus' | 'presenceUpdatedAtMs' | 'autoAssignEnabled' | 'activeTicketCount'>
  >
): Promise<void> {
  const path = `${HELPDESK_COLLECTIONS.AGENTS}/${agentId}`;
  try {
    const ref = doc(db, HELPDESK_COLLECTIONS.AGENTS, agentId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const nowMs = Date.now();
    await updateDoc(ref, {
      ...patch,
      ...(patch.presenceStatus ? { presenceUpdatedAtMs: patch.presenceUpdatedAtMs || nowMs } : {}),
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleHelpdeskAgentStatus(
  agentId: string,
  nextStatus: AgentAccountStatus
): Promise<void> {
  const path = `${HELPDESK_COLLECTIONS.AGENTS}/${agentId}`;
  try {
    const nowMs = Date.now();
    const ref = doc(db, HELPDESK_COLLECTIONS.AGENTS, agentId);
    await updateDoc(ref, {
      status: nextStatus,
      ...(nextStatus === 'Nonaktif'
        ? { presenceStatus: 'Offline', presenceUpdatedAtMs: nowMs }
        : {}),
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHelpdeskAgent(agentId: string): Promise<void> {
  const path = `${HELPDESK_COLLECTIONS.AGENTS}/${agentId}`;
  try {
    await deleteDoc(doc(db, HELPDESK_COLLECTIONS.AGENTS, agentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Checks if a username/email belongs to an isolated Helpdesk Agent (used by regular login guard).
 */
export async function isCredentialHelpdeskAgent(usernameOrEmail: string): Promise<boolean> {
  const clean = (usernameOrEmail || '').trim().toLowerCase();
  if (!clean) return false;

  if (
    PRESET_HELPDESK_AGENTS.some(
      (a) => a.username.toLowerCase() === clean || a.email.toLowerCase() === clean
    )
  ) {
    return true;
  }

  try {
    const snap = await getDocs(collection(db, HELPDESK_COLLECTIONS.AGENTS));
    let matched = false;
    snap.forEach((d) => {
      const a = d.data() as HelpdeskAgent;
      if (
        (a.username || '').trim().toLowerCase() === clean ||
        (a.email || '').trim().toLowerCase() === clean
      ) {
        matched = true;
      }
    });
    return matched;
  } catch {
    return false;
  }
}

/**
 * Exclusive Login for ?mode=agent portal.
 * Allows role 'agent' (from helpdesk_agents) and 'admin' / 'super_admin' (from user_accounts for supervision).
 */
export async function loginAgentPortal(
  usernameOrEmail: string,
  plainPassword: string
): Promise<{ success: boolean; session?: AgentPortalSession; message?: string }> {
  const cleanInput = (usernameOrEmail || '').trim().toLowerCase();
  const cleanPassword = (plainPassword || '').trim();

  if (!cleanInput || !cleanPassword) {
    return { success: false, message: 'Masukkan Username/Email dan Kata Sandi.' };
  }

  // 1. Check isolated helpdesk_agents collection (auto-seeding presets if empty)
  const agents = await ensureDemoHelpdeskAgentsSeeded();
  const foundAgent = agents.find(
    (a) =>
      (a.username || '').trim().toLowerCase() === cleanInput ||
      (a.email || '').trim().toLowerCase() === cleanInput
  );

  if (foundAgent) {
    if (foundAgent.status !== 'Aktif') {
      return {
        success: false,
        message: 'Akun Helpdesk ini sedang dinonaktifkan. Hubungi Admin Helpdesk.',
      };
    }
    if ((foundAgent.password || '').trim() !== cleanPassword) {
      return {
        success: false,
        message: 'Kredensial tidak valid atau tidak memiliki akses.',
      };
    }

    const accountRole =
      foundAgent.role === 'helpdesk_spv' || foundAgent.role === 'helpdesk_admin'
        ? foundAgent.role
        : 'agent';

    // Mark Online on login + update presenceUpdatedAtMs
    try {
      await updateAgentPresenceAndSettings(foundAgent.id, {
        presenceStatus: 'Online',
        presenceUpdatedAtMs: Date.now(),
      });
    } catch {
      // Non-blocking
    }

    return {
      success: true,
      session: {
        id: foundAgent.id,
        role: accountRole,
        nama: foundAgent.nama,
        username: foundAgent.username,
        email: foundAgent.email,
        isGlobal: foundAgent.isGlobal,
        assignedProvinces: foundAgent.assignedProvinces || [],
        assignedCities: foundAgent.assignedCities || [],
        assignedDistricts: foundAgent.assignedDistricts || [],
        maxConcurrentTickets: foundAgent.maxConcurrentTickets || 5,
        presenceStatus: 'Online',
        autoAssignEnabled: accountRole === 'agent' ? (foundAgent.autoAssignEnabled ?? true) : false,
      },
    };
  }

  // 2. Allow Admin / Super Admin supervision login on ?mode=agent
  const staffRes = await loginUserOnCloud(cleanInput, cleanPassword, ['super_admin', 'admin']);
  if (staffRes.success && staffRes.user) {
    return {
      success: true,
      session: {
        id: staffRes.user.id,
        role: staffRes.user.role === 'super_admin' ? 'super_admin' : 'admin',
        nama: staffRes.user.nama,
        username: staffRes.user.username,
        email: staffRes.user.email,
        isGlobal: true,
        assignedProvinces: [],
        assignedCities: [],
        assignedDistricts: [],
        maxConcurrentTickets: 15,
        presenceStatus: 'Online',
        autoAssignEnabled: false,
      },
    };
  }

  return {
    success: false,
    message: 'Kredensial tidak valid atau tidak memiliki akses.',
  };
}

/**
 * Regional Smart Routing Algorithm:
 * 1. Online active agents (strictly role === 'agent') with autoAssignEnabled && activeTicketCount < maxConcurrentTickets matching Kecamatan -> Kota -> Provinsi
 * 2. Tie-break: Least Active (activeTicketCount asc), then Round-Robin (lastAssignedAtMs asc)
 * 3. Fallback: Global Online active agent with autoAssignEnabled && capacity (Least Active -> Round-Robin)
 * 4. Otherwise null (remains OPEN in queue for manual Claim)
 */
async function selectSmartRoutedAgent(
  wilayah: { provinsi: string; kota: string; kecamatan: string }
): Promise<HelpdeskAgent | null> {
  const agents = await ensureDemoHelpdeskAgentsSeeded();
  const eligible = agents.filter(
    (a) =>
      (a.role === 'agent' || !a.role) &&
      a.status === 'Aktif' &&
      a.presenceStatus === 'Online' &&
      a.autoAssignEnabled !== false &&
      (a.activeTicketCount || 0) < (a.maxConcurrentTickets || 5)
  );

  if (eligible.length === 0) return null;

  const sortLeastActiveRoundRobin = (a: HelpdeskAgent, b: HelpdeskAgent) => {
    const loadDiff = (a.activeTicketCount || 0) - (b.activeTicketCount || 0);
    if (loadDiff !== 0) return loadDiff;
    return (a.lastAssignedAtMs || 0) - (b.lastAssignedAtMs || 0);
  };

  // Tier 1-3: Regional specificity (Kecamatan=3 -> Kota=2 -> Provinsi=1)
  const regionalCandidates = eligible
    .filter((a) => !a.isGlobal)
    .map((agent) => ({
      agent,
      score: getAgentRegionalMatchScore(agent, wilayah),
    }))
    .filter((item) => item.score > 0);

  if (regionalCandidates.length > 0) {
    regionalCandidates.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return sortLeastActiveRoundRobin(a.agent, b.agent);
    });
    return regionalCandidates[0].agent;
  }

  // Tier 4: Global agents fallback
  const globalCandidates = eligible
    .filter((a) => a.isGlobal)
    .sort(sortLeastActiveRoundRobin);

  return globalCandidates[0] || null;
}

async function appendAuditLog(
  ticketId: string,
  entry: {
    action: string;
    actorId?: string | null;
    actorName: string;
    actorRole?: string | null;
    detail: string;
    createdAtMs?: number;
  }
): Promise<void> {
  const logId = makeDocId('log');
  const nowMs = entry.createdAtMs || Date.now();
  const payload: HelpdeskAuditLog = {
    id: logId,
    ticketId,
    action: clampStr(entry.action, 100),
    actorId: entry.actorId ? clampStr(entry.actorId, 128) : null,
    actorName: clampStr(entry.actorName, 120) || 'Sistem',
    actorRole: entry.actorRole ? clampStr(entry.actorRole, 40) : 'system',
    detail: clampStr(entry.detail, 500),
    createdAtMs: nowMs,
    createdAt: new Date(nowMs).toISOString(),
  };

  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}/logs/${logId}`;
  try {
    await setDoc(
      doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId, 'logs', logId),
      payload
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function appendMessageInternal(
  ticketId: string,
  entry: {
    senderType: HelpdeskSenderType;
    senderId?: string | null;
    senderName: string;
    visibility: HelpdeskMessageVisibility;
    text: string;
    createdAtMs?: number;
  }
): Promise<HelpdeskMessage> {
  const msgId = makeDocId('msg');
  const nowMs = entry.createdAtMs || Date.now();
  const payload: HelpdeskMessage = {
    id: msgId,
    ticketId,
    senderType: entry.senderType,
    senderId: entry.senderId ? clampStr(entry.senderId, 128) : null,
    senderName: clampStr(entry.senderName, 120) || 'Sistem',
    visibility: entry.visibility,
    text: clampStr(entry.text, 2000),
    createdAtMs: nowMs,
    createdAt: new Date(nowMs).toISOString(),
  };

  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}/messages/${msgId}`;
  try {
    await setDoc(
      doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId, 'messages', msgId),
      payload
    );
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Visitor creates a new ticket from Website Live Chat Pre-Chat Form.
 */
export async function createHelpdeskTicket(input: {
  reporterName: string;
  reporterWhatsapp: string;
  kota: string;
  kecamatan: string;
  category: HelpdeskCategory;
  initialMessage: string;
  sessionToken?: string;
}): Promise<HelpdeskTicket> {
  const nowMs = Date.now();
  const ticketId = makeDocId('tkt');
  const ticketNumber = generateTicketNumber(new Date(nowMs));
  const sessionToken = input.sessionToken || generateVisitorSessionToken();
  const provinsi = getProvinsiByKota(input.kota);
  const cleanName = clampStr(input.reporterName, 120);
  const cleanWa = clampStr(input.reporterWhatsapp, 30);
  const cleanKota = clampStr(input.kota, 120);
  const cleanKec = clampStr(input.kecamatan, 120);
  const cleanMsg = clampStr(input.initialMessage, 2000);

  // Smart Routing check
  const routedAgent = await selectSmartRoutedAgent({
    provinsi,
    kota: cleanKota,
    kecamatan: cleanKec,
  });

  const ticketDoc: HelpdeskTicket = {
    id: ticketId,
    ticketNumber,
    sessionToken,
    channel: 'live_chat',
    reporterName: cleanName,
    reporterWhatsapp: cleanWa,
    provinsi: clampStr(provinsi, 120),
    kota: cleanKota,
    kecamatan: cleanKec,
    category: input.category,
    priority: 'Normal',
    status: routedAgent ? 'IN_PROGRESS' : 'OPEN',
    tags: [],
    initialMessage: cleanMsg,
    lastMessagePreview: cleanMsg.slice(0, 280),
    lastMessageSender: 'visitor',
    unreadByAgent: 1,
    unreadByVisitor: 0,
    assignedAgentId: routedAgent ? routedAgent.id : null,
    assignedAgentName: routedAgent ? routedAgent.nama : null,
    escalatedReason: null,
    escalatedBy: null,
    resolutionSummary: null,
    csatRating: null,
    csatComment: null,
    createdAtMs: nowMs,
    firstResponseAtMs: null,
    resolvedAtMs: null,
    updatedAtMs: nowMs,
    createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };

  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}`;
  try {
    await setDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId), ticketDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Initial visitor message
  await appendMessageInternal(ticketId, {
    senderType: 'visitor',
    senderId: sessionToken,
    senderName: cleanName,
    visibility: 'public',
    text: cleanMsg,
    createdAtMs: nowMs,
  });

  // Audit Log: Tiket Dibuat
  await appendAuditLog(ticketId, {
    action: 'Tiket Dibuat',
    actorId: sessionToken,
    actorName: cleanName,
    actorRole: 'visitor',
    detail: `Tiket ${ticketNumber} dibuat untuk wilayah ${cleanKec}, ${cleanKota} (${input.category}).`,
    createdAtMs: nowMs,
  });

  // If Smart Routed -> update agent load + system message + audit log
  if (routedAgent) {
    const routingMs = nowMs + 10;
    try {
      await runTransaction(db, async (tx) => {
        const agentRef = doc(db, HELPDESK_COLLECTIONS.AGENTS, routedAgent.id);
        const agentSnap = await tx.get(agentRef);
        if (agentSnap.exists()) {
          const cur = agentSnap.data() as HelpdeskAgent;
          tx.update(agentRef, {
            activeTicketCount: (cur.activeTicketCount || 0) + 1,
            lastAssignedAtMs: routingMs,
            updatedAt: new Date(routingMs).toISOString(),
          });
        }
      });
    } catch {
      // Best effort counter sync
    }

    await appendMessageInternal(ticketId, {
      senderType: 'system',
      senderId: 'system',
      senderName: 'Sistem SWARAKU',
      visibility: 'system',
      text: `Tiket Anda (${ticketNumber}) telah diterima dan diarahkan ke Agent ${routedAgent.nama}. Mohon tunggu balasan sesaat lagi.`,
      createdAtMs: routingMs,
    });

    await appendAuditLog(ticketId, {
      action: 'Auto-Assign (Smart Routing)',
      actorId: 'system',
      actorName: 'Smart Routing',
      actorRole: 'system',
      detail: `Tiket diarahkan otomatis ke Agent ${routedAgent.nama} (${
        routedAgent.isGlobal ? 'Global' : 'Regional'
      }).`,
      createdAtMs: routingMs,
    });
  } else {
    await appendMessageInternal(ticketId, {
      senderType: 'system',
      senderId: 'system',
      senderName: 'Sistem SWARAKU',
      visibility: 'system',
      text: `Tiket Anda (${ticketNumber}) telah masuk antrean Helpdesk. Agent kami akan segera mengambil tiket Anda.`,
      createdAtMs: nowMs + 10,
    });
  }

  return ticketDoc;
}

/**
 * Visitor creates a new Email ticket from Website "Kirim Email" form.
 * Stored in the same Firestore helpdesk_tickets collection with channel: "email"
 * and status: "open" plus gmailThreadId: "".
 */
export async function createEmailHelpdeskTicket(input: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}): Promise<HelpdeskTicket> {
  const nowMs = Date.now();
  const ticketId = makeDocId('tkt');
  const ticketNumber = generateTicketNumber(new Date(nowMs));
  const sessionToken = generateVisitorSessionToken();
  const cleanName = clampStr(input.senderName, 120);
  const cleanEmail = clampStr(input.senderEmail, 160).toLowerCase();
  const cleanSubject = clampStr(input.subject, 200);
  const cleanMsg = clampStr(input.message, 2000);

  const ticketPayload: Record<string, unknown> = {
    id: ticketId,
    ticketNumber,
    sessionToken,
    channel: 'email',
    senderName: cleanName,
    senderEmail: cleanEmail,
    subject: cleanSubject,
    status: 'open',
    gmailThreadId: '',
    reporterName: cleanName,
    reporterWhatsapp: '-',
    provinsi: '',
    kota: 'Email',
    kecamatan: 'Web Form',
    category: 'Aspirasi/Umum',
    priority: 'Normal',
    tags: ['Email'],
    initialMessage: cleanMsg,
    lastMessagePreview: cleanMsg.slice(0, 280),
    lastMessageSender: 'visitor',
    unreadByAgent: 1,
    unreadByVisitor: 0,
    assignedAgentId: null,
    assignedAgentName: null,
    escalatedReason: null,
    escalatedBy: null,
    resolutionSummary: null,
    csatRating: null,
    csatComment: null,
    createdAtMs: nowMs,
    firstResponseAtMs: null,
    resolvedAtMs: null,
    updatedAtMs: nowMs,
    createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };

  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}`;
  try {
    await setDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId), ticketPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Initial message in sub-collection `messages`
  await appendMessageInternal(ticketId, {
    senderType: 'visitor',
    senderId: cleanEmail,
    senderName: cleanName,
    visibility: 'public',
    text: cleanMsg,
    createdAtMs: nowMs,
  });

  // Audit Log
  await appendAuditLog(ticketId, {
    action: 'Tiket Email Dibuat',
    actorId: cleanEmail,
    actorName: cleanName,
    actorRole: 'visitor',
    detail: `Tiket Email ${ticketNumber} diterima dari ${cleanEmail} dengan subjek "${cleanSubject}".`,
    createdAtMs: nowMs,
  });

  return normalizeHelpdeskTicket(ticketId, ticketPayload);
}

/**
 * Atomic Claim Lock: Prevents 2 agents from claiming the same OPEN ticket simultaneously.
 */
export async function claimHelpdeskTicketAtomic(
  ticketId: string,
  agent: Pick<AgentPortalSession, 'id' | 'nama' | 'role'>
): Promise<HelpdeskTicket> {
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}`;
  const nowMs = Date.now();
  let claimedTicket: HelpdeskTicket | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const ticketRef = doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId);
      const ticketSnap = await tx.get(ticketRef);
      if (!ticketSnap.exists()) {
        throw new Error('Tiket tidak ditemukan.');
      }

      const rawCurrent = ticketSnap.data() as Record<string, unknown>;
      const current = normalizeHelpdeskTicket(ticketId, rawCurrent);
      if (current.status !== 'OPEN' || current.assignedAgentId !== null) {
        throw new Error(
          current.assignedAgentName
            ? `Tiket ini sudah diambil oleh ${current.assignedAgentName}.`
            : 'Tiket ini sudah tidak tersedia di antrean OPEN.'
        );
      }

      const agentRef = doc(db, HELPDESK_COLLECTIONS.AGENTS, agent.id);
      const agentSnap = agent.role === 'agent' ? await tx.get(agentRef) : null;

      const updated: HelpdeskTicket = {
        ...current,
        status: 'IN_PROGRESS',
        assignedAgentId: agent.id,
        assignedAgentName: agent.nama,
        unreadByAgent: 0,
        updatedAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      };

      tx.update(ticketRef, {
        status: 'IN_PROGRESS',
        assignedAgentId: agent.id,
        assignedAgentName: agent.nama,
        unreadByAgent: 0,
        updatedAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      });

      if (agentSnap && agentSnap.exists()) {
        const aData = agentSnap.data() as HelpdeskAgent;
        tx.update(agentRef, {
          activeTicketCount: (aData.activeTicketCount || 0) + 1,
          lastAssignedAtMs: nowMs,
          updatedAt: new Date(nowMs).toISOString(),
        });
      }

      claimedTicket = updated;
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('sudah diambil') || error.message.includes('tidak tersedia') || error.message.includes('tidak ditemukan'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  // System notice to reporter + audit log
  await appendMessageInternal(ticketId, {
    senderType: 'system',
    senderId: 'system',
    senderName: 'Sistem SWARAKU',
    visibility: 'system',
    text: `Tiket Anda kini ditangani oleh Agent ${agent.nama}.`,
    createdAtMs: nowMs + 5,
  });

  await appendAuditLog(ticketId, {
    action: 'Tiket Diambil (Claim)',
    actorId: agent.id,
    actorName: agent.nama,
    actorRole: agent.role,
    detail: `Agent ${agent.nama} mengklaim tiket dari antrean OPEN.`,
    createdAtMs: nowMs + 5,
  });

  return claimedTicket!;
}

/**
 * Send chat message (Visitor public, Agent public, or Agent internal_note).
 */
export async function sendHelpdeskMessage(input: {
  ticket: HelpdeskTicket;
  senderType: 'visitor' | 'agent';
  senderId: string;
  senderName: string;
  visibility: 'public' | 'internal_note';
  text: string;
}): Promise<HelpdeskMessage> {
  const nowMs = Date.now();
  const cleanText = clampStr(input.text, 2000);
  if (!cleanText) {
    throw new Error('Pesan tidak boleh kosong.');
  }

  const msg = await appendMessageInternal(input.ticket.id, {
    senderType: input.senderType,
    senderId: input.senderId,
    senderName: input.senderName,
    visibility: input.visibility,
    text: cleanText,
    createdAtMs: nowMs,
  });

  const ticketRef = doc(db, HELPDESK_COLLECTIONS.TICKETS, input.ticket.id);
  const patch: Record<string, unknown> = {
    updatedAtMs: nowMs,
    updatedAt: new Date(nowMs).toISOString(),
  };

  if (input.visibility === 'public') {
    patch.lastMessagePreview = cleanText.slice(0, 280);
    patch.lastMessageSender = input.senderType;

    if (input.senderType === 'agent') {
      patch.unreadByVisitor = (input.ticket.unreadByVisitor || 0) + 1;
      patch.unreadByAgent = 0;
      if (!input.ticket.firstResponseAtMs) {
        patch.firstResponseAtMs = nowMs;
      }
      if (input.ticket.status === 'PENDING') {
        patch.status = 'IN_PROGRESS';
      }
    } else {
      patch.unreadByAgent = (input.ticket.unreadByAgent || 0) + 1;
      patch.unreadByVisitor = 0;
      if (input.ticket.status === 'PENDING') {
        patch.status = 'IN_PROGRESS';
      }
    }
  }

  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${input.ticket.id}`;
  try {
    await updateDoc(ticketRef, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return msg;
}

/**
 * Send Agent email reply via Google Apps Script Web App webhook (CORS-safe text/plain header).
 * If the response returns a gmailThreadId, persist it back to the Firestore ticket document
 * so future replies stay in the same Gmail thread.
 */
export async function sendEmailReplyViaAppsScript(
  ticket: HelpdeskTicket,
  replyText: string
): Promise<{ ok: boolean; gmailThreadId?: string; error?: string }> {
  const recipient = clampStr(ticket.senderEmail, 160);
  if (!recipient) {
    return { ok: false, error: 'Alamat email pengirim tidak tersedia pada tiket ini.' };
  }

  const baseSubject = clampStr(
    ticket.subject || ticket.ticketNumber || 'Bantuan SWARAKU',
    200
  );
  const emailSubject = /^re:\s*/i.test(baseSubject)
    ? baseSubject
    : `Re: ${baseSubject}`;

  try {
    const response = await fetch(EMAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify({
        token: EMAIL_WEBHOOK_TOKEN,
        to: recipient,
        subject: emailSubject,
        message: replyText,
        gmailThreadId: ticket.gmailThreadId || '',
      }),
    });

    const rawText = await response.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = null;
    }

    if (!response.ok) {
      return {
        ok: false,
        error: `HTTP ${response.status} dari gateway email.`,
      };
    }

    if (
      parsed &&
      (parsed.ok === false ||
        parsed.success === false ||
        String(parsed.status || '').toLowerCase() === 'error')
    ) {
      return {
        ok: false,
        error: String(parsed.error || parsed.message || 'Gagal mengirim email.'),
      };
    }

    const nestedData =
      parsed && parsed.data && typeof parsed.data === 'object'
        ? (parsed.data as Record<string, unknown>)
        : null;
    const returnedThreadId = String(
      parsed?.gmailThreadId ||
        parsed?.threadId ||
        nestedData?.gmailThreadId ||
        nestedData?.threadId ||
        ''
    ).trim();

    if (returnedThreadId && returnedThreadId !== (ticket.gmailThreadId || '')) {
      try {
        await updateDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id), {
          gmailThreadId: returnedThreadId,
          updatedAtMs: Date.now(),
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.warn('[Helpdesk] Failed saving returned gmailThreadId:', err);
      }
    }

    return {
      ok: true,
      gmailThreadId: returnedThreadId || ticket.gmailThreadId || '',
    };
  } catch (err) {
    console.error('[Helpdesk] Apps Script email webhook error:', err);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke layanan pengirim email.',
    };
  }
}

export async function markTicketRead(
  ticketId: string,
  reader: 'agent' | 'visitor'
): Promise<void> {
  try {
    const ref = doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId);
    await updateDoc(ref, reader === 'agent' ? { unreadByAgent: 0 } : { unreadByVisitor: 0 });
  } catch {
    // Non-blocking
  }
}

export async function transferHelpdeskTicket(
  ticket: HelpdeskTicket,
  fromActor: Pick<AgentPortalSession, 'id' | 'nama' | 'role'>,
  targetAgent: HelpdeskAgent
): Promise<void> {
  const nowMs = Date.now();
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticket.id}`;

  try {
    await runTransaction(db, async (tx) => {
      const ticketRef = doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id);
      const oldAgentRef = ticket.assignedAgentId
        ? doc(db, HELPDESK_COLLECTIONS.AGENTS, ticket.assignedAgentId)
        : null;
      const newAgentRef = doc(db, HELPDESK_COLLECTIONS.AGENTS, targetAgent.id);

      const oldAgentSnap = oldAgentRef ? await tx.get(oldAgentRef) : null;
      const newAgentSnap = await tx.get(newAgentRef);

      tx.update(ticketRef, {
        assignedAgentId: targetAgent.id,
        assignedAgentName: targetAgent.nama,
        status: 'IN_PROGRESS',
        updatedAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      });

      if (oldAgentSnap && oldAgentSnap.exists() && ticket.assignedAgentId !== targetAgent.id) {
        const d = oldAgentSnap.data() as HelpdeskAgent;
        tx.update(oldAgentRef!, {
          activeTicketCount: Math.max(0, (d.activeTicketCount || 1) - 1),
          updatedAt: new Date(nowMs).toISOString(),
        });
      }

      if (newAgentSnap.exists() && ticket.assignedAgentId !== targetAgent.id) {
        const d = newAgentSnap.data() as HelpdeskAgent;
        tx.update(newAgentRef, {
          activeTicketCount: (d.activeTicketCount || 0) + 1,
          lastAssignedAtMs: nowMs,
          updatedAt: new Date(nowMs).toISOString(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await appendMessageInternal(ticket.id, {
    senderType: 'system',
    senderId: 'system',
    senderName: 'Sistem SWARAKU',
    visibility: 'system',
    text: `Tiket dialihkan ke Agent ${targetAgent.nama} untuk penanganan lanjutan.`,
    createdAtMs: nowMs + 5,
  });

  const isSupervisorAction =
    fromActor.role === 'helpdesk_spv' ||
    fromActor.role === 'helpdesk_admin' ||
    fromActor.role === 'admin' ||
    fromActor.role === 'super_admin';

  await appendAuditLog(ticket.id, {
    action: isSupervisorAction ? 'Reassign Tiket (Supervisor)' : 'Transfer Tiket',
    actorId: fromActor.id,
    actorName: fromActor.nama,
    actorRole: fromActor.role,
    detail: isSupervisorAction
      ? `Supervisor ${fromActor.nama} memindahkan tiket dari ${ticket.assignedAgentName || 'Antrean'} ke Agent ${targetAgent.nama}.`
      : `Tiket ditransfer dari ${ticket.assignedAgentName || fromActor.nama} ke Agent ${targetAgent.nama}.`,
    createdAtMs: nowMs + 5,
  });
}

export async function escalateHelpdeskTicket(
  ticket: HelpdeskTicket,
  actor: Pick<AgentPortalSession, 'id' | 'nama' | 'role'>,
  reason: string
): Promise<void> {
  const cleanReason = clampStr(reason, 500);
  if (!cleanReason) {
    throw new Error('Alasan eskalasi wajib diisi.');
  }
  const nowMs = Date.now();
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticket.id}`;

  try {
    await updateDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id), {
      status: 'ESCALATED',
      escalatedReason: cleanReason,
      escalatedBy: actor.nama,
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await appendMessageInternal(ticket.id, {
    senderType: 'agent',
    senderId: actor.id,
    senderName: actor.nama,
    visibility: 'internal_note',
    text: `[ESKALASI KE ADMIN] Alasan: ${cleanReason}`,
    createdAtMs: nowMs + 4,
  });

  await appendMessageInternal(ticket.id, {
    senderType: 'system',
    senderId: 'system',
    senderName: 'Sistem SWARAKU',
    visibility: 'system',
    text: 'Tiket Anda telah dieskalasikan ke tim Admin Supervisor untuk penanganan prioritas.',
    createdAtMs: nowMs + 8,
  });

  await appendAuditLog(ticket.id, {
    action: 'Eskalasi ke Admin',
    actorId: actor.id,
    actorName: actor.nama,
    actorRole: actor.role,
    detail: `Dieskalasikan oleh ${actor.nama}. Alasan: ${cleanReason}`,
    createdAtMs: nowMs + 8,
  });
}

export async function updateTicketStatusPendingOrActive(
  ticket: HelpdeskTicket,
  actor: Pick<AgentPortalSession, 'id' | 'nama' | 'role'>,
  nextStatus: 'PENDING' | 'IN_PROGRESS'
): Promise<void> {
  const nowMs = Date.now();
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticket.id}`;

  try {
    await updateDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id), {
      status: nextStatus,
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await appendMessageInternal(ticket.id, {
    senderType: 'system',
    senderId: 'system',
    senderName: 'Sistem SWARAKU',
    visibility: 'system',
    text:
      nextStatus === 'PENDING'
        ? 'Status tiket diubah ke Menunggu Balasan Anda (Pending).'
        : 'Tiket kembali aktif ditangani oleh Agent.',
    createdAtMs: nowMs + 5,
  });

  await appendAuditLog(ticket.id, {
    action: nextStatus === 'PENDING' ? 'Status Diubah: Pending' : 'Status Diubah: In Progress',
    actorId: actor.id,
    actorName: actor.nama,
    actorRole: actor.role,
    detail: `Status tiket diubah dari ${ticket.status} menjadi ${nextStatus}.`,
    createdAtMs: nowMs + 5,
  });
}

export async function resolveHelpdeskTicket(
  ticket: HelpdeskTicket,
  actor: Pick<AgentPortalSession, 'id' | 'nama' | 'role'>,
  resolutionSummary: string
): Promise<void> {
  const cleanSummary = clampStr(resolutionSummary, 1000);
  if (!cleanSummary) {
    throw new Error('Ringkasan penyelesaian wajib diisi.');
  }
  const nowMs = Date.now();
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticket.id}`;

  try {
    await runTransaction(db, async (tx) => {
      const ticketRef = doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id);
      const agentRef = ticket.assignedAgentId
        ? doc(db, HELPDESK_COLLECTIONS.AGENTS, ticket.assignedAgentId)
        : null;
      const agentSnap = agentRef ? await tx.get(agentRef) : null;

      tx.update(ticketRef, {
        status: 'RESOLVED',
        resolutionSummary: cleanSummary,
        resolvedAtMs: nowMs,
        updatedAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      });

      if (agentSnap && agentSnap.exists()) {
        const d = agentSnap.data() as HelpdeskAgent;
        tx.update(agentRef!, {
          activeTicketCount: Math.max(0, (d.activeTicketCount || 1) - 1),
          updatedAt: new Date(nowMs).toISOString(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await appendMessageInternal(ticket.id, {
    senderType: 'system',
    senderId: 'system',
    senderName: 'Sistem SWARAKU',
    visibility: 'system',
    text: `Tiket telah diselesaikan oleh ${actor.nama}. Ringkasan: ${cleanSummary}. Mohon berikan penilaian layanan kami di bawah ini.`,
    createdAtMs: nowMs + 5,
  });

  await appendAuditLog(ticket.id, {
    action: 'Tiket Selesai (Resolved)',
    actorId: actor.id,
    actorName: actor.nama,
    actorRole: actor.role,
    detail: `Diselesaikan oleh ${actor.nama}. Ringkasan: ${cleanSummary}`,
    createdAtMs: nowMs + 5,
  });
}

export async function updateHelpdeskTicketMeta(
  ticket: HelpdeskTicket,
  actor: Pick<AgentPortalSession, 'id' | 'nama' | 'role'>,
  patch: {
    category?: HelpdeskCategory;
    priority?: HelpdeskPriority;
    tags?: string[];
  }
): Promise<void> {
  const nowMs = Date.now();
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticket.id}`;
  const changes: string[] = [];

  if (patch.category && patch.category !== ticket.category) {
    changes.push(`Kategori: ${ticket.category} → ${patch.category}`);
  }
  if (patch.priority && patch.priority !== ticket.priority) {
    changes.push(`Prioritas: ${ticket.priority} → ${patch.priority}`);
  }
  if (patch.tags) {
    changes.push(`Tag diperbarui (${patch.tags.length})`);
  }

  try {
    await updateDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id), {
      ...(patch.category ? { category: patch.category } : {}),
      ...(patch.priority ? { priority: patch.priority } : {}),
      ...(patch.tags ? { tags: patch.tags.slice(0, 20) } : {}),
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (changes.length > 0) {
    await appendAuditLog(ticket.id, {
      action: patch.priority && patch.priority !== ticket.priority ? 'Perubahan Prioritas' : 'Pembaruan Detail Tiket',
      actorId: actor.id,
      actorName: actor.nama,
      actorRole: actor.role,
      detail: changes.join(' · '),
      createdAtMs: nowMs + 2,
    });
  }
}

export async function submitTicketCsat(
  ticket: HelpdeskTicket,
  rating: number,
  comment: string
): Promise<void> {
  const safeRating = Math.min(5, Math.max(1, Math.round(rating)));
  const cleanComment = clampStr(comment, 600);
  const nowMs = Date.now();
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticket.id}`;

  try {
    await updateDoc(doc(db, HELPDESK_COLLECTIONS.TICKETS, ticket.id), {
      csatRating: safeRating,
      csatComment: cleanComment || null,
      updatedAtMs: nowMs,
      updatedAt: new Date(nowMs).toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await appendAuditLog(ticket.id, {
    action: 'Rating CSAT Diterima',
    actorId: ticket.sessionToken,
    actorName: ticket.reporterName,
    actorRole: 'visitor',
    detail: `Pelapor memberikan rating ${safeRating}/5 bintang${cleanComment ? ` — "${cleanComment}"` : ''}.`,
    createdAtMs: nowMs + 2,
  });
}

export function subscribeAllHelpdeskTickets(
  onUpdate: (tickets: HelpdeskTicket[]) => void
): Unsubscribe {
  const path = HELPDESK_COLLECTIONS.TICKETS;
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const list: HelpdeskTicket[] = [];
      snap.forEach((d) => {
        const raw = d.data() as Record<string, unknown>;
        if (raw) {
          list.push(normalizeHelpdeskTicket(d.id, raw));
        }
      });
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onUpdate(list);
    },
    (error) => {
      console.warn('[Helpdesk] Tickets listener error:', error);
    }
  );
}

export function subscribeSingleHelpdeskTicket(
  ticketId: string,
  onUpdate: (ticket: HelpdeskTicket | null) => void
): Unsubscribe {
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}`;
  return onSnapshot(
    doc(db, HELPDESK_COLLECTIONS.TICKETS, ticketId),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      onUpdate(normalizeHelpdeskTicket(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      console.warn('[Helpdesk] Single ticket listener error:', path, error);
    }
  );
}

export function subscribeTicketMessages(
  ticketId: string,
  onUpdate: (messages: HelpdeskMessage[]) => void
): Unsubscribe {
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}/messages`;
  return onSnapshot(
    collection(db, HELPDESK_COLLECTIONS.TICKETS, ticketId, 'messages'),
    (snap) => {
      const list: HelpdeskMessage[] = [];
      snap.forEach((d) => {
        const raw = d.data() as Record<string, unknown>;
        if (raw) {
          list.push(normalizeHelpdeskMessage(d.id, ticketId, raw));
        }
      });
      list.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onUpdate(list);
    },
    (error) => {
      console.warn('[Helpdesk] Messages listener error:', path, error);
    }
  );
}

export function subscribeTicketAuditLogs(
  ticketId: string,
  onUpdate: (logs: HelpdeskAuditLog[]) => void
): Unsubscribe {
  const path = `${HELPDESK_COLLECTIONS.TICKETS}/${ticketId}/logs`;
  const q = query(
    collection(db, HELPDESK_COLLECTIONS.TICKETS, ticketId, 'logs'),
    orderBy('createdAtMs', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: HelpdeskAuditLog[] = [];
      snap.forEach((d) => {
        const data = d.data() as HelpdeskAuditLog;
        if (data?.id) list.push(data);
      });
      onUpdate(list);
    },
    (error) => {
      console.warn('[Helpdesk] Logs listener error:', path, error);
    }
  );
}

export function getVisitorStatusLabel(ticket: HelpdeskTicket): {
  label: string;
  tone: 'amber' | 'teal' | 'indigo' | 'emerald' | 'rose';
} {
  switch (ticket.status) {
    case 'OPEN':
      return { label: 'Menunggu Agent', tone: 'amber' };
    case 'IN_PROGRESS':
      return {
        label: ticket.assignedAgentName
          ? `Ditangani oleh ${ticket.assignedAgentName}`
          : 'Sedang Ditangani Agent',
        tone: 'teal',
      };
    case 'PENDING':
      return { label: 'Menunggu Balasan Anda', tone: 'indigo' };
    case 'ESCALATED':
      return { label: 'Dieskalasikan ke Supervisor', tone: 'rose' };
    case 'RESOLVED':
      return { label: 'Selesai', tone: 'emerald' };
    default:
      return { label: ticket.status, tone: 'amber' };
  }
}

export type HelpdeskStatusBadgeTone = HelpdeskTicketStatus;
