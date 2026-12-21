import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export const SWARAKU_NOTIFICATIONS_COLLECTION = 'swaraku_notifications';

export type NotificationCategory = 'berita' | 'kegiatan' | 'instruksi';
export type NotificationTarget = 'all' | 'apps' | 'pusat' | 'agent';
export type NotificationPriority = 'normal' | 'penting' | 'mendesak';

export interface SwarakuNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  targetPlatform: NotificationTarget;
  priority: NotificationPriority;
  createdByUid: string;
  createdByName: string;
  createdByRole?: string;
  recipientUid?: string;
  wilayah?: string;
  actionTab?: string;
  isRead?: boolean;
  readBy?: string[];
  createdAtMs: number;
}

export interface CreateNotificationPayload {
  category: NotificationCategory;
  title: string;
  body: string;
  targetPlatform: NotificationTarget;
  priority: NotificationPriority;
  createdByUid: string;
  createdByName: string;
  createdByRole?: string;
  recipientUid?: string;
  wilayah?: string;
  actionTab?: string;
}

const READ_STORAGE_PREFIX = 'swaraku_read_notifs_';
const LEGACY_READ_STORAGE_PREFIX = 'swaraku_notif_read_v1_';
const CLEARED_HISTORY_PREFIX = 'swaraku_cleared_notif_history_';
const ACK_ACTIVITY_PREFIX = 'swaraku_notif_ack_';
const MAX_STORED_READ_IDS = 300;
const MAX_READ_BY_UIDS = 200;

export function getNotificationCategoryLabel(category: NotificationCategory): string {
  switch (category) {
    case 'berita':
      return 'Berita Swaraku';
    case 'kegiatan':
      return 'Kegiatan Partai';
    case 'instruksi':
      return 'Instruksi';
    default:
      return 'Informasi';
  }
}

export function getNotificationPriorityLabel(priority: NotificationPriority): string {
  switch (priority) {
    case 'mendesak':
      return 'Mendesak';
    case 'penting':
      return 'Penting';
    default:
      return 'Info';
  }
}

function readJsonIdSet(key: string): Set<string> {
  if (typeof window === 'undefined' || !key) return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

function writeJsonIdSet(key: string, ids: Set<string>): void {
  if (typeof window === 'undefined' || !key) return;
  try {
    const list = Array.from(ids).slice(-MAX_STORED_READ_IDS);
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function getReadNotificationIds(userId: string): Set<string> {
  if (typeof window === 'undefined' || !userId) return new Set();
  const current = readJsonIdSet(`${READ_STORAGE_PREFIX}${userId}`);
  const legacy = readJsonIdSet(`${LEGACY_READ_STORAGE_PREFIX}${userId}`);
  if (legacy.size === 0) return current;
  legacy.forEach((id) => current.add(id));
  return current;
}

export function saveReadNotificationIds(userId: string, ids: Set<string>): void {
  if (!userId) return;
  writeJsonIdSet(`${READ_STORAGE_PREFIX}${userId}`, ids);
}

export function getClearedHistoryIds(userId: string): Set<string> {
  if (!userId) return new Set();
  return readJsonIdSet(`${CLEARED_HISTORY_PREFIX}${userId}`);
}

export function saveClearedHistoryIds(userId: string, ids: Set<string>): void {
  if (!userId) return;
  writeJsonIdSet(`${CLEARED_HISTORY_PREFIX}${userId}`, ids);
}

export interface ActivityAckState {
  aspirasiPendingCount?: number;
  internalUnreadCount?: number;
  helpdeskUnreadCount?: number;
}

export function getActivityAckState(userId: string): ActivityAckState {
  if (typeof window === 'undefined' || !userId) return {};
  try {
    const raw = window.localStorage.getItem(`${ACK_ACTIVITY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ActivityAckState;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveActivityAckState(userId: string, state: ActivityAckState): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`${ACK_ACTIVITY_PREFIX}${userId}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function isNotificationReadByUser(
  item: SwarakuNotification,
  userId: string,
  localReadIds: Set<string>
): boolean {
  if (userId && localReadIds.has(item.id)) return true;
  if (item.recipientUid) {
    return Boolean(item.isRead);
  }
  if (userId && Array.isArray(item.readBy) && item.readBy.includes(userId)) {
    return true;
  }
  return false;
}

export function filterNotificationsForAudience(
  items: SwarakuNotification[],
  mode: 'apps' | 'pusat' | 'voter' | 'agent',
  userId?: string
): SwarakuNotification[] {
  return items.filter((item) => {
    // Strict RBAC: personal notifications are ONLY visible to the intended recipient
    if (item.recipientUid) {
      return Boolean(userId && item.recipientUid === userId);
    }
    if (item.targetPlatform === 'all') return true;
    if (mode === 'voter') return false;
    return item.targetPlatform === mode;
  });
}

export function subscribeSwarakuNotifications(
  onUpdate: (items: SwarakuNotification[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  // Fetch bounded collection without where+orderBy composite index dependency;
  // sort newest-first on the client via JS .sort()
  const q = query(collection(db, SWARAKU_NOTIFICATIONS_COLLECTION), limit(80));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: SwarakuNotification[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<SwarakuNotification>;
        if (!data || !data.title || !data.category) return;
        rows.push({
          id: data.id || docSnap.id,
          category: data.category,
          title: String(data.title),
          body: String(data.body || ''),
          targetPlatform: data.targetPlatform || 'all',
          priority: data.priority || 'normal',
          createdByUid: String(data.createdByUid || ''),
          createdByName: String(data.createdByName || 'Tim Pusat'),
          createdByRole: data.createdByRole,
          recipientUid: data.recipientUid ? String(data.recipientUid) : undefined,
          wilayah: data.wilayah,
          actionTab: data.actionTab,
          isRead: Boolean(data.isRead),
          readBy: Array.isArray(data.readBy)
            ? data.readBy.filter((v): v is string => typeof v === 'string')
            : undefined,
          createdAtMs: Number(data.createdAtMs || Date.now()),
        });
      });
      rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(rows);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function markNotificationReadOnCloud(
  item: SwarakuNotification,
  userId: string
): Promise<void> {
  if (!item?.id || !userId) return;
  try {
    const ref = doc(db, SWARAKU_NOTIFICATIONS_COLLECTION, item.id);
    if (item.recipientUid && item.recipientUid === userId) {
      if (item.isRead) return;
      await updateDoc(ref, {
        isRead: true,
        readAt: serverTimestamp(),
      });
      return;
    }

    const existingReadBy = Array.isArray(item.readBy) ? item.readBy : [];
    if (existingReadBy.includes(userId) || existingReadBy.length >= MAX_READ_BY_UIDS) {
      return;
    }
    await updateDoc(ref, {
      readBy: arrayUnion(userId),
    });
  } catch {
    // Local per-user persistence (swaraku_read_notifs_${userId}) keeps UI consistent even offline
  }
}

export async function markAllNotificationsReadOnCloud(
  items: SwarakuNotification[],
  userId: string
): Promise<void> {
  if (!userId || items.length === 0) return;
  const targets = items.filter((item) => {
    if (item.recipientUid && item.recipientUid === userId) {
      return !item.isRead;
    }
    const existingReadBy = Array.isArray(item.readBy) ? item.readBy : [];
    return !existingReadBy.includes(userId) && existingReadBy.length < MAX_READ_BY_UIDS;
  });
  if (targets.length === 0) return;

  try {
    const batch = writeBatch(db);
    targets.slice(0, 100).forEach((item) => {
      const ref = doc(db, SWARAKU_NOTIFICATIONS_COLLECTION, item.id);
      if (item.recipientUid && item.recipientUid === userId) {
        batch.update(ref, {
          isRead: true,
          readAt: serverTimestamp(),
        });
      } else {
        batch.update(ref, {
          readBy: arrayUnion(userId),
        });
      }
    });
    await batch.commit();
  } catch {
    // Local per-user persistence (swaraku_read_notifs_${userId}) handles offline / fallback safely
  }
}

export async function createSwarakuNotification(
  payload: CreateNotificationPayload
): Promise<SwarakuNotification> {
  const now = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  const id = `ntf_${now}_${rand}`;

  const docData: SwarakuNotification = {
    id,
    category: payload.category,
    title: payload.title.trim().slice(0, 160),
    body: payload.body.trim().slice(0, 1500),
    targetPlatform: payload.targetPlatform,
    priority: payload.priority,
    createdByUid: payload.createdByUid.trim().slice(0, 128),
    createdByName: payload.createdByName.trim().slice(0, 120) || 'Tim Pusat',
    createdAtMs: now,
  };

  if (payload.createdByRole && payload.createdByRole.trim()) {
    docData.createdByRole = payload.createdByRole.trim().slice(0, 40);
  }
  if (payload.recipientUid && payload.recipientUid.trim()) {
    docData.recipientUid = payload.recipientUid.trim().slice(0, 128);
    docData.isRead = false;
  } else {
    docData.readBy = [];
  }
  if (payload.wilayah && payload.wilayah.trim()) {
    docData.wilayah = payload.wilayah.trim().slice(0, 160);
  }
  if (payload.actionTab && payload.actionTab.trim()) {
    docData.actionTab = payload.actionTab.trim().slice(0, 60);
  }

  await setDoc(doc(db, SWARAKU_NOTIFICATIONS_COLLECTION, id), docData);
  return docData;
}

export async function deleteSwarakuNotification(notifId: string): Promise<void> {
  await deleteDoc(doc(db, SWARAKU_NOTIFICATIONS_COLLECTION, notifId));
}
