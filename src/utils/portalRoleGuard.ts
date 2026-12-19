export type PortalMode = 'website' | 'apps' | 'pusat' | 'agent';

export type AuthPortalMode = Exclude<PortalMode, 'website'>;

export interface RolePortalTarget {
  mode: AuthPortalMode;
  label: string;
  url: string;
}

export interface RoleMismatchInfo {
  roleLabel: string;
  message: string;
  target: RolePortalTarget;
}

const APPS_ROLES = new Set([
  'relawan',
  'korcam',
  'kader',
  'korwil',
  'timsukses',
]);

const PUSAT_ROLES = new Set([
  'superadmin',
  'zuperadmin',
  'admin',
  'adminpusat',
  'admindaerah',
]);

const AGENT_ROLES = new Set([
  'agent',
  'helpdesk',
  'timsupport',
  'helpdeskadmin',
  'supervisor',
  'helpdeskspv',
  'superadmin',
]);

export function normalizeRoleKey(role?: string | null): string {
  return String(role ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

export function getRoleDisplayLabel(role?: string | null): string {
  const key = normalizeRoleKey(role);
  switch (key) {
    case 'superadmin':
      return 'Superadmin';
    case 'zuperadmin':
      return 'Zuper Admin';
    case 'adminpusat':
      return 'Admin Pusat';
    case 'admindaerah':
      return 'Admin Daerah';
    case 'admin':
      return 'Admin';
    case 'korwil':
    case 'timsukses':
      return 'Korwil';
    case 'korcam':
    case 'kader':
      return 'Korcam';
    case 'relawan':
      return 'Relawan';
    case 'helpdeskadmin':
      return 'Helpdesk Admin';
    case 'helpdeskspv':
    case 'supervisor':
      return 'Supervisor Helpdesk';
    case 'timsupport':
      return 'Tim Support';
    case 'helpdesk':
      return 'Helpdesk';
    case 'agent':
      return 'Agent Helpdesk';
    default: {
      const cleaned = String(role ?? '').trim();
      return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Pengguna';
    }
  }
}

export function isRoleAllowedForPortal(
  role: string | null | undefined,
  portal: AuthPortalMode
): boolean {
  const key = normalizeRoleKey(role);
  if (!key) return false;
  if (portal === 'apps') return APPS_ROLES.has(key);
  if (portal === 'pusat') return PUSAT_ROLES.has(key);
  if (portal === 'agent') return AGENT_ROLES.has(key);
  return false;
}

export function buildPortalUrl(mode: PortalMode): string {
  if (typeof window === 'undefined') {
    return `?mode=${mode}`;
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('modewebsite');
    if (url.hash && url.hash.toLowerCase().startsWith('#/agent') && mode !== 'agent') {
      url.hash = '';
    }
    url.searchParams.set('mode', mode);
    return url.toString();
  } catch {
    return `?mode=${mode}`;
  }
}

export function getPortalLabel(mode: AuthPortalMode): string {
  switch (mode) {
    case 'apps':
      return 'Platform Kelola Operasi Lapangan';
    case 'pusat':
      return 'Platform Kelola Partai';
    case 'agent':
      return 'Platform Helpdesk Agent';
  }
}

export function getRecommendedPortalForRole(role?: string | null): RolePortalTarget {
  const key = normalizeRoleKey(role);
  if (APPS_ROLES.has(key)) {
    return {
      mode: 'apps',
      label: getPortalLabel('apps'),
      url: buildPortalUrl('apps'),
    };
  }
  if (PUSAT_ROLES.has(key)) {
    return {
      mode: 'pusat',
      label: getPortalLabel('pusat'),
      url: buildPortalUrl('pusat'),
    };
  }
  if (AGENT_ROLES.has(key)) {
    return {
      mode: 'agent',
      label: getPortalLabel('agent'),
      url: buildPortalUrl('agent'),
    };
  }
  return {
    mode: 'apps',
    label: getPortalLabel('apps'),
    url: buildPortalUrl('apps'),
  };
}

export function createRoleMismatchInfo(role?: string | null): RoleMismatchInfo {
  const roleLabel = getRoleDisplayLabel(role);
  const target = getRecommendedPortalForRole(role);
  return {
    roleLabel,
    message: `Akun Anda terdaftar sebagai ${roleLabel}. Silakan masuk melalui platform yang sesuai.`,
    target,
  };
}

export function isAgentHashRoute(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const hash = (window.location.hash || '').toLowerCase();
    return hash === '#/agent' || hash.startsWith('#/agent?') || hash.startsWith('#/agent/');
  } catch {
    return false;
  }
}

export function readPortalModeFromLocation(): PortalMode {
  if (typeof window === 'undefined') return 'website';
  try {
    const params = new URLSearchParams(window.location.search);
    const rawMode = (params.get('mode') || '').trim().toLowerCase();

    if (rawMode === 'agent' || isAgentHashRoute()) return 'agent';
    if (rawMode === 'pusat') return 'pusat';
    if (rawMode === 'apps') return 'apps';
    if (rawMode === 'website' || params.has('modewebsite')) return 'website';
    if (params.get('ref')) return 'apps';

    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (isStandalone) return 'apps';
  } catch {
    // Fallback safely to website
  }
  return 'website';
}
