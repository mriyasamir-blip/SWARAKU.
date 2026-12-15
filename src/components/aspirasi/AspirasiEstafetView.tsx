import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Image as ImageIcon,
  Inbox,
  Layers,
  Loader2,
  MapPin,
  Megaphone,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { UserAccount } from '../../types/vore';
import { WilayahSelector, type WilayahValue } from '../common/WilayahSelector';
import {
  ASPIRASI_KATEGORI_LIST,
  STAGE_INDEX,
  createAspirasiFromRelawan,
  escalateAspirasiStage,
  getEscalationMetaForRole,
  getLogStageLabel,
  getStageLabel,
  type AspirasiKategori,
  type AspirasiRecord,
  type AspirasiStage,
  type ScopedAspirasiResult,
} from '../../services/aspirasiService';
import { isSuperAdminRole } from '../../utils/hierarchyAccess';

interface AspirasiEstafetViewProps {
  staffUser: UserAccount;
  scopedData: ScopedAspirasiResult;
  isLoading?: boolean;
  errorMessage?: string | null;
  onNotify: (msg: string) => void;
}

const TRACKER_STEPS: { key: string; label: string; shortLabel: string; doneAtIndex: number; activeAtStage: AspirasiStage | null }[] = [
  { key: 'RELAWAN', label: 'Relawan', shortLabel: 'Relawan', doneAtIndex: 0, activeAtStage: null },
  { key: 'KORWIL', label: 'Korwil', shortLabel: 'Korwil', doneAtIndex: 1, activeAtStage: 'KORWIL' },
  { key: 'KORCAM', label: 'Korcam', shortLabel: 'Korcam', doneAtIndex: 2, activeAtStage: 'KORCAM' },
  { key: 'ADMIN', label: 'Admin', shortLabel: 'Admin', doneAtIndex: 3, activeAtStage: 'ADMIN' },
  { key: 'SUPERADMIN', label: 'Superadmin', shortLabel: 'Superadmin', doneAtIndex: 4, activeAtStage: 'SUPERADMIN' },
];

function compressAspirasiPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxDim = 920;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.74;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 320000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatDateTimeId(msOrIso: number | string): string {
  const date = typeof msOrIso === 'number' ? new Date(msOrIso) : new Date(msOrIso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatWilayahRingkas(w: { kota: string; kecamatan: string; kelurahan: string }): string {
  const parts: string[] = [];
  if (w.kelurahan) parts.push(`Kel. ${w.kelurahan}`);
  if (w.kecamatan) parts.push(`Kec. ${w.kecamatan}`);
  if (w.kota) parts.push(w.kota);
  return parts.length > 0 ? parts.join(' · ') : 'Wilayah belum ditentukan';
}

function getStageBadgeClass(stage: AspirasiStage): string {
  switch (stage) {
    case 'KORWIL':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'KORCAM':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'ADMIN':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'SUPERADMIN':
      return 'bg-violet-50 text-violet-800 border-violet-200';
    case 'SELESAI':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function getKategoriBadgeClass(kategori: AspirasiKategori): string {
  switch (kategori) {
    case 'Infrastruktur':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'Kesehatan':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Pendidikan':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Ekonomi/UMKM':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Sosial':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

const AspirasiProgressTracker: React.FC<{ currentStage: AspirasiStage }> = ({ currentStage }) => {
  const currentIdx = STAGE_INDEX[currentStage] ?? 0;

  return (
    <div className="w-full rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 sm:p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Alur Estafet Aspirasi
        </span>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getStageBadgeClass(currentStage)}`}
        >
          {currentStage === 'SELESAI' ? (
            <CheckCircle2 className="w-3 h-3" />
          ) : (
            <Clock className="w-3 h-3" />
          )}
          {getStageLabel(currentStage)}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1 sm:gap-2 items-start">
        {TRACKER_STEPS.map((step, idx) => {
          const isDone = currentStage === 'SELESAI' || currentIdx >= step.doneAtIndex;
          const isActive = currentStage !== 'SELESAI' && step.activeAtStage === currentStage;
          const lineCompleted = currentStage === 'SELESAI' || currentIdx > step.doneAtIndex;

          return (
            <div key={step.key} className="relative flex flex-col items-center text-center min-w-0">
              {idx < TRACKER_STEPS.length - 1 && (
                <div
                  className={`hidden sm:block absolute top-3.5 left-1/2 w-full h-[2px] z-0 ${
                    lineCompleted ? 'bg-emerald-500' : isActive ? 'bg-blue-200' : 'bg-slate-200'
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] font-bold border transition-colors ${
                  isDone
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                    : isActive
                      ? 'bg-blue-600 border-blue-600 text-white ring-4 ring-blue-100'
                      : 'bg-white border-slate-300 text-slate-400'
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : idx + 1}
              </div>
              <span
                className={`mt-1.5 text-[10px] sm:text-[11px] leading-tight truncate max-w-full ${
                  isDone
                    ? 'font-semibold text-emerald-700'
                    : isActive
                      ? 'font-bold text-blue-700'
                      : 'font-medium text-slate-400'
                }`}
              >
                {step.shortLabel}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AspirasiCardProps {
  record: AspirasiRecord;
  staffUser: UserAccount;
  allowEscalate: boolean;
  onZoomPhoto: (url: string) => void;
  onNotify: (msg: string) => void;
}

const AspirasiCard: React.FC<AspirasiCardProps> = ({
  record,
  staffUser,
  allowEscalate,
  onZoomPhoto,
  onNotify,
}) => {
  const [catatan, setCatatan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const escalationMeta = useMemo(
    () => getEscalationMetaForRole(staffUser.role),
    [staffUser.role]
  );

  const canActNow =
    allowEscalate &&
    escalationMeta !== null &&
    record.currentStage === escalationMeta.fromStage;

  const handleEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escalationMeta) return;
    if (!catatan.trim()) {
      setLocalError(`${escalationMeta.noteLabel} wajib diisi sebelum melanjutkan.`);
      return;
    }

    setLocalError(null);
    setIsSubmitting(true);
    try {
      await escalateAspirasiStage(record, staffUser, catatan);
      setCatatan('');
      onNotify(escalationMeta.successMessage);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal meneruskan aspirasi.';
      setLocalError(msg);
      onNotify(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <article className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getKategoriBadgeClass(record.kategori)}`}
            >
              {record.kategori}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getStageBadgeClass(record.currentStage)}`}
            >
              {getStageLabel(record.currentStage)}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              {formatDateTimeId(record.createdAtMs)}
            </span>
          </div>
          <h3 className="text-base font-bold text-slate-900 leading-snug break-words">
            {record.judul}
          </h3>
        </div>
      </div>

      {/* Wilayah & Reporter */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate font-medium">{formatWilayahRingkas(record.wilayah)}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">
            Pengirim: <strong className="font-semibold text-slate-800">{record.createdByName}</strong>
          </span>
        </span>
      </div>

      {/* Isi Aspirasi & Optional Foto */}
      <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-3">
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words">
          {record.isi}
        </p>
        {record.fotoUrl && (
          <div>
            <button
              type="button"
              onClick={() => onZoomPhoto(record.fotoUrl!)}
              className="group relative inline-flex items-center gap-2 rounded-xl overflow-hidden border border-[#E2E8F0] bg-white hover:border-blue-400 transition-colors cursor-pointer"
            >
              <img
                src={record.fotoUrl}
                alt={`Lampiran ${record.judul}`}
                className="w-28 h-20 object-cover"
              />
              <div className="pr-3 text-left">
                <p className="text-xs font-semibold text-slate-800 group-hover:text-blue-700">
                  Foto Pendukung
                </p>
                <p className="text-[11px] text-slate-500">Klik untuk perbesar</p>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* 5-Stage Progress Tracker */}
      <AspirasiProgressTracker currentStage={record.currentStage} />

      {/* Official Response Banner (when SELESAI) */}
      {record.tanggapanResmi && (
        <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Tanggapan Resmi Superadmin</span>
          </div>
          <p className="text-sm text-emerald-950 leading-relaxed whitespace-pre-line break-words">
            {record.tanggapanResmi}
          </p>
        </div>
      )}

      {/* Escalation Log Timeline */}
      {record.escalationLog.length > 0 && (
        <div className="space-y-2 pt-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Riwayat Catatan Estafet ({record.escalationLog.length})
          </p>
          <div className="space-y-2 border-l-2 border-slate-200 pl-3.5 ml-1">
            {record.escalationLog.map((entry, idx) => (
              <div key={`${entry.timestamp}-${idx}`} className="relative space-y-0.5">
                <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-400" />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-semibold text-slate-800">
                    {getLogStageLabel(entry.stage)}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-600 font-medium">{entry.byName}</span>
                  <span className="text-[11px] text-slate-400">
                    ({formatDateTimeId(entry.timestamp)})
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed break-words">
                  {entry.catatan}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Box for Current Active Stage Role */}
      {canActNow && escalationMeta && (
        <form
          onSubmit={handleEscalate}
          className="pt-3 border-t border-[#E2E8F0] space-y-2.5"
        >
          <label className="block text-xs font-bold text-slate-800">
            {escalationMeta.noteLabel} <span className="text-rose-600">*</span>
          </label>
          <textarea
            rows={3}
            value={catatan}
            onChange={(e) => {
              setCatatan(e.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder={escalationMeta.notePlaceholder}
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
          />
          {localError && (
            <p className="text-xs font-medium text-rose-600">{localError}</p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <span>{escalationMeta.actionLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </article>
  );
};

export const AspirasiEstafetView: React.FC<AspirasiEstafetViewProps> = ({
  staffUser,
  scopedData,
  isLoading = false,
  errorMessage = null,
  onNotify,
}) => {
  const isRelawan = staffUser.role === 'relawan';
  const isSuperAdmin = isSuperAdminRole(staffUser.role);
  const isAdmin = staffUser.role === 'admin';
  const isKorwil = staffUser.role === 'tim_sukses';
  const isKorcam = staffUser.role === 'kader';

  // Relawan form state
  const [kategori, setKategori] = useState<AspirasiKategori>('Infrastruktur');
  const [wilayah, setWilayah] = useState<WilayahValue>({
    kota: staffUser.kota || '',
    kecamatan: staffUser.kecamatan || '',
    kelurahan: staffUser.kelurahan || '',
  });
  const [judul, setJudul] = useState('');
  const [isi, setIsi] = useState('');
  const [fotoUrl, setFotoUrl] = useState<string>('');
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reviewer queue/tab state
  const [activeSubTab, setActiveSubTab] = useState<'queue' | 'forwarded' | 'all'>('queue');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKategori, setFilterKategori] = useState<string>('SEMUA');
  const [filterStage, setFilterStage] = useState<string>('SEMUA');

  // Photo lightbox modal
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingPhoto(true);
    setFormError(null);
    try {
      const compressed = await compressAspirasiPhoto(file);
      setFotoUrl(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses foto pendukung.');
    } finally {
      setIsCompressingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRelawanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wilayah.kota.trim()) {
      setFormError('Pilih minimal Kota / Kabupaten lokasi aspirasi.');
      return;
    }
    if (!judul.trim() || judul.trim().length < 4) {
      setFormError('Judul aspirasi minimal 4 karakter.');
      return;
    }
    if (!isi.trim() || isi.trim().length < 10) {
      setFormError('Detail isi aspirasi minimal 10 karakter agar mudah ditindaklanjuti.');
      return;
    }

    setFormError(null);
    setIsSubmittingForm(true);
    try {
      await createAspirasiFromRelawan(staffUser, {
        kategori,
        judul,
        isi,
        wilayah,
        fotoUrl: fotoUrl || undefined,
      });
      setJudul('');
      setIsi('');
      setFotoUrl('');
      onNotify('Aspirasi berhasil dikirim ke Korwil dan langsung tercatat di riwayat Anda.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim aspirasi.';
      setFormError(msg);
      onNotify(msg);
    } finally {
      setIsSubmittingForm(false);
    }
  };

  const roleHeaderMeta = useMemo(() => {
    if (isRelawan) {
      return {
        title: 'Sampaikan Aspirasi',
        subtitle:
          'Laporkan aspirasi warga di lapangan. Setiap laporan akan diproses secara estafet dari Korwil hingga Superadmin.',
        queueTitle: 'Riwayat Aspirasi Saya',
      };
    }
    if (isKorwil) {
      return {
        title: 'Aspirasi Masuk — Level Korwil',
        subtitle:
          'Verifikasi aspirasi dari Relawan di wilayah binaan Anda, tambahkan Catatan Korwil, lalu sampaikan ke Korcam.',
        queueTitle: 'Antrean Korwil',
      };
    }
    if (isKorcam) {
      return {
        title: 'Aspirasi Masuk — Level Korcam',
        subtitle:
          'Tinjau aspirasi yang telah diteruskan Korwil, tambahkan Catatan Korcam, lalu sampaikan ke Admin.',
        queueTitle: 'Antrean Korcam',
      };
    }
    if (isAdmin) {
      return {
        title: 'Aspirasi Masuk — Level Admin',
        subtitle:
          'Review aspirasi beserta catatan Relawan, Korwil, dan Korcam, lalu teruskan ke Superadmin untuk keputusan akhir.',
        queueTitle: 'Antrean Admin',
      };
    }
    return {
      title: 'Pusat Estafet Aspirasi — Superadmin',
      subtitle:
        'Berikan tanggapan resmi atas aspirasi yang tiba di tingkat Superadmin dan pantau seluruh progres estafet secara real-time.',
      queueTitle: 'Antrean Superadmin',
    };
  }, [isRelawan, isKorwil, isKorcam, isAdmin]);

  const activeList = useMemo(() => {
    let source: AspirasiRecord[] = [];
    if (isRelawan) {
      source = scopedData.mySubmitted;
    } else if (activeSubTab === 'queue') {
      source = scopedData.pendingQueue;
    } else if (activeSubTab === 'all' && isSuperAdmin) {
      source = scopedData.allRecords;
    } else {
      source = scopedData.forwardedHistory;
    }

    const q = searchQuery.trim().toLowerCase();
    return source.filter((item) => {
      if (filterKategori !== 'SEMUA' && item.kategori !== filterKategori) return false;
      if (isSuperAdmin && activeSubTab === 'all' && filterStage !== 'SEMUA' && item.currentStage !== filterStage) {
        return false;
      }
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        item.isi.toLowerCase().includes(q) ||
        item.createdByName.toLowerCase().includes(q) ||
        item.wilayah.kota.toLowerCase().includes(q) ||
        item.wilayah.kecamatan.toLowerCase().includes(q) ||
        item.wilayah.kelurahan.toLowerCase().includes(q)
      );
    });
  }, [isRelawan, isSuperAdmin, activeSubTab, scopedData, searchQuery, filterKategori, filterStage]);

  return (
    <div className="space-y-5 max-w-full overflow-x-hidden">
      {/* Page Header Card */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <Megaphone className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                {roleHeaderMeta.title}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-2xl">
              {roleHeaderMeta.subtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-semibold text-slate-600 self-start sm:self-center shrink-0">
            <span>Relawan</span>
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span>Korwil</span>
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span>Korcam</span>
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span>Admin</span>
            <ArrowRight className="w-3 h-3 text-slate-400" />
            <span>Superadmin</span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        {isRelawan ? (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-medium text-slate-500">Total Dikirim</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {scopedData.mySubmitted.length.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-medium text-slate-500">Sedang Diproses</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-700 tabular-nums mt-0.5">
                {scopedData.mySubmitted
                  .filter((r) => r.currentStage !== 'SELESAI')
                  .length.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-medium text-slate-500">Selesai</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {scopedData.mySubmitted
                  .filter((r) => r.currentStage === 'SELESAI')
                  .length.toLocaleString('id-ID')}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-medium text-slate-500">Menunggu Tindakan</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-700 tabular-nums mt-0.5">
                {scopedData.pendingQueue.length.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-medium text-slate-500">
                {isSuperAdmin ? 'Sudah Selesai' : 'Sudah Diteruskan'}
              </p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums mt-0.5">
                {scopedData.forwardedHistory.length.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-medium text-slate-500">Total Wilayah / Pantauan</p>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {scopedData.allRecords.length.toLocaleString('id-ID')}
              </p>
            </div>
          </div>
        )}
      </section>

      {errorMessage && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm text-rose-800 font-medium">
          {errorMessage}
        </div>
      )}

      {/* RELAWAN VIEW: 2 Sections (Formulir Input Aspirasi + Riwayat Aspirasi Saya) */}
      {isRelawan ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Section A: Formulir Input Aspirasi */}
          <section className="xl:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0]">
              <FileText className="w-4 h-4 text-blue-600" />
              <h3 className="text-base font-bold text-slate-900">Formulir Input Aspirasi</h3>
            </div>

            <form onSubmit={handleRelawanSubmit} className="space-y-4">
              {/* Kategori Isu */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Kategori Isu <span className="text-rose-600">*</span>
                </label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as AspirasiKategori)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                >
                  {ASPIRASI_KATEGORI_LIST.map((kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Wilayah (Auto-filled dari profil Relawan, bisa disesuaikan) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">Wilayah Kejadian / Aspirasi</span>
                  <span className="text-[11px] text-slate-400">Otomatis dari profil, dapat diubah</span>
                </div>
                <WilayahSelector value={wilayah} onChange={setWilayah} required compact />
              </div>

              {/* Judul Aspirasi */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Judul Aspirasi <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={judul}
                  onChange={(e) => {
                    setJudul(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  maxLength={200}
                  placeholder="Contoh: Perbaikan Jalan Lingkungan RW 04"
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Detail Isi Aspirasi */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Detail Isi Aspirasi <span className="text-rose-600">*</span>
                </label>
                <textarea
                  rows={4}
                  value={isi}
                  onChange={(e) => {
                    setIsi(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  maxLength={3000}
                  placeholder="Jelaskan kondisi lapangan, lokasi spesifik, dan harapan tindak lanjut dari warga..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Upload Foto Pendukung (Opsional) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Foto Pendukung <span className="font-normal text-slate-400">(Opsional)</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                {!fotoUrl ? (
                  <button
                    type="button"
                    disabled={isCompressingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[46px] rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] hover:bg-slate-100/70 hover:border-blue-400 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isCompressingPhoto ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        <span>Mengompres foto...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4 text-slate-500" />
                        <span>Pilih atau Ambil Foto Lapangan</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]">
                    <img
                      src={fotoUrl}
                      alt="Preview lampiran"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Foto siap dilampirkan</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => setFotoUrl('')}
                        className="mt-1 text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmittingForm || isCompressingPhoto}
                className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                {isSubmittingForm ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim Aspirasi...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Aspirasi ke Korwil</span>
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Section B: Riwayat Aspirasi Saya */}
          <section className="xl:col-span-7 space-y-4">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-slate-600" />
                  <h3 className="text-base font-bold text-slate-900">Riwayat Aspirasi Saya</h3>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {activeList.length.toLocaleString('id-ID')} aspirasi
                </span>
              </div>

              {/* Search & Kategori Filter */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-8 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul, isi, atau wilayah..."
                    className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="sm:col-span-4">
                  <select
                    value={filterKategori}
                    onChange={(e) => setFilterKategori(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="SEMUA">Semua Kategori</option>
                    {ASPIRASI_KATEGORI_LIST.map((kat) => (
                      <option key={kat} value={kat}>
                        {kat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center space-y-2">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                <p className="text-sm text-slate-500">Memuat riwayat aspirasi Anda...</p>
              </div>
            ) : activeList.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center space-y-2">
                <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">Belum ada riwayat aspirasi</p>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Aspirasi yang Anda kirimkan melalui formulir akan tampil di sini lengkap dengan pelacakan 5 tahap estafet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeList.map((record) => (
                  <AspirasiCard
                    key={record.id}
                    record={record}
                    staffUser={staffUser}
                    allowEscalate={false}
                    onZoomPhoto={setLightboxUrl}
                    onNotify={onNotify}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* KORWIL, KORCAM, ADMIN, SUPERADMIN QUEUE & MONITORING VIEW */
        <div className="space-y-4">
          {/* Tabs + Search & Filters */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSubTab('queue')}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  activeSubTab === 'queue'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-[#F8FAFC] text-slate-600 border border-[#E2E8F0] hover:bg-slate-100'
                }`}
              >
                <Inbox className="w-4 h-4" />
                <span>{roleHeaderMeta.queueTitle}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums ${
                    activeSubTab === 'queue'
                      ? 'bg-white/20 text-white'
                      : scopedData.pendingQueue.length > 0
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {scopedData.pendingQueue.length.toLocaleString('id-ID')}
                </span>
              </button>

              {isSuperAdmin ? (
                <button
                  type="button"
                  onClick={() => setActiveSubTab('all')}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    activeSubTab === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-[#F8FAFC] text-slate-600 border border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Semua Aspirasi</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums ${
                      activeSubTab === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {scopedData.allRecords.length.toLocaleString('id-ID')}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSubTab('forwarded')}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    activeSubTab === 'forwarded'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-[#F8FAFC] text-slate-600 border border-[#E2E8F0] hover:bg-slate-100'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Sudah Diteruskan</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums ${
                      activeSubTab === 'forwarded'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {scopedData.forwardedHistory.length.toLocaleString('id-ID')}
                  </span>
                </button>
              )}
            </div>

            {/* Search & Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className={`${isSuperAdmin && activeSubTab === 'all' ? 'sm:col-span-6' : 'sm:col-span-8'} relative`}>
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, isi, nama relawan, atau wilayah..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className={`${isSuperAdmin && activeSubTab === 'all' ? 'sm:col-span-3' : 'sm:col-span-4'}`}>
                <select
                  value={filterKategori}
                  onChange={(e) => setFilterKategori(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
                >
                  <option value="SEMUA">Semua Kategori</option>
                  {ASPIRASI_KATEGORI_LIST.map((kat) => (
                    <option key={kat} value={kat}>
                      {kat}
                    </option>
                  ))}
                </select>
              </div>

              {isSuperAdmin && activeSubTab === 'all' && (
                <div className="sm:col-span-3">
                  <div className="relative">
                    <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={filterStage}
                      onChange={(e) => setFilterStage(e.target.value)}
                      className="w-full min-h-[40px] pl-8 pr-3 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-sm font-medium text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="SEMUA">Semua Tahap</option>
                      <option value="KORWIL">Di Korwil</option>
                      <option value="KORCAM">Di Korcam</option>
                      <option value="ADMIN">Di Admin</option>
                      <option value="SUPERADMIN">Di Superadmin</option>
                      <option value="SELESAI">Selesai</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* List of Aspirasi Cards */}
          {isLoading ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
              <p className="text-sm text-slate-500">Memuat daftar aspirasi secara real-time...</p>
            </div>
          ) : activeList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-12 text-center space-y-2">
              <Inbox className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                {activeSubTab === 'queue'
                  ? 'Tidak ada antrean aspirasi yang menunggu tindakan'
                  : 'Belum ada data aspirasi pada tampilan ini'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {activeSubTab === 'queue'
                  ? 'Semua aspirasi pada level Anda sudah ditindaklanjuti atau belum ada aspirasi baru yang masuk.'
                  : 'Coba ubah filter pencarian atau tunggu kiriman aspirasi baru dari tim lapangan.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeList.map((record) => (
                <AspirasiCard
                  key={record.id}
                  record={record}
                  staffUser={staffUser}
                  allowEscalate={activeSubTab === 'queue' || (isSuperAdmin && record.currentStage === 'SUPERADMIN')}
                  onZoomPhoto={setLightboxUrl}
                  onNotify={onNotify}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Tutup foto"
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxUrl}
              alt="Foto Pendukung Aspirasi"
              className="w-full max-h-[80vh] object-contain rounded-xl bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
};
