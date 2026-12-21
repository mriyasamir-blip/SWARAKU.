import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, ensureFirebaseAuthSession } from '../lib/firebase';
import type { UserAccount } from '../types/vore';
import {
  isAreaMatch,
  isExactNameMatch,
  isKorcamRole,
  isKorwilRole,
  isProvinceMatch,
  isRelawanRole,
  isSuperAdminRole,
  normalizeAreaText,
  resolveUserKotaScope,
  resolveUserProvinsi,
} from '../utils/hierarchyAccess';

export const INTERNAL_CHATS_COLLECTION = 'internal_chats';

export interface InternalChatThread {
  id: string;
  participants: string[];
  participantIds: string[];
  participantEmails: string[];
  participantNames: Record<string, string>;
  participantRoles: Record<string, string>;
  participantWilayah: Record<string, string>;
  initiatedByUid: string;
  initiatedByRole?: string;
  lastMessageText?: string;
  lastMessageSenderId?: string;
  lastMessageSenderName?: string;
  lastMessageAtMs?: number;
  unreadCounts: Record<string, number>;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface InternalChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderRole?: string;
  text: string;
  createdAtMs: number;
}

export type ChatRoleTier =
  | 'superadmin'
  | 'admin'
  | 'tim_support'
  | 'korwil'
  | 'korcam'
  | 'relawan'
  | 'other';

/**
 * Helper tunggal penentu identitas unik user komunikasi tim di ?mode=apps & ?mode=pusat.
 * Menggunakan user.id jika tersedia, fallback ke user.email.toLowerCase().trim(), lalu username.
 */
export function getChatUserId(user?: {
  id?: string | null;
  email?: string | null;
  username?: string | null;
} | null): string {
  if (!user) return '';
  const cleanId = String(user.id || '').trim();
  if (cleanId) return cleanId;
  const cleanEmail = String(user.email || '').trim().toLowerCase();
  if (cleanEmail) return cleanEmail;
  return String(user.username || '').trim().toLowerCase();
}

export function normalizeChatEmail(email?: string | null): string {
  return String(email || '').trim().toLowerCase();
}

function getSafeTimestampMs(value: unknown, fallbackMs?: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (value && typeof value === 'object') {
    const maybeTs = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      try {
        const ms = maybeTs.toMillis();
        if (Number.isFinite(ms) && ms > 0) return ms;
      } catch {
        // Fallback below
      }
    }
    if (typeof maybeTs.seconds === 'number' && Number.isFinite(maybeTs.seconds)) {
      return maybeTs.seconds * 1000;
    }
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (typeof fallbackMs === 'number' && Number.isFinite(fallbackMs) && fallbackMs > 0) {
    return fallbackMs;
  }
  return Date.now();
}

/**
 * Normalisasi role secara case-insensitive agar semua varian terbaca benar:
 * admin, admin pusat, admin daerah, superadmin, super admin, zuper admin, korwil, korcam, relawan.
 */
export function getChatRoleTier(role?: string | null): ChatRoleTier {
  const raw = String(role || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (!raw) return 'other';
  if (
    raw === 'superadmin' ||
    raw === 'zuperadmin' ||
    raw.includes('superadmin') ||
    raw.includes('zuperadmin')
  ) {
    return 'superadmin';
  }
  if (
    raw === 'admin' ||
    raw === 'adminpusat' ||
    raw === 'admindaerah' ||
    raw.startsWith('admin')
  ) {
    return 'admin';
  }
  if (raw === 'timsupport' || raw.includes('timsupport')) {
    return 'tim_support';
  }
  if (raw === 'korwil' || raw === 'timsukses' || raw.includes('korwil')) {
    return 'korwil';
  }
  if (raw === 'korcam' || raw === 'kader' || raw.includes('korcam')) {
    return 'korcam';
  }
  if (raw === 'relawan' || raw.includes('relawan')) {
    return 'relawan';
  }
  return 'other';
}

export function getChatRoleLabel(role?: string | null): string {
  const tier = getChatRoleTier(role);
  switch (tier) {
    case 'superadmin':
      return 'Superadmin';
    case 'admin': {
      const lower = String(role || '').toLowerCase();
      if (lower.includes('daerah')) return 'Admin Daerah';
      if (lower.includes('pusat')) return 'Admin Pusat';
      return 'Admin';
    }
    case 'tim_support':
      return 'Tim Support';
    case 'korwil':
      return 'Korwil';
    case 'korcam':
      return 'Korcam';
    case 'relawan':
      return 'Relawan';
    default:
      return String(role || 'Tim');
  }
}

export function formatChatWilayah(user?: UserAccount | null): string {
  if (!user) return '-';
  const parts = [
    String(user.kota || '').trim(),
    String(user.kecamatan || '').trim(),
  ].filter((p) => p && p !== '-');
  if (parts.length > 0) return parts.join(' • ');
  const fallback = String(user.wilayah || user.provinsi || '').trim();
  return fallback && fallback !== '-' ? fallback : 'Nasional';
}

function sanitizeIdPart(id: string): string {
  return String(id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 56);
}

/**
 * Deterministic 1-to-1 chat room ID: [idPengirim, idPenerima].sort().join('__').
 * Preserves strict Firestore ID safety ([a-zA-Z0-9_-]+, <= 128 chars).
 */
export function buildInternalChatId(uidA: string, uidB: string): string {
  const a = sanitizeIdPart(uidA);
  const b = sanitizeIdPart(uidB);
  const [first, second] = [a, b].sort((x, y) => x.localeCompare(y));
  return `${first}__${second}`.slice(0, 128);
}

export function getThreadParticipantIds(thread: Partial<InternalChatThread>): string[] {
  const set = new Set<string>();
  if (Array.isArray(thread.participants)) {
    thread.participants.forEach((v) => {
      const s = String(v || '').trim();
      if (s) set.add(s);
    });
  }
  if (Array.isArray(thread.participantIds)) {
    thread.participantIds.forEach((v) => {
      const s = String(v || '').trim();
      if (s) set.add(s);
    });
  }
  return Array.from(set);
}

export function isUserInThread(
  thread: Partial<InternalChatThread>,
  userId: string,
  userEmail?: string
): boolean {
  const ids = getThreadParticipantIds(thread);
  if (userId && ids.includes(userId)) return true;
  const cleanEmail = normalizeChatEmail(userEmail);
  if (cleanEmail && Array.isArray(thread.participantEmails)) {
    return thread.participantEmails.some((e) => normalizeChatEmail(e) === cleanEmail);
  }
  return false;
}

export function getPeerIdFromThread(
  thread: InternalChatThread,
  currentUserId: string,
  currentUserEmail?: string
): string | null {
  const ids = getThreadParticipantIds(thread);
  const byId = ids.find((id) => id !== currentUserId);
  if (byId && ids.includes(currentUserId)) return byId;

  // Fallback when matched via email across slightly different account IDs
  const cleanEmail = normalizeChatEmail(currentUserEmail);
  if (cleanEmail && Array.isArray(thread.participantEmails)) {
    const myIdx = thread.participantEmails.findIndex(
      (e) => normalizeChatEmail(e) === cleanEmail
    );
    if (myIdx !== -1 && ids.length === 2) {
      return ids[myIdx === 0 ? 1 : 0] || ids[0];
    }
  }
  return byId || null;
}

function isSameKorcamForRelawan(relawan: UserAccount, korcam: UserAccount): boolean {
  if (!isKorcamRole(korcam.role) && getChatRoleTier(korcam.role) !== 'korcam') return false;

  if (relawan.korcamId && relawan.korcamId === korcam.id) return true;
  if (relawan.korcamNama && isExactNameMatch(relawan.korcamNama, korcam.nama)) return true;
  if (Array.isArray(korcam.kaderIds) && korcam.kaderIds.includes(relawan.id)) return true;

  const rKec = normalizeAreaText(relawan.kecamatan);
  const kKec = normalizeAreaText(korcam.kecamatan);
  const rKota = resolveUserKotaScope(relawan);
  const kKota = resolveUserKotaScope(korcam);

  if (rKec && kKec) {
    const kecMatch = isAreaMatch(rKec, kKec);
    const kotaMatch = !rKota || !kKota || isAreaMatch(rKota, kKota);
    return kecMatch && kotaMatch;
  }

  if (!rKec && rKota && kKota) {
    return isAreaMatch(rKota, kKota);
  }

  return false;
}

function isSameRelawanForKorcam(korcam: UserAccount, relawan: UserAccount): boolean {
  return (
    (isRelawanRole(relawan.role) || getChatRoleTier(relawan.role) === 'relawan') &&
    isSameKorcamForRelawan(relawan, korcam)
  );
}

function isSameKorwilForKorcam(korcam: UserAccount, korwil: UserAccount): boolean {
  if (!isKorwilRole(korwil.role) && getChatRoleTier(korwil.role) !== 'korwil') return false;

  if (korcam.timSuksesId && korcam.timSuksesId === korwil.id) return true;
  if (korcam.timSuksesNama && isExactNameMatch(korcam.timSuksesNama, korwil.nama)) return true;
  if (
    korcam.didaftarkanOlehTimSukses &&
    isExactNameMatch(korcam.didaftarkanOlehTimSukses, korwil.nama)
  ) {
    return true;
  }
  if (Array.isArray(korwil.kaderIds) && korwil.kaderIds.includes(korcam.id)) return true;

  const cKota = resolveUserKotaScope(korcam);
  const wKota = resolveUserKotaScope(korwil);
  if (cKota && wKota) {
    return isAreaMatch(cKota, wKota);
  }

  const cProv = resolveUserProvinsi(korcam);
  const wProv = resolveUserProvinsi(korwil);
  if (!wKota && wProv && cProv && isProvinceMatch(wProv, cProv)) {
    return true;
  }

  return false;
}

/**
 * Aturan hierarki direktori kontak:
 * - Relawan: Korcam atasannya / di kecamatannya.
 * - Korcam: Korwil atasannya / di wilayahnya + Relawan di bawah kecamatannya.
 * - Korwil: WAJIB melihat Admin (Admin, Admin Pusat, Admin Daerah), Superadmin, dan Korcam bawahannya (kecuali Relawan).
 * - Admin (Pusat/Daerah/Admin): Korwil, sesama Admin, Superadmin.
 * - Superadmin / Zuper Admin: Admin, Korwil, Korcam (tanpa akses langsung ke Relawan).
 */
export function canInitiateInternalChat(
  viewer: UserAccount,
  target: UserAccount
): boolean {
  if (!viewer || !target) return false;
  const viewerId = getChatUserId(viewer);
  const targetId = getChatUserId(target);
  if (!viewerId || !targetId || viewerId === targetId) return false;
  if (target.status && target.status.trim().toLowerCase() !== 'aktif') return false;

  const vTier = getChatRoleTier(viewer.role);
  const tTier = getChatRoleTier(target.role);

  if (vTier === 'relawan') {
    if (tTier !== 'korcam') return false;
    return isSameKorcamForRelawan(viewer, target);
  }

  if (vTier === 'korcam') {
    if (tTier === 'korwil') return isSameKorwilForKorcam(viewer, target);
    if (tTier === 'relawan') return isSameRelawanForKorcam(viewer, target);
    return false;
  }

  if (vTier === 'korwil') {
    if (tTier === 'superadmin' || tTier === 'admin' || tTier === 'tim_support') return true;
    if (tTier === 'korcam') return isSameKorwilForKorcam(target, viewer);
    return false;
  }

  if (vTier === 'tim_support') {
    return (
      tTier === 'superadmin' ||
      tTier === 'admin' ||
      tTier === 'tim_support' ||
      tTier === 'korwil' ||
      tTier === 'korcam'
    );
  }

  if (vTier === 'admin') {
    return (
      tTier === 'superadmin' ||
      tTier === 'admin' ||
      tTier === 'tim_support' ||
      tTier === 'korwil'
    );
  }

  if (vTier === 'superadmin') {
    if (tTier === 'relawan') return false;
    return (
      tTier === 'superadmin' ||
      tTier === 'admin' ||
      tTier === 'tim_support' ||
      tTier === 'korwil' ||
      tTier === 'korcam'
    );
  }

  return false;
}

/**
 * Validasi akses percakapan yang SUDAH ADA di Firestore:
 * SEMUA dokumen internal_chats yang memuat ID/email user yang sedang login WAJIB muncul,
 * kecuali pasangan terlarang keras (Superadmin/Admin/Korwil <-> Relawan).
 */
export function canAccessExistingThread(
  viewer: UserAccount,
  thread: InternalChatThread
): boolean {
  const viewerId = getChatUserId(viewer);
  if (!isUserInThread(thread, viewerId, viewer.email)) return false;

  const otherId = getPeerIdFromThread(thread, viewerId, viewer.email);
  if (!otherId) return false;

  const vTier = getChatRoleTier(viewer.role);
  const oTier = getChatRoleTier(thread.participantRoles?.[otherId]);

  // Akun ber-role Tim Support (case-insensitive) selalu diizinkan membaca ruang di mana ID/emailnya tercantum
  if (vTier === 'tim_support' || oTier === 'tim_support') {
    return true;
  }

  // Hard block Superadmin / Admin / Korwil <-> Relawan
  if (
    ((vTier === 'superadmin' || vTier === 'admin' || vTier === 'korwil') && oTier === 'relawan') ||
    (vTier === 'relawan' && (oTier === 'superadmin' || oTier === 'admin' || oTier === 'korwil'))
  ) {
    return false;
  }

  return true;
}

export function getAllowedContactsForUser(
  viewer: UserAccount,
  allUsers: UserAccount[]
): UserAccount[] {
  const rank: Record<ChatRoleTier, number> = {
    superadmin: 1,
    admin: 2,
    tim_support: 3,
    korwil: 4,
    korcam: 5,
    relawan: 6,
    other: 7,
  };

  return allUsers
    .filter((u) => canInitiateInternalChat(viewer, u))
    .sort((a, b) => {
      const rDiff = rank[getChatRoleTier(a.role)] - rank[getChatRoleTier(b.role)];
      if (rDiff !== 0) return rDiff;
      return String(a.nama || '').localeCompare(String(b.nama || ''));
    });
}

function normalizeThreadDoc(docId: string, raw: Record<string, unknown>): InternalChatThread | null {
  const participants = Array.isArray(raw.participants)
    ? raw.participants.map((v) => String(v || '').trim()).filter(Boolean)
    : [];
  const participantIds = Array.isArray(raw.participantIds)
    ? raw.participantIds.map((v) => String(v || '').trim()).filter(Boolean)
    : [];
  const mergedIds = Array.from(new Set([...participants, ...participantIds]));
  if (mergedIds.length < 2) return null;

  const participantEmails = Array.isArray(raw.participantEmails)
    ? raw.participantEmails.map((v) => normalizeChatEmail(String(v || ''))).filter(Boolean)
    : [];

  const updatedAtMs = getSafeTimestampMs(raw.updatedAt, raw.updatedAtMs);
  const createdAtMs = getSafeTimestampMs(raw.createdAt, raw.createdAtMs);
  const lastMessageAtMs = getSafeTimestampMs(raw.lastMessageAtMs, updatedAtMs);

  return {
    id: String(raw.id || docId),
    participants: participants.length === 2 ? participants : mergedIds.slice(0, 2),
    participantIds: participantIds.length === 2 ? participantIds : mergedIds.slice(0, 2),
    participantEmails,
    participantNames: (raw.participantNames as Record<string, string>) || {},
    participantRoles: (raw.participantRoles as Record<string, string>) || {},
    participantWilayah: (raw.participantWilayah as Record<string, string>) || {},
    initiatedByUid: String(raw.initiatedByUid || mergedIds[0] || ''),
    initiatedByRole: raw.initiatedByRole ? String(raw.initiatedByRole) : undefined,
    lastMessageText: raw.lastMessageText ? String(raw.lastMessageText) : '',
    lastMessageSenderId: raw.lastMessageSenderId
      ? String(raw.lastMessageSenderId)
      : undefined,
    lastMessageSenderName: raw.lastMessageSenderName
      ? String(raw.lastMessageSenderName)
      : undefined,
    lastMessageAtMs,
    unreadCounts: (raw.unreadCounts as Record<string, number>) || {},
    createdAtMs,
    updatedAtMs,
  };
}

/**
 * 100% Real-time Firestore listener TANPA orderBy di query Firestore (bebas composite index error!).
 * Mendengarkan field `participants`, fallback legacy `participantIds`, dan `participantEmails`.
 * Pengurutan dilakukan sepenuhnya di client (JavaScript .sort()).
 */
export function subscribeUserInternalChats(
  user: UserAccount,
  onUpdate: (threads: InternalChatThread[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const userId = getChatUserId(user);
  const userEmail = normalizeChatEmail(user.email);

  if (!userId && !userEmail) {
    onUpdate([]);
    return () => {};
  }

  const bucketBySource: Record<string, Map<string, InternalChatThread>> = {
    participants: new Map(),
    participantsEmail: new Map(),
    participantIds: new Map(),
    participantEmails: new Map(),
  };

  const emitMerged = () => {
    const merged = new Map<string, InternalChatThread>();
    Object.values(bucketBySource).forEach((sourceMap) => {
      sourceMap.forEach((thread, id) => {
        const existing = merged.get(id);
        if (!existing || thread.updatedAtMs >= existing.updatedAtMs) {
          merged.set(id, thread);
        }
      });
    });

    const visible: InternalChatThread[] = [];
    merged.forEach((thread) => {
      if (canAccessExistingThread(user, thread)) {
        visible.push(thread);
      }
    });

    visible.sort(
      (a, b) =>
        (b.lastMessageAtMs || b.updatedAtMs || 0) -
        (a.lastMessageAtMs || a.updatedAtMs || 0)
    );
    onUpdate(visible);
  };

  let cancelled = false;
  const unsubs: Unsubscribe[] = [];

  const attachListener = (
    sourceKey: 'participants' | 'participantsEmail' | 'participantIds' | 'participantEmails',
    field: 'participants' | 'participantIds' | 'participantEmails',
    value: string
  ) => {
    const q = query(
      collection(db, INTERNAL_CHATS_COLLECTION),
      where(field, 'array-contains', value),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (cancelled) return;
        const nextMap = new Map<string, InternalChatThread>();
        snap.forEach((docSnap) => {
          const parsed = normalizeThreadDoc(
            docSnap.id,
            docSnap.data() as Record<string, unknown>
          );
          if (parsed) {
            nextMap.set(parsed.id, parsed);
          }
        });
        bucketBySource[sourceKey] = nextMap;
        emitMerged();
      },
      (error) => {
        if (cancelled) return;
        console.warn(`[KomunikasiTim] Listener (${field}) error:`, error);
        onError?.(error.message || 'Gagal memuat daftar percakapan.');
      }
    );
    unsubs.push(unsub);
  };

  void (async () => {
    await ensureFirebaseAuthSession();
    if (cancelled) return;

    if (userId) {
      attachListener('participants', 'participants', userId);
      attachListener('participantIds', 'participantIds', userId);
    }
    if (userEmail) {
      if (userEmail !== userId) {
        attachListener('participantsEmail', 'participants', userEmail);
      }
      attachListener('participantEmails', 'participantEmails', userEmail);
    }
  })();

  return () => {
    cancelled = true;
    unsubs.forEach((u) => u());
  };
}

/**
 * 100% Real-time Firestore listener untuk subkoleksi messages.
 * Diurutkan aman di sisi client (tanpa orderBy Firestore agar doc dengan serverTimestamp null/missing tidak pernah hilang).
 */
export function subscribeInternalChatMessages(
  chatId: string,
  onUpdate: (messages: InternalChatMessage[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  if (!chatId) {
    onUpdate([]);
    return () => {};
  }

  let cancelled = false;
  let unsub: Unsubscribe | null = null;

  void (async () => {
    await ensureFirebaseAuthSession();
    if (cancelled) return;

    const q = query(
      collection(db, INTERNAL_CHATS_COLLECTION, chatId, 'messages'),
      limit(200)
    );

    unsub = onSnapshot(
      q,
      (snap) => {
        if (cancelled) return;
        const list: InternalChatMessage[] = [];
        snap.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          if (!raw || !raw.text) return;
          list.push({
            id: String(raw.id || docSnap.id),
            chatId: String(raw.chatId || chatId),
            senderId: String(raw.senderId || ''),
            senderName: String(raw.senderName || 'Pengguna'),
            senderRole: raw.senderRole ? String(raw.senderRole) : undefined,
            text: String(raw.text),
            createdAtMs: getSafeTimestampMs(raw.createdAt, raw.createdAtMs),
          });
        });
        list.sort((a, b) => a.createdAtMs - b.createdAtMs);
        onUpdate(list);
      },
      (error) => {
        if (cancelled) return;
        console.warn('[KomunikasiTim] Messages listener error:', error);
        onError?.(error.message || 'Gagal memuat isi percakapan.');
      }
    );
  })();

  return () => {
    cancelled = true;
    unsub?.();
  };
}

export async function markInternalChatRead(
  chatId: string,
  userId: string,
  currentUnreadCounts: Record<string, number>
): Promise<void> {
  if (!chatId || !userId || !currentUnreadCounts[userId]) return;
  try {
    await ensureFirebaseAuthSession();
    const nextUnread: Record<string, number> = {
      ...currentUnreadCounts,
      [userId]: 0,
    };
    await updateDoc(doc(db, INTERNAL_CHATS_COLLECTION, chatId), {
      unreadCounts: nextUnread,
      updatedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking
  }
}

export async function sendInternalChatMessage(params: {
  sender: UserAccount;
  target: {
    id: string;
    email?: string;
    nama: string;
    role: string;
    wilayahLabel: string;
  };
  existingThread?: InternalChatThread | null;
  text: string;
}): Promise<string> {
  const { sender, target, existingThread } = params;
  const cleanText = String(params.text || '').trim().slice(0, 2000);
  if (!cleanText) {
    throw new Error('Pesan tidak boleh kosong.');
  }

  const senderId = getChatUserId(sender);
  const targetId = String(target.id || '').trim() || normalizeChatEmail(target.email);
  if (!senderId || !targetId || senderId === targetId) {
    throw new Error('Identitas pengirim atau penerima tidak valid.');
  }

  await ensureFirebaseAuthSession();

  // Hard security guard before writing
  const senderTier = getChatRoleTier(sender.role);
  const targetTier = getChatRoleTier(target.role);
  if (
    ((senderTier === 'superadmin' || senderTier === 'admin' || senderTier === 'korwil') &&
      targetTier === 'relawan') ||
    (senderTier === 'relawan' &&
      (targetTier === 'superadmin' || targetTier === 'admin' || targetTier === 'korwil'))
  ) {
    throw new Error('Percakapan langsung dengan Relawan hanya diizinkan melalui Korcam.');
  }

  const chatId = existingThread?.id || buildInternalChatId(senderId, targetId);
  const nowMs = Date.now();
  const chatRef = doc(db, INTERNAL_CHATS_COLLECTION, chatId);

  const sortedParticipants = [senderId, targetId].sort((a, b) => a.localeCompare(b));
  const senderEmail = normalizeChatEmail(sender.email);
  const targetEmail = normalizeChatEmail(target.email);
  const participantEmails = Array.from(
    new Set([senderEmail, targetEmail, ...(existingThread?.participantEmails || [])].filter(Boolean))
  ).slice(0, 2);

  // Check remote doc if no local thread reference to prevent overwriting or rule mismatches
  let remoteExists = Boolean(existingThread);
  let baseUnread: Record<string, number> = existingThread?.unreadCounts || {};
  let baseNames: Record<string, string> = existingThread?.participantNames || {};
  let baseRoles: Record<string, string> = existingThread?.participantRoles || {};
  let baseWilayah: Record<string, string> = existingThread?.participantWilayah || {};
  let baseParticipants = existingThread?.participants || sortedParticipants;
  let baseParticipantIds = existingThread?.participantIds || sortedParticipants;
  let baseInitiatedByUid = existingThread?.initiatedByUid || senderId;
  let baseCreatedAtMs = existingThread?.createdAtMs || nowMs;

  if (!existingThread) {
    try {
      const snap = await getDoc(chatRef);
      if (snap.exists()) {
        const parsed = normalizeThreadDoc(snap.id, snap.data() as Record<string, unknown>);
        if (parsed) {
          remoteExists = true;
          baseUnread = parsed.unreadCounts;
          baseNames = parsed.participantNames;
          baseRoles = parsed.participantRoles;
          baseWilayah = parsed.participantWilayah;
          baseParticipants = parsed.participants;
          baseParticipantIds = parsed.participantIds;
          baseInitiatedByUid = parsed.initiatedByUid;
          baseCreatedAtMs = parsed.createdAtMs;
        }
      }
    } catch {
      // Proceed as create
    }
  }

  const nextUnread: Record<string, number> = {
    ...baseUnread,
    [senderId]: 0,
    [targetId]: (Number(baseUnread[targetId]) || 0) + 1,
  };

  // Ensure the senderId stored on messages strictly matches an ID inside the room doc's participants
  const effectiveSenderId = baseParticipants.includes(senderId)
    ? senderId
    : baseParticipantIds.includes(senderId)
      ? senderId
      : senderId;

  const basePayload: Record<string, unknown> = {
    id: chatId,
    participants: baseParticipants,
    participantIds: baseParticipantIds,
    participantNames: {
      ...baseNames,
      [senderId]: String(sender.nama || sender.username || 'Tim').slice(0, 120),
      [targetId]: String(target.nama || 'Tim').slice(0, 120),
    },
    participantRoles: {
      ...baseRoles,
      [senderId]: String(sender.role || '').slice(0, 40),
      [targetId]: String(target.role || '').slice(0, 40),
    },
    participantWilayah: {
      ...baseWilayah,
      [senderId]: formatChatWilayah(sender).slice(0, 120),
      [targetId]: (target.wilayahLabel || '-').slice(0, 120),
    },
    initiatedByUid: baseInitiatedByUid,
    lastMessageText: cleanText.slice(0, 500),
    lastMessageSenderId: effectiveSenderId,
    lastMessageSenderName: String(sender.nama || sender.username || 'Tim').slice(0, 120),
    lastMessageAtMs: nowMs,
    unreadCounts: nextUnread,
    createdAtMs: baseCreatedAtMs,
    updatedAtMs: nowMs,
    updatedAt: serverTimestamp(),
  };

  if (participantEmails.length > 0) {
    basePayload.participantEmails = participantEmails;
  }

  if (!remoteExists) {
    basePayload.initiatedByRole = String(sender.role || '').slice(0, 40);
    basePayload.createdAt = serverTimestamp();
    await setDoc(chatRef, basePayload);
  } else {
    await updateDoc(chatRef, basePayload);
  }

  const msgId = `im_${nowMs}_${Math.random().toString(36).slice(2, 8)}`.replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  await setDoc(doc(db, INTERNAL_CHATS_COLLECTION, chatId, 'messages', msgId), {
    id: msgId,
    chatId,
    senderId: effectiveSenderId,
    senderName: String(sender.nama || sender.username || 'Tim').slice(0, 120),
    senderRole: String(sender.role || '').slice(0, 40),
    text: cleanText,
    createdAtMs: nowMs,
    createdAt: serverTimestamp(),
  });

  return chatId;
}

export function getTotalInternalUnread(
  userId: string,
  threads: InternalChatThread[],
  userEmail?: string
): number {
  const cleanEmail = normalizeChatEmail(userEmail);
  return threads.reduce((sum, t) => {
    const direct = Number(t.unreadCounts?.[userId]) || 0;
    if (direct > 0) return sum + direct;
    if (cleanEmail && Array.isArray(t.participantEmails)) {
      const ids = getThreadParticipantIds(t);
      const myIdx = t.participantEmails.findIndex(
        (e) => normalizeChatEmail(e) === cleanEmail
      );
      if (myIdx !== -1 && ids[myIdx] && ids[myIdx] !== userId) {
        return sum + (Number(t.unreadCounts?.[ids[myIdx]]) || 0);
      }
    }
    return sum;
  }, 0);
}

export { isSuperAdminRole };
