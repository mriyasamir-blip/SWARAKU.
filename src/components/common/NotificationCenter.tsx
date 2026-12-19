import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  CheckCheck,
  ChevronRight,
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
  getNotificationCategoryLabel,
  getNotificationPriorityLabel,
  getReadNotificationIds,
  saveReadNotificationIds,
  subscribeSwarakuNotifications,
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

export interface NotificationCenterProps {
  userId: string;
  userName: string;
  userRole?: string;
  userWilayah?: string;
  audience: 'apps' | 'pusat' | 'voter';
  canPublish?: boolean;
  internalUnreadCount?: number;
  aspirasiPendingCount?: number;
  onJumpToTab?: (tab: 'komunikasi_tim' | 'aspirasi' | 'agenda_reward') => void;
  onNotify?: (msg: string) => void;
  /** Set false on duplicate hidden header instance (e.g. mobile vs desktop) to avoid double side-effects */
  enableDeviceSync?: boolean;
  compact?: boolean;
}

type CategoryFilter = 'all' | NotificationCategory;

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

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  userId,
  userName,
  userRole,
  userWilayah,
  audience,
  canPublish = false,
  internalUnreadCount = 0,
  aspirasiPendingCount = 0,
  onJumpToTab,
  onNotify,
  enableDeviceSync = true,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<SwarakuNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => getReadNotificationIds(userId));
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

  // Sync read state when user changes
  useEffect(() => {
    setReadIds(getReadNotificationIds(userId));
  }, [userId]);

  // Listen to real-time updates from Firestore (bounded limit 50)
  useEffect(() => {
    const unsub = subscribeSwarakuNotifications(
      (rows) => {
        const scoped = filterNotificationsForAudience(rows, audience);
        setItems(scoped);

        if (!initialLoadDoneRef.current) {
          seenIdsRef.current = new Set(scoped.map((r) => r.id));
          initialLoadDoneRef.current = true;
          return;
        }

        const currentRead = getReadNotificationIds(userId);
        if (enableDeviceSync) {
          scoped.forEach((item) => {
            if (!seenIdsRef.current.has(item.id) && !currentRead.has(item.id)) {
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

  // Keep read state in sync across mobile & desktop header instances
  useEffect(() => {
    const handleStorageSync = () => {
      setReadIds(getReadNotificationIds(userId));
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
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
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

  const unreadAnnouncementCount = useMemo(
    () => items.filter((item) => !readIds.has(item.id)).length,
    [items, readIds]
  );

  const totalBadgeCount =
    unreadAnnouncementCount +
    Math.max(0, internalUnreadCount) +
    Math.max(0, aspirasiPendingCount);

  // Sync PWA home screen icon badge, favicon badge & tab title
  useEffect(() => {
    if (!enableDeviceSync) return;
    syncAppIconBadge(totalBadgeCount);
  }, [totalBadgeCount, enableDeviceSync]);

  const filteredItems = useMemo(() => {
    if (activeFilter === 'all') return items;
    return items.filter((item) => item.category === activeFilter);
  }, [items, activeFilter]);

  const badgeLabel = totalBadgeCount > 99 ? '99+' : String(totalBadgeCount);

  const markRead = (id: string) => {
    if (readIds.has(id)) return;
    const next = new Set(readIds);
    next.add(id);
    setReadIds(next);
    saveReadNotificationIds(userId, next);
    window.dispatchEvent(new Event('swaraku:notif-read-updated'));
  };

  const markAllRead = () => {
    const next = new Set(readIds);
    items.forEach((item) => next.add(item.id));
    setReadIds(next);
    saveReadNotificationIds(userId, next);
    window.dispatchEvent(new Event('swaraku:notif-read-updated'));
    if (onNotify) onNotify('Semua pembaruan ditandai sudah dibaca.');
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

  const categoryCounts = useMemo(() => {
    const counts = { all: 0, berita: 0, kegiatan: 0, instruksi: 0 };
    items.forEach((item) => {
      if (!readIds.has(item.id)) {
        counts.all += 1;
        counts[item.category] += 1;
      }
    });
    return counts;
  }, [items, readIds]);

  const panelContent = (
    <div className="flex flex-col h-full max-h-[82vh] sm:max-h-[560px] bg-white">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                Notifikasi & Update
              </h3>
              {totalBadgeCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 rounded-full bg-red-500 text-white text-[10px] font-extrabold font-mono tabular-nums">
                  {badgeLabel}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              Berita Swaraku, kegiatan partai & instruksi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {unreadAnnouncementCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1 cursor-pointer transition-colors"
              title="Tandai semua sudah dibaca"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Baca Semua</span>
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

      {/* Opt-in Phone Notification Banner */}
      {permissionState === 'default' && (
        <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-100 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing className="w-4 h-4 text-sky-600 shrink-0" />
            <p className="text-[11px] text-sky-900 font-medium leading-snug">
              Aktifkan notifikasi HP agar angka & info terbaru muncul langsung.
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

              {formError && (
                <p className="text-[11px] font-medium text-red-600">{formError}</p>
              )}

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

      {/* Quick Live Activity Counters */}
      {(internalUnreadCount > 0 || aspirasiPendingCount > 0) && (
        <div className="px-4 py-2.5 border-b border-slate-100 space-y-1.5 shrink-0">
          {internalUnreadCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onJumpToTab?.('komunikasi_tim');
              }}
              className="w-full px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <MessageSquareText className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-semibold text-blue-900 truncate">
                  {internalUnreadCount} pesan baru di Komunikasi Tim
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            </button>
          )}
          {aspirasiPendingCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onJumpToTab?.('aspirasi');
              }}
              className="w-full px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-xs font-semibold text-amber-900 truncate">
                  {aspirasiPendingCount} aspirasi menunggu tindak lanjut
                </span>
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* Category Filter Tabs */}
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
          const tabUnread = categoryCounts[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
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

      {/* Scrollable Feed */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        {filteredItems.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-700">
              Belum ada pembaruan pada kategori ini
            </p>
            <p className="text-[11px] text-slate-500">
              Berita Swaraku, kegiatan partai, dan instruksi baru akan muncul otomatis dengan angka badge merah.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isUnread = !readIds.has(item.id);
            return (
              <div
                key={item.id}
                onClick={() => markRead(item.id)}
                className={`px-4 py-3.5 transition-colors cursor-pointer ${
                  isUnread ? 'bg-red-50/35 hover:bg-red-50/60' : 'bg-white hover:bg-slate-50'
                }`}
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
                            : ''}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        {item.actionTab === 'agenda_reward' && onJumpToTab && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              markRead(item.id);
                              setIsOpen(false);
                              onJumpToTab('agenda_reward');
                            }}
                            className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold cursor-pointer"
                          >
                            Lihat Agenda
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
          totalBadgeCount > 0
            ? `Notifikasi (${totalBadgeCount} belum dibaca)`
            : 'Notifikasi dan pembaruan'
        }
        title="Notifikasi & Update"
        className={`relative ${
          compact ? 'min-h-[40px] min-w-[40px]' : 'min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px]'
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
