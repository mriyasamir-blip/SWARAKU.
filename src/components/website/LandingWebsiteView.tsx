import React, { useEffect, useRef, useState } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  BarChart3,
  Database,
  Users,
  Smartphone,
  Send,
  MessageSquare,
  MapPin,
  PhoneCall,
  ArrowRight,
  FileText,
  Check,
  Calculator,
  Download,
  Activity,
  Building2,
  UserCheck,
  ChevronRight,
  Lock,
  Radio,
  FileCheck2,
  Camera,
  Menu,
  X,
  ChevronDown,
  LogIn,
  Newspaper,
  BookOpen,
  Compass,
  Layers,
  PackageCheck,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { APP_IMAGES } from '../../assets/images';
import { SwarakuLogo } from '../common/SwarakuLogo';
import { LandingAmbientBackground } from './LandingAmbientBackground';
import { SwarakuOrbPreviewBox } from './SwarakuOrbPreviewBox';
import {
  InformasiDedicatedPage,
  type InformasiDedicatedTab,
  type WebsitePageKey,
} from './InformasiDedicatedPage';
import { DashboardShowcasePage } from './DashboardShowcasePage';
import { TentangKamiPage } from './TentangKamiPage';
import { ProdukModulPage } from './ProdukModulPage';
import { PetaSuaraGisPage } from './PetaSuaraGisPage';
import { PaketLayananPage } from './PaketLayananPage';
import { KalkulatorSuaraPage } from './KalkulatorSuaraPage';
import { FaqDedicatedPage } from './FaqDedicatedPage';
import { BerandaVideoSection } from './BerandaVideoSection';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';
import { WelcomeDoorOverlay } from './WelcomeDoorOverlay';
import {
  useNusantaraGamelanAudio,
  NusantaraAudioFloatingControl,
} from './NusantaraGamelanAudio';
import {
  ScrollRevealBidirectional,
  WebsiteScrollProgressBar,
} from './ScrollRevealBidirectional';
import {
  NusantaraRibbonBar,
  NusantaraSectionBadge,
  NusantaraTitleDivider,
  NusantaraSectionDivider,
  NusantaraCardAccent,
} from './NusantaraOrnamentKit';

interface LandingWebsiteViewProps {
  onOpenApp: (preferredRole?: 'admin' | 'tim_sukses' | 'kader' | 'voter') => void;
  onOpenLoginModal?: () => void;
  onOpenPortal?: (mode: 'apps' | 'pusat' | 'agent') => void;
}

export interface InquiryFormData {
  nama: string;
  noHp: string;
  email: string;
  kontestasi: string;
  partai: string;
  dapil: string;
  estimasiDpt: string;
  catatan: string;
}

const EASE_SMOOTH: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const LandingWebsiteView: React.FC<LandingWebsiteViewProps> = ({
  onOpenPortal,
}) => {
  // Inquiry Form State
  const [formData, setFormData] = useState<InquiryFormData>({
    nama: '',
    noHp: '',
    email: '',
    kontestasi: 'Paket Pro',
    partai: '',
    dapil: '',
    estimasiDpt: '',
    catatan: '',
  });

  const [formSubmitted, setFormSubmitted] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquiryTicketId, setInquiryTicketId] = useState<string | null>(null);
  const [proposalModalOpen, setProposalModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portalDropdownOpen, setPortalDropdownOpen] = useState(false);
  const [mobilePortalDropdownOpen, setMobilePortalDropdownOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const portalDropdownRef = useRef<HTMLDivElement>(null);
  const [openDropdownMenu, setOpenDropdownMenu] = useState<
    'tentang_kami' | 'tentang_produk' | 'informasi' | null
  >(null);

  const readWebsitePageFromLocation = (): WebsitePageKey => {
    if (typeof window === 'undefined') return 'beranda';
    const raw = (new URLSearchParams(window.location.search).get('page') || '')
      .toLowerCase()
      .trim();
    const validPages: WebsitePageKey[] = [
      'beranda',
      'tentang',
      'produk',
      'dashboard',
      'peta-suara',
      'paket',
      'kalkulator',
      'faq',
      'berita',
      'artikel',
      'tutorial',
    ];
    if (validPages.includes(raw as WebsitePageKey)) {
      return raw as WebsitePageKey;
    }
    return 'beranda';
  };

  const [websitePage, setWebsitePage] = useState<WebsitePageKey>(() =>
    readWebsitePageFromLocation()
  );
  const [pageLoadingBar, setPageLoadingBar] = useState(false);
  const pageBarTimerRef = useRef<number | null>(null);
  const pendingScrollIdRef = useRef<string | null>(null);

  const triggerPageLoadingBar = () => {
    setPageLoadingBar(true);
    if (pageBarTimerRef.current) window.clearTimeout(pageBarTimerRef.current);
    pageBarTimerRef.current = window.setTimeout(() => {
      setPageLoadingBar(false);
    }, 280);
  };

  const navigateWebsitePage = (nextPage: WebsitePageKey) => {
    setOpenDropdownMenu(null);
    setMobileMenuOpen(false);
    setPortalDropdownOpen(false);
    if (nextPage === websitePage && nextPage !== 'beranda') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    triggerPageLoadingBar();
    setWebsitePage(nextPage);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', 'website');
      if (nextPage === 'beranda') {
        url.searchParams.delete('page');
      } else {
        url.searchParams.set('page', nextPage);
      }
      try {
        window.history.pushState({ websitePage: nextPage }, '', url.toString());
      } catch {
        // Ignore history pushState errors
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const next = readWebsitePageFromLocation();
      triggerPageLoadingBar();
      setWebsitePage(next);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (pageBarTimerRef.current) window.clearTimeout(pageBarTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (websitePage === 'beranda' && pendingScrollIdRef.current) {
      const targetId = pendingScrollIdRef.current;
      pendingScrollIdRef.current = null;
      window.setTimeout(() => {
        const resolved = targetId === 'beranda' ? 'hero' : targetId;
        const el = document.getElementById(resolved) || document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 90);
    }
  }, [websitePage]);

  // Welcome 3D Door Overlay & Nusantara Gamelan Audio (hanya aktif di ?mode=website / root)
  const [showWelcomeDoor, setShowWelcomeDoor] = useState(true);
  const [isDoorOpening, setIsDoorOpening] = useState(false);
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const { isPlaying, startMusic, stopMusic, toggleMusic } = useNusantaraGamelanAudio();

  useEffect(() => {
    const onScroll = () => {
      setIsHeaderScrolled(window.scrollY > 30);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!portalDropdownOpen && !loginModalOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        portalDropdownOpen &&
        portalDropdownRef.current &&
        !portalDropdownRef.current.contains(event.target as Node)
      ) {
        setPortalDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPortalDropdownOpen(false);
        setLoginModalOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [portalDropdownOpen, loginModalOpen]);

  const handleNavigatePortal = (
    mode: 'apps' | 'pusat' | 'agent',
    e?: React.MouseEvent<HTMLAnchorElement>
  ) => {
    setPortalDropdownOpen(false);
    setMobilePortalDropdownOpen(false);
    setLoginModalOpen(false);
    setMobileMenuOpen(false);
    if (onOpenPortal) {
      e?.preventDefault();
      onOpenPortal(mode);
    }
  };

  const handleNavigateInformasi = (tab: InformasiDedicatedTab) => {
    navigateWebsitePage(tab);
  };

  const portalDropdownItems: Array<{
    mode: 'apps' | 'pusat' | 'agent';
    href: string;
    label: string;
    icon: React.ReactNode;
    accentClass: string;
  }> = [
    {
      mode: 'apps',
      href: '?mode=apps',
      label: 'Kelola Operasi Lapangan (Relawan, Korcam, Korwil)',
      icon: <Smartphone className="w-4 h-4 text-sky-600" />,
      accentClass: 'bg-sky-50 border-sky-100',
    },
    {
      mode: 'pusat',
      href: '?mode=pusat',
      label: 'Kelola Partai (Admin Pusat, Daerah, Superadmin)',
      icon: <ShieldCheck className="w-4 h-4 text-[#0B1E4A]" />,
      accentClass: 'bg-slate-100 border-slate-200',
    },
    {
      mode: 'agent',
      href: '?mode=agent',
      label: 'Platform Helpdesk Agent',
      icon: <MessageSquare className="w-4 h-4 text-indigo-600" />,
      accentClass: 'bg-indigo-50 border-indigo-100',
    },
  ];
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<{
    url: string;
    title: string;
    desc: string;
    tag: string;
  } | null>(null);

  // Profile Section Interactive Tab
  const [activeProfileTab, setActiveProfileTab] = useState<'definisi' | 'pilar' | 'alur'>(
    'definisi'
  );

  // Calculator State
  const [calcLevel, setCalcLevel] = useState<'dprd_kota' | 'dprd_prov' | 'dpr_ri' | 'pilkada'>(
    'dprd_kota'
  );
  const [calcDptTotal, setCalcDptTotal] = useState<number>(240000);
  const [calcTargetKursi, setCalcTargetKursi] = useState<number>(1);
  const [calcSafetyMargin, setCalcSafetyMargin] = useState<number>(120);

  // Calculation Math (Dipertahankan konsisten)
  const bppEstimasi =
    calcLevel === 'dprd_kota'
      ? 22000
      : calcLevel === 'dprd_prov'
      ? 65000
      : calcLevel === 'dpr_ri'
      ? 140000
      : 180000;
  const targetSuaraDasar = bppEstimasi * calcTargetKursi;
  const targetSuaraAman = Math.round((targetSuaraDasar * calcSafetyMargin) / 100);
  const rataRataPemilihPerTps = 275;
  const estimasiTotalTps = Math.round(calcDptTotal / rataRataPemilihPerTps);
  const kebutuhanSaksiUtama = estimasiTotalTps;
  const kebutuhanSaksiCadangan = Math.round(estimasiTotalTps * 0.25);
  const kebutuhanKaderLapangan = Math.max(15, Math.round(estimasiTotalTps * 1.5));
  const estimasiKontakWa = Math.round(targetSuaraAman * 0.85);

  // Visualisasi persentase untuk grafik batang horizontal pada Kalkulator
  const persenTargetDariDpt = Math.min(
    100,
    Math.max(4, Math.round((targetSuaraAman / Math.max(1, calcDptTotal)) * 100))
  );
  const totalSaksiDibutuhkan = kebutuhanSaksiUtama + kebutuhanSaksiCadangan;
  const persenSaksiUtama = Math.round(
    (kebutuhanSaksiUtama / Math.max(1, totalSaksiDibutuhkan)) * 100
  );
  const persenSaksiCadangan = 100 - persenSaksiUtama;
  const suaraPerRelawan = Math.max(
    1,
    Math.round(targetSuaraAman / Math.max(1, kebutuhanKaderLapangan))
  );
  const persenKapasitasRelawan = Math.min(
    100,
    Math.max(18, Math.round((kebutuhanKaderLapangan / Math.max(1, estimasiTotalTps * 2)) * 100))
  );
  const persenKontakWa = Math.min(
    100,
    Math.round((estimasiKontakWa / Math.max(1, targetSuaraAman)) * 100)
  );

  const handleCalcLevelChange = (lvl: 'dprd_kota' | 'dprd_prov' | 'dpr_ri' | 'pilkada') => {
    setCalcLevel(lvl);
    if (lvl === 'dprd_kota') {
      setCalcDptTotal(240000);
      setCalcTargetKursi(1);
    } else if (lvl === 'dprd_prov') {
      setCalcDptTotal(650000);
      setCalcTargetKursi(1);
    } else if (lvl === 'dpr_ri') {
      setCalcDptTotal(1800000);
      setCalcTargetKursi(1);
    } else {
      setCalcDptTotal(950000);
      setCalcTargetKursi(1);
    }
  };

  // Form Submit Handler
  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError(null);
    if (!formData.nama.trim() || !formData.noHp.trim()) {
      setInquiryError('Mohon lengkapi Nama dan Nomor WhatsApp aktif Anda.');
      return;
    }
    const ticket = `SWK-INQ-${Math.floor(100000 + Math.random() * 900000)}`;
    setInquiryTicketId(ticket);
    setFormSubmitted(true);
  };

  const generateWhatsAppMessage = () => {
    const text = `Halo Tim Konsultan SWARAKU,%0A%0ASaya ingin konsultasi sistem pemenangan & permintaan demo aplikasi SWARAKU:%0A- Nama: ${encodeURIComponent(
      formData.nama || 'Calon Kandidat'
    )}%0A- No WhatsApp: ${encodeURIComponent(
      formData.noHp || '-'
    )}%0A- Kontestasi / Paket: ${encodeURIComponent(
      formData.kontestasi
    )}%0A- Partai/Paslon: ${encodeURIComponent(
      formData.partai || '-'
    )}%0A- Wilayah Dapil: ${encodeURIComponent(
      formData.dapil || '-'
    )}%0A- Kebutuhan: ${encodeURIComponent(
      formData.catatan || 'Informasi paket layanan dan implementasi sistem'
    )}%0A%0AMohon jadwal presentasi dan penawaran resmi. Terima kasih.`;
    return `https://wa.me/6287886717797?text=${text}`;
  };

  const scrollToSection = (id: string) => {
    if (websitePage !== 'beranda') {
      pendingScrollIdRef.current = id;
      navigateWebsitePage('beranda');
      return;
    }
    const targetId = id === 'beranda' ? 'hero' : id;
    const el = document.getElementById(targetId) || document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Layar Sambutan Pintu 3D — hanya di mode Website, otomatis unmount setelah terbuka */}
      {showWelcomeDoor && (
        <WelcomeDoorOverlay
          isPlaying={isPlaying}
          onToggleMusic={toggleMusic}
          onEnterClick={() => {
            void startMusic({ withGong: true });
          }}
          onOpeningStart={() => setIsDoorOpening(true)}
          onOpened={() => setShowWelcomeDoor(false)}
        />
      )}

      {/* Kontrol Musik Nusantara Mengambang di POJOK KIRI BAWAH (aman dari Live Chat kanan bawah) */}
      {!showWelcomeDoor && (
        <NusantaraAudioFloatingControl isPlaying={isPlaying} onToggle={toggleMusic} />
      )}

      {/* Indikator progres baca tipis 3px (Cyan -> Emas Nusantara) khusus mode Website */}
      <WebsiteScrollProgressBar />

      {/* Garis loading transisi halaman 2px Cyan -> Emas saat berpindah Beranda / Berita / Artikel / Tutorial */}
      <AnimatePresence>
        {pageLoadingBar && (
          <motion.div
            key="page-loading-bar"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 left-0 right-0 h-[2px] origin-left z-[100] bg-gradient-to-r from-cyan-400 via-teal-400 to-[#D4AF37] pointer-events-none"
          />
        )}
      </AnimatePresence>

      <div
        className="relative isolate min-h-screen overflow-x-clip bg-transparent text-slate-800 font-sans selection:bg-cyan-600 selection:text-white"
        style={
          showWelcomeDoor
            ? {
                transform: isDoorOpening ? 'scale(1)' : 'scale(0.96)',
                transition: 'transform 1050ms cubic-bezier(0.77, 0, 0.175, 1)',
                transformOrigin: 'center top',
              }
            : undefined
        }
      >
        {/* Layered Nusantara Batik Ambient Background Canvas (-z-10, pointer-events-none) */}
        <LandingAmbientBackground />

        {/* Primary Top Bar (Dinamis saat di-scroll > 30px) */}
        <header
          className={`sticky top-0 z-40 backdrop-blur-md transition-all duration-300 ${
            isHeaderScrolled
              ? 'bg-white/94 border-b border-sky-200/80 shadow-[0_6px_24px_rgba(11,30,74,0.08)]'
              : 'bg-white/85 border-b border-sky-100/80'
          }`}
        >
          <div
            className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 transition-[height] duration-300 ${
              isHeaderScrolled ? 'h-16' : 'h-20'
            }`}
          >
            {/* Zone 1: Brand Wordmark */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => navigateWebsitePage('beranda')}
                className="flex items-center gap-2.5 pr-2 cursor-pointer"
              >
                <SwarakuLogo size={isHeaderScrolled ? 36 : 40} />
              </button>
            </div>

            {/* Zone 2: Navigation Links */}
            <nav className="hidden lg:flex items-center gap-6 text-[15px] font-medium text-slate-600">
              <button
                type="button"
                onClick={() => navigateWebsitePage('beranda')}
                className={`font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap ${
                  websitePage === 'beranda'
                    ? 'text-cyan-700'
                    : 'text-slate-700 hover:text-cyan-700'
                }`}
              >
                Beranda
              </button>

              <button
                type="button"
                onClick={() => navigateWebsitePage('tentang')}
                className={`font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap ${
                  websitePage === 'tentang'
                    ? 'text-cyan-700'
                    : 'text-slate-700 hover:text-cyan-700'
                }`}
              >
                Tentang Kami
              </button>

              {/* Sub Menu 2: Produk & Paket */}
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdownMenu('tentang_produk')}
                onMouseLeave={() => setOpenDropdownMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdownMenu(
                      openDropdownMenu === 'tentang_produk' ? null : 'tentang_produk'
                    )
                  }
                  aria-expanded={openDropdownMenu === 'tentang_produk'}
                  aria-haspopup="menu"
                  className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap ${
                    websitePage === 'produk' ||
                    websitePage === 'dashboard' ||
                    websitePage === 'peta-suara' ||
                    websitePage === 'paket'
                      ? 'text-cyan-700'
                      : 'text-slate-700 hover:text-cyan-700'
                  }`}
                >
                  <span>Produk &amp; Paket</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      openDropdownMenu === 'tentang_produk'
                        ? 'rotate-180 text-cyan-600'
                        : 'text-slate-400'
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {openDropdownMenu === 'tentang_produk' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                      className="absolute top-full left-0 mt-1 w-80 bg-white rounded-xl shadow-lg border border-slate-200 p-1.5 z-50"
                    >
                      <button
                        type="button"
                        onClick={() => navigateWebsitePage('produk')}
                        className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group ${
                          websitePage === 'produk' ? 'bg-sky-50/80' : ''
                        }`}
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
                          <Layers className="w-4 h-4 text-sky-700" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                            Produk &amp; Modul
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            7 Modul Utama Pemenangan Terpadu
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateWebsitePage('dashboard')}
                        className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group ${
                          websitePage === 'dashboard' ? 'bg-cyan-50/80' : ''
                        }`}
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-100 flex items-center justify-center shrink-0">
                          <BarChart3 className="w-4 h-4 text-cyan-700" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                            Dashboard
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            Simulasi Dashboard Center &amp; Database Voter
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateWebsitePage('peta-suara')}
                        className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group ${
                          websitePage === 'peta-suara' ? 'bg-emerald-50/80' : ''
                        }`}
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                          <MapPin className="w-4 h-4 text-emerald-700" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-emerald-700">
                            Peta Kantong Suara (GIS)
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            Pemetaan Zona Hijau, Kuning &amp; Merah
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateWebsitePage('paket')}
                        className={`w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group ${
                          websitePage === 'paket' ? 'bg-amber-50/70' : ''
                        }`}
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                          <PackageCheck className="w-4 h-4 text-teal-700" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                            Paket Layanan
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            Pilihan Paket Starter, Pro &amp; Enterprise
                          </span>
                        </span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => navigateWebsitePage('kalkulator')}
                className={`font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap ${
                  websitePage === 'kalkulator'
                    ? 'text-cyan-700'
                    : 'text-slate-700 hover:text-cyan-700'
                }`}
              >
                Kalkulator Suara
              </button>

              {/* Sub Menu 3: Informasi (Berita, Artikel, Tutorial) */}
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdownMenu('informasi')}
                onMouseLeave={() => setOpenDropdownMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdownMenu(
                      openDropdownMenu === 'informasi' ? null : 'informasi'
                    )
                  }
                  aria-expanded={openDropdownMenu === 'informasi'}
                  aria-haspopup="menu"
                  className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap ${
                    websitePage === 'berita' ||
                    websitePage === 'artikel' ||
                    websitePage === 'tutorial'
                      ? 'text-cyan-700'
                      : 'text-slate-700 hover:text-cyan-700'
                  }`}
                >
                  <span>Informasi</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      openDropdownMenu === 'informasi'
                        ? 'rotate-180 text-cyan-600'
                        : 'text-slate-400'
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {openDropdownMenu === 'informasi' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                      className="absolute top-full left-0 mt-1 w-72 bg-white rounded-xl shadow-lg border border-slate-200 p-1.5 z-50"
                    >
                      <button
                        type="button"
                        onClick={() => handleNavigateInformasi('berita')}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group"
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                          <Newspaper className="w-4 h-4 text-teal-600" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                            Berita
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            Regulasi KPU, Pemilu &amp; Pilkada
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigateInformasi('artikel')}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group"
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4 text-sky-600" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                            Artikel
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            Langkah Strategis Pemenangan
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigateInformasi('tutorial')}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group"
                      >
                        <span className="mt-0.5 w-8 h-8 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                          <Compass className="w-4 h-4 text-amber-600" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-800 group-hover:text-cyan-700">
                            Tutorial
                          </span>
                          <span className="block text-[11px] text-slate-500 leading-snug">
                            Panduan Lengkap Platform SWARAKU
                          </span>
                        </span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => navigateWebsitePage('faq')}
                className={`font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap ${
                  websitePage === 'faq'
                    ? 'text-cyan-700'
                    : 'text-slate-700 hover:text-cyan-700'
                }`}
              >
                FAQ
              </button>
            </nav>

            {/* Zone 3: Primary Action & Mobile Toggle */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div ref={portalDropdownRef} className="relative">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setOpenDropdownMenu(null);
                    setPortalDropdownOpen((prev) => !prev);
                  }}
                  aria-expanded={portalDropdownOpen}
                  aria-haspopup="menu"
                  className="swaraku-btn-nusantara px-5 py-2.5 text-sm sm:text-[15px] font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 rounded-xl shadow-xs cursor-pointer flex items-center gap-2 whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 shrink-0" />
                  <span>Login Sistem</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      portalDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </motion.button>

                <AnimatePresence>
                  {portalDropdownOpen && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                      className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 z-50"
                    >
                      {portalDropdownItems.map((item) => (
                        <a
                          key={item.mode}
                          role="menuitem"
                          href={item.href}
                          onClick={(e) => handleNavigatePortal(item.mode, e)}
                          className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group"
                        >
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${item.accentClass}`}
                          >
                            {item.icon}
                          </div>
                          <span className="text-[13px] font-semibold text-slate-800 leading-snug group-hover:text-cyan-800 flex-1">
                            {item.label}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </a>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPortalDropdownOpen(false);
                  setMobileMenuOpen(!mobileMenuOpen);
                }}
                className="lg:hidden p-2.5 text-slate-700 hover:text-cyan-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                aria-label="Menu Navigasi"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Dropdown */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1.5 shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => navigateWebsitePage('beranda')}
                  className={`w-full text-left py-2.5 px-3.5 text-base font-bold rounded-xl transition-colors ${
                    websitePage === 'beranda'
                      ? 'text-cyan-900 bg-cyan-50/80'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Beranda
                </button>
                <button
                  type="button"
                  onClick={() => navigateWebsitePage('tentang')}
                  className={`w-full text-left py-2.5 px-3.5 text-base font-semibold rounded-xl transition-colors ${
                    websitePage === 'tentang'
                      ? 'text-cyan-900 bg-cyan-50/80'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Tentang Kami
                </button>
                <div className="pt-1 pb-1 px-2 border-y border-slate-100 space-y-0.5">
                  <p className="px-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Produk &amp; Paket
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateWebsitePage('produk')}
                    className={`w-full text-left py-2 px-2.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-2.5 ${
                      websitePage === 'produk'
                        ? 'text-cyan-900 bg-sky-50 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Layers className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>Produk &amp; Modul</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateWebsitePage('dashboard')}
                    className={`w-full text-left py-2 px-2.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-2.5 ${
                      websitePage === 'dashboard'
                        ? 'text-cyan-900 bg-cyan-50 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <BarChart3 className="w-4 h-4 text-cyan-700 shrink-0" />
                    <span>Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateWebsitePage('peta-suara')}
                    className={`w-full text-left py-2 px-2.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-2.5 ${
                      websitePage === 'peta-suara'
                        ? 'text-emerald-900 bg-emerald-50 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>Peta Kantong Suara (GIS)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateWebsitePage('paket')}
                    className={`w-full text-left py-2 px-2.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-2.5 ${
                      websitePage === 'paket'
                        ? 'text-cyan-900 bg-amber-50/70 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <PackageCheck className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>Paket Layanan</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => navigateWebsitePage('kalkulator')}
                  className={`w-full text-left py-2.5 px-3.5 text-base font-medium rounded-xl transition-colors ${
                    websitePage === 'kalkulator'
                      ? 'text-cyan-900 bg-cyan-50/80 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Kalkulator Suara
                </button>
                <div className="pt-1 pb-1 px-2 border-y border-slate-100 space-y-0.5">
                  <p className="px-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Informasi
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNavigateInformasi('berita')}
                    className="w-full text-left py-2 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2.5"
                  >
                    <Newspaper className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Berita</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateInformasi('artikel')}
                    className="w-full text-left py-2 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2.5"
                  >
                    <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>Artikel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateInformasi('tutorial')}
                    className="w-full text-left py-2 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2.5"
                  >
                    <Compass className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Tutorial</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => navigateWebsitePage('faq')}
                  className={`w-full text-left py-2.5 px-3.5 text-base font-medium rounded-xl transition-colors ${
                    websitePage === 'faq'
                      ? 'text-cyan-900 bg-cyan-50/80 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  FAQ
                </button>

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setMobilePortalDropdownOpen((prev) => !prev)}
                    aria-expanded={mobilePortalDropdownOpen}
                    className="w-full py-3 px-4 text-center text-sm font-bold text-white bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 rounded-xl shadow-xs cursor-pointer flex items-center justify-center gap-2"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>Login Sistem</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        mobilePortalDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {mobilePortalDropdownOpen && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-1.5 space-y-1">
                      {portalDropdownItems.map((item) => (
                        <a
                          key={item.mode}
                          href={item.href}
                          onClick={(e) => handleNavigatePortal(item.mode, e)}
                          className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-white border border-slate-100 hover:border-cyan-200 transition-colors"
                        >
                          <div
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${item.accentClass}`}
                          >
                            {item.icon}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 leading-snug flex-1">
                            {item.label}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        {websitePage === 'tentang' ? (
          <TentangKamiPage
            onBackHome={() => navigateWebsitePage('beranda')}
            onExploreProduk={() => navigateWebsitePage('produk')}
            onViewPackages={() => navigateWebsitePage('paket')}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage === 'produk' ? (
          <ProdukModulPage
            onBackHome={() => navigateWebsitePage('beranda')}
            onSelectProductPage={(p) => navigateWebsitePage(p)}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage === 'dashboard' ? (
          <DashboardShowcasePage
            onBackHome={() => navigateWebsitePage('beranda')}
            onViewPackages={() => navigateWebsitePage('paket')}
            onSelectProductPage={(p) => navigateWebsitePage(p)}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage === 'peta-suara' ? (
          <PetaSuaraGisPage
            onBackHome={() => navigateWebsitePage('beranda')}
            onSelectProductPage={(p) => navigateWebsitePage(p)}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage === 'paket' ? (
          <PaketLayananPage
            onBackHome={() => navigateWebsitePage('beranda')}
            onSelectProductPage={(p) => navigateWebsitePage(p)}
            onSelectKalkulator={() => navigateWebsitePage('kalkulator')}
            onConsultPackage={(pkgName) => {
              setFormData((prev) => ({ ...prev, kontestasi: pkgName }));
              scrollToSection('inquire');
            }}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage === 'kalkulator' ? (
          <KalkulatorSuaraPage
            calcLevel={calcLevel}
            calcDptTotal={calcDptTotal}
            calcTargetKursi={calcTargetKursi}
            calcSafetyMargin={calcSafetyMargin}
            onChangeLevel={handleCalcLevelChange}
            onChangeDptTotal={setCalcDptTotal}
            onChangeTargetKursi={setCalcTargetKursi}
            onChangeSafetyMargin={setCalcSafetyMargin}
            onBackHome={() => navigateWebsitePage('beranda')}
            onViewPackages={() => navigateWebsitePage('paket')}
            onConsultSimulation={({ kontestasi, estimasiDpt }) => {
              setFormData((prev) => ({
                ...prev,
                kontestasi,
                estimasiDpt,
              }));
              scrollToSection('inquire');
            }}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage === 'faq' ? (
          <FaqDedicatedPage
            onBackHome={() => navigateWebsitePage('beranda')}
            onOpenConsultation={() => scrollToSection('inquire')}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : websitePage !== 'beranda' ? (
          <InformasiDedicatedPage
            db={db}
            activeTab={websitePage}
            onSelectTab={(tab) => navigateWebsitePage(tab)}
            onBackHome={() => navigateWebsitePage('beranda')}
            onOpenLogin={() => setLoginModalOpen(true)}
          />
        ) : (
        <>
        {/* 1. HERO SECTION */}
        <section
          id="hero"
          className="relative z-10 overflow-x-hidden pt-14 pb-20 md:pt-24 md:pb-28 bg-gradient-to-b from-[#F9FBFF]/40 via-[#EDF4FF]/25 to-white/35 border-b border-sky-100/60"
        >
          <div id="beranda" className="absolute -top-24 pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
              {/* Left Column: Focused Proposition */}
              <div className="lg:col-span-7 space-y-6">
                <ScrollRevealBidirectional variant="fade-up-hero" delayMs={0} durationMs={680}>
                  <p className="text-sm sm:text-base font-semibold text-teal-700 tracking-tight">
                    Platform Digital Tim Pemenangan
                  </p>
                </ScrollRevealBidirectional>

                <ScrollRevealBidirectional variant="fade-up-hero" delayMs={90} durationMs={720}>
                  <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-slate-900 tracking-tight leading-[1.12] text-balance">
                    Beralihlah ke Sistem Digital yang Lebih Akurat dan Terukur.
                  </h1>
                </ScrollRevealBidirectional>

                <ScrollRevealBidirectional variant="fade-up-hero" delayMs={180} durationMs={720}>
                  <p className="text-base sm:text-lg lg:text-[19px] text-slate-600 leading-relaxed max-w-2xl">
                    SWARAKU mengintegrasikan seluruh kebutuhan pemenangan dalam satu platform:
                    Verifikasi DPT KPU otomatis, Pemindaian e-KTP berbasis kamera smartphone,
                    Distribusi pesan WhatsApp secara massal dan personal, pemetaan basis suara secara
                    real-time, serta rekapitulasi cepat hasil C1 Plano langsung dari lokasi TPS.
                  </p>
                </ScrollRevealBidirectional>

                {/* 2 Tombol Aksi */}
                <ScrollRevealBidirectional variant="fade-up-hero" delayMs={270} durationMs={700}>
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setLoginModalOpen(true)}
                    className="swaraku-btn-nusantara px-8 py-4 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-base rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <LogIn className="w-5 h-5" />
                    <span>Login Sistem</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => scrollToSection('inquire')}
                    className="swaraku-btn-nusantara px-7 py-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 hover:border-cyan-400/70 font-bold text-base rounded-xl shadow-2xs cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <MessageSquare className="w-5 h-5 text-teal-700" />
                    <span>Jadwalkan Demo</span>
                  </motion.button>
                </div>
                </ScrollRevealBidirectional>

                {/* Minimalist Contestation & Trust Row */}
                <ScrollRevealBidirectional variant="fade-up-hero" delayMs={340} durationMs={680}>
                <div className="pt-6 border-t border-slate-200 space-y-3.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-500 font-medium">
                    <span className="text-slate-800 font-semibold">Digunakan untuk:</span>
                    <span>DPR RI</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>DPRD Provinsi</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>DPRD Kab/Kota</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>Pilkada</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Sesuai Regulasi KPU &amp; UU PDP</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-cyan-600 shrink-0" />
                      <span>Tabulasi C1 Plano Akurat</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Radio className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>Dukungan Mode Offline TPS</span>
                    </div>
                  </div>
                </div>
                </ScrollRevealBidirectional>
              </div>

              {/* Right Column: Visual Product Showcase Card */}
              <ScrollRevealBidirectional
                variant="zoom-fade"
                delayMs={180}
                durationMs={760}
                className="lg:col-span-5"
              >
                <div className="rounded-2xl border border-sky-200/80 shadow-[0_20px_50px_-14px_rgba(11,30,74,0.16)] overflow-hidden">
                  <SwarakuOrbPreviewBox />
                </div>
              </ScrollRevealBidirectional>
            </div>
          </div>
        </section>

        {/* Proof of Value Bar */}
        <section className="relative z-10 overflow-x-hidden bg-white/50 backdrop-blur-[2px] py-12 border-b border-sky-100/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { value: '100%', label: 'Data DPT KPU Terenkripsi' },
                { value: '< 2 Detik', label: 'Baca e-KTP Otomatis' },
                { value: '99,8%', label: 'Akurasi Verifikasi C1 Plano' },
                { value: '24 / 7', label: 'Pantauan Pusat Komando' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-mono tabular-nums">
                    <AnimatedNumberCounter textValue={stat.value} durationMs={1250} />
                  </div>
                  <div className="text-sm sm:text-base text-slate-600 mt-1.5 font-medium">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* VIDEO PROFIL RESMI SWARAKU (Google Drive Embed + Auto-Pause Musik) */}
        <BerandaVideoSection
          isMusicPlaying={isPlaying}
          onPauseMusic={stopMusic}
          onResumeMusic={() => void startMusic({ resetToStart: false })}
          onOpenDashboard={() => navigateWebsitePage('dashboard')}
        />

        {/* JELAJAHI EKOSISTEM SWARAKU — 1-Klik ke Seluruh Halaman Khusus SPA */}
        <section
          id="ekosistem"
          className="relative z-10 overflow-x-hidden py-20 md:py-24 bg-gradient-to-b from-white/45 via-[#F4F8FF]/55 to-white/45 border-b border-sky-100/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto space-y-3.5"
            >
              <NusantaraSectionBadge>Navigasi Ekosistem</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight text-balance">
                Jelajahi Ekosistem SWARAKU
              </h2>
              <NusantaraTitleDivider />
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Seluruh modul, simulasi data, pemetaan wilayah GIS, kalkulator suara, hingga pusat
                regulasi tersedia pada halaman khusus yang cepat dan fokus.
              </p>
            </ScrollRevealBidirectional>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  page: "tentang" as WebsitePageKey,
                  title: "Tentang Kami",
                  badge: "Profil & RBAC",
                  desc: "4 pilar keunggulan, 4 platform terintegrasi, arsitektur 6 tingkat peran, serta komitmen NDA & UU PDP.",
                  icon: ShieldCheck,
                  iconClass: "bg-[#0B1E4A] text-[#F4D675]",
                  borderHover: "hover:border-[#D4AF37]/70",
                  accent: "from-[#0B1E4A] via-[#17326B] to-[#D4AF37]",
                },
                {
                  page: "produk" as WebsitePageKey,
                  title: "Produk & Modul",
                  badge: "7 Modul Utama",
                  desc: "Rangkaian lengkap modul operasional lapangan hingga komparasi metode manual vs SWARAKU.",
                  icon: Layers,
                  iconClass: "bg-sky-100 text-sky-800",
                  borderHover: "hover:border-sky-300",
                  accent: "from-[#0C2D57] to-[#0284C7]",
                },
                {
                  page: "dashboard" as WebsitePageKey,
                  title: "Dashboard Center",
                  badge: "Simulasi Interaktif",
                  desc: "Uji tampilan Dashboard Center Result Utama dan filter Database Voter & Relawan (100% data dummy).",
                  icon: BarChart3,
                  iconClass: "bg-cyan-100 text-cyan-800",
                  borderHover: "hover:border-cyan-400",
                  accent: "from-[#071B2C] to-[#0F4C5C]",
                },
                {
                  page: "peta-suara" as WebsitePageKey,
                  title: "Peta Kantong Suara (GIS)",
                  badge: "Geospasial Interaktif",
                  desc: "Eksplorasi sebaran Zona Hijau, Kuning, dan Merah pada 12 kecamatan dengan mode Peta Panas (Heatmap).",
                  icon: MapPin,
                  iconClass: "bg-emerald-100 text-emerald-800",
                  borderHover: "hover:border-emerald-400",
                  accent: "from-[#064E3B] to-[#0E7490]",
                },
                {
                  page: "paket" as WebsitePageKey,
                  title: "Paket Layanan",
                  badge: "Starter • Pro • Enterprise",
                  desc: "Bandingkan seluruh fitur pada matriks cakupan paket layanan sesuai skala kontestasi Dapil Anda.",
                  icon: PackageCheck,
                  iconClass: "bg-amber-100 text-amber-800",
                  borderHover: "hover:border-amber-300",
                  accent: "from-[#0B1E4A] to-[#D4AF37]",
                },
                {
                  page: "kalkulator" as WebsitePageKey,
                  title: "Kalkulator Suara",
                  badge: "Simulator Dapil",
                  desc: "Hitung proyeksi target suara aman, saksi TPS utama/cadangan, relawan kader, dan sasaran WA Blast.",
                  icon: Calculator,
                  iconClass: "bg-indigo-100 text-indigo-800",
                  borderHover: "hover:border-indigo-300",
                  accent: "from-[#0C4A6E] to-[#0891B2]",
                },
                {
                  page: "berita" as WebsitePageKey,
                  title: "Berita & Regulasi",
                  badge: "PKPU & UU PDP",
                  desc: "Kumpulan berita resmi regulasi KPU, tahapan Pemilu/Pilkada, serta dokumen PDF acuan hukum.",
                  icon: Newspaper,
                  iconClass: "bg-teal-100 text-teal-800",
                  borderHover: "hover:border-teal-300",
                  accent: "from-[#0B1E4A] to-[#B89124]",
                },
                {
                  page: "artikel" as WebsitePageKey,
                  title: "Artikel & Tutorial",
                  badge: "Panduan Strategis",
                  desc: "Langkah strategis pemenangan lapangan, manajemen relawan, analisis data, dan panduan platform.",
                  icon: BookOpen,
                  iconClass: "bg-emerald-50 text-emerald-700",
                  borderHover: "hover:border-emerald-300",
                  accent: "from-[#064E3B] to-[#0D9488]",
                },
                {
                  page: "faq" as WebsitePageKey,
                  title: "FAQ & Bantuan",
                  badge: "11 Jawaban Lengkap",
                  desc: "Jawaban cepat seputar aktivasi sistem, akses relawan, Offline Sync, keamanan data, dan dukungan teknis.",
                  icon: MessageSquare,
                  iconClass: "bg-slate-100 text-slate-800",
                  borderHover: "hover:border-slate-300",
                  accent: "from-slate-700 to-cyan-700",
                },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <ScrollRevealBidirectional
                    key={card.page}
                    variant="card-scale"
                    delayMs={idx * 45}
                    durationMs={620}
                    className="h-full"
                  >
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage(card.page)}
                      className={`group text-left w-full h-full relative overflow-hidden bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer ${card.borderHover}`}
                    >
                      <NusantaraCardAccent
                        variant={idx % 2 === 0 ? "kawung" : "sulur"}
                        accentClass={`bg-gradient-to-r ${card.accent}`}
                      />
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${card.iconClass}`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                            {card.badge}
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-cyan-800 transition-colors">
                          {card.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-800 group-hover:translate-x-1 transition-transform">
                        <span>Buka Halaman</span>
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </button>
                  </ScrollRevealBidirectional>
                );
              })}
            </div>
          </div>
        </section>

        <NusantaraSectionDivider />

        {/* 6. INQUIRE PRODUCT & CONTACT FORM */}
        <section id="inquire" className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-white/40 via-[#F9FBFF]/35 to-[#EDF4FF]/28">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left Column: Inquiry Info */}
              <ScrollRevealBidirectional
                variant="slide-left"
                durationMs={720}
                className="lg:col-span-5 space-y-6"
              >
                <NusantaraSectionBadge>Formulir Konsultasi Resmi SWARAKU</NusantaraSectionBadge>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight text-balance">
                  Konsultasikan Kebutuhan Pemenangan Anda Sekarang
                </h2>
                <NusantaraTitleDivider align="left" />
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                  Dapatkan proposal penawaran resmi, jadwal presentasi online maupun tatap muka
                  bersama tim konsultan, serta akses uji coba sistem tanpa komitmen.
                </p>

                <div className="space-y-5 pt-2">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center shrink-0 mt-0.5">
                      <PhoneCall className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Hotline Konsultasi Cepat:
                      </div>
                      <a
                        href="https://wa.me/6287886717797"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base font-mono text-cyan-800 font-bold hover:underline block mt-0.5"
                      >
                        +62 878-8671-7797
                      </a>
                      <div className="text-sm text-slate-500 mt-0.5">
                        Tersedia via Telepon &amp; WhatsApp 24/7 (087886717797)
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Proposal &amp; Spesifikasi Teknis:
                      </div>
                      <div className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                        Dokumen rincian sistem, NDA kerahasiaan data, dan skema implementasi siap
                        kirim.
                      </div>
                      <button
                        type="button"
                        onClick={() => setProposalModalOpen(true)}
                        className="mt-1.5 text-sm text-cyan-700 font-bold hover:underline flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Lihat Ringkasan Proposal Teknis SWARAKU</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Jaminan Kerahasiaan Data (NDA):
                      </div>
                      <div className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                        Seluruh data pemilih, strategi pemenangan, dan struktur saksi TPS dijamin
                        kerahasiaannya dengan perjanjian tertulis resmi.
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollRevealBidirectional>

              {/* Right Column: Interactive Form */}
              <ScrollRevealBidirectional
                variant="slide-right"
                delayMs={80}
                durationMs={720}
                className="lg:col-span-7 bg-slate-50 p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs"
              >
                {formSubmitted ? (
                  <div className="space-y-6 text-center py-8">
                    <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                      <Check className="w-9 h-9" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-extrabold text-slate-900">
                        Permintaan Inquire Berhasil Diterima!
                      </h3>
                      <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto">
                        Terima kasih Bpk/Ibu <strong>{formData.nama}</strong>. Tiket konsultasi
                        Anda telah diterbitkan dengan nomor referensi:
                      </p>
                      <div className="inline-block py-2 px-5 bg-white border border-slate-300 rounded-xl text-base font-mono font-bold text-cyan-800">
                        {inquiryTicketId}
                      </div>
                    </div>

                    <div className="p-5 bg-white rounded-xl border border-slate-200 text-left text-sm space-y-2 max-w-md mx-auto">
                      <div>
                        <strong>Wilayah:</strong> {formData.dapil || 'Belum diisi'}
                      </div>
                      <div>
                        <strong>Paket / Kontestasi:</strong> {formData.kontestasi}
                      </div>
                      <div>
                        <strong>Partai / Paslon:</strong> {formData.partai || 'Belum diisi'}
                      </div>
                      <div>
                        <strong>Estimasi DPT:</strong> {formData.estimasiDpt || 'Belum diisi'}
                      </div>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                      <a
                        href={generateWhatsAppMessage()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-2"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Buka Chat WhatsApp Konsultan Sekarang</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setFormSubmitted(false)}
                        className="w-full sm:w-auto px-5 py-3.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-sm rounded-xl transition-colors cursor-pointer"
                      >
                        Kirim Inquire Lainnya
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-5">
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 pb-3 border-b border-slate-200">
                      Lengkapi Data Inquire Caleg / Paslon
                    </h3>
                    {inquiryError && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 font-medium">
                        {inquiryError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                          Nama Lengkap Caleg / Tim Sukses *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.nama}
                          onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                          placeholder="H. Bambang Hartono, S.E."
                          className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                          Nomor WhatsApp Aktif *
                        </label>
                        <input
                          type="tel"
                          required
                          value={formData.noHp}
                          onChange={(e) => setFormData({ ...formData, noHp: e.target.value })}
                          placeholder="087886717797"
                          className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                          Pilihan Paket Layanan / Tingkat Kontestasi *
                        </label>
                        <select
                          value={formData.kontestasi}
                          onChange={(e) => setFormData({ ...formData, kontestasi: e.target.value })}
                          className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 font-medium focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                        >
                          <option value="Paket Starter">
                            Paket Starter - Caleg DPRD Kab/Kota
                          </option>
                          <option value="Paket Pro">
                            Paket Pro - DPRD Provinsi, DPR RI, Bupati/Walikota
                          </option>
                          <option value="Paket Enterprise">
                            Paket Enterprise - Gubernur, Partai, Multi-Wilayah
                          </option>
                          <option value="DPRD Kabupaten/Kota">DPRD Kabupaten/Kota</option>
                          <option value="DPRD Provinsi">DPRD Provinsi</option>
                          <option value="DPR RI">DPR RI</option>
                          <option value="Pilkada Bupati/Walikota">Pilkada Bupati / Walikota</option>
                          <option value="Pilkada Gubernur">Pilkada Gubernur</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                          Partai Politik / Nomor Urut / Koalisi
                        </label>
                        <input
                          type="text"
                          value={formData.partai}
                          onChange={(e) => setFormData({ ...formData, partai: e.target.value })}
                          placeholder="No. Urut 1 / Koalisi Bersama"
                          className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                          Wilayah Tugas (Kota / Kecamatan / Kelurahan) *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.dapil}
                          onChange={(e) => setFormData({ ...formData, dapil: e.target.value })}
                          placeholder="Contoh: Jakarta Utara (Kec. Penjaringan, Tanjung Priok)"
                          className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">
                          Estimasi DPT / Jumlah TPS
                        </label>
                        <input
                          type="text"
                          value={formData.estimasiDpt}
                          onChange={(e) =>
                            setFormData({ ...formData, estimasiDpt: e.target.value })
                          }
                          placeholder="~180.000 Pemilih (650 TPS)"
                          className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1.5">
                        Catatan Tambahan / Kebutuhan Khusus
                      </label>
                      <textarea
                        rows={3}
                        value={formData.catatan}
                        onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
                        placeholder="Kebutuhan pelatihan saksi dan migrasi data relawan lapangan..."
                        className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-cyan-500 focus:outline-hidden"
                      />
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <motion.button
                        type="submit"
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        className="swaraku-btn-nusantara w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-sm sm:text-base rounded-xl shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        <span>Kirim Permintaan Inquire &amp; Penawaran</span>
                      </motion.button>

                      <a
                        href={generateWhatsAppMessage()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-emerald-700 font-bold hover:underline flex items-center gap-1.5 py-2"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Langsung Chat via WhatsApp Konsultan</span>
                      </a>
                    </div>
                  </form>
                )}
              </ScrollRevealBidirectional>
            </div>
          </div>
        </section>

        </>
        )}

        {/* FOOTER */}
        <footer className="relative z-10 overflow-x-hidden bg-slate-900 text-slate-400 border-t border-slate-800 text-sm">
          <NusantaraRibbonBar />
          <ScrollRevealBidirectional variant="direction-fade" durationMs={700}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-1.5 rounded-xl shadow-xs">
                    <img
                      src={APP_IMAGES.swarakuOfficialLogo || '/images/swaraku_logo.png'}
                      alt="SWARAKU Logo"
                      className="w-10 h-10 object-contain"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-black text-white tracking-[0.18em] text-lg leading-tight">
                      SWARAKU
                    </span>
                    <span className="text-xs text-cyan-400 font-semibold tracking-wider uppercase">
                      Platform Pemenangan
                    </span>
                  </div>
                </div>
                <p className="text-slate-400 leading-relaxed text-sm">
                  Sistem kerja digital untuk tim sukses, pengelolaan relawan, dan pengawalan suara
                  TPS bagi Calon Legislatif dan Pilkada di seluruh Indonesia.
                </p>
              </div>

              <div>
                <div className="font-bold text-white mb-3.5 text-sm uppercase tracking-wider">
                  Modul Sistem
                </div>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('produk')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      Produk &amp; Modul Utama
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('dashboard')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      Simulasi Dashboard Center
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('peta-suara')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      Peta Kantong Suara (GIS)
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('kalkulator')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      Kalkulator Suara &amp; Saksi
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('faq')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      FAQ &amp; Pusat Bantuan
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <div className="font-bold text-white mb-3.5 text-sm uppercase tracking-wider">
                  Kontestasi
                </div>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('paket')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      DPRD Kabupaten / Kota
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('paket')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      DPRD Provinsi
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('paket')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      DPR RI
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('paket')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      Pilkada Bupati &amp; Walikota
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateWebsitePage('paket')}
                      className="hover:text-white transition-colors cursor-pointer text-left"
                    >
                      Pilkada Gubernur
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <div className="font-bold text-white mb-3.5 text-sm uppercase tracking-wider">
                  Akses Langsung
                </div>
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className="swaraku-btn-nusantara w-full py-3 px-4 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 text-sm"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login Sistem</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('inquire')}
                    className="swaraku-btn-nusantara w-full py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl transition-colors cursor-pointer text-center block text-sm"
                  >
                    Jadwalkan Demo &amp; Penawaran
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span>&copy; 2026 SWARAKU &middot; Hak Cipta Dilindungi Undang-Undang.</span>
                <span>&middot;</span>
                <a
                  href="https://swaraku.online"
                  className="text-cyan-400 hover:text-cyan-300 font-mono font-semibold transition-colors"
                >
                  https://swaraku.online
                </a>
              </div>
              <div className="flex items-center gap-4">
                <span>Keamanan SSL 256-Bit</span>
                <span>&middot;</span>
                <span>Kepatuhan KPU</span>
                <span>&middot;</span>
                <span>UU PDP</span>
              </div>
            </div>
          </div>
          </ScrollRevealBidirectional>
        </footer>

        {/* Modal: Ringkasan Proposal Teknis */}
        <AnimatePresence>
          {proposalModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 space-y-5 border border-slate-200 shadow-2xl"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={APP_IMAGES.swarakuOfficialLogo || '/images/swaraku_logo.png'}
                      alt="SWARAKU"
                      className="w-8 h-8 object-contain rounded-lg bg-white border border-slate-100"
                    />
                    <h3 className="font-bold text-slate-900 text-lg">
                      Spesifikasi Proposal SWARAKU
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProposalModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 text-xl cursor-pointer font-bold"
                  >
                    &times;
                  </button>
                </div>

                <div className="space-y-3.5 text-sm text-slate-700 max-h-80 overflow-y-auto pr-1 leading-relaxed">
                  <p>Dokumen proposal teknis SWARAKU mencakup:</p>
                  <ul className="space-y-2 list-disc list-inside text-slate-600">
                    <li>Server tangguh yang siap menampung lonjakan akses saat hari pencoblosan</li>
                    <li>Enkripsi data NIK &amp; e-KTP sesuai UU Perlindungan Data Pribadi</li>
                    <li>SOP pelatihan saksi TPS dan verifikasi foto C1 Plano</li>
                    <li>Protokol WhatsApp Blast dengan pengaturan jeda kirim aman anti-blokir</li>
                    <li>
                      Perjanjian Kerahasiaan Data (Non-Disclosure Agreement / NDA) resmi bermaterai
                    </li>
                  </ul>
                  <div className="p-3.5 bg-cyan-50 rounded-xl text-cyan-800 text-sm font-medium">
                    Untuk mendapatkan proposal PDF lengkap dengan kop surat dan rincian penawaran
                    resmi, silakan kirimkan data melalui formulir Inquire atau hubungi WhatsApp
                    konsultan kami.
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setProposalModalOpen(false)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProposalModalOpen(false);
                      scrollToSection('inquire');
                    }}
                    className="px-5 py-2.5 bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-sm rounded-xl cursor-pointer"
                  >
                    Isi Form Inquire
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal: Preview Gambar Layar Penuh */}
        <AnimatePresence>
          {selectedPreviewImage && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
              onClick={() => setSelectedPreviewImage(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden border border-slate-200 shadow-2xl flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-5 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-cyan-700 uppercase tracking-wider">
                      {selectedPreviewImage.tag}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedPreviewImage.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPreviewImage(null)}
                    className="text-slate-400 hover:text-slate-600 text-2xl font-bold cursor-pointer p-1"
                  >
                    &times;
                  </button>
                </div>
                <div className="p-4 bg-slate-100 overflow-auto flex items-center justify-center max-h-[60vh]">
                  <img
                    src={selectedPreviewImage.url}
                    alt={selectedPreviewImage.title}
                    className="max-h-[55vh] w-auto rounded-lg shadow-md object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-5 bg-white border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                    {selectedPreviewImage.desc}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPreviewImage(null);
                      scrollToSection('inquire');
                    }}
                    className="px-5 py-3 bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-sm rounded-xl whitespace-nowrap cursor-pointer shadow-xs"
                  >
                    Jadwalkan Demo
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        {/* Modal: Pilih Platform Login Sistem */}
        <AnimatePresence>
          {loginModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLoginModalOpen(false)}
              className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="login-sistem-modal-title"
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.18, ease: EASE_SMOOTH }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-slate-200 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center shrink-0">
                      <LogIn className="w-5 h-5 text-teal-700" />
                    </div>
                    <div className="min-w-0">
                      <h3
                        id="login-sistem-modal-title"
                        className="font-bold text-slate-900 text-base sm:text-lg leading-tight"
                      >
                        Login Sistem SWARAKU
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Pilih platform sesuai peran akun Anda
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(false)}
                    aria-label="Tutup popup Login Sistem"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {portalDropdownItems.map((item) => (
                    <a
                      key={item.mode}
                      href={item.href}
                      onClick={(e) => handleNavigatePortal(item.mode, e)}
                      className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-cyan-300 transition-all cursor-pointer group"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.accentClass}`}
                      >
                        {item.icon}
                      </div>
                      <span className="text-sm font-semibold text-slate-800 leading-snug group-hover:text-cyan-800 flex-1">
                        {item.label}
                      </span>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </a>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
};
