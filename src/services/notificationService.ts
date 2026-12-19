import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export const SWARAKU_NOTIFICATIONS_COLLECTION = 'swaraku_notifications';

export type NotificationCategory = 'berita' | 'kegiatan' | 'instruksi';
export type NotificationTarget = 'all' | 'apps' | 'pusat';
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
  wilayah?: string;
  actionTab?: string;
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
  wilayah?: string;
  actionTab?: string;
}

const READ_STORAGE_PREFIX = 'swaraku_notif_read_v1_';
const MAX_STORED_READ_IDS = 300;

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

export function getReadNotificationIds(userId: string): Set<string> {
  if (typeof window === 'undefined' || !userId) return new Set();
  try {
    const raw = window.localStorage.getItem(`${READ_STORAGE_PREFIX}${userId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is string => typeof v === 'string'));
  } catch {
    return new Set();
  }
}

export function saveReadNotificationIds(userId: string, ids: Set<string>): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const list = Array.from(ids).slice(-MAX_STORED_READ_IDS);
    window.localStorage.setItem(`${READ_STORAGE_PREFIX}${userId}`, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function filterNotificationsForAudience(
  items: SwarakuNotification[],
  mode: 'apps' | 'pusat' | 'voter'
): SwarakuNotification[] {
  return items.filter((item) => {
    if (item.targetPlatform === 'all') return true;
    if (mode === 'voter') return false;
    return item.targetPlatform === mode;
  });
}

export function subscribeSwarakuNotifications(
  onUpdate: (items: SwarakuNotification[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, SWARAKU_NOTIFICATIONS_COLLECTION),
    orderBy('createdAtMs', 'desc'),
    limit(50)
  );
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
          wilayah: data.wilayah,
          actionTab: data.actionTab,
          createdAtMs: Number(data.createdAtMs || Date.now()),
        });
      });
      onUpdate(rows);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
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
