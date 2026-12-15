import type { UserAccount, VoterOcrRecord } from '../types/vore';
import { getProvinsiByKota } from '../data/wilayahIndonesia';

// ============================================================================
// SWARAKU — GLOBAL TERRITORIAL HIERARCHY & ACCESS CONTROL UTILITIES
// ============================================================================

export function normalizeRoleKey(role?: string | null): string {
  return String(role || '').trim().toLowerCase().replace(/\s+/g, '_');
}

export function isSuperAdminRole(role?: string | null): boolean {
  const r = normalizeRoleKey(role);
  return (
    r === 'zuper_admin' ||
    r === 'zuperadmin' ||
    r === 'super_admin' ||
    r === 'superadmin'
  );
}

export function isFullAccessRole(role?: string | null): boolean {
  const r = normalizeRoleKey(role);
  return isSuperAdminRole(r) || r === 'admin';
}

export function isKorwilRole(role?: string | null): boolean {
  const r = normalizeRoleKey(role);
  return r === 'tim_sukses' || r === 'korwil';
}

export function isKorcamRole(role?: string | null): boolean {
  const r = normalizeRoleKey(role);
  return r === 'kader' || r === 'korcam';
}

export function isRelawanRole(role?: string | null): boolean {
  const r = normalizeRoleKey(role);
  return r === 'relawan';
}

export function canAccessMonitoringRelawan(role?: string | null): boolean {
  return isFullAccessRole(role) || isKorwilRole(role) || isKorcamRole(role);
}

export function shouldAutoTrackGps(role?: string | null): boolean {
  return isKorcamRole(role) || isRelawanRole(role);
}

/**
 * Normalisasi nama wilayah administratif (Provinsi, Kota/Kabupaten, Kecamatan, Kelurahan/Desa)
 * sesuai standar penulisan KTP/Dukcapil/KPU:
 * - Mengubah null/undefined/kosong menjadi ""
 * - Menghapus spasi di awal/akhir dan merapikan spasi ganda menjadi satu spasi
 * - Menyeragamkan seluruh teks menjadi HURUF KAPITAL agar tidak terjadi duplikasi casing
 */
export function normalizeWilayah(text?: string | null): string {
  if (!text) return '';
  return String(text).trim().replace(/\s+/g, ' ').toUpperCase();
}

export function normalizeAreaText(value?: string | null): string {
  const raw = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^(provinsi|prov\.?|kota|kabupaten|kab\.?|kecamatan|kec\.?|kelurahan|kel\.?|desa)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!raw || raw === '-' || raw === 'nasional' || raw === 'indonesia' || raw === 'seluruh wilayah') {
    return '';
  }
  return raw;
}

export function isAreaMatch(a?: string | null, b?: string | null): boolean {
  const na = normalizeAreaText(a);
  const nb = normalizeAreaText(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

/**
 * Match single or multi-province strings such as "Jawa Barat & Jawa Timur" against "Jawa Barat" or "Jawa Timur".
 */
export function isProvinceMatch(scopeProv?: string | null, targetProv?: string | null): boolean {
  const rawScope = String(scopeProv || '').trim();
  const rawTarget = String(targetProv || '').trim();
  if (!rawScope || !rawTarget) return false;
  const scopeParts = rawScope
    .split(/[&,|/;]+/)
    .map((p) => normalizeAreaText(p))
    .filter(Boolean);
  const targetParts = rawTarget
    .split(/[&,|/;]+/)
    .map((p) => normalizeAreaText(p))
    .filter(Boolean);
  if (scopeParts.length === 0 || targetParts.length === 0) return false;
  return scopeParts.some((sp) =>
    targetParts.some((tp) => sp === tp || sp.includes(tp) || tp.includes(sp))
  );
}

export function normalizeExactName(value?: string | null): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function isExactNameMatch(a?: string | null, b?: string | null): boolean {
  const na = normalizeExactName(a);
  const nb = normalizeExactName(b);
  if (!na || !nb) return false;
  return na === nb;
}

export function isNameMatch(a?: string | null, b?: string | null): boolean {
  const na = normalizeExactName(a);
  const nb = normalizeExactName(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

/**
 * Extract pure inputter name from `terdaftarOleh` labels like "Relawan Budi" or "Korcam Andi".
 */
export function extractCleanPenginputName(raw?: string | null): string {
  return String(raw || '')
    .trim()
    .replace(/^(relawan|korcam|korwil|kader|tim\s*sukses|admin|super\s*admin|petugas)\s*[:\-–]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Resolve display name of the person who inputted a voter record.
 */
export function resolvePenginputName(voter: VoterOcrRecord): string {
  const direct = String(voter.diinputOlehNama || '').trim();
  if (direct && direct !== '-') return direct;
  const fallback = extractCleanPenginputName(voter.terdaftarOleh);
  if (fallback && fallback !== '-') return fallback;
  return String(voter.terdaftarOleh || 'Petugas Lapangan').trim();
}

/**
 * Format wilayah input string: "Kota / Kecamatan / Kelurahan" cleanly.
 */
export function formatWilayahInput(voter: VoterOcrRecord): string {
  const parts = [
    String(voter.kabupatenKota || '').trim(),
    String(voter.kecamatan || '').trim(),
    String(voter.kelurahan || '').trim(),
  ].filter((p) => p && p !== '-');
  if (parts.length === 0) return 'Wilayah belum tercatat';
  return parts.join(' / ');
}

/**
 * Derive Indonesian Provinsi cleanly from an explicit provinsi or kota/kabupaten.
 */
export function resolveAreaProvinsi(provinsi?: string | null, kota?: string | null): string {
  const rawProv = String(provinsi || '').trim();
  if (rawProv && rawProv.toLowerCase() !== 'indonesia' && rawProv !== '-') {
    return rawProv;
  }
  const kotaClean = String(kota || '').trim();
  if (kotaClean && kotaClean !== '-') {
    const detected = getProvinsiByKota(kotaClean);
    if (detected && detected !== 'Indonesia') return detected;
  }
  return '';
}

export function resolveUserProvinsi(user?: UserAccount | null): string {
  if (!user) return '';
  return resolveAreaProvinsi(user.provinsi, user.kota || user.wilayah);
}

export function resolveVoterProvinsi(voter: VoterOcrRecord): string {
  const fromField = resolveAreaProvinsi(voter.provinsi, voter.kabupatenKota);
  if (fromField) return fromField;
  return 'Lainnya / Belum Diisi';
}

export function isFieldInputtedVoter(voter: VoterOcrRecord): boolean {
  if (!voter || !voter.nama) return false;
  const namaLower = String(voter.nama).trim().toLowerCase();
  if (
    namaLower.includes('dummy') ||
    namaLower.includes('contoh') ||
    namaLower.includes('sample') ||
    namaLower.includes('test voter')
  ) {
    return false;
  }
  if (voter.diinputOlehRole === 'voter') return false;
  if (voter.registrationSource === 'google_sso' || voter.registrationSource === 'manual_signup') {
    return false;
  }
  return true;
}

/**
 * Resolve the primary city/region coverage string of a Korwil or user.
 */
export function resolveUserKotaScope(user?: UserAccount | null): string {
  if (!user) return '';
  if (normalizeAreaText(user.kota)) return String(user.kota || '').trim();
  // Extract first segment if wilayah is like "Jakarta Utara • Penjaringan" or "Kota Jakarta Utara"
  const rawWilayah = String(user.wilayah || '').trim();
  if (!rawWilayah) return '';
  // If account is configured as a province-level Korwil (provinsi set, no kota), do NOT misread province text in wilayah as a city
  const rawProv = String(user.provinsi || '').trim();
  if (rawProv && isProvinceMatch(rawProv, rawWilayah)) {
    return '';
  }
  const firstSegment = rawWilayah.split(/[•,/|]/)[0]?.trim() || '';
  if (rawProv && isProvinceMatch(rawProv, firstSegment)) {
    return '';
  }
  return normalizeAreaText(firstSegment) ? firstSegment : '';
}

/**
 * Resolve all Korcam IDs & names under a Korwil (strictly within Korwil's Kota/Wilayah coverage).
 */
export function getKorcamIdsUnderKorwil(
  korwil: UserAccount,
  allUsers: UserAccount[]
): { ids: Set<string>; names: Set<string> } {
  const ids = new Set<string>();
  const names = new Set<string>();

  const korwilKota = resolveUserKotaScope(korwil);
  const korwilProv = resolveUserProvinsi(korwil);

  allUsers.forEach((u) => {
    if (!isKorcamRole(u.role)) return;

    const uKota = resolveUserKotaScope(u);
    const uProv = resolveUserProvinsi(u);

    // If both Korwil and target Korcam have a Kota/Wilayah, they MUST match strictly
    if (korwilKota && uKota) {
      if (isAreaMatch(korwilKota, uKota)) {
        ids.add(u.id);
        if (u.nama) names.add(normalizeExactName(u.nama));
      }
      return;
    }

    const directLink =
      (u.timSuksesId && u.timSuksesId === korwil.id) ||
      (u.timSuksesNama && isExactNameMatch(u.timSuksesNama, korwil.nama)) ||
      (u.didaftarkanOlehTimSukses && isExactNameMatch(u.didaftarkanOlehTimSukses, korwil.nama)) ||
      (Array.isArray(korwil.kaderIds) && korwil.kaderIds.includes(u.id));

    const sameProv = Boolean(
      !korwilKota && korwilProv && uProv && isProvinceMatch(korwilProv, uProv)
    );

    if (directLink || sameProv) {
      ids.add(u.id);
      if (u.nama) names.add(normalizeExactName(u.nama));
    }
  });

  return { ids, names };
}

/**
 * Strict territorial check: Does a target account (Korcam or Relawan) belong inside viewer's management scope?
 * Includes ALL statuses (Aktif, Pending, Ditolak, Nonaktif) for Kelola Relawan & Kelola Korcam dan Relawan.
 */
export function isAccountInViewerScope(
  viewer: UserAccount | null | undefined,
  target: UserAccount,
  allUsers: UserAccount[]
): boolean {
  if (!viewer || !target) return false;
  if (target.id === viewer.id) return false;

  // 1. Zuper Admin, Super Admin, Admin -> Full access
  if (isFullAccessRole(viewer.role)) {
    return true;
  }

  // 2. Relawan -> Cannot manage other accounts
  if (isRelawanRole(viewer.role)) {
    return false;
  }

  const targetIsKorcam = isKorcamRole(target.role);
  const targetIsRelawan = isRelawanRole(target.role);

  // 3. Korwil -> ONLY Korcam & Relawan inside Korwil's Kota/Wilayah coverage
  if (isKorwilRole(viewer.role)) {
    if (!targetIsKorcam && !targetIsRelawan) return false;

    const viewerKota = resolveUserKotaScope(viewer);
    const targetKota = resolveUserKotaScope(target);

    // Strict territorial boundary: if both have Kota/Wilayah, they MUST match (no cross-region leakage)
    if (viewerKota && targetKota) {
      return isAreaMatch(viewerKota, targetKota);
    }

    // If target lacks Kota metadata, fall back to Provinsi or direct hierarchy link
    const korcamsUnderMe = getKorcamIdsUnderKorwil(viewer, allUsers);
    if (targetIsKorcam && korcamsUnderMe.ids.has(target.id)) return true;

    if (
      (target.timSuksesId && target.timSuksesId === viewer.id) ||
      (target.timSuksesNama && isExactNameMatch(target.timSuksesNama, viewer.nama)) ||
      (target.didaftarkanOlehTimSukses && isExactNameMatch(target.didaftarkanOlehTimSukses, viewer.nama)) ||
      (target.korcamId && korcamsUnderMe.ids.has(target.korcamId)) ||
      (target.korcamNama && korcamsUnderMe.names.has(normalizeExactName(target.korcamNama)))
    ) {
      return true;
    }

    const viewerProv = resolveUserProvinsi(viewer);
    const targetProv = resolveUserProvinsi(target);
    if (!viewerKota && viewerProv && targetProv && isProvinceMatch(viewerProv, targetProv)) {
      return true;
    }

    return false;
  }

  // 4. Korcam -> ONLY Relawan inside Korcam's Kecamatan
  if (isKorcamRole(viewer.role)) {
    if (!targetIsRelawan) return false;

    const viewerKec = String(viewer.kecamatan || '').trim();
    const viewerKota = resolveUserKotaScope(viewer);
    const targetKec = String(target.kecamatan || '').trim();
    const targetKota = resolveUserKotaScope(target);

    // Strict Kecamatan boundary: if both Korcam and Relawan have Kecamatan, they MUST match
    if (normalizeAreaText(viewerKec) && normalizeAreaText(targetKec)) {
      const kecMatch = isAreaMatch(viewerKec, targetKec);
      const kotaMatch = !viewerKota || !targetKota || isAreaMatch(viewerKota, targetKota);
      return kecMatch && kotaMatch;
    }

    // If Relawan has a different Kota explicitly, never match
    if (viewerKota && targetKota && !isAreaMatch(viewerKota, targetKota)) {
      return false;
    }

    // Fallback when target lacks kecamatan field: direct Korcam link
    if (target.korcamId && target.korcamId === viewer.id) return true;
    if (target.korcamNama && isExactNameMatch(target.korcamNama, viewer.nama)) return true;

    // Fallback if Korcam itself has no kecamatan set: match by Kota
    if (!normalizeAreaText(viewerKec) && viewerKota && targetKota && isAreaMatch(viewerKota, targetKota)) {
      return true;
    }

    return false;
  }

  return false;
}

/**
 * Filter managed accounts (all statuses: Aktif, Pending, Ditolak, Nonaktif) strictly by viewer's role & territory.
 */
export function filterManagedAccountsForUser(
  viewer: UserAccount | null | undefined,
  allUsers: UserAccount[]
): UserAccount[] {
  if (!viewer) return [];
  if (isFullAccessRole(viewer.role)) return allUsers;
  return allUsers.filter((target) => isAccountInViewerScope(viewer, target, allUsers));
}

/**
 * Check whether a target field user (Korcam or Relawan) is visible to the logged-in viewer
 * on the "Monitoring Relawan" live map dashboard (ONLY Aktif accounts).
 */
export function canViewerMonitorTarget(
  viewer: UserAccount | null | undefined,
  target: UserAccount,
  allUsers: UserAccount[]
): boolean {
  if (!viewer || !target) return false;
  // Exclude Pending, Ditolak, and Nonaktif from active Live GPS Monitoring
  if (target.status && target.status !== 'Aktif') return false;

  const targetIsKorcam = isKorcamRole(target.role);
  const targetIsRelawan = isRelawanRole(target.role);
  if (!targetIsKorcam && !targetIsRelawan) return false;

  if (isFullAccessRole(viewer.role)) {
    return true;
  }

  return isAccountInViewerScope(viewer, target, allUsers);
}

/**
 * Check if a voter was strictly inputted by a specific Relawan account.
 */
export function isVoterInputtedByRelawan(viewer: UserAccount, voter: VoterOcrRecord): boolean {
  // If createdById is recorded, strictly compare IDs so different relawan with similar names never collide
  if (voter.createdById) {
    return voter.createdById === viewer.id;
  }
  if (voter.diinputOlehNama && isExactNameMatch(voter.diinputOlehNama, viewer.nama)) {
    return true;
  }
  if (voter.terdaftarOleh) {
    const cleanTerdaftar = extractCleanPenginputName(voter.terdaftarOleh);
    if (isExactNameMatch(cleanTerdaftar, viewer.nama) || isExactNameMatch(voter.terdaftarOleh, viewer.nama)) {
      return true;
    }
  }
  return false;
}

/**
 * Global Role-Based Voter/Konstituen Filter (used across Dashboard, Database Konstituen, & Peta Suara):
 * - Admin / Super Admin / Zuper Admin: all field voters across Indonesia.
 * - Korwil: strictly voters inside Korwil's Kota/Wilayah coverage (no cross-region leakage).
 * - Korcam: strictly voters inside Korcam's Kecamatan (e.g. Penjaringan only).
 * - Relawan: strictly ONLY voters inputted by that Relawan themselves.
 */
export function filterScopedVotersForUser(
  viewer: UserAccount | null | undefined,
  voters: VoterOcrRecord[],
  allUsers: UserAccount[]
): VoterOcrRecord[] {
  const cleanFieldVoters = voters.filter(isFieldInputtedVoter);
  if (!viewer) return cleanFieldVoters;

  // 1. Zuper Admin, Super Admin, Admin -> Full Access
  if (isFullAccessRole(viewer.role)) {
    return cleanFieldVoters;
  }

  // 2. Relawan -> STRICTLY ONLY voters inputted by this Relawan themselves
  if (isRelawanRole(viewer.role)) {
    return cleanFieldVoters.filter((v) => isVoterInputtedByRelawan(viewer, v));
  }

  // 3. Korcam -> STRICTLY voters inside Korcam's Kecamatan (no data from other Kecamatan)
  if (isKorcamRole(viewer.role)) {
    const viewerKec = String(viewer.kecamatan || '').trim();
    const viewerKota = resolveUserKotaScope(viewer);

    const myRelawan = filterManagedAccountsForUser(viewer, allUsers);
    const allowedCreatorIds = new Set<string>([viewer.id, ...myRelawan.map((u) => u.id)]);
    const allowedCreatorNames = new Set<string>([
      normalizeExactName(viewer.nama),
      ...myRelawan.map((u) => normalizeExactName(u.nama)),
    ]);

    return cleanFieldVoters.filter((v) => {
      const voterKec = String(v.kecamatan || '').trim();
      const voterKota = String(v.kabupatenKota || '').trim();

      // Primary strict boundary: if Korcam has Kecamatan AND voter has Kecamatan, MUST match Kecamatan (+ Kota if present)
      if (normalizeAreaText(viewerKec) && normalizeAreaText(voterKec)) {
        const kecMatch = isAreaMatch(viewerKec, voterKec);
        const kotaMatch = !viewerKota || !normalizeAreaText(voterKota) || isAreaMatch(viewerKota, voterKota);
        return kecMatch && kotaMatch;
      }

      // If voter explicitly belongs to a different Kota than Korcam, reject
      if (viewerKota && normalizeAreaText(voterKota) && !isAreaMatch(viewerKota, voterKota)) {
        return false;
      }

      // Fallback when voter lacks kecamatan or Korcam lacks kecamatan: creator/team match
      if (v.korcamId && v.korcamId === viewer.id) return true;
      if (v.createdById && allowedCreatorIds.has(v.createdById)) return true;
      if (v.diinputOlehNama && allowedCreatorNames.has(normalizeExactName(v.diinputOlehNama))) return true;
      if (v.terdaftarOleh) {
        const cleanName = normalizeExactName(extractCleanPenginputName(v.terdaftarOleh));
        if (cleanName && allowedCreatorNames.has(cleanName)) return true;
      }

      // Fallback if Korcam only has Kota configured (no kecamatan)
      if (!normalizeAreaText(viewerKec) && viewerKota && normalizeAreaText(voterKota)) {
        return isAreaMatch(viewerKota, voterKota);
      }

      return false;
    });
  }

  // 4. Korwil -> STRICTLY voters inside Korwil's Kota/Wilayah coverage (no data from other Kota/Wilayah)
  if (isKorwilRole(viewer.role)) {
    const viewerKota = resolveUserKotaScope(viewer);
    const viewerProv = resolveUserProvinsi(viewer);

    const myTeam = filterManagedAccountsForUser(viewer, allUsers);
    const korcamsUnderMe = getKorcamIdsUnderKorwil(viewer, allUsers);
    const allowedCreatorIds = new Set<string>([
      viewer.id,
      ...Array.from(korcamsUnderMe.ids),
      ...myTeam.map((u) => u.id),
    ]);
    const allowedCreatorNames = new Set<string>([
      normalizeExactName(viewer.nama),
      ...Array.from(korcamsUnderMe.names),
      ...myTeam.map((u) => normalizeExactName(u.nama)),
    ]);

    return cleanFieldVoters.filter((v) => {
      const voterKota = String(v.kabupatenKota || '').trim();

      // Primary strict boundary: if Korwil has Kota/Wilayah AND voter has kabupatenKota, MUST match strictly
      if (viewerKota && normalizeAreaText(voterKota)) {
        return isAreaMatch(viewerKota, voterKota);
      }

      // Fallback when voter lacks kabupatenKota: creator/team match
      if (v.korwilId && v.korwilId === viewer.id) return true;
      if (v.korcamId && korcamsUnderMe.ids.has(v.korcamId)) return true;
      if (v.createdById && allowedCreatorIds.has(v.createdById)) return true;
      if (v.diinputOlehNama && allowedCreatorNames.has(normalizeExactName(v.diinputOlehNama))) return true;
      if (v.terdaftarOleh) {
        const cleanName = normalizeExactName(extractCleanPenginputName(v.terdaftarOleh));
        if (cleanName && allowedCreatorNames.has(cleanName)) return true;
      }

      // Fallback if Korwil is Provinsi-level (no Kota set)
      if (!viewerKota && viewerProv) {
        const vProv = resolveAreaProvinsi(v.provinsi, v.kabupatenKota);
        if (vProv && isProvinceMatch(viewerProv, vProv)) return true;
      }

      return false;
    });
  }

  return [];
}

/**
 * Alias preserved for Peta Suara module — enforces the exact same global role & territorial scoping.
 */
export function filterScopedVotersForPetaSuara(
  viewer: UserAccount | null | undefined,
  voters: VoterOcrRecord[],
  allUsers: UserAccount[]
): VoterOcrRecord[] {
  return filterScopedVotersForUser(viewer, voters, allUsers);
}

/**
 * Helper to resolve hierarchy metadata (createdById, korcamId, korwilId) when saving a new Voter.
 */
export function resolveVoterCreatorHierarchy(
  creator: UserAccount | null | undefined,
  allUsers: UserAccount[]
): { createdById?: string; korcamId?: string; korwilId?: string } {
  if (!creator) return {};
  const createdById = creator.id;
  let korcamId: string | undefined;
  let korwilId: string | undefined;

  if (isKorwilRole(creator.role)) {
    korwilId = creator.id;
  } else if (isKorcamRole(creator.role)) {
    korcamId = creator.id;
    korwilId = creator.timSuksesId;
  } else if (isRelawanRole(creator.role)) {
    korcamId = creator.korcamId;
    korwilId = creator.timSuksesId;
    if (!korwilId && korcamId) {
      const parentKorcam = allUsers.find((u) => u.id === korcamId);
      if (parentKorcam?.timSuksesId) {
        korwilId = parentKorcam.timSuksesId;
      }
    }
  }

  return { createdById, korcamId, korwilId };
}

export interface ResolvedSupervisors {
  korcamName: string;
  korwilName: string;
}

/**
 * Safely resolve Nama Korcam and Nama Korwil for a user account.
 * Priority:
 * 1. Explicit relation IDs (korwilId, timSuksesId, korcamId, uplineId, parentId, createdBy, createdById) or saved names.
 * 2. Automatic fallback matching active Korwil / Korcam accounts in the same Wilayah Penugasan (Kota / Kecamatan).
 * 3. Returns "-" if unavailable so UI rendering never shows undefined/null.
 */
export function resolveUserSupervisors(
  user: UserAccount | null | undefined,
  allUsers: UserAccount[] = []
): ResolvedSupervisors {
  if (!user) return { korcamName: '-', korwilName: '-' };

  const legacy = user as UserAccount & {
    korwilId?: string;
    uplineId?: string;
    parentId?: string;
    createdBy?: string;
    createdById?: string;
    korwilNama?: string;
  };

  const cleanText = (val?: string | null): string => {
    const s = String(val || '').trim();
    return s && s !== '-' ? s : '';
  };

  const findById = (id?: string | null): UserAccount | undefined => {
    const cleanId = cleanText(id);
    if (!cleanId) return undefined;
    return allUsers.find((u) => u.id === cleanId);
  };

  const isActivePreferred = (u: UserAccount): boolean => (u.status || 'Aktif') === 'Aktif';
  const isNotRejected = (u: UserAccount): boolean =>
    u.status !== 'Ditolak' && u.status !== 'Nonaktif';

  const sortPreferred = (list: UserAccount[]): UserAccount[] =>
    [...list].sort((a, b) => {
      const aActive = isActivePreferred(a) ? 0 : isNotRejected(a) ? 1 : 2;
      const bActive = isActivePreferred(b) ? 0 : isNotRejected(b) ? 1 : 2;
      return aActive - bActive;
    });

  const korcamCandidates = sortPreferred(
    allUsers.filter((u) => u.id !== user.id && isKorcamRole(u.role))
  );
  const korwilCandidates = sortPreferred(
    allUsers.filter((u) => u.id !== user.id && isKorwilRole(u.role))
  );

  let resolvedKorcamAccount: UserAccount | undefined;
  let resolvedKorcamName = '';

  // --- 1. RESOLVE KORCAM (relevant for Relawan) ---
  if (isRelawanRole(user.role)) {
    const directKorcamIds = [
      user.korcamId,
      legacy.uplineId,
      legacy.parentId,
      legacy.createdBy,
      legacy.createdById,
    ];
    for (const candidateId of directKorcamIds) {
      const found = findById(candidateId);
      if (found && isKorcamRole(found.role)) {
        resolvedKorcamAccount = found;
        resolvedKorcamName = cleanText(found.nama);
        break;
      }
    }

    if (!resolvedKorcamName && cleanText(user.korcamNama)) {
      resolvedKorcamName = cleanText(user.korcamNama);
      resolvedKorcamAccount = korcamCandidates.find((c) =>
        isExactNameMatch(c.nama, resolvedKorcamName)
      );
    }

    // Check reverse link (Korcam's kaderIds / kaderList)
    if (!resolvedKorcamName) {
      const reverseMatch = korcamCandidates.find(
        (c) =>
          (Array.isArray(c.kaderIds) && c.kaderIds.includes(user.id)) ||
          (Array.isArray(c.kaderList) &&
            c.kaderList.some((name) => isExactNameMatch(name, user.nama)))
      );
      if (reverseMatch) {
        resolvedKorcamAccount = reverseMatch;
        resolvedKorcamName = cleanText(reverseMatch.nama);
      }
    }

    // Fallback by Wilayah Penugasan (Kecamatan + Kota)
    if (!resolvedKorcamName) {
      const userKec = normalizeAreaText(user.kecamatan);
      const userKota = resolveUserKotaScope(user);

      if (userKec) {
        const kecMatch = korcamCandidates.find((c) => {
          const cKec = normalizeAreaText(c.kecamatan);
          const cKota = resolveUserKotaScope(c);
          const kecOk = Boolean(cKec && isAreaMatch(userKec, cKec));
          const kotaOk = !userKota || !cKota || isAreaMatch(userKota, cKota);
          return kecOk && kotaOk;
        });
        if (kecMatch) {
          resolvedKorcamAccount = kecMatch;
          resolvedKorcamName = cleanText(kecMatch.nama);
        }
      }

      if (!resolvedKorcamName && userKota) {
        const kotaMatch = korcamCandidates.find((c) => {
          const cKota = resolveUserKotaScope(c);
          return Boolean(cKota && isAreaMatch(userKota, cKota));
        });
        if (kotaMatch) {
          resolvedKorcamAccount = kotaMatch;
          resolvedKorcamName = cleanText(kotaMatch.nama);
        }
      }
    }
  }

  // --- 2. RESOLVE KORWIL (relevant for Korcam & Relawan) ---
  let resolvedKorwilName = '';

  if (isKorcamRole(user.role) || isRelawanRole(user.role)) {
    const directKorwilIds = [
      legacy.korwilId,
      user.timSuksesId,
      legacy.uplineId,
      legacy.parentId,
      legacy.createdBy,
      legacy.createdById,
    ];
    for (const candidateId of directKorwilIds) {
      const found = findById(candidateId);
      if (found && isKorwilRole(found.role)) {
        resolvedKorwilName = cleanText(found.nama);
        break;
      }
    }

    if (!resolvedKorwilName) {
      resolvedKorwilName =
        cleanText(legacy.korwilNama) ||
        cleanText(user.timSuksesNama) ||
        cleanText(user.didaftarkanOlehTimSukses);
    }

    // Inherit Korwil from parent Korcam (for Relawan)
    if (!resolvedKorwilName && resolvedKorcamAccount) {
      const parentLegacy = resolvedKorcamAccount as UserAccount & {
        korwilId?: string;
        uplineId?: string;
        parentId?: string;
        createdBy?: string;
        createdById?: string;
        korwilNama?: string;
      };
      const parentKorwilIds = [
        parentLegacy.korwilId,
        resolvedKorcamAccount.timSuksesId,
        parentLegacy.uplineId,
        parentLegacy.parentId,
        parentLegacy.createdBy,
        parentLegacy.createdById,
      ];
      for (const pid of parentKorwilIds) {
        const found = findById(pid);
        if (found && isKorwilRole(found.role)) {
          resolvedKorwilName = cleanText(found.nama);
          break;
        }
      }
      if (!resolvedKorwilName) {
        resolvedKorwilName =
          cleanText(parentLegacy.korwilNama) ||
          cleanText(resolvedKorcamAccount.timSuksesNama) ||
          cleanText(resolvedKorcamAccount.didaftarkanOlehTimSukses);
      }
    }

    // Check reverse link (Korwil's kaderIds / kaderList)
    if (!resolvedKorwilName) {
      const targetIds = new Set<string>([user.id]);
      if (resolvedKorcamAccount) targetIds.add(resolvedKorcamAccount.id);

      const reverseKorwil = korwilCandidates.find(
        (w) =>
          (Array.isArray(w.kaderIds) && w.kaderIds.some((id) => targetIds.has(id))) ||
          (Array.isArray(w.kaderList) &&
            w.kaderList.some(
              (name) =>
                isExactNameMatch(name, user.nama) ||
                (resolvedKorcamAccount ? isExactNameMatch(name, resolvedKorcamAccount.nama) : false)
            ))
      );
      if (reverseKorwil) {
        resolvedKorwilName = cleanText(reverseKorwil.nama);
      }
    }

    // Fallback by Wilayah Penugasan (Kota -> Provinsi)
    if (!resolvedKorwilName) {
      const userKota =
        resolveUserKotaScope(user) ||
        (resolvedKorcamAccount ? resolveUserKotaScope(resolvedKorcamAccount) : '');
      const userKec =
        normalizeAreaText(user.kecamatan) ||
        (resolvedKorcamAccount ? normalizeAreaText(resolvedKorcamAccount.kecamatan) : '');

      if (userKota) {
        const kotaKorwil = korwilCandidates.find((w) => {
          const wKota = resolveUserKotaScope(w);
          return Boolean(wKota && isAreaMatch(userKota, wKota));
        });
        if (kotaKorwil) {
          resolvedKorwilName = cleanText(kotaKorwil.nama);
        }
      }

      if (!resolvedKorwilName && userKec) {
        const kecKorwil = korwilCandidates.find((w) => {
          const wKec = normalizeAreaText(w.kecamatan || w.wilayah);
          return Boolean(wKec && isAreaMatch(userKec, wKec));
        });
        if (kecKorwil) {
          resolvedKorwilName = cleanText(kecKorwil.nama);
        }
      }

      if (!resolvedKorwilName) {
        const userProv =
          resolveUserProvinsi(user) ||
          (resolvedKorcamAccount ? resolveUserProvinsi(resolvedKorcamAccount) : '');
        if (userProv) {
          const provKorwil = korwilCandidates.find((w) => {
            const wProv = resolveUserProvinsi(w);
            return Boolean(wProv && isProvinceMatch(wProv, userProv));
          });
          if (provKorwil) {
            resolvedKorwilName = cleanText(provKorwil.nama);
          }
        }
      }
    }
  }

  return {
    korcamName: resolvedKorcamName || '-',
    korwilName: resolvedKorwilName || '-',
  };
}

/**
 * Format Wilayah Penugasan sequentially as "Kota / Kecamatan / Kelurahan" with safe "-" fallback.
 */
export function formatWilayahPenugasan(user: UserAccount | null | undefined): {
  kota: string;
  kecamatan: string;
  kelurahan: string;
  sequence: string;
} {
  if (!user) {
    return { kota: '-', kecamatan: '-', kelurahan: '-', sequence: '-' };
  }
  const clean = (v?: string | null) => {
    const s = String(v || '').trim();
    return s && s !== '-' ? s : '';
  };

  const kotaRaw = clean(user.kota);
  const kecRaw = clean(user.kecamatan);
  const kelRaw = clean(user.kelurahan);

  if (!kotaRaw && !kecRaw && !kelRaw) {
    const fallbackWilayah = clean(user.wilayah);
    return {
      kota: fallbackWilayah || '-',
      kecamatan: '-',
      kelurahan: '-',
      sequence: fallbackWilayah || '-',
    };
  }

  const kota = kotaRaw || '-';
  const kecamatan = kecRaw || '-';
  const kelurahan = kelRaw || '-';

  return {
    kota,
    kecamatan,
    kelurahan,
    sequence: `${kota} / ${kecamatan} / ${kelurahan}`,
  };
}

/**
 * Format Jabatan / Divisi cleanly with safe "-" fallback.
 */
export function formatJabatanDivisi(user: UserAccount | null | undefined): string {
  if (!user) return '-';
  const clean = (v?: string | null) => {
    const s = String(v || '').trim();
    return s && s !== '-' ? s : '';
  };
  const jabatan = clean(user.jabatan);
  const divisi = clean(user.divisi);
  if (jabatan && divisi && jabatan.toLowerCase() !== divisi.toLowerCase()) {
    return `${jabatan} / ${divisi}`;
  }
  return jabatan || divisi || '-';
}

