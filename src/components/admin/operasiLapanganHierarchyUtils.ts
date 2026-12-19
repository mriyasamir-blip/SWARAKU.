import type { UserAccount, VoterOcrRecord } from '../../types/vore';
import {
  extractCleanPenginputName,
  isAreaMatch,
  isExactNameMatch,
  isFieldInputtedVoter,
  isKorcamRole,
  isKorwilRole,
  isProvinceMatch,
  isRelawanRole,
  isSuperAdminRole,
  normalizeAreaText,
  normalizeExactName,
  normalizeRoleKey,
  resolveAreaProvinsi,
  resolveUserKotaScope,
  resolveUserProvinsi,
} from '../../utils/hierarchyAccess';

export type ActivityRangeFilter = 'all' | 'today' | '7d' | '30d';

export interface ExtendedUserRecord extends UserAccount {
  korwilId?: string;
  korwilNama?: string;
  korcamId?: string;
  korcamNama?: string;
  uplineId?: string;
  parentId?: string;
  createdBy?: string;
  createdById?: string;
}

export interface ExtendedVoterRecord extends VoterOcrRecord {
  inputById?: string;
  userId?: string;
  inputByEmail?: string;
  createdByEmail?: string;
  inputByName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  korcamName?: string;
  korwilName?: string;
  kota?: string;
  wilayah?: string;
}

export interface ActivityEntry {
  id: string;
  nama: string;
  nikMaskedLast4: string;
  kelurahan: string;
  kecamatan: string;
  statusOcr: 'Terverifikasi OCR' | 'Input Manual';
  timestampMs: number;
  waktuDisplay: string;
  penginputNama: string;
}

export interface RelawanNode {
  id: string;
  nama: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  status: string;
  isVirtual?: boolean;
  totalCount: number;
  todayCount: number;
  lastActivityMs: number;
  activities: ActivityEntry[];
}

export interface KorcamNode {
  id: string;
  nama: string;
  kecamatan: string;
  kota: string;
  status: string;
  isVirtual?: boolean;
  personalCount: number;
  teamCount: number;
  totalCount: number;
  todayCount: number;
  lastActivityMs: number;
  relawanList: RelawanNode[];
  activities: ActivityEntry[];
}

export interface KorwilNode {
  id: string;
  nama: string;
  wilayahLabel: string;
  kota: string;
  status: string;
  isVirtual?: boolean;
  personalCount: number;
  teamCount: number;
  totalCount: number;
  todayCount: number;
  lastActivityMs: number;
  korcamCount: number;
  relawanCount: number;
  korcamList: KorcamNode[];
  directRelawanList: RelawanNode[];
  activities: ActivityEntry[];
}

export interface WilayahNode {
  key: string;
  label: string;
  totalCount: number;
  todayCount: number;
  korwilCount: number;
  activeKorwilCount: number;
  korcamCount: number;
  relawanCount: number;
  sharePercent: number;
  lastActivityMs: number;
  korwilList: KorwilNode[];
}

export interface HierarchySummary {
  totalWilayahAktif: number;
  totalWilayahTerdaftar: number;
  totalKorwil: number;
  activeKorwil: number;
  totalKorcam: number;
  totalRelawan: number;
  totalKonstituen: number;
  todayKonstituen: number;
}

export interface HierarchyBuildResult {
  wilayahList: WilayahNode[];
  availableWilayahOptions: string[];
  summary: HierarchySummary;
  viewerIsNational: boolean;
  viewerLockedWilayahLabel: string;
}

const MONTH_MAP_ID: Record<string, number> = {
  jan: 0,
  januari: 0,
  feb: 1,
  februari: 1,
  mar: 2,
  maret: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  jul: 6,
  juli: 6,
  agu: 7,
  ags: 7,
  agustus: 7,
  aug: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
};

export function normalizeUpperText(value?: string | null): string {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

export function normalizeLowerText(value?: string | null): string {
  return String(value || '')
    .trim()
    .toLowerCase();
}

export function isViewerNationalScope(viewer: UserAccount | null | undefined): boolean {
  if (!viewer) return false;
  if (isSuperAdminRole(viewer.role)) return true;

  const roleNorm = normalizeRoleKey(viewer.role).replace(/_/g, '');
  if (roleNorm === 'admindaerah') return false;
  if (roleNorm === 'adminpusat') return true;

  if (roleNorm === 'admin') {
    const jab = `${viewer.jabatan || ''} ${viewer.divisi || ''}`.toLowerCase();
    if (jab.includes('daerah') && !jab.includes('pusat')) {
      return false;
    }
    return true;
  }

  return false;
}

export function getViewerAreaLabel(viewer: UserAccount | null | undefined): string {
  if (!viewer) return '-';
  const kota = resolveUserKotaScope(viewer);
  if (kota) return formatWilayahTitle(kota);
  const prov = resolveUserProvinsi(viewer);
  if (prov) return formatWilayahTitle(prov);
  const raw = String(viewer.wilayah || '').trim();
  if (raw && raw !== '-') return formatWilayahTitle(raw);
  return 'Wilayah Tugas';
}

export function isRecordInAdminDaerahScope(
  viewer: UserAccount,
  kota?: string | null,
  provinsi?: string | null,
  wilayah?: string | null
): boolean {
  const viewerKota = resolveUserKotaScope(viewer);
  const viewerProv = resolveUserProvinsi(viewer);
  const viewerWilayah = String(viewer.wilayah || '').trim();

  if (viewerKota) {
    if (kota && isAreaMatch(viewerKota, kota)) return true;
    if (wilayah && isAreaMatch(viewerKota, wilayah)) return true;
    if (!kota && !wilayah && provinsi && viewerProv && isProvinceMatch(viewerProv, provinsi)) {
      return true;
    }
    return false;
  }

  if (viewerProv) {
    const targetProv = resolveAreaProvinsi(provinsi, kota || wilayah);
    if (targetProv && isProvinceMatch(viewerProv, targetProv)) return true;
    if (wilayah && isProvinceMatch(viewerProv, wilayah)) return true;
    return false;
  }

  if (normalizeAreaText(viewerWilayah)) {
    return (
      (Boolean(kota) && isAreaMatch(viewerWilayah, kota)) ||
      (Boolean(wilayah) && isAreaMatch(viewerWilayah, wilayah))
    );
  }

  return false;
}

export function formatWilayahTitle(raw?: string | null): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!cleaned || cleaned === '-') return 'Wilayah Belum Terpetakan';

  const acronyms = new Set(['DKI', 'DIY', 'NTB', 'NTT', 'RI', 'TPS', 'RT', 'RW']);
  return cleaned
    .toLowerCase()
    .split(' ')
    .map((word) => {
      const upper = word.toUpperCase();
      if (acronyms.has(upper)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function resolveWilayahKeyAndLabel(rawKota?: string | null, rawProv?: string | null): {
  key: string;
  label: string;
} {
  const kotaClean = String(rawKota || '').trim();
  const normalizedKota = normalizeAreaText(kotaClean);
  if (normalizedKota) {
    const upperKey = normalizeUpperText(
      kotaClean.replace(/^(kota|kabupaten|kab\.?)\s+/i, '').trim() || kotaClean
    );
    return {
      key: upperKey || 'WILAYAH_BELUM_TERPETAKAN',
      label: formatWilayahTitle(kotaClean),
    };
  }

  const provClean = String(rawProv || '').trim();
  if (normalizeAreaText(provClean)) {
    return {
      key: `PROV_${normalizeUpperText(provClean)}`,
      label: formatWilayahTitle(provClean),
    };
  }

  return {
    key: 'WILAYAH_BELUM_TERPETAKAN',
    label: 'Wilayah Belum Terpetakan',
  };
}

export function maskNikLast4(rawNik?: string | null, fallbackMasked?: string | null): string {
  const digits = String(rawNik || '').replace(/\D/g, '');
  if (digits.length >= 4) {
    const last4 = digits.slice(-4);
    return `•••• •••• •••• ${last4}`;
  }
  const fbDigits = String(fallbackMasked || '').replace(/\D/g, '');
  if (fbDigits.length >= 4) {
    return `•••• •••• •••• ${fbDigits.slice(-4)}`;
  }
  return '•••• •••• •••• ----';
}

function toTimestampFromUnknown(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value > 1e12 ? value : value > 1e9 ? value * 1000 : 0;
  }
  if (typeof value === 'object') {
    const obj = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof obj.toMillis === 'function') {
      try {
        const ms = obj.toMillis();
        return Number.isFinite(ms) ? ms : 0;
      } catch {
        return 0;
      }
    }
    if (typeof obj.seconds === 'number') {
      return obj.seconds * 1000 + Math.round((obj.nanoseconds || 0) / 1e6);
    }
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '-') return 0;

    // 1. Direct ISO / standard Date parse
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      const isoMs = Date.parse(trimmed);
      if (Number.isFinite(isoMs)) return isoMs;
    }

    // 2. Indonesian numeric format: DD/MM/YYYY[,] HH[:.]MM[:.]SS
    const dmyMatch = trimmed.match(
      /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[,\s]+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?)?/
    );
    if (dmyMatch) {
      const day = parseInt(dmyMatch[1], 10);
      const month = parseInt(dmyMatch[2], 10) - 1;
      const year = parseInt(dmyMatch[3], 10);
      const hour = dmyMatch[4] ? parseInt(dmyMatch[4], 10) : 0;
      const min = dmyMatch[5] ? parseInt(dmyMatch[5], 10) : 0;
      const sec = dmyMatch[6] ? parseInt(dmyMatch[6], 10) : 0;
      const dt = new Date(year, month, day, hour, min, sec);
      if (!Number.isNaN(dt.getTime())) return dt.getTime();
    }

    // 3. Indonesian textual month format: "19 Des 2026, 14.30" or "19 Desember 2026 14:30"
    const textMatch = trimmed.match(
      /^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})(?:[,\s]+(?:pukul\s+)?(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?)?/i
    );
    if (textMatch) {
      const day = parseInt(textMatch[1], 10);
      const monthName = textMatch[2].toLowerCase();
      const month = MONTH_MAP_ID[monthName];
      const year = parseInt(textMatch[3], 10);
      const hour = textMatch[4] ? parseInt(textMatch[4], 10) : 0;
      const min = textMatch[5] ? parseInt(textMatch[5], 10) : 0;
      const sec = textMatch[6] ? parseInt(textMatch[6], 10) : 0;
      if (month !== undefined) {
        const dt = new Date(year, month, day, hour, min, sec);
        if (!Number.isNaN(dt.getTime())) return dt.getTime();
      }
    }

    const fallbackMs = Date.parse(trimmed);
    if (Number.isFinite(fallbackMs)) return fallbackMs;
  }

  return 0;
}

export function parseVoterTimestampMs(voter: ExtendedVoterRecord): number {
  return (
    toTimestampFromUnknown(voter.waktuDaftar) ||
    toTimestampFromUnknown(voter.createdAt) ||
    toTimestampFromUnknown(voter.updatedAt) ||
    0
  );
}

export function formatIndonesianDateTime(ms: number, fallbackText?: string): string {
  if (ms > 0) {
    const dt = new Date(ms);
    if (!Number.isNaN(dt.getTime())) {
      const datePart = dt.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const timePart = dt.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      return `${datePart}, ${timePart}`;
    }
  }
  const clean = String(fallbackText || '').trim();
  return clean && clean !== '-' ? clean : 'Belum ada aktivitas';
}

function getStartOfTodayMs(nowMs: number): number {
  const d = new Date(nowMs);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function isWithinRange(tsMs: number, range: ActivityRangeFilter, nowMs: number): boolean {
  if (range === 'all') return true;
  if (tsMs <= 0) return false;
  const startToday = getStartOfTodayMs(nowMs);
  if (range === 'today') return tsMs >= startToday;
  if (range === '7d') return tsMs >= startToday - 6 * 24 * 60 * 60 * 1000;
  if (range === '30d') return tsMs >= startToday - 29 * 24 * 60 * 60 * 1000;
  return true;
}

function isActiveAccount(user: ExtendedUserRecord): boolean {
  if (!user.status) return true;
  return user.status === 'Aktif';
}

function matchesSearch(haystack: string[], query: string): boolean {
  if (!query) return true;
  return haystack.some((item) => item.toLowerCase().includes(query));
}

function findInputterAccount(
  voter: ExtendedVoterRecord,
  usersById: Map<string, ExtendedUserRecord>,
  usersByEmail: Map<string, ExtendedUserRecord>,
  usersByName: Map<string, ExtendedUserRecord>
): ExtendedUserRecord | undefined {
  // 1. Check IDs in priority order
  const candidateIds = [voter.inputById, voter.createdById, voter.userId];
  for (const id of candidateIds) {
    const clean = String(id || '').trim();
    if (clean && usersById.has(clean)) {
      return usersById.get(clean);
    }
  }

  // 2. Check Email
  const candidateEmails = [voter.inputByEmail, voter.createdByEmail];
  for (const em of candidateEmails) {
    const clean = normalizeLowerText(em);
    if (clean && usersByEmail.has(clean)) {
      return usersByEmail.get(clean);
    }
  }

  // 3. Fallback Name
  const rawNames = [
    voter.inputByName,
    voter.diinputOlehNama,
    extractCleanPenginputName(voter.terdaftarOleh),
    voter.terdaftarOleh,
  ];
  for (const nm of rawNames) {
    const clean = normalizeExactName(nm);
    if (clean && clean !== '-' && usersByName.has(clean)) {
      return usersByName.get(clean);
    }
  }

  return undefined;
}

function resolveParentKorcam(
  relawan: ExtendedUserRecord,
  korcamList: ExtendedUserRecord[],
  usersById: Map<string, ExtendedUserRecord>
): ExtendedUserRecord | undefined {
  const directIds = [
    relawan.korcamId,
    relawan.uplineId,
    relawan.parentId,
    relawan.createdBy,
    relawan.createdById,
  ];
  for (const id of directIds) {
    const clean = String(id || '').trim();
    if (clean && usersById.has(clean)) {
      const candidate = usersById.get(clean)!;
      if (isKorcamRole(candidate.role)) return candidate;
    }
  }

  const directName = String(relawan.korcamNama || '').trim();
  if (directName && directName !== '-') {
    const byName = korcamList.find((k) => isExactNameMatch(k.nama, directName));
    if (byName) return byName;
  }

  const reverse = korcamList.find(
    (k) =>
      (Array.isArray(k.kaderIds) && k.kaderIds.includes(relawan.id)) ||
      (Array.isArray(k.kaderList) &&
        k.kaderList.some((name) => isExactNameMatch(name, relawan.nama)))
  );
  if (reverse) return reverse;

  // Fallback by Kecamatan (+ Kota check if both have Kota)
  const relKec = normalizeAreaText(relawan.kecamatan);
  const relKota = resolveUserKotaScope(relawan);
  if (relKec) {
    const match = korcamList.find((k) => {
      const kKec = normalizeAreaText(k.kecamatan);
      const kKota = resolveUserKotaScope(k);
      if (!kKec || !isAreaMatch(relKec, kKec)) return false;
      if (relKota && kKota && !isAreaMatch(relKota, kKota)) return false;
      return true;
    });
    if (match) return match;
  }

  return undefined;
}

function resolveParentKorwil(
  user: ExtendedUserRecord,
  parentKorcam: ExtendedUserRecord | undefined,
  korwilList: ExtendedUserRecord[],
  usersById: Map<string, ExtendedUserRecord>
): ExtendedUserRecord | undefined {
  const tryResolveDirect = (target: ExtendedUserRecord): ExtendedUserRecord | undefined => {
    const directIds = [
      target.korwilId,
      target.timSuksesId,
      target.uplineId,
      target.parentId,
      target.createdBy,
      target.createdById,
    ];
    for (const id of directIds) {
      const clean = String(id || '').trim();
      if (clean && usersById.has(clean)) {
        const candidate = usersById.get(clean)!;
        if (isKorwilRole(candidate.role)) return candidate;
      }
    }

    const directNames = [
      target.korwilNama,
      target.timSuksesNama,
      target.didaftarkanOlehTimSukses,
    ];
    for (const nm of directNames) {
      const clean = String(nm || '').trim();
      if (clean && clean !== '-') {
        const found = korwilList.find((w) => isExactNameMatch(w.nama, clean));
        if (found) return found;
      }
    }

    return undefined;
  };

  const directSelf = tryResolveDirect(user);
  if (directSelf) return directSelf;

  if (parentKorcam) {
    const fromParent = tryResolveDirect(parentKorcam);
    if (fromParent) return fromParent;
  }

  // Reverse link (Korwil.kaderIds / Korwil.kaderList)
  const targetIds = new Set<string>([user.id]);
  if (parentKorcam) targetIds.add(parentKorcam.id);
  const reverse = korwilList.find(
    (w) =>
      (Array.isArray(w.kaderIds) && w.kaderIds.some((id) => targetIds.has(id))) ||
      (Array.isArray(w.kaderList) &&
        w.kaderList.some(
          (nm) =>
            isExactNameMatch(nm, user.nama) ||
            (parentKorcam ? isExactNameMatch(nm, parentKorcam.nama) : false)
        ))
  );
  if (reverse) return reverse;

  // Fallback by Kota / Wilayah
  const targetKota =
    resolveUserKotaScope(user) || (parentKorcam ? resolveUserKotaScope(parentKorcam) : '');
  if (targetKota) {
    const kotaMatch = korwilList.find((w) => {
      const wKota = resolveUserKotaScope(w);
      return Boolean(wKota && isAreaMatch(targetKota, wKota));
    });
    if (kotaMatch) return kotaMatch;
  }

  const targetProv =
    resolveUserProvinsi(user) || (parentKorcam ? resolveUserProvinsi(parentKorcam) : '');
  if (targetProv) {
    const provMatch = korwilList.find((w) => {
      const wKota = resolveUserKotaScope(w);
      const wProv = resolveUserProvinsi(w);
      return !wKota && Boolean(wProv && isProvinceMatch(wProv, targetProv));
    });
    if (provMatch) return provMatch;
  }

  return undefined;
}

function buildActivityEntry(voter: ExtendedVoterRecord, tsMs: number): ActivityEntry {
  const penginput =
    String(voter.inputByName || '').trim() ||
    String(voter.diinputOlehNama || '').trim() ||
    extractCleanPenginputName(voter.terdaftarOleh) ||
    String(voter.terdaftarOleh || 'Petugas Lapangan').trim();

  return {
    id: voter.id,
    nama: String(voter.nama || 'KONSTITUEN TANPA NAMA').trim(),
    nikMaskedLast4: maskNikLast4(voter.nik, voter.nikMasked),
    kelurahan: String(voter.kelurahan || '-').trim() || '-',
    kecamatan: String(voter.kecamatan || '-').trim() || '-',
    statusOcr:
      voter.ocrVerified || voter.registrationSource === 'ocr_ktp'
        ? 'Terverifikasi OCR'
        : 'Input Manual',
    timestampMs: tsMs,
    waktuDisplay: formatIndonesianDateTime(tsMs, voter.waktuDaftar),
    penginputNama: penginput,
  };
}

function sortActivitiesDesc(list: ActivityEntry[]): ActivityEntry[] {
  return [...list].sort((a, b) => b.timestampMs - a.timestampMs);
}

export function buildOperasiLapanganHierarchy(params: {
  viewer: UserAccount;
  users: ExtendedUserRecord[];
  voters: ExtendedVoterRecord[];
  selectedWilayah: string;
  searchQuery: string;
  rangeFilter: ActivityRangeFilter;
  nowMs?: number;
}): HierarchyBuildResult {
  const {
    viewer,
    users,
    voters,
    selectedWilayah,
    searchQuery,
    rangeFilter,
    nowMs = Date.now(),
  } = params;

  const viewerIsNational = isViewerNationalScope(viewer);
  const viewerLockedWilayahLabel = viewerIsNational ? '' : getViewerAreaLabel(viewer);
  const startTodayMs = getStartOfTodayMs(nowMs);
  const searchLower = normalizeLowerText(searchQuery);

  // 1. Deduplicate voters by clean 16-digit NIK (fallback to doc id), matching Dashboard & Database
  const dedupVoterMap = new Map<string, { voter: ExtendedVoterRecord; tsMs: number }>();
  voters.forEach((v) => {
    if (!isFieldInputtedVoter(v)) return;
    const cleanNik = String(v.nik || '').replace(/\D/g, '');
    const key = cleanNik.length >= 12 ? cleanNik : `id:${v.id}`;
    const tsMs = parseVoterTimestampMs(v);
    const prev = dedupVoterMap.get(key);
    if (!prev || tsMs >= prev.tsMs) {
      dedupVoterMap.set(key, { voter: v, tsMs });
    }
  });

  // 2. Scope accounts & voters according to RBAC (Admin Daerah strictly locked to own territory)
  const scopedUsers = users.filter((u) => {
    if (!isActiveAccount(u)) return false;
    if (viewerIsNational) return true;
    return isRecordInAdminDaerahScope(
      viewer,
      u.kota,
      u.provinsi,
      u.wilayah
    );
  });

  const scopedVoterEntries = Array.from(dedupVoterMap.values()).filter(({ voter }) => {
    if (viewerIsNational) return true;
    return isRecordInAdminDaerahScope(
      viewer,
      voter.kabupatenKota || voter.kota,
      voter.provinsi,
      voter.wilayah
    );
  });

  // Build global lookup maps across ALL users so voter inputters still resolve cleanly
  const usersById = new Map<string, ExtendedUserRecord>();
  const usersByEmail = new Map<string, ExtendedUserRecord>();
  const usersByName = new Map<string, ExtendedUserRecord>();
  users.forEach((u) => {
    if (u.id) usersById.set(u.id, u);
    const em = normalizeLowerText(u.email);
    if (em && !usersByEmail.has(em)) usersByEmail.set(em, u);
    const nm = normalizeExactName(u.nama);
    if (nm && nm !== '-' && !usersByName.has(nm)) usersByName.set(nm, u);
  });

  const korwilAccounts = scopedUsers.filter((u) => isKorwilRole(u.role));
  const korcamAccounts = scopedUsers.filter((u) => isKorcamRole(u.role));
  const relawanAccounts = scopedUsers.filter((u) => isRelawanRole(u.role));

  // 3. Build structural links: Relawan -> Korcam -> Korwil -> Wilayah
  const relawanParentKorcam = new Map<string, ExtendedUserRecord>();
  relawanAccounts.forEach((r) => {
    const parent = resolveParentKorcam(r, korcamAccounts, usersById);
    if (parent) relawanParentKorcam.set(r.id, parent);
  });

  const korcamParentKorwil = new Map<string, ExtendedUserRecord>();
  korcamAccounts.forEach((k) => {
    const parent = resolveParentKorwil(k, undefined, korwilAccounts, usersById);
    if (parent) korcamParentKorwil.set(k.id, parent);
  });

  const relawanParentKorwil = new Map<string, ExtendedUserRecord>();
  relawanAccounts.forEach((r) => {
    const parentKorcam = relawanParentKorcam.get(r.id);
    const parent = resolveParentKorwil(r, parentKorcam, korwilAccounts, usersById);
    if (parent) relawanParentKorwil.set(r.id, parent);
  });

  // Determine canonical Wilayah key & label for each account
  const getWilayahForUser = (u: ExtendedUserRecord): { key: string; label: string } => {
    const kotaScope = resolveUserKotaScope(u);
    const provScope = resolveUserProvinsi(u);
    return resolveWilayahKeyAndLabel(kotaScope, provScope);
  };

  // Accumulator structures
  interface MutableRelawan {
    node: RelawanNode;
  }
  interface MutableKorcam {
    node: KorcamNode;
    relawanMap: Map<string, MutableRelawan>;
  }
  interface MutableKorwil {
    node: KorwilNode;
    korcamMap: Map<string, MutableKorcam>;
    directRelawanMap: Map<string, MutableRelawan>;
  }
  interface MutableWilayah {
    key: string;
    label: string;
    korwilMap: Map<string, MutableKorwil>;
  }

  const wilayahMap = new Map<string, MutableWilayah>();

  const ensureWilayah = (key: string, label: string): MutableWilayah => {
    let w = wilayahMap.get(key);
    if (!w) {
      w = { key, label, korwilMap: new Map() };
      wilayahMap.set(key, w);
    }
    return w;
  };

  const ensureKorwil = (
    w: MutableWilayah,
    id: string,
    nama: string,
    wilayahLabel: string,
    kota: string,
    status: string,
    isVirtual = false
  ): MutableKorwil => {
    let kw = w.korwilMap.get(id);
    if (!kw) {
      kw = {
        node: {
          id,
          nama,
          wilayahLabel,
          kota,
          status,
          isVirtual,
          personalCount: 0,
          teamCount: 0,
          totalCount: 0,
          todayCount: 0,
          lastActivityMs: 0,
          korcamCount: 0,
          relawanCount: 0,
          korcamList: [],
          directRelawanList: [],
          activities: [],
        },
        korcamMap: new Map(),
        directRelawanMap: new Map(),
      };
      w.korwilMap.set(id, kw);
    }
    return kw;
  };

  const ensureKorcam = (
    kw: MutableKorwil,
    id: string,
    nama: string,
    kecamatan: string,
    kota: string,
    status: string,
    isVirtual = false
  ): MutableKorcam => {
    let kc = kw.korcamMap.get(id);
    if (!kc) {
      kc = {
        node: {
          id,
          nama,
          kecamatan,
          kota,
          status,
          isVirtual,
          personalCount: 0,
          teamCount: 0,
          totalCount: 0,
          todayCount: 0,
          lastActivityMs: 0,
          relawanList: [],
          activities: [],
        },
        relawanMap: new Map(),
      };
      kw.korcamMap.set(id, kc);
    }
    return kc;
  };

  const ensureRelawan = (
    targetMap: Map<string, MutableRelawan>,
    id: string,
    nama: string,
    kelurahan: string,
    kecamatan: string,
    kota: string,
    status: string,
    isVirtual = false
  ): MutableRelawan => {
    let rl = targetMap.get(id);
    if (!rl) {
      rl = {
        node: {
          id,
          nama,
          kelurahan,
          kecamatan,
          kota,
          status,
          isVirtual,
          totalCount: 0,
          todayCount: 0,
          lastActivityMs: 0,
          activities: [],
        },
      };
      targetMap.set(id, rl);
    }
    return rl;
  };

  // Place all real Korwil, Korcam, and Relawan accounts into the tree first
  const korwilRefMap = new Map<string, { wilayah: MutableWilayah; korwil: MutableKorwil }>();
  korwilAccounts.forEach((kwAcc) => {
    const wl = getWilayahForUser(kwAcc);
    const w = ensureWilayah(wl.key, wl.label);
    const kw = ensureKorwil(
      w,
      kwAcc.id,
      kwAcc.nama || 'Korwil',
      formatWilayahTitle(resolveUserKotaScope(kwAcc) || kwAcc.wilayah || wl.label),
      wl.label,
      kwAcc.status || 'Aktif'
    );
    korwilRefMap.set(kwAcc.id, { wilayah: w, korwil: kw });
  });

  const korcamRefMap = new Map<
    string,
    { wilayah: MutableWilayah; korwil: MutableKorwil; korcam: MutableKorcam }
  >();
  korcamAccounts.forEach((kcAcc) => {
    const parentKw = korcamParentKorwil.get(kcAcc.id);
    let targetW: MutableWilayah;
    let targetKw: MutableKorwil;

    if (parentKw && korwilRefMap.has(parentKw.id)) {
      const ref = korwilRefMap.get(parentKw.id)!;
      targetW = ref.wilayah;
      targetKw = ref.korwil;
    } else {
      const wl = getWilayahForUser(kcAcc);
      targetW = ensureWilayah(wl.key, wl.label);
      targetKw = ensureKorwil(
        targetW,
        `unmapped-kw-${targetW.key}`,
        'Tim Umum / Belum Terpetakan',
        targetW.label,
        targetW.label,
        'Aktif',
        true
      );
    }

    const kc = ensureKorcam(
      targetKw,
      kcAcc.id,
      kcAcc.nama || 'Korcam',
      formatWilayahTitle(kcAcc.kecamatan || 'Kecamatan belum diisi'),
      targetW.label,
      kcAcc.status || 'Aktif'
    );
    korcamRefMap.set(kcAcc.id, { wilayah: targetW, korwil: targetKw, korcam: kc });
  });

  const relawanRefMap = new Map<
    string,
    { wilayah: MutableWilayah; korwil: MutableKorwil; korcam?: MutableKorcam; relawan: MutableRelawan }
  >();
  relawanAccounts.forEach((rlAcc) => {
    const parentKc = relawanParentKorcam.get(rlAcc.id);
    if (parentKc && korcamRefMap.has(parentKc.id)) {
      const ref = korcamRefMap.get(parentKc.id)!;
      const rl = ensureRelawan(
        ref.korcam.relawanMap,
        rlAcc.id,
        rlAcc.nama || 'Relawan',
        formatWilayahTitle(rlAcc.kelurahan || '-'),
        formatWilayahTitle(rlAcc.kecamatan || ref.korcam.node.kecamatan),
        ref.wilayah.label,
        rlAcc.status || 'Aktif'
      );
      relawanRefMap.set(rlAcc.id, {
        wilayah: ref.wilayah,
        korwil: ref.korwil,
        korcam: ref.korcam,
        relawan: rl,
      });
      return;
    }

    const parentKw = relawanParentKorwil.get(rlAcc.id);
    let targetW: MutableWilayah;
    let targetKw: MutableKorwil;

    if (parentKw && korwilRefMap.has(parentKw.id)) {
      const ref = korwilRefMap.get(parentKw.id)!;
      targetW = ref.wilayah;
      targetKw = ref.korwil;
    } else {
      const wl = getWilayahForUser(rlAcc);
      targetW = ensureWilayah(wl.key, wl.label);
      targetKw = ensureKorwil(
        targetW,
        `unmapped-kw-${targetW.key}`,
        'Tim Umum / Belum Terpetakan',
        targetW.label,
        targetW.label,
        'Aktif',
        true
      );
    }

    const directKc = ensureKorcam(
      targetKw,
      `direct-kc-${targetKw.node.id}`,
      targetKw.node.isVirtual ? 'Relawan & Input Umum' : 'Relawan Langsung Korwil',
      formatWilayahTitle(rlAcc.kecamatan || targetW.label),
      targetW.label,
      'Aktif',
      true
    );
    const rl = ensureRelawan(
      directKc.relawanMap,
      rlAcc.id,
      rlAcc.nama || 'Relawan',
      formatWilayahTitle(rlAcc.kelurahan || '-'),
      formatWilayahTitle(rlAcc.kecamatan || '-'),
      targetW.label,
      rlAcc.status || 'Aktif'
    );
    relawanRefMap.set(rlAcc.id, {
      wilayah: targetW,
      korwil: targetKw,
      korcam: directKc,
      relawan: rl,
    });
  });

  // 4. Attribute every voter record accurately (applying period filter for counts & activity)
  scopedVoterEntries.forEach(({ voter, tsMs }) => {
    const isToday = tsMs >= startTodayMs && tsMs > 0;
    const inPeriod = isWithinRange(tsMs, rangeFilter, nowMs);
    if (!inPeriod && !isToday) return;

    const activity = buildActivityEntry(voter, tsMs);
    const inputter = findInputterAccount(voter, usersById, usersByEmail, usersByName);

    const voterWilayahFallback = resolveWilayahKeyAndLabel(
      voter.kabupatenKota || voter.kota,
      voter.provinsi
    );

    const recordCounts = (
      kw: MutableKorwil,
      kc?: MutableKorcam,
      rl?: MutableRelawan,
      isPersonalKw = false,
      isPersonalKc = false
    ) => {
      if (isToday) {
        kw.node.todayCount += 1;
        if (kc) kc.node.todayCount += 1;
        if (rl) rl.node.todayCount += 1;
      }
      if (!inPeriod) return;

      kw.node.totalCount += 1;
      if (isPersonalKw) {
        kw.node.personalCount += 1;
      } else {
        kw.node.teamCount += 1;
      }
      kw.node.lastActivityMs = Math.max(kw.node.lastActivityMs, tsMs);
      kw.node.activities.push(activity);

      if (kc) {
        kc.node.totalCount += 1;
        if (isPersonalKc) {
          kc.node.personalCount += 1;
        } else {
          kc.node.teamCount += 1;
        }
        kc.node.lastActivityMs = Math.max(kc.node.lastActivityMs, tsMs);
        kc.node.activities.push(activity);
      }

      if (rl) {
        rl.node.totalCount += 1;
        rl.node.lastActivityMs = Math.max(rl.node.lastActivityMs, tsMs);
        rl.node.activities.push(activity);
      }
    };

    // Matched to a Relawan account
    if (inputter && relawanRefMap.has(inputter.id)) {
      const ref = relawanRefMap.get(inputter.id)!;
      recordCounts(ref.korwil, ref.korcam, ref.relawan, false, false);
      return;
    }

    // Matched to a Korcam account (personal input of Korcam)
    if (inputter && korcamRefMap.has(inputter.id)) {
      const ref = korcamRefMap.get(inputter.id)!;
      recordCounts(ref.korwil, ref.korcam, undefined, false, true);
      return;
    }

    // Matched to a Korwil account (personal input of Korwil)
    if (inputter && korwilRefMap.has(inputter.id)) {
      const ref = korwilRefMap.get(inputter.id)!;
      recordCounts(ref.korwil, undefined, undefined, true, false);
      return;
    }

    // Check explicit korcamId / korwilId stored directly on the voter document
    const voterKorcamId = String(voter.korcamId || '').trim();
    if (voterKorcamId && korcamRefMap.has(voterKorcamId)) {
      const ref = korcamRefMap.get(voterKorcamId)!;
      const virtualRl = ensureRelawan(
        ref.korcam.relawanMap,
        `voter-rl-${ref.korcam.node.id}-${normalizeUpperText(activity.penginputNama)}`,
        activity.penginputNama || 'Petugas Lapangan',
        formatWilayahTitle(voter.kelurahan || '-'),
        formatWilayahTitle(voter.kecamatan || ref.korcam.node.kecamatan),
        ref.wilayah.label,
        'Aktif',
        true
      );
      recordCounts(ref.korwil, ref.korcam, virtualRl, false, false);
      return;
    }

    const voterKorwilId = String(voter.korwilId || '').trim();
    if (voterKorwilId && korwilRefMap.has(voterKorwilId)) {
      const ref = korwilRefMap.get(voterKorwilId)!;
      const virtualKc = ensureKorcam(
        ref.korwil,
        `unmapped-kc-${ref.korwil.node.id}`,
        'Tim Umum / Belum Terpetakan',
        formatWilayahTitle(voter.kecamatan || ref.wilayah.label),
        ref.wilayah.label,
        'Aktif',
        true
      );
      const virtualRl = ensureRelawan(
        virtualKc.relawanMap,
        `voter-rl-${ref.korwil.node.id}-${normalizeUpperText(activity.penginputNama)}`,
        activity.penginputNama || 'Petugas Lapangan',
        formatWilayahTitle(voter.kelurahan || '-'),
        formatWilayahTitle(voter.kecamatan || '-'),
        ref.wilayah.label,
        'Aktif',
        true
      );
      recordCounts(ref.korwil, virtualKc, virtualRl, false, false);
      return;
    }

    // Otherwise place under "Tim Umum / Belum Terpetakan" inside the voter's Wilayah
    // (guarantees 100% reconciliation with Dashboard Center & Database)
    const fallbackW = ensureWilayah(voterWilayahFallback.key, voterWilayahFallback.label);
    const virtualKw = ensureKorwil(
      fallbackW,
      `unmapped-kw-${fallbackW.key}`,
      'Tim Umum / Belum Terpetakan',
      fallbackW.label,
      fallbackW.label,
      'Aktif',
      true
    );
    const virtualKc = ensureKorcam(
      virtualKw,
      `unmapped-kc-${fallbackW.key}`,
      'Input Belum Terhubung ke Korcam',
      formatWilayahTitle(voter.kecamatan || fallbackW.label),
      fallbackW.label,
      'Aktif',
      true
    );
    const cleanInputterKey = normalizeUpperText(activity.penginputNama) || 'UMUM';
    const virtualRl = ensureRelawan(
      virtualKc.relawanMap,
      `unmapped-rl-${fallbackW.key}-${cleanInputterKey}`,
      activity.penginputNama || 'Petugas Lapangan',
      formatWilayahTitle(voter.kelurahan || '-'),
      formatWilayahTitle(voter.kecamatan || '-'),
      fallbackW.label,
      'Aktif',
      true
    );
    recordCounts(virtualKw, virtualKc, virtualRl, false, false);
  });

  // 5. Finalize available wilayah options (before wilayah & search filter)
  const allWilayahRaw = Array.from(wilayahMap.values()).sort((a, b) =>
    a.label.localeCompare(b.label, 'id-ID')
  );
  const availableWilayahOptions = allWilayahRaw.map((w) => w.key);

  // 6. Build final sorted hierarchy applying selectedWilayah & searchQuery
  const filteredWilayahNodes: WilayahNode[] = [];
  const selectedUpper = normalizeUpperText(selectedWilayah);

  allWilayahRaw.forEach((mw) => {
    if (selectedUpper && selectedUpper !== 'ALL' && mw.key !== selectedUpper) return;

    const wilayahMatchesQuery = matchesSearch([mw.label, mw.key], searchLower);
    const korwilNodes: KorwilNode[] = [];

    mw.korwilMap.forEach((mkw) => {
      const korwilMatchesQuery =
        wilayahMatchesQuery ||
        matchesSearch([mkw.node.nama, mkw.node.wilayahLabel, mkw.node.kota], searchLower);

      const korcamNodes: KorcamNode[] = [];
      mkw.korcamMap.forEach((mkc) => {
        const korcamMatchesQuery =
          korwilMatchesQuery ||
          matchesSearch([mkc.node.nama, mkc.node.kecamatan, mkc.node.kota], searchLower);

        const relawanNodes: RelawanNode[] = [];
        mkc.relawanMap.forEach((mrl) => {
          const relMatchesQuery =
            korcamMatchesQuery ||
            matchesSearch([mrl.node.nama, mrl.node.kelurahan, mrl.node.kecamatan], searchLower);
          if (!relMatchesQuery) return;
          // Skip completely empty virtual relawan rows (only created for today-count outside active range)
          if (mrl.node.isVirtual && mrl.node.totalCount === 0 && rangeFilter !== 'all') return;
          relawanNodes.push({
            ...mrl.node,
            activities: sortActivitiesDesc(mrl.node.activities),
          });
        });

        relawanNodes.sort((a, b) => {
          if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
          return a.nama.localeCompare(b.nama, 'id-ID');
        });

        const includeKorcam =
          korcamMatchesQuery || relawanNodes.length > 0;
        if (!includeKorcam) return;
        // Skip empty virtual korcam buckets
        if (mkc.node.isVirtual && relawanNodes.length === 0 && mkc.node.totalCount === 0) return;

        korcamNodes.push({
          ...mkc.node,
          relawanList: relawanNodes,
          activities: sortActivitiesDesc(mkc.node.activities),
        });
      });

      korcamNodes.sort((a, b) => {
        if (a.isVirtual !== b.isVirtual) return a.isVirtual ? 1 : -1;
        if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
        return a.nama.localeCompare(b.nama, 'id-ID');
      });

      const includeKorwil = korwilMatchesQuery || korcamNodes.length > 0;
      if (!includeKorwil) return;
      // Hide empty virtual "Tim Umum / Belum Terpetakan" bucket if it has no people and no data
      if (mkw.node.isVirtual && korcamNodes.length === 0 && mkw.node.totalCount === 0) return;

      const realKorcamCount = korcamNodes.filter((k) => !k.isVirtual).length;
      const realRelawanCount = korcamNodes.reduce(
        (acc, k) => acc + k.relawanList.filter((r) => !r.isVirtual).length,
        0
      );

      korwilNodes.push({
        ...mkw.node,
        korcamCount: realKorcamCount,
        relawanCount: realRelawanCount,
        korcamList: korcamNodes,
        directRelawanList: [],
        activities: sortActivitiesDesc(mkw.node.activities),
      });
    });

    korwilNodes.sort((a, b) => {
      if (a.isVirtual !== b.isVirtual) return a.isVirtual ? 1 : -1;
      if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
      return a.nama.localeCompare(b.nama, 'id-ID');
    });

    if (korwilNodes.length === 0) return;

    const totalCount = korwilNodes.reduce((sum, kw) => sum + kw.totalCount, 0);
    const todayCount = korwilNodes.reduce((sum, kw) => sum + kw.todayCount, 0);
    const realKorwil = korwilNodes.filter((kw) => !kw.isVirtual);
    const activeKorwilCount = realKorwil.filter((kw) => kw.totalCount > 0).length;
    const korcamCount = korwilNodes.reduce((sum, kw) => sum + kw.korcamCount, 0);
    const relawanCount = korwilNodes.reduce((sum, kw) => sum + kw.relawanCount, 0);
    const lastActivityMs = korwilNodes.reduce((max, kw) => Math.max(max, kw.lastActivityMs), 0);

    filteredWilayahNodes.push({
      key: mw.key,
      label: mw.label,
      totalCount,
      todayCount,
      korwilCount: realKorwil.length,
      activeKorwilCount,
      korcamCount,
      relawanCount,
      sharePercent: 0,
      lastActivityMs,
      korwilList: korwilNodes,
    });
  });

  const grandTotalKonstituen = filteredWilayahNodes.reduce((s, w) => s + w.totalCount, 0);
  const grandTodayKonstituen = filteredWilayahNodes.reduce((s, w) => s + w.todayCount, 0);

  filteredWilayahNodes.forEach((w) => {
    w.sharePercent = grandTotalKonstituen > 0 ? (w.totalCount / grandTotalKonstituen) * 100 : 0;
  });

  filteredWilayahNodes.sort((a, b) => {
    if (b.totalCount !== a.totalCount) return b.totalCount - a.totalCount;
    return a.label.localeCompare(b.label, 'id-ID');
  });

  const totalWilayahAktif = filteredWilayahNodes.filter(
    (w) => w.totalCount > 0 || w.korwilCount > 0 || w.korcamCount > 0 || w.relawanCount > 0
  ).length;
  const totalKorwil = filteredWilayahNodes.reduce((s, w) => s + w.korwilCount, 0);
  const activeKorwil = filteredWilayahNodes.reduce((s, w) => s + w.activeKorwilCount, 0);
  const totalKorcam = filteredWilayahNodes.reduce((s, w) => s + w.korcamCount, 0);
  const totalRelawan = filteredWilayahNodes.reduce((s, w) => s + w.relawanCount, 0);

  return {
    wilayahList: filteredWilayahNodes,
    availableWilayahOptions,
    summary: {
      totalWilayahAktif,
      totalWilayahTerdaftar: allWilayahRaw.length,
      totalKorwil,
      activeKorwil,
      totalKorcam,
      totalRelawan,
      totalKonstituen: grandTotalKonstituen,
      todayKonstituen: grandTodayKonstituen,
    },
    viewerIsNational,
    viewerLockedWilayahLabel,
  };
}
