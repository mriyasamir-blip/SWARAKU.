import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  handleFirestoreError,
  isFirestoreQuotaError,
  notifyFirestoreQuotaExceeded,
  OperationType,
} from './swarakuFirestore';
import type { UserAccount } from '../types/vore';
import {
  filterManagedAccountsForUser,
  isAreaMatch,
  isProvinceMatch,
  isSuperAdminRole,
  resolveAreaProvinsi,
  resolveUserKotaScope,
  resolveUserProvinsi,
} from '../utils/hierarchyAccess';

export const ASPIRASI_KATEGORI_LIST = [
  'Infrastruktur',
  'Kesehatan',
  'Pendidikan',
  'Ekonomi/UMKM',
  'Sosial',
  'Lainnya',
] as const;

export type AspirasiKategori = (typeof ASPIRASI_KATEGORI_LIST)[number];

export type AspirasiStage =
  | 'KORWIL'
  | 'KORCAM'
  | 'ADMIN'
  | 'SUPERADMIN'
  | 'SELESAI';

export type AspirasiEstafetStatus =
  | 'MENUNGGU_KORWIL'
  | 'MENUNGGU_KORCAM'
  | 'MENUNGGU_ADMIN'
  | 'MENUNGGU_SUPERADMIN'
  | 'SELESAI';

export type AspirasiLogStage =
  | 'RELAWAN'
  | 'KORWIL'
  | 'KORCAM'
  | 'ADMIN'
  | 'SUPERADMIN'
  | 'SELESAI';

export interface AspirasiEscalationLogEntry {
  stage: AspirasiLogStage;
  byUid: string;
  byName: string;
  byRole: string;
  catatan: string;
  timestamp: string;
}

export interface AspirasiWilayah {
  kota: string;
  kecamatan: string;
  kelurahan: string;
}

export interface AspirasiRecord {
  id: string;
  createdByUid: string;
  createdByName: string;
  createdByRole: string;
  kategori: AspirasiKategori;
  judul: string;
  isi: string;
  fotoUrl?: string;
  wilayah: AspirasiWilayah;
  currentStage: AspirasiStage;
  status: AspirasiEstafetStatus;
  createdAtMs: number;
  updatedAtMs: number;
  updatedByUid?: string;
  updatedByName?: string;
  updatedByRole?: string;
  tanggapanResmi?: string;
  escalationLog: AspirasiEscalationLogEntry[];
}

export interface CreateAspirasiInput {
  kategori: AspirasiKategori;
  judul: string;
  isi: string;
  wilayah: AspirasiWilayah;
  fotoUrl?: string;
}

export interface ScopedAspirasiResult {
  mySubmitted: AspirasiRecord[];
  pendingQueue: AspirasiRecord[];
  forwardedHistory: AspirasiRecord[];
  allRecords: AspirasiRecord[];
  pendingCount: number;
}

export const STAGE_ORDER: AspirasiStage[] = [
  'KORWIL',
  'KORCAM',
  'ADMIN',
  'SUPERADMIN',
  'SELESAI',
];

export const STAGE_INDEX: Record<AspirasiStage, number> = {
  KORWIL: 0,
  KORCAM: 1,
  ADMIN: 2,
  SUPERADMIN: 3,
  SELESAI: 4,
};

export function getStageLabel(stage: AspirasiStage): string {
  switch (stage) {
    case 'KORWIL':
      return 'Menunggu Korwil';
    case 'KORCAM':
      return 'Menunggu Korcam';
    case 'ADMIN':
      return 'Menunggu Admin';
    case 'SUPERADMIN':
      return 'Menunggu Superadmin';
    case 'SELESAI':
      return 'Selesai / Ditindaklanjuti';
    default:
      return 'Menunggu Korwil';
  }
}

export function getLogStageLabel(stage: AspirasiLogStage): string {
  switch (stage) {
    case 'RELAWAN':
      return 'Relawan';
    case 'KORWIL':
      return 'Catatan Korwil';
    case 'KORCAM':
      return 'Catatan Korcam';
    case 'ADMIN':
      return 'Catatan Admin';
    case 'SUPERADMIN':
    case 'SELESAI':
      return 'Tanggapan Resmi Superadmin';
    default:
      return stage;
  }
}

function normalizeKategori(raw: unknown): AspirasiKategori {
  const val = String(raw || '').trim();
  if ((ASPIRASI_KATEGORI_LIST as readonly string[]).includes(val)) {
    return val as AspirasiKategori;
  }
  return 'Lainnya';
}

function normalizeStage(rawStage: unknown, rawStatus: unknown): AspirasiStage {
  const stage = String(rawStage || '').toUpperCase().trim();
  if (
    stage === 'KORWIL' ||
    stage === 'KORCAM' ||
    stage === 'ADMIN' ||
    stage === 'SUPERADMIN' ||
    stage === 'SELESAI'
  ) {
    return stage;
  }
  const status = String(rawStatus || '').toUpperCase().trim();
  if (status === 'SELESAI' || status === 'DITOLAK') return 'SELESAI';
  if (status === 'MENUNGGU_SUPERADMIN') return 'SUPERADMIN';
  if (status === 'MENUNGGU_ADMIN' || status === 'DITINDAKLANJUTI') return 'ADMIN';
  if (status === 'MENUNGGU_KORCAM' || status === 'DIPROSES') return 'KORCAM';
  return 'KORWIL';
}

function normalizeStatus(rawStatus: unknown, stage: AspirasiStage): AspirasiEstafetStatus {
  const status = String(rawStatus || '').toUpperCase().trim();
  if (
    status === 'MENUNGGU_KORWIL' ||
    status === 'MENUNGGU_KORCAM' ||
    status === 'MENUNGGU_ADMIN' ||
    status === 'MENUNGGU_SUPERADMIN' ||
    status === 'SELESAI'
  ) {
    return status;
  }
  switch (stage) {
    case 'KORWIL':
      return 'MENUNGGU_KORWIL';
    case 'KORCAM':
      return 'MENUNGGU_KORCAM';
    case 'ADMIN':
      return 'MENUNGGU_ADMIN';
    case 'SUPERADMIN':
      return 'MENUNGGU_SUPERADMIN';
    case 'SELESAI':
      return 'SELESAI';
  }
}

function parseTimestampMs(raw: unknown): number {
  if (!raw) return Date.now();
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof raw === 'object' && raw !== null && 'toMillis' in raw && typeof (raw as { toMillis: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

function normalizeTanggapanResmi(raw: unknown): string | undefined {
  if (typeof raw === 'string' && raw.trim().length > 0) return raw.trim();
  if (typeof raw === 'object' && raw !== null && 'pesan' in raw) {
    const msg = String((raw as { pesan?: unknown }).pesan || '').trim();
    if (msg.length > 0) return msg;
  }
  return undefined;
}

function normalizeEscalationLog(raw: unknown): AspirasiEscalationLogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .map((item) => ({
      stage: (String(item.stage || 'RELAWAN').toUpperCase() as AspirasiLogStage) || 'RELAWAN',
      byUid: String(item.byUid || ''),
      byName: String(item.byName || 'Petugas'),
      byRole: String(item.byRole || ''),
      catatan: String(item.catatan || ''),
      timestamp: String(item.timestamp || new Date().toISOString()),
    }));
}

function mapDocToAspirasiRecord(docId: string, data: Record<string, unknown>): AspirasiRecord {
  const currentStage = normalizeStage(data.currentStage, data.status);
  const status = normalizeStatus(data.status, currentStage);
  const rawWilayah = (typeof data.wilayah === 'object' && data.wilayah !== null
    ? data.wilayah
    : {}) as Record<string, unknown>;

  return {
    id: docId,
    createdByUid: String(data.createdByUid || ''),
    createdByName: String(data.createdByName || 'Relawan'),
    createdByRole: String(data.createdByRole || 'relawan'),
    kategori: normalizeKategori(data.kategori),
    judul: String(data.judul || 'Aspirasi Lapangan'),
    isi: String(data.isi || data.deskripsi || data.pesan || ''),
    fotoUrl:
      typeof data.fotoUrl === 'string' && data.fotoUrl.trim().length > 0
        ? data.fotoUrl
        : typeof data.lampiranUrl === 'string' && data.lampiranUrl.trim().length > 0
          ? data.lampiranUrl
          : undefined,
    wilayah: {
      kota: String(rawWilayah.kota || ''),
      kecamatan: String(rawWilayah.kecamatan || ''),
      kelurahan: String(rawWilayah.kelurahan || ''),
    },
    currentStage,
    status,
    createdAtMs: parseTimestampMs(data.createdAt),
    updatedAtMs: parseTimestampMs(data.updatedAt || data.createdAt),
    updatedByUid: typeof data.updatedByUid === 'string' ? data.updatedByUid : undefined,
    updatedByName: typeof data.updatedByName === 'string' ? data.updatedByName : undefined,
    updatedByRole: typeof data.updatedByRole === 'string' ? data.updatedByRole : undefined,
    tanggapanResmi: normalizeTanggapanResmi(data.tanggapanResmi) || (typeof data.tanggapan === 'string' && data.tanggapan.trim() ? data.tanggapan.trim() : undefined),
    escalationLog: normalizeEscalationLog(data.escalationLog),
  };
}

/**
 * Memastikan dokumen profil staf ada di `user_accounts/{staffUser.id}`
 * agar validasi Firestore Rules (`isActiveAccountById`) selalu lulus baik
 * untuk akun hasil seed maupun login manual.
 */
async function ensureStaffAccountDocExists(staffUser: UserAccount): Promise<void> {
  if (!staffUser?.id) return;
  try {
    const accountRef = doc(db, 'user_accounts', staffUser.id);
    const snap = await getDoc(accountRef);
    if (!snap.exists()) {
      const safePayload: Record<string, unknown> = {
        id: staffUser.id,
        nama: (staffUser.nama || 'Petugas Swaraku').slice(0, 120),
        username: (staffUser.username || staffUser.id).slice(0, 80),
        role: staffUser.role,
        wilayah: (staffUser.wilayah || staffUser.kota || 'Nasional').slice(0, 200),
        status: staffUser.status || 'Aktif',
      };
      if (staffUser.kota) safePayload.kota = staffUser.kota.slice(0, 120);
      if (staffUser.kecamatan) safePayload.kecamatan = staffUser.kecamatan.slice(0, 120);
      if (staffUser.kelurahan) safePayload.kelurahan = staffUser.kelurahan.slice(0, 120);
      if (staffUser.provinsi) safePayload.provinsi = staffUser.provinsi.slice(0, 120);
      if (staffUser.email) safePayload.email = staffUser.email.slice(0, 150);
      if (staffUser.noHp) safePayload.noHp = staffUser.noHp.slice(0, 30);
      if (staffUser.jabatan) safePayload.jabatan = staffUser.jabatan.slice(0, 120);
      await setDoc(accountRef, safePayload, { merge: true });
    }
  } catch (err) {
    console.warn('[Aspirasi] Gagal sinkronisasi profil akun sebelum simpan:', err);
  }
}

const ASPIRASI_CACHE_KEY = 'swaraku_aspirasi_estafet_cache_v1';

function readCachedAspirasi(): AspirasiRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ASPIRASI_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AspirasiRecord[]) : [];
  } catch {
    return [];
  }
}

function writeCachedAspirasi(records: AspirasiRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ASPIRASI_CACHE_KEY, JSON.stringify(records.slice(0, 100)));
  } catch {
    // ignore localStorage quota
  }
}

export function subscribeAspirasiEstafet(
  onData: (records: AspirasiRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const cached = readCachedAspirasi();
  if (cached.length > 0) {
    onData(cached);
  }

  const q = query(
    collection(db, 'aspirasi'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapDocToAspirasiRecord(d.id, d.data() as Record<string, unknown>)
      );
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      writeCachedAspirasi(list);
      onData(list);
    },
    (error) => {
      if (isFirestoreQuotaError(error)) {
        notifyFirestoreQuotaExceeded();
        onError?.(
          'Kuota baca harian database Firestore telah tercapai. Menampilkan data tersimpan lokal; kuota akan reset besok (00:00 waktu Pasifik).'
        );
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, 'aspirasi');
      } catch (wrapped) {
        const msg = wrapped instanceof Error ? wrapped.message : String(error);
        console.error('[Aspirasi] Listener error:', msg);
        onError?.('Gagal memuat data aspirasi secara real-time. Periksa koneksi jaringan Anda.');
      }
    }
  );
}

export async function createAspirasiFromRelawan(
  staffUser: UserAccount,
  input: CreateAspirasiInput
): Promise<string> {
  const judul = input.judul.trim();
  const isi = input.isi.trim();
  if (!judul || !isi) {
    throw new Error('Judul dan detail isi aspirasi wajib diisi.');
  }

  const docId = `asp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `aspirasi/${docId}`;

  await ensureStaffAccountDocExists(staffUser);

  const initialLog: AspirasiEscalationLogEntry = {
    stage: 'RELAWAN',
    byUid: staffUser.id,
    byName: staffUser.nama || 'Relawan',
    byRole: 'relawan',
    catatan: 'Aspirasi dikirimkan oleh Relawan kepada Korwil.',
    timestamp: new Date().toISOString(),
  };

  const payload: Record<string, unknown> = {
    id: docId,
    createdByUid: staffUser.id,
    createdByName: (staffUser.nama || 'Relawan').slice(0, 120),
    createdByRole: 'relawan',
    kategori: input.kategori,
    judul: judul.slice(0, 200),
    isi: isi.slice(0, 3000),
    wilayah: {
      kota: (input.wilayah.kota || staffUser.kota || '').trim().slice(0, 120),
      kecamatan: (input.wilayah.kecamatan || staffUser.kecamatan || '').trim().slice(0, 120),
      kelurahan: (input.wilayah.kelurahan || staffUser.kelurahan || '').trim().slice(0, 120),
    },
    currentStage: 'KORWIL',
    status: 'MENUNGGU_KORWIL',
    escalationLog: [initialLog],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.fotoUrl && input.fotoUrl.trim().length > 0 && input.fotoUrl.length <= 345000) {
    payload.fotoUrl = input.fotoUrl;
  }

  try {
    await setDoc(doc(db, 'aspirasi', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface EscalationTransitionMeta {
  fromStage: AspirasiStage;
  nextStage: AspirasiStage;
  nextStatus: AspirasiEstafetStatus;
  logStage: AspirasiLogStage;
  actionLabel: string;
  noteLabel: string;
  notePlaceholder: string;
  successMessage: string;
}

export function getEscalationMetaForRole(role: string): EscalationTransitionMeta | null {
  if (isSuperAdminRole(role)) {
    return {
      fromStage: 'SUPERADMIN',
      nextStage: 'SELESAI',
      nextStatus: 'SELESAI',
      logStage: 'SUPERADMIN',
      actionLabel: 'Tandai Selesai / Ditindaklanjuti',
      noteLabel: 'Tanggapan Resmi',
      notePlaceholder: 'Tulis tanggapan resmi atau keputusan tindak lanjut untuk Relawan dan tim wilayah...',
      successMessage: 'Aspirasi ditandai Selesai / Ditindaklanjuti dan tanggapan resmi telah tersimpan.',
    };
  }
  if (role === 'admin') {
    return {
      fromStage: 'ADMIN',
      nextStage: 'SUPERADMIN',
      nextStatus: 'MENUNGGU_SUPERADMIN',
      logStage: 'ADMIN',
      actionLabel: 'Sampaikan ke Superadmin',
      noteLabel: 'Catatan Admin',
      notePlaceholder: 'Tambahkan ringkasan verifikasi atau rekomendasi untuk Superadmin...',
      successMessage: 'Aspirasi berhasil disampaikan ke Superadmin.',
    };
  }
  if (role === 'kader') {
    return {
      fromStage: 'KORCAM',
      nextStage: 'ADMIN',
      nextStatus: 'MENUNGGU_ADMIN',
      logStage: 'KORCAM',
      actionLabel: 'Sampaikan ke Admin',
      noteLabel: 'Catatan Korcam',
      notePlaceholder: 'Tambahkan hasil validasi kecamatan atau kebutuhan tindak lanjut untuk Admin...',
      successMessage: 'Aspirasi berhasil disampaikan ke Admin.',
    };
  }
  if (role === 'tim_sukses') {
    return {
      fromStage: 'KORWIL',
      nextStage: 'KORCAM',
      nextStatus: 'MENUNGGU_KORCAM',
      logStage: 'KORWIL',
      actionLabel: 'Sampaikan ke Korcam',
      noteLabel: 'Catatan Korwil',
      notePlaceholder: 'Tambahkan arahan atau catatan verifikasi wilayah untuk Korcam...',
      successMessage: 'Aspirasi berhasil disampaikan ke Korcam.',
    };
  }
  return null;
}

export async function escalateAspirasiStage(
  record: AspirasiRecord,
  actor: UserAccount,
  catatan: string
): Promise<void> {
  const meta = getEscalationMetaForRole(actor.role);
  if (!meta) {
    throw new Error('Peran akun ini tidak memiliki izin untuk meneruskan aspirasi.');
  }
  if (record.currentStage !== meta.fromStage) {
    throw new Error(`Aspirasi ini sedang berada di tahap ${getStageLabel(record.currentStage)}.`);
  }

  const cleanCatatan = catatan.trim();
  if (!cleanCatatan) {
    throw new Error(`${meta.noteLabel} wajib diisi sebelum meneruskan aspirasi.`);
  }

  await ensureStaffAccountDocExists(actor);

  const nextLogEntry: AspirasiEscalationLogEntry = {
    stage: meta.logStage,
    byUid: actor.id,
    byName: actor.nama || 'Petugas',
    byRole: actor.role,
    catatan: cleanCatatan.slice(0, 1500),
    timestamp: new Date().toISOString(),
  };

  const nextLog = [...record.escalationLog, nextLogEntry].slice(-30);

  const updatePayload: Record<string, unknown> = {
    currentStage: meta.nextStage,
    status: meta.nextStatus,
    escalationLog: nextLog,
    updatedByUid: actor.id,
    updatedByName: (actor.nama || 'Petugas').slice(0, 120),
    updatedByRole: actor.role,
    updatedAt: serverTimestamp(),
  };

  if (meta.nextStage === 'SELESAI') {
    updatePayload.tanggapanResmi = cleanCatatan.slice(0, 2000);
    updatePayload.progresPersen = 100;
  } else if (meta.nextStage === 'SUPERADMIN') {
    updatePayload.progresPersen = 80;
  } else if (meta.nextStage === 'ADMIN') {
    updatePayload.progresPersen = 60;
  } else if (meta.nextStage === 'KORCAM') {
    updatePayload.progresPersen = 40;
  }

  const path = `aspirasi/${record.id}`;
  try {
    await updateDoc(doc(db, 'aspirasi', record.id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function belongsToKorwilScope(
  record: AspirasiRecord,
  korwil: UserAccount,
  managedUserIds: Set<string>
): boolean {
  if (managedUserIds.has(record.createdByUid)) return true;

  const korwilKota = resolveUserKotaScope(korwil);
  if (korwilKota && record.wilayah.kota && isAreaMatch(korwilKota, record.wilayah.kota)) {
    return true;
  }

  if (korwil.wilayah && record.wilayah.kota && isAreaMatch(korwil.wilayah, record.wilayah.kota)) {
    return true;
  }

  const korwilProv = resolveUserProvinsi(korwil);
  const recordProv = resolveAreaProvinsi(record.wilayah.kota);
  if (!korwilKota && korwilProv && recordProv && isProvinceMatch(korwilProv, recordProv)) {
    return true;
  }

  // Jika akun Korwil belum memiliki wilayah spesifik (mis. akun bawaan global/nasional), tampilkan agar tidak kosong buntu
  if (!korwilKota && !korwilProv && !korwil.wilayah) {
    return true;
  }

  return false;
}

function belongsToKorcamScope(
  record: AspirasiRecord,
  korcam: UserAccount,
  managedUserIds: Set<string>
): boolean {
  if (managedUserIds.has(record.createdByUid)) return true;

  if (
    korcam.kecamatan &&
    record.wilayah.kecamatan &&
    isAreaMatch(korcam.kecamatan, record.wilayah.kecamatan)
  ) {
    return true;
  }

  const korcamKota = resolveUserKotaScope(korcam);
  if (
    !korcam.kecamatan &&
    korcamKota &&
    record.wilayah.kota &&
    isAreaMatch(korcamKota, record.wilayah.kota)
  ) {
    return true;
  }

  // Jika Korcam sudah dibina Korwil yang meneruskan aspirasi dari kota yang sama dan kecamatan tidak spesifik
  if (
    korcamKota &&
    record.wilayah.kota &&
    !record.wilayah.kecamatan &&
    isAreaMatch(korcamKota, record.wilayah.kota)
  ) {
    return true;
  }

  if (!korcam.kecamatan && !korcamKota && !korcam.wilayah) {
    return true;
  }

  return false;
}

export function filterAspirasiForRole(
  records: AspirasiRecord[],
  viewer: UserAccount,
  allUsers: UserAccount[]
): ScopedAspirasiResult {
  if (viewer.role === 'relawan') {
    const mySubmitted = records.filter((r) => r.createdByUid === viewer.id);
    return {
      mySubmitted,
      pendingQueue: [],
      forwardedHistory: [],
      allRecords: mySubmitted,
      pendingCount: 0,
    };
  }

  if (isSuperAdminRole(viewer.role)) {
    const pendingQueue = records.filter((r) => r.currentStage === 'SUPERADMIN');
    const forwardedHistory = records.filter((r) => r.currentStage === 'SELESAI');
    return {
      mySubmitted: [],
      pendingQueue,
      forwardedHistory,
      allRecords: records,
      pendingCount: pendingQueue.length,
    };
  }

  if (viewer.role === 'admin') {
    const pendingQueue = records.filter((r) => r.currentStage === 'ADMIN');
    const forwardedHistory = records.filter(
      (r) => r.currentStage === 'SUPERADMIN' || r.currentStage === 'SELESAI'
    );
    return {
      mySubmitted: [],
      pendingQueue,
      forwardedHistory,
      allRecords: records,
      pendingCount: pendingQueue.length,
    };
  }

  const managedAccounts = filterManagedAccountsForUser(viewer, allUsers);
  const managedUserIds = new Set<string>(managedAccounts.map((u) => u.id));

  if (viewer.role === 'tim_sukses') {
    const scoped = records.filter((r) => belongsToKorwilScope(r, viewer, managedUserIds));
    const pendingQueue = scoped.filter((r) => r.currentStage === 'KORWIL');
    const forwardedHistory = scoped.filter((r) => r.currentStage !== 'KORWIL');
    return {
      mySubmitted: [],
      pendingQueue,
      forwardedHistory,
      allRecords: scoped,
      pendingCount: pendingQueue.length,
    };
  }

  if (viewer.role === 'kader') {
    const scoped = records.filter((r) => belongsToKorcamScope(r, viewer, managedUserIds));
    const pendingQueue = scoped.filter((r) => r.currentStage === 'KORCAM');
    const forwardedHistory = scoped.filter(
      (r) =>
        r.currentStage === 'ADMIN' ||
        r.currentStage === 'SUPERADMIN' ||
        r.currentStage === 'SELESAI'
    );
    return {
      mySubmitted: [],
      pendingQueue,
      forwardedHistory,
      allRecords: scoped,
      pendingCount: pendingQueue.length,
    };
  }

  return {
    mySubmitted: [],
    pendingQueue: [],
    forwardedHistory: [],
    allRecords: [],
    pendingCount: 0,
  };
}
