import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  Firestore,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import type { Auth } from 'firebase/auth';
import {
  BookOpen,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  FileText,
  Image as ImageIcon,
  Newspaper,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import {
  ARTIKEL_CATEGORIES,
  BERITA_CATEGORIES,
  DEFAULT_INFORMASI_ITEMS,
  InformasiItem,
  InformasiStatus,
  InformasiType,
} from '../../data/informasiDefaultData';
import { ensureFirebaseAuthSession } from '../../lib/firebase';

interface CmsInformasiManagerProps {
  db: Firestore;
  auth: Auth;
  currentUser: {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
  } | null;
}

const COLLECTION_NAME = 'website_informasi';

export const isAllowedCmsRole = (role?: string): boolean => {
  const normalized = (role || '')
    .toLowerCase()
    .trim()
    .replace(/[\s_-]+/g, '');
  return (
    normalized === 'superadmin' ||
    normalized === 'zuperadmin' ||
    normalized === 'adminpusat'
  );
};

async function compressCoverImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Format gambar tidak valid.'));
    image.src = dataUrl;
  });

  const MAX_WIDTH = 900;
  const scale = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kanvas browser tidak tersedia.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Target <= 200KB binary (~270KB base64) so Firestore stores safely
  let quality = 0.78;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length > 270000 && quality > 0.42) {
    quality = Math.max(0.4, quality - 0.1);
    output = canvas.toDataURL('image/jpeg', quality);
  }
  return output;
}

const CmsCoverThumb: React.FC<{ src?: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = 'w-16 aspect-[16/9]',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || !src.trim() || failed) {
    return (
      <div
        className={`${className} rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0`}
      >
        <ImageIcon className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0`}
    />
  );
};

export const CmsInformasiManager: React.FC<CmsInformasiManagerProps> = ({
  db,
  auth,
  currentUser,
}) => {
  const [items, setItems] = useState<InformasiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Filter states
  const [activeType, setActiveType] = useState<'all' | InformasiType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | InformasiStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InformasiItem | null>(null);
  const [previewItem, setPreviewItem] = useState<InformasiItem | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<InformasiItem | null>(null);

  // Form states
  const [formType, setFormType] = useState<InformasiType>('berita');
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState(BERITA_CATEGORIES[0]);
  const [formPublishedDate, setFormPublishedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [formSourceLabel, setFormSourceLabel] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formPdfUrl, setFormPdfUrl] = useState('');
  const [formCoverImageUrl, setFormCoverImageUrl] = useState('');
  const [formStatus, setFormStatus] = useState<InformasiStatus>('published');
  const [isCompressingCover, setIsCompressingCover] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCoverUploadError('Pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    setCoverUploadError(null);
    setIsCompressingCover(true);
    try {
      const compressedDataUrl = await compressCoverImageFile(file);
      if (compressedDataUrl.length > 480000) {
        setCoverUploadError(
          'Ukuran gambar masih terlalu besar setelah kompresi. Gunakan gambar beresolusi lebih kecil.'
        );
        return;
      }
      setFormCoverImageUrl(compressedDataUrl);
    } catch (err: any) {
      setCoverUploadError(err?.message || 'Gagal mengompresi gambar sampul.');
    } finally {
      setIsCompressingCover(false);
    }
  };

  const hasAccess = isAllowedCmsRole(currentUser?.role);

  useEffect(() => {
    if (!hasAccess) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const initListener = async () => {
      try {
        await ensureFirebaseAuthSession();
        if (cancelled) return;
        const colRef = collection(db, COLLECTION_NAME);
        unsubscribe = onSnapshot(
          colRef,
          (snapshot) => {
            if (cancelled) return;
            const loaded: InformasiItem[] = snapshot.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<InformasiItem, 'id'>),
            }));
            // Client-side sort to avoid Firestore Composite Index errors
            loaded.sort((a, b) => {
              const dateA = a.publishedDate || '';
              const dateB = b.publishedDate || '';
              if (dateA !== dateB) return dateB.localeCompare(dateA);
              const timeA = a.updatedAt?.seconds || a.createdAt?.seconds || 0;
              const timeB = b.updatedAt?.seconds || b.createdAt?.seconds || 0;
              return timeB - timeA;
            });
            setItems(loaded);
            setLoading(false);
          },
          (err) => {
            if (cancelled) return;
            console.error('CMS Informasi listener error:', err);
            setFeedback({
              type: 'error',
              text: 'Gagal memuat data CMS. Pastikan Firestore Rules untuk website_informasi sudah dipublikasikan.',
            });
            setLoading(false);
          }
        );
      } catch (err) {
        if (!cancelled) {
          console.error('Auth/Firestore init error:', err);
          setLoading(false);
        }
      }
    };

    void initListener();
    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [db, auth, hasAccess]);

  const stats = useMemo(() => {
    const totalBerita = items.filter((i) => i.type === 'berita').length;
    const totalArtikel = items.filter((i) => i.type === 'artikel').length;
    const totalPublished = items.filter((i) => i.status === 'published').length;
    const totalDraft = items.filter((i) => i.status === 'draft').length;
    return { totalBerita, totalArtikel, totalPublished, totalDraft };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      if (activeType !== 'all' && item.type !== activeType) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.category} ${item.summary} ${item.sourceLabel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeType, statusFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingItem(null);
    setFormType('berita');
    setFormTitle('');
    setFormCategory(BERITA_CATEGORIES[0]);
    setFormPublishedDate(new Date().toISOString().slice(0, 10));
    setFormSourceLabel('');
    setFormSummary('');
    setFormContent('');
    setFormPdfUrl('');
    setFormCoverImageUrl('');
    setCoverUploadError(null);
    setFormStatus('published');
    setEditorOpen(true);
  };

  const openEditModal = (item: InformasiItem) => {
    setEditingItem(item);
    setFormType(item.type);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormPublishedDate(item.publishedDate || new Date().toISOString().slice(0, 10));
    setFormSourceLabel(item.sourceLabel || '');
    setFormSummary(item.summary || '');
    setFormContent(item.content || '');
    setFormPdfUrl(item.pdfUrl || '');
    setFormCoverImageUrl(item.coverImageUrl || '');
    setCoverUploadError(null);
    setFormStatus(item.status || 'published');
    setEditorOpen(true);
  };

  const handleTypeChange = (nextType: InformasiType) => {
    setFormType(nextType);
    const categories = nextType === 'berita' ? BERITA_CATEGORIES : ARTIKEL_CATEGORIES;
    if (!categories.includes(formCategory)) {
      setFormCategory(categories[0]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formSummary.trim() || !formContent.trim()) {
      setFeedback({ type: 'error', text: 'Judul, ringkasan, dan isi konten wajib diisi.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await ensureFirebaseAuthSession();
      const payload = {
        type: formType,
        title: formTitle.trim(),
        category: formCategory.trim(),
        summary: formSummary.trim(),
        content: formContent.trim(),
        sourceLabel: formSourceLabel.trim(),
        pdfUrl: formPdfUrl.trim(),
        coverImageUrl: formCoverImageUrl.trim(),
        status: formStatus,
        publishedDate: formPublishedDate,
        authorName: currentUser?.name || currentUser?.email || 'Admin Pusat SWARAKU',
        updatedAt: serverTimestamp(),
      };

      if (editingItem) {
        await updateDoc(doc(db, COLLECTION_NAME, editingItem.id), payload);
        setFeedback({
          type: 'success',
          text: 'Konten berhasil diperbarui dan disinkronkan ke Website.',
        });
      } else {
        await addDoc(collection(db, COLLECTION_NAME), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        setFeedback({ type: 'success', text: 'Konten baru berhasil disimpan.' });
      }
      setEditorOpen(false);
    } catch (err: any) {
      console.error('Save CMS error:', err);
      setFeedback({
        type: 'error',
        text: `Gagal menyimpan konten: ${err?.message || 'Periksa izin Firestore Rules.'}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item: InformasiItem) => {
    const nextStatus: InformasiStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await ensureFirebaseAuthSession();
      await updateDoc(doc(db, COLLECTION_NAME, item.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setFeedback({
        type: 'success',
        text:
          nextStatus === 'published'
            ? `"${item.title}" kini dipublikasikan di Website.`
            : `"${item.title}" diubah menjadi Draf.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Gagal mengubah status: ${err?.message || ''}` });
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem) return;
    setDeleting(true);
    try {
      await ensureFirebaseAuthSession();
      await deleteDoc(doc(db, COLLECTION_NAME, confirmDeleteItem.id));
      setFeedback({ type: 'success', text: 'Konten berhasil dihapus.' });
      setConfirmDeleteItem(null);
    } catch (err: any) {
      setFeedback({ type: 'error', text: `Gagal menghapus konten: ${err?.message || ''}` });
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedDefaultData = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      await ensureFirebaseAuthSession();
      const existingTitles = new Set(items.map((i) => i.title.toLowerCase().trim()));
      let addedCount = 0;

      for (const seed of DEFAULT_INFORMASI_ITEMS) {
        if (!existingTitles.has(seed.title.toLowerCase().trim())) {
          await addDoc(collection(db, COLLECTION_NAME), {
            type: seed.type,
            title: seed.title,
            category: seed.category,
            summary: seed.summary,
            content: seed.content,
            sourceLabel: seed.sourceLabel || '',
            pdfUrl: seed.pdfUrl || '',
            coverImageUrl: seed.coverImageUrl || '',
            status: 'published',
            publishedDate: seed.publishedDate,
            authorName: currentUser?.name || seed.authorName || 'Admin Pusat SWARAKU',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          addedCount++;
        }
      }

      setFeedback({
        type: 'success',
        text:
          addedCount > 0
            ? `${addedCount} konten awal PKPU & Artikel Strategi berhasil ditambahkan.`
            : 'Seluruh paket konten awal PKPU & Artikel sudah tersedia di database.',
      });
    } catch (err: any) {
      console.error('Seed CMS error:', err);
      setFeedback({
        type: 'error',
        text: `Gagal mengisi data awal: ${err?.message || 'Periksa koneksi & Rules Firestore.'}`,
      });
    } finally {
      setSeeding(false);
    }
  };

  if (!hasAccess) {
    return (
      <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center max-w-xl mx-auto my-8 shadow-sm">
        <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-900">Akses Terbatas</h3>
        <p className="text-sm text-slate-600 mt-1">
          Menu <strong>Kelola Berita &amp; Artikel</strong> pada Platform Kelola Partai hanya dapat
          diakses oleh <strong>Superadmin</strong> dan <strong>Admin Pusat</strong>.
        </p>
      </div>
    );
  }

  const categoryOptions = formType === 'berita' ? BERITA_CATEGORIES : ARTIKEL_CATEGORIES;

  return (
    <div className="space-y-6 bg-[#FFFFFF] text-slate-800">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-r from-[#0B1E4A] to-[#132C66] text-white p-6 rounded-2xl shadow-sm">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-[#E5C158] bg-white/10 px-3 py-1 rounded-full mb-2">
            CMS PLATFORM KELOLA PARTAI
          </span>
          <h2 className="text-2xl font-bold">Kelola Berita &amp; Artikel Website</h2>
          <p className="text-sm text-blue-100/90 mt-1">
            Tambah, sunting, dan publikasikan berita regulasi KPU serta artikel strategi pemenangan
            langsung ke halaman Website SWARAKU secara real-time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSeedDefaultData}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/15 hover:bg-white/25 text-white border border-white/20 transition disabled:opacity-50 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Memuat...' : 'Isi Data Awal PKPU & Artikel'}
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#06B6D4] hover:bg-[#0891B2] text-white shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Konten Baru
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3 Mini KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Berita (Regulasi &amp; Pemilu)
            </p>
            <p className="text-2xl font-bold text-[#0B1E4A] mt-1">
              {stats.totalBerita.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Newspaper className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Total Artikel Strategi
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {stats.totalArtikel.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Dipublikasikan / Draf
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {stats.totalPublished.toLocaleString('id-ID')}{' '}
              <span className="text-sm font-medium text-slate-400">
                / {stats.totalDraft.toLocaleString('id-ID')} draf
              </span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'berita', 'artikel'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveType(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                activeType === t
                  ? 'bg-[#0B1E4A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t === 'all' ? 'Semua' : t === 'berita' ? 'Berita' : 'Artikel'}
            </button>
          ))}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | InformasiStatus)}
            className="text-xs font-medium border border-slate-200 rounded-full px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <option value="all">Semua Status</option>
            <option value="published">Dipublikasikan</option>
            <option value="draft">Draf</option>
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, kategori, sumber..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
        </div>
      </div>

      {/* Content Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat konten CMS...</div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">Belum ada konten yang cocok</p>
            <p className="text-xs text-slate-500 mt-1">
              Klik <strong>&ldquo;Isi Data Awal PKPU &amp; Artikel&rdquo;</strong> untuk memuat 8
              konten resmi sekaligus, atau tambah konten baru secara manual.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3.5 px-4">Judul &amp; Ringkasan</th>
                  <th className="py-3.5 px-4">Tipe &amp; Kategori</th>
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="flex items-start gap-3">
                        <CmsCoverThumb
                          src={item.coverImageUrl}
                          alt={item.title}
                          className="w-20 aspect-[16/9] mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 line-clamp-1">
                            {item.title}
                          </div>
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                            {item.summary}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 mt-1">
                            {item.sourceLabel && (
                              <span className="text-[11px] text-slate-400">{item.sourceLabel}</span>
                            )}
                            {item.pdfUrl && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                                <FileText className="w-3 h-3" /> PDF
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full mr-1.5 ${
                          item.type === 'berita'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.type === 'berita' ? 'Berita' : 'Artikel'}
                      </span>
                      <div className="text-xs text-slate-500 mt-1">{item.category}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                      {item.publishedDate || '-'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        title="Klik untuk ubah status publikasi"
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border transition cursor-pointer ${
                          item.status === 'published'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.status === 'published' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {item.status === 'published' ? 'Dipublikasikan' : 'Draf'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          title="Pratinjau"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteItem(item)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Editor Tambah / Edit */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-[#0B1E4A]">
                {editingItem ? 'Edit Berita / Artikel' : 'Tambah Berita / Artikel Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tipe Konten *
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => handleTypeChange(e.target.value as InformasiType)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="berita">Berita (Regulasi KPU, Pemilu &amp; Pilkada)</option>
                    <option value="artikel">Artikel (Strategi Pemenangan)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    {categoryOptions.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Judul *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Contoh: PKPU Nomor 10 Tahun 2024 tentang Pencalonan Kepala Daerah"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Tanggal Tampil *
                  </label>
                  <input
                    type="date"
                    required
                    value={formPublishedDate}
                    onChange={(e) => setFormPublishedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Sumber / Nomor Regulasi
                  </label>
                  <input
                    type="text"
                    value={formSourceLabel}
                    onChange={(e) => setFormSourceLabel(e.target.value)}
                    placeholder="KPU RI • BN No. 496/2024"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status *</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as InformasiStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="published">Dipublikasikan (Tayang)</option>
                    <option value="draft">Draf (Disembunyikan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ringkasan Singkat (2–3 kalimat) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  placeholder="Ringkasan yang tampil pada kartu pratinjau di halaman Website..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Isi Konten Lengkap *
                </label>
                <textarea
                  rows={8}
                  required
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  placeholder="Tulis isi lengkap berita/artikel di sini. Gunakan Enter dua kali untuk memisahkan paragraf..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500 font-normal leading-relaxed"
                />
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    URL Lampiran PDF Resmi (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formPdfUrl}
                    onChange={(e) => setFormPdfUrl(e.target.value)}
                    placeholder="/docs/pkpu-10-2024.pdf"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Gambar Sampul (Rasio 16:9)
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Tempel URL/path gambar atau unggah dari perangkat (otomatis dikompresi maks.
                        lebar 900px, &lt; 200KB).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={coverFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleCoverFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isCompressingCover}
                        onClick={() => coverFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-cyan-500 hover:text-cyan-700 text-xs font-semibold text-slate-700 transition cursor-pointer disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {isCompressingCover
                            ? 'Mengompresi...'
                            : 'Unggah Gambar dari Perangkat'}
                        </span>
                      </button>
                      {formCoverImageUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormCoverImageUrl('');
                            setCoverUploadError(null);
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={formCoverImageUrl.startsWith('data:') ? '' : formCoverImageUrl}
                    onChange={(e) => {
                      setCoverUploadError(null);
                      setFormCoverImageUrl(e.target.value);
                    }}
                    placeholder={
                      formCoverImageUrl.startsWith('data:')
                        ? 'Gambar terunggah dari perangkat (siap disimpan)'
                        : '/images/informasi/berita-pkpu-10-2024.jpg atau https://...'
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />

                  {coverUploadError && (
                    <p className="text-xs font-medium text-rose-600">{coverUploadError}</p>
                  )}

                  {formCoverImageUrl && (
                    <div className="space-y-1.5">
                      <CmsCoverThumb
                        src={formCoverImageUrl}
                        alt="Pratinjau gambar sampul"
                        className="w-full max-w-sm aspect-[16/9]"
                      />
                      {formCoverImageUrl.startsWith('data:') && (
                        <p className="text-[11px] font-medium text-emerald-700">
                          Gambar terkompresi siap disimpan (~
                          {Math.round((formCoverImageUrl.length * 0.75) / 1024)} KB)
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-[#0B1E4A] hover:bg-[#132C66] text-white transition disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Publikasikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pratinjau */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded-full">
                  {previewItem.category}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-2">{previewItem.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {previewItem.publishedDate}{' '}
                  {previewItem.sourceLabel ? `• ${previewItem.sourceLabel}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {previewItem.content}
            </div>
            {previewItem.pdfUrl && (
              <div className="mt-6 pt-4 border-t border-slate-100">
                <a
                  href={previewItem.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1E4A] hover:underline"
                >
                  <ExternalLink className="w-4 h-4" />
                  Unduh Salinan PDF Resmi
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus (Non-native dialog agar aman di iframe) */}
      {confirmDeleteItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !deleting && setConfirmDeleteItem(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">Hapus Konten?</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Hapus konten <strong>&ldquo;{confirmDeleteItem.title}&rdquo;</strong> secara
                permanen dari Website dan CMS?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteItem(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white transition cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CmsInformasiManager;
