import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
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
  participantIds: string[];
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

export type ChatRoleTier = 'superadmin' | 'admin' | 'korwil' | 'korcam' | 'relawan' | 'other';

export function getChatRoleTier(role?: string | null): ChatRoleTier {
  const raw = String(role || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  if (raw === 'superadmin' || raw === 'zuperadmin') return 'superadmin';
  if (raw === 'admin' || raw === 'adminpusat' || raw === 'admindaerah') return 'admin';
  if (raw === 'korwil' || raw === 'timsukses') return 'korwil';
  if (raw === 'korcam' || raw === 'kader') return 'korcam';
  if (raw === 'relawan') return 'relawan';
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
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 56);
}

/**
 * Deterministic 1-to-1 chat room ID (always <= 128 chars, strictly [a-zA-Z0-9_-]+).
 */
export function buildInternalChatId(uidA: string, uidB: string): string {
  const a = sanitizeIdPart(uidA);
  const b = sanitizeIdPart(uidB);
  const [first, second] = [a, b].sort((x, y) => x.localeCompare(y));
  return `ic_${first}__${second}`.slice(0, 128);
}

function isSameKorcamForRelawan(relawan: UserAccount, korcam: UserAccount): boolean {
  if (!isKorcamRole(korcam.role)) return false;

  // Direct assigned Korcam link takes priority
  if (relawan.korcamId && relawan.korcamId === korcam.id) return true;
  if (relawan.korcamNama && isExactNameMatch(relawan.korcamNama, korcam.nama)) return true;
  if (Array.isArray(korcam.kaderIds) && korcam.kaderIds.includes(relawan.id)) return true;

  // Territorial match: same Kecamatan (+ Kota if both present)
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
  return isRelawanRole(relawan.role) && isSameKorcamForRelawan(relawan, korcam);
}

function isSameKorwilForKorcam(korcam: UserAccount, korwil: UserAccount): boolean {
  if (!isKorwilRole(korwil.role)) return false;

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
 * STRICT HIERARCHY RULE — Can `viewer` INITIATE / SEE `target` in their contact directory?
 * - Relawan: ONLY Korcam atasannya / di kecamatannya.
 * - Korcam: Korwil atasannya / di wilayahnya + Relawan di bawah kecamatannya.
 * - Korwil: Admin (Pusat/Daerah/Admin) + Superadmin + Korcam di bawah wilayahnya.
 * - Admin (Pusat/Daerah/Admin): Korwil, sesama Admin, Superadmin. (NO Relawan, NO Korcam direct)
 * - Superadmin / Zuper Admin: ALL (Admin, Korwil, Korcam), HARD-EXCLUDING Relawan.
 */
export function canInitiateInternalChat(
  viewer: UserAccount,
  target: UserAccount
): boolean {
  if (!viewer || !target) return false;
  if (viewer.id === target.id) return false;
  if (target.status && target.status !== 'Aktif') return false;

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
    if (tTier === 'superadmin' || tTier === 'admin') return true;
    if (tTier === 'korcam') return isSameKorwilForKorcam(target, viewer);
    return false;
  }

  if (vTier === 'admin') {
    return tTier === 'superadmin' || tTier === 'admin' || tTier === 'korwil';
  }

  if (vTier === 'superadmin') {
    // Hard filter: Superadmin MUST NEVER contact or see Relawan
    if (tTier === 'relawan') return false;
    return tTier === 'superadmin' || tTier === 'admin' || tTier === 'korwil' || tTier === 'korcam';
  }

  return false;
}

/**
 * Can `viewer` interact (view & reply) with an EXISTING chat thread?
 * Allows Korcam to receive & reply if Superadmin initiated the thread!
 * Still hard-blocks Superadmin <-> Relawan in all cases.
 */
export function canAccessExistingThread(
  viewer: UserAccount,
  thread: InternalChatThread
): boolean {
  if (!thread.participantIds.includes(viewer.id)) return false;
  const otherId = thread.participantIds.find((id) => id !== viewer.id);
  if (!otherId) return false;

  const vTier = getChatRoleTier(viewer.role);
  const oTier = getChatRoleTier(thread.participantRoles?.[otherId]);

  // Hard block Superadmin <-> Relawan regardless of initiator
  if (
    (vTier === 'superadmin' && oTier === 'relawan') ||
    (vTier === 'relawan' && oTier === 'superadmin')
  ) {
    return false;
  }

  // Hard block Admin <-> Relawan & Korwil <-> Relawan
  if (
    ((vTier === 'admin' || vTier === 'korwil') && oTier === 'relawan') ||
    (vTier === 'relawan' && (oTier === 'admin' || oTier === 'korwil'))
  ) {
    return false;
  }

  // Korcam CAN reply in inbox if Superadmin initiated the conversation
  if (
    vTier === 'korcam' &&
    oTier === 'superadmin' &&
    thread.initiatedByUid === otherId
  ) {
    return true;
  }

  // For other pairs, allow if allowed by role tier matrix
  if (vTier === 'relawan') return oTier === 'korcam';
  if (vTier === 'korcam') return oTier === 'korwil' || oTier === 'relawan';
  if (vTier === 'korwil') return oTier === 'superadmin' || oTier === 'admin' || oTier === 'korcam';
  if (vTier === 'admin') return oTier === 'superadmin' || oTier === 'admin' || oTier === 'korwil';
  if (vTier === 'superadmin') {
    return oTier !== 'relawan' && oTier !== 'other';
  }
  return false;
}

export function getAllowedContactsForUser(
  viewer: UserAccount,
  allUsers: UserAccount[]
): UserAccount[] {
  const rank: Record<ChatRoleTier, number> = {
    superadmin: 1,
    admin: 2,
    korwil: 3,
    korcam: 4,
    relawan: 5,
    other: 6,
  };

  return allUsers
    .filter((u) => canInitiateInternalChat(viewer, u))
    .sort((a, b) => {
      const rDiff = rank[getChatRoleTier(a.role)] - rank[getChatRoleTier(b.role)];
      if (rDiff !== 0) return rDiff;
      return String(a.nama || '').localeCompare(String(b.nama || ''));
    });
}

export function subscribeUserInternalChats(
  user: UserAccount,
  onUpdate: (threads: InternalChatThread[]) => void,
  onError?: (errMsg: string) => void
): Unsubscribe {
  const q = query(
    collection(db, INTERNAL_CHATS_COLLECTION),
    where('participantIds', 'array-contains', user.id),
    limit(100)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: InternalChatThread[] = [];
      snap.forEach((docSnap) => {
        const raw = docSnap.data() as Partial<InternalChatThread>;
        if (!raw || !Array.isArray(raw.participantIds) || raw.participantIds.length !== 2) {
          return;
        }
        const thread: InternalChatThread = {
          id: String(raw.id || docSnap.id),
          participantIds: raw.participantIds.map(String),
          participantNames: (raw.participantNames as Record<string, string>) || {},
          participantRoles: (raw.participantRoles as Record<string, string>) || {},
          participantWilayah: (raw.participantWilayah as Record<string, string>) || {},
          initiatedByUid: String(raw.initiatedByUid || ''),
          initiatedByRole: raw.initiatedByRole ? String(raw.initiatedByRole) : undefined,
          lastMessageText: raw.lastMessageText ? String(raw.lastMessageText) : '',
          lastMessageSenderId: raw.lastMessageSenderId
            ? String(raw.lastMessageSenderId)
            : undefined,
          lastMessageSenderName: raw.lastMessageSenderName
            ? String(raw.lastMessageSenderName)
            : undefined,
          lastMessageAtMs: Number(raw.lastMessageAtMs || raw.updatedAtMs || 0),
          unreadCounts: (raw.unreadCounts as Record<string, number>) || {},
          createdAtMs: Number(raw.createdAtMs || Date.now()),
          updatedAtMs: Number(raw.updatedAtMs || Date.now()),
        };

        if (canAccessExistingThread(user, thread)) {
          list.push(thread);
        }
      });

      list.sort((a, b) => (b.lastMessageAtMs || b.updatedAtMs) - (a.lastMessageAtMs || a.updatedAtMs));
      onUpdate(list);
    },
    (error) => {
      console.warn('[KomunikasiTim] Threads listener error:', error);
      onError?.(error.message || 'Gagal memuat daftar percakapan.');
    }
  );
}

export function subscribeInternalChatMessages(
  chatId: string,
  onUpdate: (messages: InternalChatMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, INTERNAL_CHATS_COLLECTION, chatId, 'messages'),
    orderBy('createdAtMs', 'asc'),
    limit(200)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: InternalChatMessage[] = [];
      snap.forEach((docSnap) => {
        const raw = docSnap.data() as Partial<InternalChatMessage>;
        if (raw && raw.text) {
          list.push({
            id: String(raw.id || docSnap.id),
            chatId: String(raw.chatId || chatId),
            senderId: String(raw.senderId || ''),
            senderName: String(raw.senderName || 'Pengguna'),
            senderRole: raw.senderRole ? String(raw.senderRole) : undefined,
            text: String(raw.text),
            createdAtMs: Number(raw.createdAtMs || Date.now()),
          });
        }
      });
      onUpdate(list);
    },
    (error) => {
      console.warn('[KomunikasiTim] Messages listener error:', error);
    }
  );
}

export async function markInternalChatRead(
  chatId: string,
  userId: string,
  currentUnreadCounts: Record<string, number>
): Promise<void> {
  if (!currentUnreadCounts[userId]) return;
  try {
    const nextUnread: Record<string, number> = {
      ...currentUnreadCounts,
      [userId]: 0,
    };
    await updateDoc(doc(db, INTERNAL_CHATS_COLLECTION, chatId), {
      unreadCounts: nextUnread,
      updatedAtMs: Date.now(),
    });
  } catch {
    // Non-blocking
  }
}

export async function sendInternalChatMessage(params: {
  sender: UserAccount;
  target: {
    id: string;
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

  // Hard security guard before writing
  const senderTier = getChatRoleTier(sender.role);
  const targetTier = getChatRoleTier(target.role);
  if (
    (senderTier === 'superadmin' && targetTier === 'relawan') ||
    (senderTier === 'relawan' && targetTier === 'superadmin')
  ) {
    throw new Error('Percakapan langsung antara Superadmin dan Relawan tidak diizinkan.');
  }

  const chatId = existingThread?.id || buildInternalChatId(sender.id, target.id);
  const nowMs = Date.now();
  const chatRef = doc(db, INTERNAL_CHATS_COLLECTION, chatId);

  const prevUnread = existingThread?.unreadCounts || {};
  const nextUnread: Record<string, number> = {
    [sender.id]: 0,
    [target.id]: (Number(prevUnread[target.id]) || 0) + 1,
  };

  if (!existingThread) {
    const newThreadPayload: InternalChatThread = {
      id: chatId,
      participantIds: [sender.id, target.id].sort((a, b) => a.localeCompare(b)),
      participantNames: {
        [sender.id]: sender.nama.slice(0, 120),
        [target.id]: target.nama.slice(0, 120),
      },
      participantRoles: {
        [sender.id]: String(sender.role || '').slice(0, 40),
        [target.id]: String(target.role || '').slice(0, 40),
      },
      participantWilayah: {
        [sender.id]: formatChatWilayah(sender).slice(0, 120),
        [target.id]: (target.wilayahLabel || '-').slice(0, 120),
      },
      initiatedByUid: sender.id,
      initiatedByRole: String(sender.role || '').slice(0, 40),
      lastMessageText: cleanText.slice(0, 500),
      lastMessageSenderId: sender.id,
      lastMessageSenderName: sender.nama.slice(0, 120),
      lastMessageAtMs: nowMs,
      unreadCounts: nextUnread,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };
    await setDoc(chatRef, newThreadPayload);
  } else {
    await updateDoc(chatRef, {
      participantNames: {
        ...existingThread.participantNames,
        [sender.id]: sender.nama.slice(0, 120),
        [target.id]: target.nama.slice(0, 120),
      },
      participantRoles: {
        ...existingThread.participantRoles,
        [sender.id]: String(sender.role || '').slice(0, 40),
        [target.id]: String(target.role || '').slice(0, 40),
      },
      participantWilayah: {
        ...existingThread.participantWilayah,
        [sender.id]: formatChatWilayah(sender).slice(0, 120),
        [target.id]: (target.wilayahLabel || '-').slice(0, 120),
      },
      lastMessageText: cleanText.slice(0, 500),
      lastMessageSenderId: sender.id,
      lastMessageSenderName: sender.nama.slice(0, 120),
      lastMessageAtMs: nowMs,
      unreadCounts: nextUnread,
      updatedAtMs: nowMs,
    });
  }

  const msgId = `im_${nowMs}_${Math.random().toString(36).slice(2, 8)}`.replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
  const msgPayload: InternalChatMessage = {
    id: msgId,
    chatId,
    senderId: sender.id,
    senderName: sender.nama.slice(0, 120),
    senderRole: String(sender.role || '').slice(0, 40),
    text: cleanText,
    createdAtMs: nowMs,
  };
  await setDoc(doc(db, INTERNAL_CHATS_COLLECTION, chatId, 'messages', msgId), msgPayload);

  return chatId;
}

export function getTotalInternalUnread(
  userId: string,
  threads: InternalChatThread[]
): number {
  return threads.reduce((sum, t) => sum + (Number(t.unreadCounts?.[userId]) || 0), 0);
}

export { isSuperAdminRole };
