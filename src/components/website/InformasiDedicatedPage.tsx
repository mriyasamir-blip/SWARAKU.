import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, Firestore, onSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Download,
  FileText,
  Layers,
  Lock,
  LogIn,
  MapPin,
  MessageSquareText,
  Newspaper,
  Scale,
  ScanLine,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  ARTIKEL_CATEGORIES,
  DEFAULT_INFORMASI_ITEMS,
  InformasiItem,
  TUTORIAL_MENU_GOALS,
  TUTORIAL_MODULES,
  TUTORIAL_PRIVILEGES,
  estimateReadingMinutes,
  formatTanggalIndonesia,
} from '../../data/informasiDefaultData';

export type WebsitePageKey =
  | 'beranda'
  | 'tentang'
  | 'produk'
  | 'dashboard'
  | 'peta-suara'
  | 'paket'
  | 'kalkulator'
  | 'faq'
  | 'berita'
  | 'artikel'
  | 'tutorial';
export type InformasiDedicatedTab = 'berita' | 'artikel' | 'tutorial';

const COLLECTION_NAME = 'website_informasi';
const BERITA_FILTER_CATEGORIES = [
  'Regulasi KPU (PKPU)',
  'Pemilu & Pilkada',
  'Perlindungan Data',
];
const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function resolveFallbackVisual(item: Pick<InformasiItem, 'type' | 'category' | 'title'>) {
  const hay = `${item.category} ${item.title}`.toLowerCase();
  if (item.type === 'berita') {
    if (hay.includes('pdp') || hay.includes('data') || hay.includes('perlindungan')) {
      return {
        gradient: 'from-[#0B1E4A] via-[#12326B] to-[#0284C7]',
        Icon: Lock,
        label: 'Keamanan & UU PDP',
      };
    }
    if (hay.includes('jadwal') || hay.includes('tahapan')) {
      return {
        gradient: 'from-[#0B1E4A] via-[#172F64] to-[#1E3A8A]',
        Icon: Calendar,
        label: 'Jadwal & Tahapan Resmi',
      };
    }
    if (hay.includes('verifikasi') || hay.includes('silon') || hay.includes('pkpu nomor 8')) {
      return {
        gradient: 'from-[#0F2758] via-[#153978] to-[#B48A1E]',
        Icon: FileText,
        label: 'Pedoman Pencalonan KPU',
      };
    }
    return {
      gradient: 'from-[#0B1E4A] via-[#132C66] to-[#B89124]',
      Icon: Scale,
      label: 'Regulasi KPU Resmi',
    };
  }

  if (hay.includes('ocr') || hay.includes('duplikat') || hay.includes('ktp')) {
    return {
      gradient: 'from-[#064E3B] via-[#047857] to-[#0D9488]',
      Icon: ScanLine,
      label: 'Validasi OCR e-KTP',
    };
  }
  if (hay.includes('peta') || hay.includes('zona') || hay.includes('kantong')) {
    return {
      gradient: 'from-[#064E3B] via-[#0F766E] to-[#0891B2]',
      Icon: MapPin,
      label: 'Analisis Kantong Suara',
    };
  }
  if (hay.includes('komando') || hay.includes('struktur') || hay.includes('relawan')) {
    return {
      gradient: 'from-[#064E3B] via-[#065F46] to-[#0F766E]',
      Icon: Users,
      label: 'Struktur Komando',
    };
  }
  return {
    gradient: 'from-[#064E3B] via-[#0F766E] to-[#115E59]',
    Icon: TrendingUp,
    label: 'Strategi Pemenangan',
  };
}

interface CoverImageFrameProps {
  item: InformasiItem;
  className?: string;
  imageClassName?: string;
  badgeText?: string;
  badgeClassName?: string;
  priority?: boolean;
}

const CoverImageFrame: React.FC<CoverImageFrameProps> = ({
  item,
  className = '',
  imageClassName = '',
  badgeText,
  badgeClassName = '',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);
  const hasUrl = Boolean(item.coverImageUrl && item.coverImageUrl.trim().length > 0);
  const fallback = resolveFallbackVisual(item);
  const FallbackIcon = fallback.Icon;

  useEffect(() => {
    setFailed(false);
  }, [item.coverImageUrl]);

  return (
    <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
      {hasUrl && !failed ? (
        <img
          src={item.coverImageUrl}
          alt={item.title}
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover ${imageClassName}`}
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${fallback.gradient} flex flex-col items-center justify-center p-6 text-center relative`}
        >
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.65) 1px, transparent 0)',
              backgroundSize: '20px 20px',
            }}
          />
          <div className="relative z-10 w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shadow-lg mb-3">
            <FallbackIcon className="w-7 h-7 text-white" />
          </div>
          <span className="relative z-10 text-xs font-semibold tracking-wider uppercase text-white/90">
            {fallback.label}
          </span>
        </div>
      )}

      {badgeText && (
        <span
          className={`absolute top-3 left-3 z-10 inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wide shadow-sm backdrop-blur-md ${badgeClassName}`}
        >
          {badgeText}
        </span>
      )}
    </div>
  );
};

function renderReadableContent(content: string, isBerita: boolean) {
  const blocks = (content || '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0] || '';
    const isNumberedHeading = /^\d+\.\s+/.test(firstLine);

    if (isNumberedHeading) {
      return (
        <div key={idx} className="space-y-2.5 pt-2">
          <h3
            className={`text-lg sm:text-xl font-bold tracking-tight ${
              isBerita ? 'text-[#0B1E4A]' : 'text-[#064E3B]'
            }`}
          >
            {firstLine}
          </h3>
          {lines.slice(1).map((line, lIdx) => {
            const isBullet = line.startsWith('•') || line.startsWith('-');
            if (isBullet) {
              const clean = line.replace(/^[•-]\s*/, '');
              const isSubBullet = line.startsWith('-');
              return (
                <div
                  key={lIdx}
                  className={`flex items-start gap-2.5 text-[15px] sm:text-base text-slate-700 leading-relaxed ${
                    isSubBullet ? 'pl-6' : 'pl-1'
                  }`}
                >
                  <span
                    className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                      isBerita ? 'bg-[#D4AF37]' : 'bg-[#0F766E]'
                    }`}
                  />
                  <span>{clean}</span>
                </div>
              );
            }
            return (
              <p key={lIdx} className="text-[15px] sm:text-base text-slate-700 leading-[1.85]">
                {line}
              </p>
            );
          })}
        </div>
      );
    }

    return (
      <div key={idx} className="space-y-2">
        {lines.map((line, lIdx) => (
          <p key={lIdx} className="text-[15px] sm:text-base text-slate-700 leading-[1.85]">
            {line}
          </p>
        ))}
      </div>
    );
  });
}

interface InformasiDedicatedPageProps {
  db: Firestore;
  activeTab: InformasiDedicatedTab;
  onSelectTab: (tab: InformasiDedicatedTab) => void;
  onBackHome: () => void;
  onOpenLogin: () => void;
}

export const InformasiDedicatedPage: React.FC<InformasiDedicatedPageProps> = ({
  db,
  activeTab,
  onSelectTab,
  onBackHome,
  onOpenLogin,
}) => {
  const [firestoreItems, setFirestoreItems] = useState<InformasiItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedItem, setSelectedItem] = useState<InformasiItem | null>(null);
  const [activeTutorialChapter, setActiveTutorialChapter] = useState(0);

  // Reset filter & reader view whenever switching main Informasi page
  useEffect(() => {
    setSearchQuery('');
    setSelectedCategory('Semua');
    setSelectedItem(null);
  }, [activeTab]);

  // Real-time Firestore listener (client-side filter & sort to avoid composite index requirements)
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    try {
      unsubscribe = onSnapshot(
        collection(db, COLLECTION_NAME),
        (snapshot) => {
          if (cancelled) return;
          const loaded: InformasiItem[] = snapshot.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<InformasiItem, 'id'>),
            }))
            .filter((i) => i.status === 'published');

          loaded.sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
          setFirestoreItems(loaded);
        },
        (err) => {
          console.warn('InformasiDedicatedPage fallback to default data:', err?.message || err);
        }
      );
    } catch {
      // Fallback seamlessly to DEFAULT_INFORMASI_ITEMS
    }

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [db]);

  const beritaList = useMemo(() => {
    const cloudBerita = firestoreItems.filter((i) => i.type === 'berita');
    if (cloudBerita.length > 0) return cloudBerita;
    return DEFAULT_INFORMASI_ITEMS.filter((i) => i.type === 'berita');
  }, [firestoreItems]);

  const artikelList = useMemo(() => {
    const cloudArtikel = firestoreItems.filter((i) => i.type === 'artikel');
    if (cloudArtikel.length > 0) return cloudArtikel;
    return DEFAULT_INFORMASI_ITEMS.filter((i) => i.type === 'artikel');
  }, [firestoreItems]);

  const filteredItems = useMemo(() => {
    const source = activeTab === 'berita' ? beritaList : artikelList;
    const q = searchQuery.toLowerCase().trim();
    return source.filter((item) => {
      if (selectedCategory !== 'Semua' && item.category !== selectedCategory) return false;
      if (q) {
        const hay = `${item.title} ${item.category} ${item.summary} ${item.sourceLabel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, beritaList, artikelList, selectedCategory, searchQuery]);

  const openReader = (item: InformasiItem) => {
    setSelectedItem(item);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const closeReader = () => {
    setSelectedItem(null);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const switchChapter = (idx: number) => {
    setActiveTutorialChapter(idx);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const pillTabs: Array<{
    key: InformasiDedicatedTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    activeStyle: string;
  }> = [
    {
      key: 'berita',
      label: 'Berita',
      Icon: Newspaper,
      activeStyle: 'bg-[#0B1E4A] text-white border-[#0B1E4A] shadow-sm',
    },
    {
      key: 'artikel',
      label: 'Artikel',
      Icon: BookOpen,
      activeStyle: 'bg-[#064E3B] text-white border-[#064E3B] shadow-sm',
    },
    {
      key: 'tutorial',
      label: 'Tutorial',
      Icon: Compass,
      activeStyle: 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm',
    },
  ];

  const tutorialChapters = [
    { id: 0, short: 'Overview Sistem', title: '1. Overview Sistem' },
    { id: 1, short: 'User Privilege', title: '2. User Privilege (Hak Akses)' },
    { id: 2, short: 'Modul & Fitur', title: '3. Modul & Fitur Utama' },
    { id: 3, short: 'Tujuan Menu', title: '4. Tujuan Masing-Masing Menu' },
  ];

  const relatedItems = useMemo(() => {
    if (!selectedItem) return [];
    const pool = selectedItem.type === 'berita' ? beritaList : artikelList;
    return pool.filter((i) => i.id !== selectedItem.id).slice(0, 3);
  }, [selectedItem, beritaList, artikelList]);

  return (
    <motion.div
      key={`page-${activeTab}`}
      initial={{ opacity: 0, y: 20, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/85"
    >
      {/* Top Quick Navigation Bar */}
      <div className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0B1E4A] transition-colors cursor-pointer w-fit"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0">
            {pillTabs.map(({ key, label, Icon, activeStyle }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectTab(key)}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? activeStyle
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* DEDICATED READER VIEW (Slide-in from right) */}
      <AnimatePresence mode="wait">
        {selectedItem && (activeTab === 'berita' || activeTab === 'artikel') ? (
          <motion.article
            key={`reader-${selectedItem.id}`}
            initial={{ opacity: 0, x: 42 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.36, ease: PAGE_EASE }}
            className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12"
          >
            <button
              type="button"
              onClick={closeReader}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border bg-white hover:bg-slate-50 transition-colors cursor-pointer mb-6 ${
                selectedItem.type === 'berita'
                  ? 'border-[#0B1E4A]/20 text-[#0B1E4A]'
                  : 'border-[#064E3B]/20 text-[#064E3B]'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {selectedItem.type === 'berita'
                  ? 'Kembali ke Daftar Berita'
                  : 'Kembali ke Daftar Artikel'}
              </span>
            </button>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="p-6 sm:p-10 pb-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-4">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold tracking-wide ${
                      selectedItem.type === 'berita'
                        ? 'bg-[#0B1E4A]/10 text-[#0B1E4A]'
                        : 'bg-[#064E3B]/10 text-[#064E3B]'
                    }`}
                  >
                    {selectedItem.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatTanggalIndonesia(selectedItem.publishedDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    {estimateReadingMinutes(selectedItem.content)} menit baca
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                  {selectedItem.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 pb-6 border-b border-slate-100 text-xs sm:text-sm text-slate-500">
                  {selectedItem.sourceLabel && (
                    <span className="font-semibold text-slate-700">{selectedItem.sourceLabel}</span>
                  )}
                  {selectedItem.authorName && (
                    <span>Ditulis oleh {selectedItem.authorName}</span>
                  )}
                </div>
              </div>

              <div className="px-6 sm:px-10 pt-6">
                <CoverImageFrame
                  item={selectedItem}
                  priority
                  className="aspect-[16/9] max-h-[420px] w-full rounded-2xl border border-slate-200/70 shadow-xs"
                />
              </div>

              <div className="p-6 sm:p-10 max-w-3xl mx-auto space-y-6">
                <p
                  className={`text-base sm:text-lg font-medium leading-relaxed p-4 sm:p-5 rounded-2xl border-l-4 ${
                    selectedItem.type === 'berita'
                      ? 'bg-[#0B1E4A]/[0.03] border-[#D4AF37] text-slate-800'
                      : 'bg-[#064E3B]/[0.04] border-[#0F766E] text-slate-800'
                  }`}
                >
                  {selectedItem.summary}
                </p>

                <div className="space-y-4">
                  {renderReadableContent(selectedItem.content, selectedItem.type === 'berita')}
                </div>

                {selectedItem.pdfUrl && (
                  <div
                    className={`mt-8 p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      selectedItem.type === 'berita'
                        ? 'bg-[#0B1E4A]/[0.03] border-[#0B1E4A]/15'
                        : 'bg-[#064E3B]/[0.03] border-[#064E3B]/15'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          selectedItem.type === 'berita'
                            ? 'bg-[#0B1E4A] text-[#D4AF37]'
                            : 'bg-[#064E3B] text-white'
                        }`}
                      >
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Dokumen Salinan Resmi</p>
                        <p className="text-xs text-slate-500">
                          {selectedItem.sourceLabel || 'Lampiran PDF Regulasi'}
                        </p>
                      </div>
                    </div>
                    <a
                      href={selectedItem.pdfUrl}
                      download
                      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-colors cursor-pointer shrink-0 ${
                        selectedItem.type === 'berita'
                          ? 'bg-[#0B1E4A] hover:bg-[#132C66]'
                          : 'bg-[#064E3B] hover:bg-[#065F46]'
                      }`}
                    >
                      <Download className="w-4 h-4" />
                      <span>Unduh Salinan PDF Resmi</span>
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Related Items Strip */}
            {relatedItems.length > 0 && (
              <div className="mt-12">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 mb-5">
                  {selectedItem.type === 'berita'
                    ? 'Regulasi & Berita Lainnya'
                    : 'Artikel Strategi Lainnya'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {relatedItems.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => openReader(rel)}
                      className="group text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col"
                    >
                      <CoverImageFrame
                        item={rel}
                        className="aspect-[16/9] w-full"
                        imageClassName="group-hover:scale-105 transition-transform duration-500"
                        badgeText={rel.category}
                        badgeClassName={
                          rel.type === 'berita'
                            ? 'bg-[#0B1E4A]/90 text-[#F5DC86]'
                            : 'bg-[#064E3B]/90 text-emerald-100'
                        }
                      />
                      <div className="p-4 flex-1 flex flex-col">
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-cyan-700 transition-colors">
                          {rel.title}
                        </h3>
                        <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                          <Clock className="w-3 h-3" />
                          {estimateReadingMinutes(rel.content)} menit baca
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.article>
        ) : activeTab === 'berita' ? (
          /* A. HALAMAN KHUSUS BERITA (Navy #0B1E4A & Gold #D4AF37) */
          <motion.div
            key="list-berita"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {/* Hero Banner Navy + Gold */}
            <section className="relative overflow-hidden bg-gradient-to-br from-[#071535] via-[#0B1E4A] to-[#132C66] text-white border-b-4 border-[#D4AF37]">
              <div
                className="absolute inset-0 opacity-10"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(212,175,55,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.45) 1px, transparent 1px)',
                  backgroundSize: '42px 42px',
                }}
              />
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
                <div className="max-w-3xl space-y-4">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-widest uppercase bg-[#D4AF37]/15 text-[#F3D97E] border border-[#D4AF37]/40">
                    <Scale className="w-3.5 h-3.5" />
                    REGULASI KPU • PEMILU • PILKADA
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                    Berita &amp; Regulasi Resmi Pemilu
                  </h1>
                  <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl">
                    Rangkuman Peraturan KPU (PKPU), tahapan resmi Pilkada serentak, serta panduan
                    kepatuhan perlindungan data pemilih UU PDP bagi seluruh tim pemenangan.
                  </p>

                  <div className="relative max-w-xl pt-2">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-[calc(50%+4px)] -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari PKPU, ambang batas, jadwal, atau UU PDP..."
                      className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white text-slate-900 text-sm placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-[#D4AF37]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Filter Categories */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
              <div className="flex flex-wrap items-center gap-2 mb-8">
                {['Semua', ...BERITA_FILTER_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#0B1E4A] text-[#F5DC86] border-[#0B1E4A] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-[#0B1E4A]/40 hover:text-[#0B1E4A]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                  <Newspaper className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-base font-bold text-slate-800">Tidak ada berita ditemukan</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Ubah kata kunci pencarian atau pilih kategori &ldquo;Semua&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Featured News (Sorotan Berita Utama - 2 kolom lebar penuh) */}
                  {(() => {
                    const featured = filteredItems[0];
                    return (
                      <motion.div
                        key={featured.id}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: PAGE_EASE }}
                        onClick={() => openReader(featured)}
                        className="group bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-lg transition-all overflow-hidden grid grid-cols-1 lg:grid-cols-12 cursor-pointer"
                      >
                        <div className="lg:col-span-6">
                          <CoverImageFrame
                            item={featured}
                            priority
                            className="aspect-[16/9] lg:h-full w-full"
                            imageClassName="group-hover:scale-105 transition-transform duration-500"
                            badgeText={featured.category}
                            badgeClassName="bg-[#0B1E4A]/92 text-[#F5DC86] border border-[#D4AF37]/40"
                          />
                        </div>
                        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
                          <div className="space-y-3.5">
                            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
                              <span className="px-2.5 py-1 rounded-full bg-[#D4AF37]/15 text-[#8A6D14] font-bold uppercase tracking-wider text-[10px]">
                                Sorotan Utama
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {formatTanggalIndonesia(featured.publishedDate)}
                              </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#0B1E4A] leading-snug group-hover:text-cyan-800 transition-colors">
                              {featured.title}
                            </h2>
                            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed line-clamp-3">
                              {featured.summary}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                            <span className="text-xs font-semibold text-slate-500">
                              {featured.sourceLabel || 'Sumber Resmi KPU RI'}
                            </span>
                            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B1E4A] text-white text-xs sm:text-sm font-bold group-hover:bg-[#132C66] transition-colors">
                              <span>Baca Regulasi Lengkap</span>
                              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })()}

                  {/* Remaining Berita Grid */}
                  {filteredItems.length > 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredItems.slice(1).map((item, idx) => (
                        <motion.article
                          key={item.id}
                          initial={{ opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.42,
                            delay: (idx + 1) * 0.07,
                            ease: PAGE_EASE,
                          }}
                          onClick={() => openReader(item)}
                          className="group bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col cursor-pointer"
                        >
                          <CoverImageFrame
                            item={item}
                            className="aspect-[16/9] w-full"
                            imageClassName="group-hover:scale-105 transition-transform duration-500"
                            badgeText={item.category}
                            badgeClassName="bg-[#0B1E4A]/92 text-[#F5DC86] border border-[#D4AF37]/30"
                          />
                          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {formatTanggalIndonesia(item.publishedDate)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" />
                                  {estimateReadingMinutes(item.content)} mnt
                                </span>
                              </div>
                              <h3 className="text-base sm:text-[17px] font-bold text-[#0B1E4A] leading-snug line-clamp-2 group-hover:text-cyan-800 transition-colors">
                                {item.title}
                              </h3>
                              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                                {item.summary}
                              </p>
                            </div>
                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-slate-400 truncate">
                                {item.sourceLabel || 'Regulasi Resmi'}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1E4A] group-hover:text-cyan-700 shrink-0">
                                <span>Baca</span>
                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                              </span>
                            </div>
                          </div>
                        </motion.article>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        ) : activeTab === 'artikel' ? (
          /* B. HALAMAN KHUSUS ARTIKEL (Editorial Emerald #064E3B & Teal #0F766E) */
          <motion.div
            key="list-artikel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <section className="relative overflow-hidden bg-gradient-to-br from-[#042F2E] via-[#064E3B] to-[#0F766E] text-white border-b-4 border-emerald-300/70">
              <div
                className="absolute inset-0 opacity-15"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.45) 1px, transparent 0)',
                  backgroundSize: '28px 28px',
                }}
              />
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
                <div className="max-w-3xl space-y-4">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-widest uppercase bg-white/15 text-emerald-100 border border-emerald-200/30">
                    <BookOpen className="w-3.5 h-3.5" />
                    WAWASAN &amp; STRATEGI PEMENANGAN
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                    Artikel Strategi &amp; Manajemen Lapangan
                  </h1>
                  <p className="text-sm sm:text-base text-emerald-50/90 leading-relaxed max-w-2xl">
                    Panduan editorial seputar struktur komando berjenjang, pemetaan kantong suara,
                    pencegahan data ganda, serta strategi konversi pemilih menuju Hari-H.
                  </p>

                  <div className="relative max-w-xl pt-2">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-[calc(50%+4px)] -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari artikel strategi, relawan, OCR, atau zona suara..."
                      className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white text-slate-900 text-sm placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-300"
                    />
                  </div>
                </div>
              </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
              <div className="flex flex-wrap items-center gap-2 mb-8">
                {['Semua', ...ARTIKEL_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#064E3B] text-white border-[#064E3B] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-[#064E3B]/40 hover:text-[#064E3B]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                  <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-base font-bold text-slate-800">Tidak ada artikel ditemukan</p>
                  <p className="text-sm text-slate-500 mt-1">
                    Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                  {filteredItems.map((item, idx) => (
                    <motion.article
                      key={item.id}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.44,
                        delay: idx * 0.07,
                        ease: PAGE_EASE,
                      }}
                      onClick={() => openReader(item)}
                      className="group bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-lg transition-all overflow-hidden flex flex-col cursor-pointer"
                    >
                      <CoverImageFrame
                        item={item}
                        priority={idx < 2}
                        className="aspect-[16/9] w-full"
                        imageClassName="group-hover:scale-105 transition-transform duration-500"
                        badgeText={item.category}
                        badgeClassName="bg-[#064E3B]/92 text-emerald-100 border border-emerald-300/30"
                      />
                      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E]">
                              <Clock className="w-3.5 h-3.5" />
                              {estimateReadingMinutes(item.content)} menit baca
                            </span>
                            <span>•</span>
                            <span>{formatTanggalIndonesia(item.publishedDate)}</span>
                          </div>
                          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug group-hover:text-[#064E3B] transition-colors">
                            {item.title}
                          </h2>
                          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                            {item.summary}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold text-slate-500">
                            {item.authorName || item.sourceLabel || 'Tim Strategi SWARAKU'}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#064E3B] group-hover:text-[#0F766E]">
                            <span>Baca Artikel</span>
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          /* C. HALAMAN KHUSUS TUTORIAL (Indigo #1E3A8A & Cyan #0284C7) */
          <motion.div
            key="page-tutorial"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <section className="relative overflow-hidden bg-gradient-to-br from-[#0F2461] via-[#1E3A8A] to-[#0284C7] text-white border-b-4 border-cyan-300/80">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 1.5px 1.5px, rgba(255,255,255,0.6) 1px, transparent 0)',
                  backgroundSize: '22px 22px',
                }}
              />
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
                <div className="max-w-3xl space-y-4">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-widest uppercase bg-white/15 text-cyan-100 border border-cyan-200/30">
                    <Compass className="w-3.5 h-3.5" />
                    PUSAT PANDUAN PLATFORM SWARAKU
                  </span>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                    Tutorial &amp; Dokumentasi Sistem
                  </h1>
                  <p className="text-sm sm:text-base text-sky-50/90 leading-relaxed max-w-2xl">
                    Pelajari struktur 4 platform SWARAKU, matriks hak akses (RBAC), alur kerja
                    modul inti, dan tujuan setiap menu agar seluruh tim bergerak selaras.
                  </p>
                </div>
              </div>
            </section>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
              {/* Mobile horizontal chapter tabs */}
              <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-3 mb-5">
                {tutorialChapters.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => switchChapter(ch.id)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                      activeTutorialChapter === ch.id
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Desktop Sticky Sidebar 28% */}
                <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24 bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-1.5">
                  <p className="px-3 pt-1 pb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                    Daftar Bab Panduan
                  </p>
                  {tutorialChapters.map((ch) => {
                    const active = activeTutorialChapter === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => switchChapter(ch.id)}
                        className={`w-full text-left px-3.5 py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-gradient-to-r from-[#1E3A8A] to-[#0284C7] text-white shadow-sm'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-[#1E3A8A]'
                        }`}
                      >
                        <span className="leading-snug">{ch.title}</span>
                        <ArrowRight
                          className={`w-3.5 h-3.5 shrink-0 ${active ? 'opacity-100' : 'opacity-30'}`}
                        />
                      </button>
                    );
                  })}
                </aside>

                {/* Main Tutorial Content 72% */}
                <div className="lg:col-span-9 space-y-6">
                  <motion.div
                    key={`chapter-${activeTutorialChapter}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, ease: PAGE_EASE }}
                    className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6"
                  >
                    {activeTutorialChapter === 0 && (
                      <>
                        <div className="space-y-2 border-b border-slate-100 pb-5">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                            Bab 1 dari 4
                          </span>
                          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
                            Overview Sistem SWARAKU
                          </h2>
                          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            SWARAKU memisahkan antarmuka kerja ke dalam 4 platform terisolasi agar
                            setiap peran bekerja lebih fokus, cepat, dan aman.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[
                            {
                              title: '1. Website Publik',
                              route: '?mode=website',
                              desc: 'Halaman profil resmi, kalkulator suara, paket layanan, formulir konsultasi, FAQ, serta Pusat Informasi (Berita, Artikel, Tutorial).',
                              color: 'border-cyan-200 bg-cyan-50/60 text-cyan-900',
                            },
                            {
                              title: '2. Kelola Operasi Lapangan',
                              route: '?mode=apps',
                              desc: 'Platform mobile-first khusus Relawan, Korcam, dan Korwil untuk input konstituen OCR e-KTP, cek poin, serta koordinasi lapangan.',
                              color: 'border-sky-200 bg-sky-50/60 text-sky-900',
                            },
                            {
                              title: '3. Kelola Partai (Pusat Kendali)',
                              route: '?mode=pusat',
                              desc: 'Platform manajemen bagi Admin Daerah, Admin Pusat, dan Superadmin untuk Dashboard Center, Operasi Lapangan, Peta Suara, & CMS.',
                              color: 'border-indigo-200 bg-indigo-50/60 text-indigo-900',
                            },
                            {
                              title: '4. Platform Helpdesk Agent',
                              route: '?mode=agent',
                              desc: 'Meja kerja khusus Helpdesk Agent & Tim Support untuk menangani antrean tiket Live Chat dan pesan bantuan dari seluruh pengguna.',
                              color: 'border-amber-200 bg-amber-50/60 text-amber-900',
                            },
                          ].map((plat) => (
                            <div
                              key={plat.title}
                              className={`p-5 rounded-2xl border ${plat.color} space-y-2`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-bold text-base">{plat.title}</h3>
                                <code className="text-[11px] font-mono bg-white/80 px-2 py-0.5 rounded-md border border-black/5">
                                  {plat.route}
                                </code>
                              </div>
                              <p className="text-xs sm:text-sm opacity-90 leading-relaxed">
                                {plat.desc}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2 space-y-3">
                          <h3 className="text-lg font-bold text-slate-900">Alur Kerja 5 Tahap</h3>
                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                            {[
                              { step: '1', label: 'Registrasi & RBAC Akun' },
                              { step: '2', label: 'Pendataan OCR e-KTP' },
                              { step: '3', label: 'Validasi Anti-Duplikat' },
                              { step: '4', label: 'Analisis Peta & Grafik' },
                              { step: '5', label: 'Kawal C1 & Real Count' },
                            ].map((s) => (
                              <div
                                key={s.step}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center space-y-1.5"
                              >
                                <span className="w-7 h-7 rounded-full bg-[#1E3A8A] text-white text-xs font-bold inline-flex items-center justify-center">
                                  {s.step}
                                </span>
                                <p className="text-xs font-semibold text-slate-700 leading-snug">
                                  {s.label}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {activeTutorialChapter === 1 && (
                      <>
                        <div className="space-y-2 border-b border-slate-100 pb-5">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                            Bab 2 dari 4
                          </span>
                          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
                            User Privilege (Hak Akses &amp; Komunikasi)
                          </h2>
                          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            Setiap peran tunduk pada isolasi wilayah berbasis Role-Based Access
                            Control (RBAC) dan aturan komunikasi internal berjenjang.
                          </p>
                        </div>

                        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-start gap-3.5">
                          <MessageSquareText className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
                          <div className="text-xs sm:text-sm text-indigo-950 space-y-1.5">
                            <p className="font-bold">Aturan Komunikasi Internal Berjenjang:</p>
                            <ul className="space-y-1 list-disc pl-4">
                              <li>
                                <strong>Relawan</strong> hanya dapat berkomunikasi dengan{' '}
                                <strong>Korcam</strong>.
                              </li>
                              <li>
                                <strong>Korcam</strong> dapat menghubungi{' '}
                                <strong>Relawan &amp; Korwil</strong>, serta membalas pesan{' '}
                                <strong>Superadmin</strong>.
                              </li>
                              <li>
                                <strong>Korwil</strong> dapat menghubungi{' '}
                                <strong>Korcam, Admin &amp; Superadmin</strong>.
                              </li>
                              <li>
                                <strong>Admin</strong> dapat menghubungi{' '}
                                <strong>Korwil, sesama Admin &amp; Superadmin</strong>.
                              </li>
                              <li>
                                <strong>Superadmin</strong> dapat menjangkau seluruh peran{' '}
                                <strong>KECUALI Relawan</strong>.
                              </li>
                            </ul>
                          </div>
                        </div>

                        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                          <table className="w-full text-left border-collapse text-xs sm:text-sm">
                            <thead>
                              <tr className="bg-[#1E3A8A] text-white">
                                <th className="py-3 px-4 font-bold">Peran</th>
                                <th className="py-3 px-4 font-bold">Platform</th>
                                <th className="py-3 px-4 font-bold">Cakupan RBAC</th>
                                <th className="py-3 px-4 font-bold">Aturan Komunikasi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {TUTORIAL_PRIVILEGES.map((row) => (
                                <tr key={row.role} className="hover:bg-slate-50/70">
                                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                                    {row.role}
                                  </td>
                                  <td className="py-3.5 px-4 text-slate-600">{row.platform}</td>
                                  <td className="py-3.5 px-4 text-slate-600">{row.rbacScope}</td>
                                  <td className="py-3.5 px-4 text-slate-700 font-medium">
                                    {row.commRules}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}

                    {activeTutorialChapter === 2 && (
                      <>
                        <div className="space-y-2 border-b border-slate-100 pb-5">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                            Bab 3 dari 4
                          </span>
                          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
                            Modul &amp; Fitur Utama Platform
                          </h2>
                          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            Ikuti urutan langkah berikut untuk memanfaatkan seluruh kapabilitas
                            keamanan, validasi data, dan koordinasi real-time SWARAKU.
                          </p>
                        </div>

                        <div className="space-y-4">
                          {TUTORIAL_MODULES.map((mod) => (
                            <div
                              key={mod.step}
                              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 flex items-start gap-4"
                            >
                              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1E3A8A] to-[#0284C7] text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
                                {mod.step}
                              </span>
                              <div className="space-y-1.5">
                                <h3 className="text-base font-bold text-slate-900">{mod.title}</h3>
                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                  {mod.desc}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {activeTutorialChapter === 3 && (
                      <>
                        <div className="space-y-2 border-b border-slate-100 pb-5">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
                            Bab 4 dari 4
                          </span>
                          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
                            Tujuan Masing-Masing Menu
                          </h2>
                          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            Ringkasan fungsi utama dan output dari setiap menu operasional di
                            platform SWARAKU.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                          {TUTORIAL_MENU_GOALS.map((g) => (
                            <div
                              key={g.menu}
                              className="p-5 rounded-2xl border border-slate-200 hover:border-cyan-300 transition-colors space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-base font-bold text-[#1E3A8A] flex items-center gap-2">
                                  <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />
                                  <span>{g.menu}</span>
                                </h3>
                                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                                  {g.users}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-6">
                                {g.goal}
                              </p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* Chapter Footer Actions */}
                    <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        {activeTutorialChapter > 0 && (
                          <button
                            type="button"
                            onClick={() => switchChapter(activeTutorialChapter - 1)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Bab Sebelumnya</span>
                          </button>
                        )}
                      </div>

                      {activeTutorialChapter < tutorialChapters.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => switchChapter(activeTutorialChapter + 1)}
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#0284C7] text-white text-sm font-bold shadow-sm hover:opacity-95 cursor-pointer"
                        >
                          <span>Bab Selanjutnya</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                          <ShieldCheck className="w-4 h-4" />
                          Semua bab panduan selesai dibaca
                        </span>
                      )}
                    </div>
                  </motion.div>

                  {/* Shortcut CTA Login Sistem */}
                  <div className="bg-gradient-to-r from-[#0B1E4A] via-[#1E3A8A] to-[#0284C7] rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-md">
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                        Siap Memulai Operasional?
                      </p>
                      <h3 className="text-lg sm:text-xl font-extrabold">
                        Masuk ke Platform SWARAKU Sesuai Peran Anda
                      </h3>
                      <p className="text-xs sm:text-sm text-sky-100/90">
                        Pilih Kelola Operasi Lapangan, Kelola Partai, atau Platform Helpdesk Agent.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenLogin}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-[#0B1E4A] font-extrabold text-sm hover:bg-sky-50 transition-colors cursor-pointer shrink-0 shadow-sm"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Login Sistem</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

/* COMPACT BERANDA TEASER SECTION (3 Kartu Pintas: Berita, Artikel, Tutorial) */
interface InformasiTeaserSectionProps {
  onNavigate: (page: InformasiDedicatedTab) => void;
}

export const InformasiTeaserSection: React.FC<InformasiTeaserSectionProps> = ({ onNavigate }) => {
  const cards: Array<{
    key: InformasiDedicatedTab;
    badge: string;
    title: string;
    desc: string;
    cta: string;
    Icon: React.FC<{ className?: string }>;
    accentBg: string;
    accentBorder: string;
    badgeColor: string;
    iconBg: string;
    ctaColor: string;
  }> = [
    {
      key: 'berita',
      badge: 'Regulasi KPU & Pilkada',
      title: 'Berita Resmi',
      desc: 'Kumpulan PKPU 10/2024, PKPU 8/2024, jadwal Pilkada serentak, serta kepatuhan perlindungan data UU PDP.',
      cta: 'Buka Halaman Berita',
      Icon: Newspaper,
      accentBg: 'hover:border-[#0B1E4A]/40',
      accentBorder: 'from-[#0B1E4A] to-[#D4AF37]',
      badgeColor: 'bg-[#0B1E4A]/10 text-[#0B1E4A]',
      iconBg: 'bg-[#0B1E4A] text-[#F5DC86]',
      ctaColor: 'text-[#0B1E4A]',
    },
    {
      key: 'artikel',
      badge: 'Strategi Pemenangan',
      title: 'Artikel & Wawasan',
      desc: 'Panduan editorial struktur komando berjenjang, pemetaan zona kantong suara, OCR e-KTP, dan konversi pemilih.',
      cta: 'Buka Halaman Artikel',
      Icon: BookOpen,
      accentBg: 'hover:border-[#064E3B]/40',
      accentBorder: 'from-[#064E3B] to-[#0F766E]',
      badgeColor: 'bg-[#064E3B]/10 text-[#064E3B]',
      iconBg: 'bg-[#064E3B] text-emerald-100',
      ctaColor: 'text-[#064E3B]',
    },
    {
      key: 'tutorial',
      badge: 'Dokumentasi Sistem',
      title: 'Tutorial Platform',
      desc: 'Pelajari 4 platform SWARAKU, matriks hak akses RBAC, komunikasi berjenjang, dan fungsi tiap menu.',
      cta: 'Buka Halaman Tutorial',
      Icon: Compass,
      accentBg: 'hover:border-[#1E3A8A]/40',
      accentBorder: 'from-[#1E3A8A] to-[#0284C7]',
      badgeColor: 'bg-[#1E3A8A]/10 text-[#1E3A8A]',
      iconBg: 'bg-[#1E3A8A] text-cyan-100',
      ctaColor: 'text-[#1E3A8A]',
    },
  ];

  return (
    <section
      id="informasi-center"
      className="relative z-10 py-16 sm:py-20 bg-gradient-to-b from-white/70 to-slate-50/85"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-3">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-cyan-50 text-cyan-800 border border-cyan-200/80">
            <Layers className="w-3.5 h-3.5" />
            Pusat Informasi SWARAKU
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Regulasi, Strategi &amp; Panduan dalam Satu Tempat
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Pilih rubrik di bawah untuk membuka halaman informasi penuh tanpa meninggalkan tab Anda.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card) => {
            const Icon = card.Icon;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onNavigate(card.key)}
                className={`group text-left bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:shadow-lg transition-all overflow-hidden flex flex-col cursor-pointer ${card.accentBg}`}
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${card.accentBorder}`} />
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform ${card.iconBg}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full ${card.badgeColor}`}
                      >
                        {card.badge}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-xl font-extrabold text-slate-900">{card.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 text-sm font-bold pt-3 border-t border-slate-100 ${card.ctaColor}`}
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default InformasiDedicatedPage;
