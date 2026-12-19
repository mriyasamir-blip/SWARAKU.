// PWA Badging API, dynamic favicon badge, tab title counter & Service Worker notification helpers.

type NavigatorWithBadge = Navigator & {
  setAppBadge?: (contents?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

let cachedOriginalFaviconHref: string | null = null;
let cachedBaseTitle: string | null = null;
let lastRenderedCount = -1;
const notifiedDeviceTags = new Set<string>();

function getOriginalFaviconLink(): HTMLLinkElement | null {
  if (typeof document === 'undefined') return null;
  const link =
    document.querySelector<HTMLLinkElement>('link[rel="icon"]') ||
    document.querySelector<HTMLLinkElement>('link[rel="shortcut icon"]');
  if (link && cachedOriginalFaviconHref === null) {
    cachedOriginalFaviconHref = link.getAttribute('href') || '/icon.svg';
  }
  return link;
}

function getBaseDocumentTitle(): string {
  if (typeof document === 'undefined') return 'Swaraku';
  if (cachedBaseTitle === null) {
    cachedBaseTitle = document.title.replace(/^\(\d+\+?\)\s*/, '') || 'Swaraku';
  }
  return cachedBaseTitle;
}

function updateTitleBadge(count: number): void {
  if (typeof document === 'undefined') return;
  const baseTitle = getBaseDocumentTitle();
  if (count <= 0) {
    document.title = baseTitle;
    return;
  }
  const label = count > 99 ? '99+' : String(count);
  document.title = `(${label}) ${baseTitle}`;
}

function updateFaviconBadge(count: number): void {
  if (typeof document === 'undefined') return;
  const link = getOriginalFaviconLink();
  if (!link) return;
  const originalHref = cachedOriginalFaviconHref || '/icon.svg';

  if (count <= 0) {
    link.href = originalHref;
    return;
  }

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, size, size);

        const text = count > 99 ? '99+' : String(count);
        const radius = text.length >= 3 ? 21 : text.length === 2 ? 19 : 17;
        const cx = size - radius + 1;
        const cy = radius - 1;

        ctx.beginPath();
        ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444';
        ctx.fill();

        ctx.font = `800 ${text.length >= 3 ? 17 : text.length === 2 ? 20 : 22}px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, cy + 1);

        link.href = canvas.toDataURL('image/png');
      } catch {
        // Ignore canvas draw errors on restricted origins
      }
    };
    img.onerror = () => {
      link.href = originalHref;
    };
    img.src = originalHref;
  } catch {
    // Ignore unsupported favicon updates
  }
}

export function isAppBadgeSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithBadge;
  return typeof nav.setAppBadge === 'function';
}

export function syncAppIconBadge(count: number): void {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  if (safeCount === lastRenderedCount) return;
  lastRenderedCount = safeCount;

  if (typeof navigator !== 'undefined') {
    const nav = navigator as NavigatorWithBadge;
    try {
      if (safeCount > 0 && typeof nav.setAppBadge === 'function') {
        void nav.setAppBadge(safeCount).catch(() => {
          // Some browsers silently reject outside installed PWA context
        });
      } else if (safeCount === 0 && typeof nav.clearAppBadge === 'function') {
        void nav.clearAppBadge().catch(() => {
          // Ignore clearAppBadge rejections
        });
      }
    } catch {
      // Ignore Badging API errors
    }
  }

  updateTitleBadge(safeCount);
  updateFaviconBadge(safeCount);
}

export type DeviceNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermissionState(): DeviceNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestDeviceNotificationPermission(): Promise<DeviceNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function showServiceWorkerNotification(
  title: string,
  body: string,
  tag: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  if (notifiedDeviceTags.has(tag)) return false;
  notifiedDeviceTags.add(tag);

  const safeTitle = title.trim().slice(0, 120) || 'Pembaruan Swaraku';
  const safeBody = body.trim().slice(0, 220);

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(safeTitle, {
          body: safeBody,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
          renotify: true,
        } as NotificationOptions);
        return true;
      }
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    new Notification(safeTitle, {
      body: safeBody,
      icon: '/pwa-192x192.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}
