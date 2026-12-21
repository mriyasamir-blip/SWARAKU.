import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Headphones,
  Megaphone,
  MessageSquare,
  MessageSquareText,
  Newspaper,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  createSwarakuNotification,
  deleteSwarakuNotification,
  filterNotificationsForAudience,
  getActivityAckState,
  getClearedHistoryIds,
  getNotificationCategoryLabel,
  getNotificationPriorityLabel,
  getReadNotificationIds,
  isNotificationReadByUser,
  markAllNotificationsReadOnCloud,
  markNotificationReadOnCloud,
  saveActivityAckState,
  saveClearedHistoryIds,
  saveReadNotificationIds,
  subscribeSwarakuNotifications,
  type ActivityAckState,
  type NotificationCategory,
  type NotificationPriority,
  type NotificationTarget,
  type SwarakuNotification,
} from '../../services/notificationService';
import {
  getNotificationPermissionState,
  requestDeviceNotificationPermission,
  showServiceWorkerNotification,
  syncAppIconBadge,
  type DeviceNotificationPermission,
} from '../../utils/appBadge';

export interface HelpdeskNotificationAlert {
  id: string;
  ticketNumber: string;
  reporterName: string;
  preview: string;
  unreadCount: number;
  updatedAtMs: number;
}

export interface NotificationCenterProps {
  userId: string;
  userName: string;
  userRole?: string;
  userWilayah?: string;
  audience: 'apps' | 'pusat' | 'voter' | 'agent';
  canPublish?: boolean;
  internalUnreadCount?: number;
  aspirasiPendingCount?: number;
  helpdeskTicketAlerts?: HelpdeskNotificationAlert[];
  onJumpToTab?: (
    tab: 'komunikasi_tim' | 'aspirasi' | 'agenda_reward' | 'operasi_lapangan' | 'kelola_akun'
  ) => void;
  onJumpToHelpdeskTicket?: (ticketId: string) => void;
  onNotify?: (msg: string) => void;
  /** Set false on duplicate hidden header instance (e.g. mobile vs desktop) to avoid double side-effects */
  enableDeviceSync?: boolean;
  compact?: boolean;
}

type CategoryFilter = 'all' | NotificationCategory;
type PanelViewTab = 'baru' | 'riwayat';

const FADE_OUT_MS = 220;
const MAX_HISTORY_ITEMS = 15;

function formatRelativeTime(tsMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Date(tsMs).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

function getCategoryIcon(category: NotificationCategory) {
  switch (category) {
    case 'berita':
      return <Newspaper className="w-4 h-4" />;
    case 'kegiatan':
      return <Calendar className="w-4 h-4" />;
    case 'instruksi':
      return <Megaphone className="w-4 h-4" />;
  }
}

function getCategoryTone(category: NotificationCategory): string {
  switch (category) {
    case 'berita':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'kegiatan':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'instruksi':
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

function getPriorityTone(priority: NotificationPriority): string {
  switch (priority) {
    case 'mendesak':
      return 'bg-red-500 text-white';
    case 'penting':
      return 'bg-amber-500 text-white';
    default:
      return 'bg-slate-100 text-slate-600';
  }
}

function resolveActionTab(
  actionTab?: string
): {
  tab: 'komunikasi_tim' | 'aspirasi' | 'agenda_reward' | 'operasi_lapangan' | 'kelola_akun';
  label: string;
} | null {
  switch ((actionTab || '').trim().toLowerCase()) {
    case 'komunikasi_tim':
      return { tab: 'komunikasi_tim', label: 'Buka Komunikasi Tim' };
    case 'operasi_lapangan':
      return { tab: 'operasi_lapangan', label: 'Buka Operasi Lapangan' };
    case 'aspirasi':
      return { tab: 'aspirasi', label: 'Lihat Aspirasi' };
    case 'agenda_reward':
      return { tab: 'agenda_reward', label: 'Lihat Agenda' };
    case 'kelola_akun':
    case 'manajemen_akun':
    case 'approval_akun':
      return { tab: 'kelola_akun', label: 'Kelola Akun' };
    default:
      return null;
  }
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  userId,
  userName,
  userRole,
  userWilayah,
  audience,
  canPublish = false,
  internalUnreadCount = 0,
  aspirasiPendingCount = 0,
  helpdeskTicketAlerts = [],
  onJumpToTab,
  onJumpToHelpdeskTicket,
  onNotify,
  enableDeviceSync = true,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<SwarakuNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNotificationIds(userId));
  const [clearedHistoryIds, setClearedHistoryIds] = useState<Set<string>>(() =>
    getClearedHistoryIds(userId)
  );
  const [ackState, setAckState] = useState<ActivityAckState>(() => getActivityAckState(userId));
  const [dismissingIds, setDismissingIds] = useState<Set<string>>(new Set());
  const [panelTab, setPanelTab] = useState<PanelViewTab>('baru');
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('all');
  const [permissionState, setPermissionState] = useState<DeviceNotificationPermission>(() =>
    getNotificationPermissionState()
  );

  // Composer state for Admin / Superadmin
  const [showComposer, setShowComposer] = useState(false);
  const [category, setCategory] = useState<NotificationCategory>('berita');
  const [targetPlatform, setTargetPlatform] = useState<NotificationTarget>('all');
  const [priority, setPriority] = useState<NotificationPriority>('normal');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const initialLoadDoneRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const fadeTimersRef = useRef<number[]>([]);

  // Cleanup fade timers on unmount
  useEffect(() => {
    return () => {
      fadeTimersRef.current.forEach((t) => window.clearTimeout(t));
      fadeTimersRef.current = [];
    };
  }, []);

  // Sync per-user state when user changes
  useEffect(() => {
    setReadIds(getReadNotificationIds(userId));
    setClearedHistoryIds(getClearedHistoryIds(userId));
    setAckState(getActivityAckState(userId));
    setDismissingIds(new Set());
  }, [userId]);

  const totalHelpdeskUnread = useMemo(
    () =>
      helpdeskTicketAlerts.reduce((sum, t) => sum + Math.max(0, Number(t.unreadCount) || 0), 0),
    [helpdeskTicketAlerts]
  );

  // Auto-reset ack counters whenever real counts drop below acknowledged baseline
  // so future incoming items always notify cleanly
  useEffect(() => {
    if (!userId) return;
    let changed = false;
    const next: ActivityAckState = { ...ackState };

    if (
      typeof next.internalUnreadCount === 'number' &&
      internalUnreadCount < next.internalUnreadCount
    ) {
      next.internalUnreadCount = internalUnreadCount > 0 ? internalUnreadCount : undefined;
      changed = true;
    }
    if (
      typeof next.aspirasiPendingCount === 'number' &&
      aspirasiPendingCount < next.aspirasiPendingCount
    ) {
      next.aspirasiPendingCount = aspirasiPendingCount > 0 ? aspirasiPendingCount : undefined;
      changed = true;
    }
    if (
      typeof next.helpdeskUnreadCount === 'number' &&
      totalHelpdeskUnread < next.helpdeskUnreadCount
    ) {
      next.helpdeskUnreadCount = totalHelpdeskUnread > 0 ? totalHelpdeskUnread : undefined;
      changed = true;
    }

    if (changed) {
      setAckState(next);
      saveActivityAckState(userId, next);
    }
  }, [userId, internalUnreadCount, aspirasiPendingCount, totalHelpdeskUnread, ackState]);

  // Listen to real-time updates from Firestore (bounded limit 80, client-side sorted)
  useEffect(() => {
    const unsub = subscribeSwarakuNotifications(
      (rows) => {
        const scoped = filterNotificationsForAudience(rows, audience, userId);
        setItems(scoped);

        if (!initialLoadDoneRef.current) {
          seenIdsRef.current = new Set(scoped.map((r) => r.id));
          initialLoadDoneRef.current = true;
          return;
        }

        const currentRead = getReadNotificationIds(userId);
        if (enableDeviceSync) {
          scoped.forEach((item) => {
            const alreadyRead = isNotificationReadByUser(item, userId, currentRead);
            if (!seenIdsRef.current.has(item.id) && !alreadyRead) {
              seenIdsRef.current.add(item.id);
              void showServiceWorkerNotification(
                `${getNotificationCategoryLabel(item.category)}: ${item.title}`,
                item.body,
                `swaraku_${item.id}`
              );
            }
          });
        } else {
          scoped.forEach((item) => seenIdsRef.current.add(item.id));
        }
      },
      (err) => {
        console.warn('Gagal memuat notifikasi Swaraku:', err.message);
      }
    );

    return () => {
      unsub();
    };
  }, [audience, userId, enableDeviceSync]);

  // Keep read/history/ack state synced across mobile & desktop header instances
  useEffect(() => {
    const handleStorageSync = () => {
      setReadIds(getReadNotificationIds(userId));
      setClearedHistoryIds(getClearedHistoryIds(userId));
      setAckState(getActivityAckState(userId));
    };
    window.addEventListener('swaraku:notif-read-updated', handleStorageSync);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('swaraku:notif-read-updated', handleStorageSync);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [userId]);

  // Close desktop popover on outside click / Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleOutside);
    };
  }, [isOpen]);

  // Partition announcements into Unread ("Baru") vs Read ("Riwayat", capped at 15)
  const unreadAnnouncements = useMemo(
    () => items.filter((item) => !isNotificationReadByUser(item, userId, readIds)),
    [items, userId, readIds]
  );

  const readHistoryAnnouncements = useMemo(
    () =>
      items
        .filter(
          (item) =>
            isNotificationReadByUser(item, userId, readIds) && !clearedHistoryIds.has(item.id)
        )
        .slice(0, MAX_HISTORY_ITEMS),
    [items, userId, readIds, clearedHistoryIds]
  );

  // Compute active unacknowledged live activity counts for bell badge
  const visibleInternalUnread =
    internalUnreadCount > (ackState.internalUnreadCount ?? 0) ? internalUnreadCount : 0;
  const visibleAspirasiUnread =
    aspirasiPendingCount > (ackState.aspirasiPendingCount ?? 0) ? aspirasiPendingCount : 0;
  const visibleHelpdeskAlerts = useMemo(() => {
    if (totalHelpdeskUnread <= (ackState.helpdeskUnreadCount ?? 0)) return [];
    return helpdeskTicketAlerts.filter((t) => t.unreadCount > 0 && !readIds.has(`hd_${t.id}_${t.updatedAtMs}`));
  }, [helpdeskTicketAlerts, totalHelpdeskUnread, ackState.helpdeskUnreadCount, readIds]);
  const visibleHelpdeskUnread = useMemo(
    () => visibleHelpdeskAlerts.reduce((sum, t) => sum + Math.max(0, t.unreadCount), 0),
    [visibleHelpdeskAlerts]
  );

  const totalBadgeCount =
    unreadAnnouncements.length +
    visibleInternalUnread +
    visibleAspirasiUnread +
    visibleHelpdeskUnread;

  const hasAnyActiveUnread =
    unreadAnnouncements.length > 0 ||
    visibleInternalUnread > 0 ||
    visibleAspirasiUnread > 0 ||
    visibleHelpdeskAlerts.length > 0;

  // Sync PWA home screen icon badge, favicon badge & tab title
  useEffect(() => {
    if (!enableDeviceSync) return;
    syncAppIconBadge(totalBadgeCount);
  }, [totalBadgeCount, enableDeviceSync]);

  const categoryCounts = useMemo(() => {
    const counts = { all: 0, berita: 0, kegiatan: 0, instruksi: 0 };
    unreadAnnouncements.forEach((item) => {
      counts.all += 1;
      counts[item.category] += 1;
    });
    return counts;
  }, [unreadAnnouncements]);

  const displayedList = useMemo(() => {
    const source = panelTab === 'baru' ? unreadAnnouncements : readHistoryAnnouncements;
    if (activeFilter === 'all') return source;
    return source.filter((item) => item.category === activeFilter);
  }, [panelTab, unreadAnnouncements, readHistoryAnnouncements, activeFilter]);

  const badgeLabel = totalBadgeCount > 99 ? '99+' : String(totalBadgeCount);

  const broadcastSync = () => {
    window.dispatchEvent(new Event('swaraku:notif-read-updated'));
  };

  const persistLocalRead = (idsToAdd: string[]) => {
    if (!userId || idsToAdd.length === 0) return;
    const next = new Set(readIds);
    idsToAdd.forEach((id) => next.add(id));
    setReadIds(next);
    saveReadNotificationIds(userId, next);
    broadcastSync();
  };

  const handleClickNotification = (item: SwarakuNotification, navigate = true) => {
    const isUnread = !isNotificationReadByUser(item, userId, readIds);
    const route = resolveActionTab(item.actionTab);

    if (isUnread) {
      // Smooth brief fade-out before permanently removing from "Baru" list
      setDismissingIds((prev) => {
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      void markNotificationReadOnCloud(item, userId);

      const timer = window.setTimeout(() => {
        persistLocalRead([item.id]);
        setDismissingIds((prev) => {
          const next = new Set(prev);
          next.delete(item.id);
          return next;
        });
      }, FADE_OUT_MS);
      fadeTimersRef.current.push(timer);
    }

    if (navigate && route && onJumpToTab) {
      setIsOpen(false);
      onJumpToTab(route.tab);
    }
  };

  const handleOpenInternalChat = () => {
    const nextAck: ActivityAckState = {
      ...ackState,
      internalUnreadCount,
    };
    setAckState(nextAck);
    saveActivityAckState(userId, nextAck);
    broadcastSync();
    setIsOpen(false);
    onJumpToTab?.('komunikasi_tim');
  };

  const handleOpenAspirasi = () => {
    const nextAck: ActivityAckState = {
      ...ackState,
      aspirasiPendingCount,
    };
    setAckState(nextAck);
    saveActivityAckState(userId, nextAck);
    broadcastSync();
    setIsOpen(false);
    onJumpToTab?.('aspirasi');
  };

  const handleOpenHelpdeskTicket = (alert: HelpdeskNotificationAlert) => {
    const key = `hd_${alert.id}_${alert.updatedAtMs}`;
    persistLocalRead([key]);
    setIsOpen(false);
    onJumpToHelpdeskTicket?.(alert.id);
  };

  const handleMarkAllRead = () => {
    const unreadIds = unreadAnnouncements.map((item) => item.id);
    const helpdeskKeys = visibleHelpdeskAlerts.map((t) => `hd_${t.id}_${t.updatedAtMs}`);
    persistLocalRead([...unreadIds, ...helpdeskKeys]);

    const nextAck: ActivityAckState = {
      internalUnreadCount: internalUnreadCount > 0 ? internalUnreadCount : undefined,
      aspirasiPendingCount: aspirasiPendingCount > 0 ? aspirasiPendingCount : undefined,
      helpdeskUnreadCount: totalHelpdeskUnread > 0 ? totalHelpdeskUnread : undefined,
    };
    setAckState(nextAck);
    saveActivityAckState(userId, nextAck);
    broadcastSync();

    if (unreadAnnouncements.length > 0) {
      void markAllNotificationsReadOnCloud(unreadAnnouncements, userId);
    }
    if (onNotify) onNotify('Semua notifikasi ditandai sudah dibaca.');
  };

  const handleClearHistory = () => {
    if (readHistoryAnnouncements.length === 0) return;
    const next = new Set(clearedHistoryIds);
    readHistoryAnnouncements.forEach((item) => next.add(item.id));
    setClearedHistoryIds(next);
    saveClearedHistoryIds(userId, next);
    broadcastSync();
    if (onNotify) onNotify('Riwayat notifikasi berhasil dibersihkan.');
  };

  const handleRequestPermission = async () => {
    const result = await requestDeviceNotificationPermission();
    setPermissionState(result);
    if (result === 'granted') {
      void showServiceWorkerNotification(
        'Notifikasi SWARAKU Aktif',
        'Pembaruan berita, kegiatan partai, dan instruksi akan muncul di perangkat Anda.',
        'swaraku_notif_enabled'
      );
      if (onNotify) onNotify('Notifikasi perangkat berhasil diaktifkan.');
    } else if (result === 'denied') {
      if (onNotify) {
        onNotify('Izin notifikasi ditolak di pengaturan browser/HP Anda.');
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (cleanTitle.length < 2) {
      setFormError('Judul minimal 2 karakter.');
      return;
    }
    if (cleanBody.length < 2) {
      setFormError('Isi pembaruan minimal 2 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createSwarakuNotification({
        category,
        title: cleanTitle,
        body: cleanBody,
        targetPlatform,
        priority,
        createdByUid: userId,
        createdByName: userName,
        createdByRole: userRole,
        wilayah: userWilayah,
        actionTab: category === 'kegiatan' ? 'agenda_reward' : undefined,
      });
      setTitle('');
      setBody('');
      setPriority('normal');
      setShowComposer(false);
      if (onNotify) onNotify('Pembaruan berhasil dipublikasikan ke semua pengguna.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim pembaruan.';
      setFormError(
        msg.includes('permission')
          ? 'Akun Anda tidak memiliki izin publikasi pada server. Hubungkan Superadmin/Admin terlebih dahulu.'
          : msg
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (notifId: string) => {
    try {
      await deleteSwarakuNotification(notifId);
      if (onNotify) onNotify('Pembaruan berhasil dihapus.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus pembaruan.';
      if (onNotify) {
        onNotify(
          msg.includes('permission')
            ? 'Hanya Superadmin/Admin terverifikasi Google yang dapat menghapus pembaruan.'
            : msg
        );
      }
    }
  };

  const hasLiveAlertsInBaru =
    panelTab === 'baru' &&
    (visibleInternalUnread > 0 ||
      visibleAspirasiUnread > 0 ||
      visibleHelpdeskAlerts.length > 0);

  const panelContent = (
    <div className="flex flex-col h-full max-h-[82vh] sm:max-h-[560px] bg-white">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 truncate">Notifikasi</h3>
            {totalBadgeCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 rounded-full bg-red-500 text-white text-[10px] font-extrabold font-mono tabular-nums">
                {badgeLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {hasAnyActiveUnread && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer transition-colors"
              title="Tandai semua notifikasi sudah dibaca"
            >
              <CheckCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Tandai Semua Dibaca</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Tutup panel notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mode Switch Tabs: Baru (Unread only) & Riwayat (Max 15 read) */}
      <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60 shrink-0">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70">
          <button
            type="button"
            onClick={() => setPanelTab('baru')}
            className={`px-3 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              panelTab === 'baru'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Baru</span>
            {totalBadgeCount > 0 && (
              <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-extrabold font-mono tabular-nums inline-flex items-center justify-center">
                {badgeLabel}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setPanelTab('riwayat')}
            className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
              panelTab === 'riwayat'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Riwayat
          </button>
        </div>

        {panelTab === 'riwayat' && readHistoryAnnouncements.length > 0 && (
          <button
            type="button"
            onClick={handleClearHistory}
            className="px-2 py-1 rounded-md text-[11px] font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus Riwayat</span>
          </button>
        )}
      </div>

      {/* Opt-in Phone Notification Banner */}
      {permissionState === 'default' && (
        <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-100 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing className="w-4 h-4 text-sky-600 shrink-0" />
            <p className="text-[11px] text-sky-900 font-medium leading-snug">
              Aktifkan notifikasi perangkat agar pemberitahuan baru muncul langsung.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestPermission}
            className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold shrink-0 cursor-pointer transition-colors"
          >
            Aktifkan
          </button>
        </div>
      )}

      {/* Admin/Superadmin Publish Toggle */}
      {canPublish && (
        <div className="px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowComposer((prev) => !prev);
              setFormError(null);
            }}
            className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {showComposer ? 'Tutup Form Pembaruan' : 'Kirim Berita / Kegiatan / Instruksi'}
            </span>
          </button>

          {showComposer && (
            <form onSubmit={handleCreate} className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  <option value="berita">Berita Swaraku</option>
                  <option value="kegiatan">Kegiatan Partai</option>
                  <option value="instruksi">Instruksi</option>
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as NotificationPriority)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                >
                  <option value="normal">Prioritas: Info</option>
                  <option value="penting">Prioritas: Penting</option>
                  <option value="mendesak">Prioritas: Mendesak</option>
                </select>
              </div>

              <select
                value={targetPlatform}
                onChange={(e) => setTargetPlatform(e.target.value as NotificationTarget)}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="all">Target: Semua Platform & Pemilih</option>
                <option value="apps">Target: Platform Kelola Operasi Lapangan</option>
                <option value="pusat">Target: Platform Kelola Partai</option>
                <option value="agent">Target: Platform Helpdesk Agent</option>
              </select>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                placeholder="Judul berita / kegiatan / instruksi..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />

              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={1500}
                rows={3}
                placeholder="Tuliskan rincian informasi terbaru..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
              />

              {formError && <p className="text-[11px] font-medium text-red-600">{formError}</p>}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Mengirim...' : 'Publikasikan Pembaruan'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Quick Live Activity Notifications (Only on "Baru" tab when unacknowledged) */}
      {hasLiveAlertsInBaru && (
        <div className="px-4 py-2.5 border-b border-slate-100 space-y-1.5 shrink-0">
          {visibleInternalUnread > 0 && (
            <button
              type="button"
              onClick={handleOpenInternalChat}
              className="w-full px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <MessageSquareText className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold text-blue-900 truncate">
                  {visibleInternalUnread} pesan baru di Komunikasi Tim
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            </button>
          )}

          {visibleAspirasiUnread > 0 && (
            <button
              type="button"
              onClick={handleOpenAspirasi}
              className="w-full px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-xs font-semibold text-amber-900 truncate">
                  {visibleAspirasiUnread} aspirasi menunggu tindak lanjut
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            </button>
          )}

          {visibleHelpdeskAlerts.map((alert) => (
            <button
              key={`${alert.id}_${alert.updatedAtMs}`}
              type="button"
              onClick={() => handleOpenHelpdeskTicket(alert)}
              className="w-full px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100/80 border border-teal-200/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Headphones className="w-4 h-4 text-teal-700 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-teal-950 truncate">
                    {alert.reporterName} · {alert.ticketNumber}
                  </span>
                  <span className="block text-[11px] text-teal-800/80 truncate">
                    {alert.unreadCount} pesan baru: {alert.preview}
                  </span>
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {/* Category Filter Tabs (only when announcements exist for active tab) */}
      {(panelTab === 'baru' ? unreadAnnouncements.length > 0 : readHistoryAnnouncements.length > 0) && (
        <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 overflow-x-auto shrink-0">
          {(
            [
              { id: 'all', label: 'Semua' },
              { id: 'berita', label: 'Berita' },
              { id: 'kegiatan', label: 'Kegiatan' },
              { id: 'instruksi', label: 'Instruksi' },
            ] as { id: CategoryFilter; label: string }[]
          ).map((tab) => {
            const active = activeFilter === tab.id;
            const tabUnread = panelTab === 'baru' ? categoryCounts[tab.id] : 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                {tabUnread > 0 && (
                  <span
                    className={`min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold font-mono tabular-nums inline-flex items-center justify-center ${
                      active ? 'bg-red-500 text-white' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {tabUnread > 99 ? '99+' : tabUnread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Scrollable Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {displayedList.length === 0 ? (
          panelTab === 'baru' ? (
            !hasLiveAlertsInBaru ? (
              <div className="px-6 py-10 text-center space-y-2">
                <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-800">
                  Semua notifikasi sudah terbaca
                </p>
                <p className="text-[11px] text-slate-500">
                  Tidak ada pemberitahuan baru saat ini.
                </p>
              </div>
            ) : (
              <div className="px-6 py-6 text-center text-[11px] text-slate-500">
                Tidak ada pengumuman baru pada kategori ini.
              </div>
            )
          ) : (
            <div className="px-6 py-10 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-slate-700">Riwayat notifikasi kosong</p>
              <p className="text-[11px] text-slate-500">
                Notifikasi yang sudah Anda baca akan tersimpan singkat di sini.
              </p>
            </div>
          )
        ) : (
          displayedList.map((item) => {
            const isUnread = panelTab === 'baru';
            const isFading = dismissingIds.has(item.id);
            const route = resolveActionTab(item.actionTab);

            return (
              <div
                key={item.id}
                onClick={() => handleClickNotification(item, true)}
                className={`px-4 py-3.5 transition-all duration-200 cursor-pointer ${
                  isFading ? 'opacity-0 -translate-x-2 scale-[0.98] pointer-events-none' : 'opacity-100'
                } ${isUnread ? 'bg-red-50/30 hover:bg-red-50/60' : 'bg-white hover:bg-slate-50'}`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${getCategoryTone(
                      item.category
                    )}`}
                  >
                    {getCategoryIcon(item.category)}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          {getNotificationCategoryLabel(item.category)}
                        </span>
                        {item.priority !== 'normal' && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide ${getPriorityTone(
                              item.priority
                            )}`}
                          >
                            {getNotificationPriorityLabel(item.priority)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-slate-400 font-medium">
                          {formatRelativeTime(item.createdAtMs)}
                        </span>
                        {isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-red-500 shrink-0"
                            title="Belum dibaca"
                          />
                        )}
                      </div>
                    </div>

                    <p
                      className={`text-xs leading-snug ${
                        isUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-line">
                      {item.body}
                    </p>

                    <div className="pt-1 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400 truncate">
                        Oleh {item.createdByName}
                        {item.targetPlatform === 'apps'
                          ? ' · Operasi Lapangan'
                          : item.targetPlatform === 'pusat'
                            ? ' · Kelola Partai'
                            : item.targetPlatform === 'agent'
                              ? ' · Helpdesk Agent'
                              : ''}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        {route && onJumpToTab && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClickNotification(item, true);
                            }}
                            className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold cursor-pointer"
                          >
                            {route.label}
                          </button>
                        )}
                        {canPublish && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDelete(item.id);
                            }}
                            className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                            title="Hapus pembaruan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={
          totalBadgeCount > 0 ? `Notifikasi (${totalBadgeCount} belum dibaca)` : 'Notifikasi'
        }
        title="Notifikasi"
        className={`relative ${
          compact
            ? 'min-h-[40px] min-w-[40px]'
            : 'min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px]'
        } rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer`}
      >
        <Bell className={compact ? 'w-5 h-5' : 'w-5 h-5 lg:w-[19px] lg:h-[19px]'} />
        {totalBadgeCount > 0 && (
          <span
            data-testid="notification-badge-count"
            className="absolute top-0.5 right-0.5 lg:-top-0.5 lg:-right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold font-mono tabular-nums leading-none flex items-center justify-center ring-2 ring-white shadow-xs"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {/* Mobile Full Bottom Sheet / Modal */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            {panelContent}
          </div>
        </div>
      )}

      {/* Desktop Dropdown Popover */}
      {isOpen && (
        <div className="hidden lg:block fixed lg:absolute right-0 mt-2 w-[400px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50">
          {panelContent}
        </div>
      )}
    </div>
  );
};
