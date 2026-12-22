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
import { LandingVoiceMapPreview } from './LandingVoiceMapPreview';
import { SwarakuEcosystemHierarchySection } from './SwarakuEcosystemHierarchySection';
import { LandingAmbientBackground } from './LandingAmbientBackground';
import { SwarakuOrbPreviewBox } from './SwarakuOrbPreviewBox';
import { LandingFaqSection } from './LandingFaqSection';
import {
  InformasiDedicatedPage,
  InformasiTeaserSection,
  type InformasiDedicatedTab,
  type WebsitePageKey,
} from './InformasiDedicatedPage';
import {
  DashboardShowcasePage,
  DashboardPreviewBanner,
} from './DashboardShowcasePage';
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
    if (raw === 'dashboard' || raw === 'berita' || raw === 'artikel' || raw === 'tutorial') {
      return raw;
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
    }, 320);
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
  const { isPlaying, startMusic, toggleMusic } = useNusantaraGamelanAudio();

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
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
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
                onClick={() => {
                  setOpenDropdownMenu(null);
                  scrollToSection('beranda');
                }}
                className="text-slate-800 hover:text-cyan-700 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
              >
                Beranda
              </button>

              {/* Sub Menu 1: Tentang Kami */}
              <div
                className="relative"
                onMouseEnter={() => setOpenDropdownMenu('tentang_kami')}
                onMouseLeave={() => setOpenDropdownMenu(null)}
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdownMenu(
                      openDropdownMenu === 'tentang_kami' ? null : 'tentang_kami'
                    )
                  }
                  className="flex items-center gap-1.5 text-slate-700 hover:text-cyan-700 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
                >
                  <span>Tentang Kami</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      openDropdownMenu === 'tentang_kami'
                        ? 'rotate-180 text-cyan-600'
                        : 'text-slate-400'
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {openDropdownMenu === 'tentang_kami' && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                      className="absolute top-full left-0 mt-1 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          scrollToSection('profil-swaraku');
                          setOpenDropdownMenu(null);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm font-semibold text-slate-800 hover:text-cyan-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Profil SWARAKU
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          scrollToSection('komparasi');
                          setOpenDropdownMenu(null);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-cyan-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Keunggulan Sistem
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          scrollToSection('struktur-komando');
                          setOpenDropdownMenu(null);
                        }}
                        className="w-full text-left px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-cyan-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        Struktur Komando
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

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
                  className="flex items-center gap-1.5 text-slate-700 hover:text-cyan-700 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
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
                      className="absolute top-full left-0 mt-1 w-76 bg-white rounded-xl shadow-lg border border-slate-200 p-1.5 z-50"
                    >
                      <button
                        type="button"
                        onClick={() => navigateWebsitePage('dashboard')}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group"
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
                        onClick={() => {
                          setOpenDropdownMenu(null);
                          scrollToSection('fitur');
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group"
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
                        onClick={() => {
                          setOpenDropdownMenu(null);
                          scrollToSection('paket');
                        }}
                        className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 group"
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
                onClick={() => {
                  setOpenDropdownMenu(null);
                  scrollToSection('kalkulator');
                }}
                className="hover:text-cyan-700 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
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
                  className="flex items-center gap-1.5 text-slate-700 hover:text-cyan-700 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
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
                onClick={() => {
                  setOpenDropdownMenu(null);
                  scrollToSection('faq');
                }}
                className="hover:text-cyan-700 font-semibold transition-colors cursor-pointer px-2 py-1.5 whitespace-nowrap"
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
                  onClick={() => {
                    scrollToSection('beranda');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2.5 px-3.5 text-base font-bold text-cyan-900 bg-cyan-50/60 rounded-xl transition-colors"
                >
                  Beranda
                </button>
                <button
                  type="button"
                  onClick={() => {
                    scrollToSection('profil-swaraku');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2.5 px-3.5 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Apa itu SWARAKU?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    scrollToSection('komparasi');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2.5 px-3.5 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Keunggulan Sistem
                </button>
                <div className="pt-1 pb-1 px-2 border-y border-slate-100 space-y-0.5">
                  <p className="px-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Produk &amp; Paket
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateWebsitePage('dashboard')}
                    className="w-full text-left py-2 px-2.5 text-sm font-semibold text-cyan-800 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2.5"
                  >
                    <BarChart3 className="w-4 h-4 text-cyan-700 shrink-0" />
                    <span>Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      scrollToSection('fitur');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left py-2 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2.5"
                  >
                    <Layers className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>Produk &amp; Modul</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      scrollToSection('paket');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-left py-2 px-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-2.5"
                  >
                    <PackageCheck className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>Paket Layanan</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    scrollToSection('struktur-komando');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2.5 px-3.5 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Struktur Komando
                </button>
                <button
                  type="button"
                  onClick={() => {
                    scrollToSection('kalkulator');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2.5 px-3.5 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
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
                  onClick={() => {
                    scrollToSection('faq');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2.5 px-3.5 text-base font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition-colors"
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

        {websitePage === 'dashboard' ? (
          <DashboardShowcasePage
            onBackHome={() => navigateWebsitePage('beranda')}
            onViewPackages={() => scrollToSection('paket')}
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

        {/* Profil SWARAKU: Apa itu SWARAKU? */}
        <section
          id="profil-swaraku"
          className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-white/35 via-[#EDF4FF]/28 to-[#F8FAFC]/40 border-b border-sky-100/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Section Header */}
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto space-y-4"
            >
              <NusantaraSectionBadge>Profil Platform</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight text-balance">
                Apa itu SWARAKU?
              </h2>
              <NusantaraTitleDivider />
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                SWARAKU adalah platform digital terpadu yang dirancang khusus untuk mengoptimalkan
                kinerja tim pemenangan. Seluruh basis data pemilih, koordinasi relawan, hingga
                pengawalan suara di TPS terintegrasi rapi dalam satu sistem—menjadikan setiap
                langkah di lapangan lebih terarah dan terukur.
              </p>

              {/* Interactive Profile Tabs */}
              <div className="pt-3 inline-flex flex-wrap justify-center gap-1.5 p-1.5 bg-slate-100 rounded-xl border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setActiveProfileTab('definisi')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    activeProfileTab === 'definisi'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  1. Pengenalan Sistem
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProfileTab('pilar')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    activeProfileTab === 'pilar'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  2. 4 Pilar Keunggulan
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProfileTab('alur')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    activeProfileTab === 'alur'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3. Alur Kerja Lapangan
                </button>
              </div>
            </ScrollRevealBidirectional>

            {/* Main Profile Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left: Clean Brand Summary Card */}
              <ScrollRevealBidirectional
                variant="slide-left"
                durationMs={720}
                className="lg:col-span-5 flex flex-col items-center"
              >
                <div className="w-full max-w-md bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-5 text-center">
                  <div className="flex justify-center">
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 inline-flex items-center justify-center">
                      <SwarakuLogo variant="full" size={88} showSubtitle={true} />
                    </div>
                  </div>

                  {/* Minimalist Contestation Line */}
                  <div className="flex flex-wrap justify-center items-center gap-x-2.5 gap-y-1 text-sm font-semibold text-slate-600 pt-1">
                    <span>DPR RI</span>
                    <span className="text-slate-300" aria-hidden="true">
                      /
                    </span>
                    <span>DPRD Provinsi</span>
                    <span className="text-slate-300" aria-hidden="true">
                      /
                    </span>
                    <span>DPRD Kab/Kota</span>
                    <span className="text-slate-300" aria-hidden="true">
                      /
                    </span>
                    <span>Pilkada</span>
                  </div>

                  {/* Mini Stats */}
                  <div className="w-full grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-left">
                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-xs text-slate-500 font-medium">Validasi Data KPU</div>
                      <div className="text-base font-extrabold text-slate-900 font-mono mt-0.5">
                        100% Real DPT
                      </div>
                      <div className="text-xs text-emerald-700 font-semibold mt-0.5">
                        Tanpa data ganda
                      </div>
                    </div>
                    <div className="p-3.5 bg-cyan-50/60 rounded-xl border border-cyan-100">
                      <div className="text-xs text-cyan-800 font-medium">Pengawalan Suara</div>
                      <div className="text-base font-extrabold text-cyan-950 font-mono mt-0.5">
                        C1 &amp; D1 Plano
                      </div>
                      <div className="text-xs text-cyan-700 font-semibold mt-0.5">
                        Bukti foto dari TPS
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-2 text-sm text-slate-500 pt-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Enkripsi 256-Bit &middot; Database terpisah tiap kandidat</span>
                  </div>
                </div>
              </ScrollRevealBidirectional>

              {/* Right: Detailed Narrative according to active tab */}
              <ScrollRevealBidirectional
                variant="slide-right"
                delayMs={80}
                durationMs={720}
                className="lg:col-span-7 space-y-5"
              >
                <AnimatePresence mode="wait">
                  {/* TAB 1: Definisi & Pengenalan */}
                  {activeProfileTab === 'definisi' && (
                    <motion.div
                      key="tab-definisi"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                      className="space-y-4"
                    >
                      <div className="p-6 sm:p-7 bg-white rounded-2xl border border-slate-200 space-y-3.5">
                        <div className="flex items-center gap-3 text-slate-900">
                          <Building2 className="w-6 h-6 text-teal-700 shrink-0" />
                          <h3 className="text-xl font-extrabold tracking-tight">
                            Satu Kendali dari Pendataan Warga hingga Rekap TPS
                          </h3>
                        </div>
                        <p className="text-base text-slate-600 leading-relaxed">
                          Tim pemenangan sering terkendala oleh catatan relawan yang tidak sinkron,
                          duplikasi data KTP, hingga lambatnya laporan hasil pencoblosan dari TPS.
                        </p>
                        <p className="text-base text-slate-600 leading-relaxed">
                          SWARAKU menyatukan seluruh alur kerja tersebut agar kandidat dan
                          koordinator tim langsung melihat kondisi nyata di setiap kecamatan, desa,
                          sampai bilik TPS.
                        </p>
                      </div>

                      {/* 3 Core Highlights */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.18 }}
                          className="p-5 bg-white rounded-xl border border-slate-200 space-y-2"
                        >
                          <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center mb-1">
                            <Camera className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-900 text-base">
                            Scan e-KTP Otomatis
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            Relawan cukup memotret e-KTP warga; nama, NIK, dan alamat langsung
                            terisi otomatis dalam 2 detik tanpa perlu mengetik ulang.
                          </p>
                        </motion.div>

                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.18 }}
                          className="p-5 bg-white rounded-xl border border-slate-200 space-y-2"
                        >
                          <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center mb-1">
                            <Send className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-900 text-base">
                            WhatsApp Blast Terarah
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            Kirim pesan sapaan personal dengan nama dan nomor TPS warga, sekaligus
                            arahan cepat ke seluruh saksi.
                          </p>
                        </motion.div>

                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.18 }}
                          className="p-5 bg-white rounded-xl border border-slate-200 space-y-2"
                        >
                          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center mb-1">
                            <BarChart3 className="w-5 h-5" />
                          </div>
                          <h4 className="font-bold text-slate-900 text-base">
                            Real Count C1 &amp; D1
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            Foto lembar C1 Plano diunggah langsung dari TPS dan langsung terhitung
                            rapi di layar Pusat Komando.
                          </p>
                        </motion.div>
                      </div>
                    </motion.div>
                  )}

                  {/* TAB 2: 4 Pilar Keunggulan Sistem */}
                  {activeProfileTab === 'pilar' && (
                    <motion.div
                      key="tab-pilar"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                      className="space-y-3.5"
                    >
                      <div className="p-5 bg-white rounded-xl border border-slate-200 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                          01
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-base">
                            Data Pemilih Bersih Tanpa Ganda
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed mt-1">
                            Setiap NIK langsung dicocokkan dengan DPT KPU resmi. Sistem otomatis
                            menolak entri ganda dan data fiktif agar target kerja relawan
                            benar-benar valid.
                          </p>
                        </div>
                      </div>

                      <div className="p-5 bg-white rounded-xl border border-slate-200 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-cyan-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                          02
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-base">
                            Pemetaan Isu &amp; Kekuatan Wilayah
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed mt-1">
                            Rekap aspirasi warga dan peta dukungan per desa membantu tim menyusun
                            agenda kunjungan serta pesan kampanye yang sesuai kebutuhan tiap
                            kecamatan.
                          </p>
                        </div>
                      </div>

                      <div className="p-5 bg-white rounded-xl border border-slate-200 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                          03
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-base">
                            Pembagian Peran Tim yang Rapi
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed mt-1">
                            Hak akses dipisah tegas antara Admin/Caleg, Korwil, Korcam, hingga
                            Relawan dan Saksi TPS sehingga tiap orang fokus pada wilayah tugasnya
                            masing-masing.
                          </p>
                        </div>
                      </div>

                      <div className="p-5 bg-white rounded-xl border border-slate-200 flex items-start gap-4">
                        <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                          04
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-base">
                            Arsip Bukti C1 &amp; D1 Siap Audit
                          </h4>
                          <p className="text-sm text-slate-600 leading-relaxed mt-1">
                            Seluruh foto C1 Plano dan Form D1 tersimpan rapi di server cadangan
                            sebagai pegangan tim saksi saat rekapitulasi PPK tingkat kecamatan
                            maupun pleno.
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* TAB 3: Alur Kerja Lapangan */}
                  {activeProfileTab === 'alur' && (
                    <motion.div
                      key="tab-alur"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                      className="p-6 bg-white rounded-2xl border border-slate-200 space-y-4"
                    >
                      <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                        <Activity className="w-5 h-5 text-teal-600" />
                        <h3 className="text-lg font-extrabold text-slate-900">
                          4 Tahap Kerja Tim Bersama SWARAKU
                        </h3>
                      </div>

                      <div className="space-y-3.5 text-sm">
                        <div className="flex items-start gap-3.5 p-3.5 bg-slate-50 rounded-xl">
                          <span className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                            1
                          </span>
                          <div>
                            <strong className="text-slate-900 block text-base">
                              Tahap 1: Penyiapan Wilayah &amp; Struktur Tim
                            </strong>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">
                              Pengaturan Dapil, muat data DPT KPU resmi, serta aktivasi akun Admin,
                              Korwil, dan Korcam.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3.5 p-3.5 bg-slate-50 rounded-xl">
                          <span className="w-7 h-7 rounded-full bg-cyan-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                            2
                          </span>
                          <div>
                            <strong className="text-slate-900 block text-base">
                              Tahap 2: Pendataan Warga &amp; Scan e-KTP
                            </strong>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">
                              Relawan turun lapangan menggunakan HP, scan e-KTP otomatis, dan
                              langsung mencocokkan lokasi TPS warga.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3.5 p-3.5 bg-slate-50 rounded-xl">
                          <span className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                            3
                          </span>
                          <div>
                            <strong className="text-slate-900 block text-base">
                              Tahap 3: Penguatan Basis &amp; WhatsApp Blast
                            </strong>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">
                              Kirim pengingat jadwal pencoblosan, info nomor TPS, dan koordinasi
                              serentak kepada seluruh relawan serta saksi.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3.5 p-3.5 bg-slate-50 rounded-xl">
                          <span className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                            4
                          </span>
                          <div>
                            <strong className="text-slate-900 block text-base">
                              Tahap 4: Hari-H Pencoblosan &amp; Rekap C1 Plano
                            </strong>
                            <p className="text-slate-600 mt-0.5 leading-relaxed">
                              Saksi memotret lembar C1 Plano dan Form D1 selesai penghitungan, angka
                              langsung masuk ke layar Pusat Komando secara real-time.
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Action Row */}
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setLoginModalOpen(true)}
                    className="px-7 py-3.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-sm sm:text-base rounded-xl shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Login Sistem</span>
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => scrollToSection('inquire')}
                    className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-sm sm:text-base rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <MessageSquare className="w-4 h-4 text-teal-700" />
                    <span>Jadwalkan Demo</span>
                  </motion.button>
                </div>
              </ScrollRevealBidirectional>
            </div>
          </div>
        </section>

        <NusantaraSectionDivider />

        {/* 2A. KOMPARASI STRATEGIS */}
        <section id="komparasi" className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-[#F8FAFC]/40 via-[#EDF4FF]/28 to-white/35">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto mb-14 space-y-3.5"
            >
              <NusantaraSectionBadge>Komparasi Strategis</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight text-balance">
                Mengapa Tim Pemenangan Beralih ke SWARAKU?
              </h2>
              <NusantaraTitleDivider />
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Mencegah data ganda, laporan fiktif di lapangan, dan rekap suara yang terlambat
                lewat satu sistem terpusat.
              </p>
            </ScrollRevealBidirectional>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Metode Konvensional */}
              <ScrollRevealBidirectional
                variant="slide-left"
                durationMs={720}
                className="h-full"
              >
              <div className="relative overflow-hidden h-full bg-white p-7 sm:p-8 rounded-2xl border border-rose-200/80 shadow-xs space-y-6">
                <NusantaraCardAccent
                  variant="kawung"
                  accentClass="bg-gradient-to-r from-rose-500/80 via-rose-400/70 to-[#C89B3C]/70"
                />
                <div className="flex items-center gap-3.5 pb-4 border-b border-rose-100">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-lg">
                    &times;
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-xl">Cara Kerja Manual</h3>
                    <p className="text-sm text-rose-700">
                      Data tercecer, rawan selisih &amp; sulit dikontrol
                    </p>
                  </div>
                </div>

                <ul className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold text-lg leading-none shrink-0 mt-0.5">
                      &times;
                    </span>
                    <span>
                      <strong className="text-slate-900">Data pemilih di Excel terpisah:</strong>{' '}
                      NIK sering ganda dan banyak warga belum dicek keterdaftarannya di DPT KPU.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold text-lg leading-none shrink-0 mt-0.5">
                      &times;
                    </span>
                    <span>
                      <strong className="text-slate-900">Pergerakan relawan sulit dipantau:</strong>{' '}
                      Laporan kunjungan lapangan tidak dilengkapi bukti titik koordinat GPS nyata.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold text-lg leading-none shrink-0 mt-0.5">
                      &times;
                    </span>
                    <span>
                      <strong className="text-slate-900">
                        Kirim pesan WA manual rawan diblokir:
                      </strong>{' '}
                      Kirim satu per satu memakan waktu lama dan nomor cepat terkena blokir
                      WhatsApp.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-rose-500 font-bold text-lg leading-none shrink-0 mt-0.5">
                      &times;
                    </span>
                    <span>
                      <strong className="text-slate-900">Rekap C1 terlambat berhari-hari:</strong>{' '}
                      Foto C1 menumpuk di grup chat dan selisih suara tingkat kecamatan terlambat
                      diketahui.
                    </span>
                  </li>
                </ul>
              </div>
              </ScrollRevealBidirectional>

              {/* Solusi SWARAKU */}
              <ScrollRevealBidirectional
                variant="slide-right"
                delayMs={80}
                durationMs={720}
                className="h-full"
              >
              <div className="relative overflow-hidden h-full bg-white p-7 sm:p-8 rounded-2xl border-2 border-cyan-600 shadow-sm space-y-6">
                <NusantaraCardAccent variant="sulur" />
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-cyan-100">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center font-bold text-lg">
                      ✓
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-xl">Sistem Kerja SWARAKU</h3>
                      <p className="text-sm text-cyan-700">
                        Tervalidasi, real-time, terpantau GPS &amp; aman
                      </p>
                    </div>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-teal-700 whitespace-nowrap">
                    Direkomendasikan
                  </span>
                </div>

                <ul className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-900">
                        Validasi DPT &amp; Scan e-KTP Otomatis:
                      </strong>{' '}
                      NIK dicek instan dan langsung dipetakan ke nomor TPS resmi KPU di kelurahan
                      terkait.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-900">
                        Pantauan GPS Relawan &amp; Saksi TPS:
                      </strong>{' '}
                      Kehadiran saksi dan aktivitas pendataan lapangan tercatat lengkap dengan
                      lokasi GPS nyata.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-900">WhatsApp Blast Multi-Session:</strong>{' '}
                      Personalisasi sapaan pemilih berdasarkan nama dan lokasi TPS dengan
                      pengaturan jeda kirim tanpa risiko terblokir.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-900">Real Count C1 Plano Langsung:</strong>{' '}
                      Foto formulir C1 diunggah segera setelah penghitungan di TPS, tabulasi suara
                      langsung terbaca dalam hitungan menit.
                    </span>
                  </li>
                </ul>
              </div>
              </ScrollRevealBidirectional>
            </div>
          </div>
        </section>

        <NusantaraSectionDivider />

        {/* 2B. 7 MODUL UTAMA (+ PREVIEW VISUAL & GOOGLE MAPS PETA SUARA) */}
        <section
          id="fitur"
          className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-white/35 via-[#F8FBFF]/40 to-[#F8FBFF]/80 border-t border-sky-100/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto mb-14 space-y-3.5"
            >
              <NusantaraSectionBadge>Fitur Unggulan</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight text-balance">
                7 Modul Utama Pemenangan Terpadu SWARAKU
              </h2>
              <NusantaraTitleDivider />
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Dirancang sesuai ritme kerja lapangan tim sukses untuk kontestasi legislatif maupun
                Pilkada di seluruh Indonesia.
              </p>
            </ScrollRevealBidirectional>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: <Database className="w-6 h-6" />,
                  iconBg: 'bg-cyan-100 text-cyan-800',
                  title: '01. Database DPT & Auto Cek NIK',
                  desc: 'Sinkronisasi data DPT KPU per Dapil. Periksa keabsahan NIK 16 digit, nomor TPS, dan status keterdaftaran pemilih dalam hitungan detik.',
                  footer: 'Filter usia, gender, dan TPS',
                  footerColor: 'text-cyan-700',
                },
                {
                  icon: <UserCheck className="w-6 h-6" />,
                  iconBg: 'bg-teal-100 text-teal-800',
                  title: '02. Scan e-KTP Otomatis',
                  desc: 'Relawan cukup memotret e-KTP warga; nama, NIK, dan alamat langsung terisi otomatis dalam 2 detik tanpa perlu mengetik ulang.',
                  footer: 'Baca otomatis + titik GPS lapangan',
                  footerColor: 'text-teal-700',
                },
                {
                  icon: <Send className="w-6 h-6" />,
                  iconBg: 'bg-emerald-100 text-emerald-800',
                  title: '03. WhatsApp Blast Multi-Device',
                  desc: 'Kirim pesan ajakan mencoblos, info nomor TPS, dan program kerja secara personal: “Halo Bpk. Budi, jangan lupa ke TPS 047 Sukamaju...”',
                  footer: 'Jeda kirim aman & jadwal otomatis',
                  footerColor: 'text-emerald-700',
                },
                {
                  icon: <FileCheck2 className="w-6 h-6" />,
                  iconBg: 'bg-indigo-100 text-indigo-800',
                  title: '04. Real Count C1 Plano & D1 Kecamatan',
                  desc: 'Foto formulir C1 Plano dari saksi TPS langsung diverifikasi tim pusat. Suara sah, tidak sah, dan perolehan kandidat terhitung transparan.',
                  footer: 'Arsip bukti foto asli dari TPS',
                  footerColor: 'text-indigo-700',
                },
                {
                  icon: <MapPin className="w-6 h-6" />,
                  iconBg: 'bg-amber-100 text-amber-800',
                  title: '05. Peta Geospasial Suara (GIS)',
                  desc: 'Pantau kekuatan suara per desa/kelurahan: Zona Hijau (Basis Kuat), Zona Kuning (Perlu Penguatan), dan Zona Merah (Prioritas Penetrasi).',
                  footer: 'Fokuskan tenaga tim di titik prioritas',
                  footerColor: 'text-amber-700',
                },
                {
                  icon: <Smartphone className="w-6 h-6" />,
                  iconBg: 'bg-rose-100 text-rose-800',
                  title: '06. Aplikasi Pemilih & Relawan',
                  desc: 'Ringan dibuka di HP Android maupun iPhone tanpa memakan memori besar. Dilengkapi catatan tugas relawan, serap aspirasi warga, dan cek nomor TPS.',
                  footer: 'Tetap jalan saat sinyal lemah',
                  footerColor: 'text-rose-700',
                },
              ].map((modul, idx) => (
                <ScrollRevealBidirectional
                  key={modul.title}
                  variant="card-scale"
                  delayMs={idx * 80}
                  durationMs={680}
                  className="h-full"
                >
                <motion.div
                  whileHover={{ y: -6 }}
                  className="group relative overflow-hidden h-full p-7 bg-white rounded-2xl border border-slate-200/90 space-y-3.5 shadow-2xs hover:border-cyan-300 hover:shadow-md transition-all"
                >
                  <NusantaraCardAccent variant={idx % 2 === 0 ? 'sulur' : 'kawung'} />
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${modul.iconBg}`}
                  >
                    {modul.icon}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">{modul.title}</h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {modul.desc}
                  </p>
                  <div
                    className={`pt-1 text-sm font-semibold flex items-center gap-1 ${modul.footerColor}`}
                  >
                    <span>{modul.footer}</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </motion.div>
                </ScrollRevealBidirectional>
              ))}
            </div>

            {/* Modul 07 - Full Width Callout */}
            <ScrollRevealBidirectional
              variant="direction-fade"
              delayMs={80}
              durationMs={700}
              className="mt-8 p-8 bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-sm"
            >
              <div className="space-y-2.5">
                <div className="text-sm text-cyan-400 font-bold tracking-wide">
                  07. Pusat Komando Pimpinan
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold">
                  Dashboard Strategis Khusus Caleg &amp; Kepala Tim Sukses
                </h3>
                <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
                  Pantau pergerakan dukungan harian, evaluasi kinerja tim per kecamatan, cek
                  distribusi logistik dan kegiatan lapangan, serta unduh laporan berkala ke format
                  Excel atau PDF.
                </p>
              </div>
              <div className="shrink-0">
                <span className="text-sm bg-cyan-900/60 text-cyan-200 font-semibold px-4 py-2.5 rounded-xl border border-cyan-700/50 inline-block whitespace-nowrap">
                  Akses Khusus Caleg &amp; Kepala Timses
                </span>
              </div>
            </ScrollRevealBidirectional>

            {/* Preview Visual Tampilan Aplikasi (Login Mockup + Google Maps Peta Suara Preview) */}
            <ScrollRevealBidirectional
              variant="zoom-fade"
              durationMs={740}
              className="mt-14 pt-14 border-t border-slate-200 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-teal-700 tracking-wide">
                    Pratinjau Antarmuka Kerja
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Gambaran Tampilan Aplikasi
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="text-sm sm:text-base font-bold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login Sistem</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Mini UI Mockup 1: Tampilan Login Aplikasi */}
                <div className="lg:col-span-5 bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-1.5">
                    <h4 className="text-lg font-bold text-slate-900">Tampilan Login Aplikasi</h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Halaman kerja relawan, saksi TPS, dan pusat komando hanya terbuka setelah
                      pengguna login dengan akun aktif.
                    </p>
                  </div>

                  {/* Stylized Phone Frame - Login UI */}
                  <div className="mx-auto w-full max-w-[320px] bg-slate-900 rounded-[28px] p-3 shadow-md">
                    <div className="bg-white rounded-[22px] overflow-hidden border border-slate-200">
                      {/* Phone Top Bar */}
                      <div className="bg-teal-700 text-white px-4 py-3 flex items-center justify-between text-xs font-bold">
                        <span>Swaraku.online</span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-100">
                          <Lock className="w-3.5 h-3.5" /> Akses Aman
                        </span>
                      </div>

                      <div className="p-4 space-y-3">
                        {/* Login Header */}
                        <div className="text-center space-y-0.5">
                          <div className="text-sm font-extrabold text-slate-900 tracking-tight">
                            Masuk ke SWARAKU
                          </div>
                          <div className="text-xs text-slate-500">
                            Pilih jalur akses sesuai peran tim Anda
                          </div>
                        </div>

                        {/* Role Tabs */}
                        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-bold">
                          <div className="bg-white text-teal-700 py-1.5 rounded-md text-center shadow-2xs border border-slate-200/80">
                            Tim Support
                          </div>
                          <div className="text-slate-500 py-1.5 rounded-md text-center">
                            Relawan
                          </div>
                        </div>

                        {/* Google Sign In Mock */}
                        <div className="w-full py-2 px-3 rounded-lg border border-slate-200 bg-white flex items-center justify-center gap-2 text-xs font-bold text-slate-700">
                          <span className="w-4 h-4 rounded-full bg-teal-50 text-teal-700 font-black flex items-center justify-center text-[10px] border border-teal-200">
                            G
                          </span>
                          <span>Masuk dengan Akun Google</span>
                        </div>

                        {/* Email & Password Fields Mock */}
                        <div className="space-y-2">
                          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 font-mono truncate">
                            korcam@swaraku.online
                          </div>
                          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 tracking-widest">
                            ••••••••••
                          </div>
                        </div>

                        {/* Login Submit Button Mock */}
                        <div className="w-full py-2.5 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs">
                          <LogIn className="w-3.5 h-3.5" />
                          <span>Masuk Aplikasi</span>
                        </div>

                        <div className="text-center text-xs text-slate-500">
                          Belum punya akun?{' '}
                          <span className="font-bold text-teal-700">Sign Up / Daftar</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mini UI Mockup 2: Layar Dashboard Pusat Komando & Peta Suara Google Maps */}
                <div className="lg:col-span-7 bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-1.5">
                    <h4 className="text-lg font-bold text-slate-900">
                      Layar Dashboard Pusat Komando &amp; Peta Kantong Suara (GIS)
                    </h4>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Pantau peta sebaran dukungan tiap wilayah lewat Google Maps interaktif,
                      progres tim kecamatan, dan rekap C1 masuk secara langsung.
                    </p>
                  </div>

                  {/* Stylized Browser Dashboard Frame */}
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex-1 flex flex-col">
                    {/* Browser Top Chrome */}
                    <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        Swaraku.online
                      </span>
                      <span className="text-xs font-semibold text-teal-700">Dapil 1</span>
                    </div>

                    {/* Dashboard Inner Body */}
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 flex-1">
                      {/* Interactive Google Maps API Voice Map Preview (Gambaran Saja) */}
                      <LandingVoiceMapPreview />

                      {/* Right Side Live Command Metrics */}
                      <div className="sm:col-span-5 flex flex-col justify-between gap-3.5">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between text-xs sm:text-sm">
                            <span className="font-bold text-slate-800">Rekap C1 Masuk</span>
                            <span className="font-mono font-bold text-teal-700 tabular-nums">
                              <AnimatedNumberCounter value={89.1} decimals={1} suffix="%" />
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              whileInView={{ scaleX: 1 }}
                              viewport={{ once: false, amount: 0.15 }}
                              transition={{ duration: 0.7, ease: EASE_SMOOTH }}
                              style={{ originX: 0 }}
                              className="h-full bg-teal-600 rounded-full w-[89%]"
                            />
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            <AnimatedNumberCounter value={312} /> dari{' '}
                            <AnimatedNumberCounter value={350} /> TPS terverifikasi
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                          <div className="text-xs sm:text-sm font-bold text-slate-800">
                            Kinerja Tim Kecamatan
                          </div>
                          <div className="space-y-2.5 text-xs">
                            <div>
                              <div className="flex justify-between text-slate-700 mb-1 font-medium">
                                <span>Korcam Penjaringan</span>
                                <span className="font-mono font-bold text-slate-900 tabular-nums">
                                  <AnimatedNumberCounter value={94} suffix="%" />
                                </span>
                              </div>
                              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  whileInView={{ scaleX: 1 }}
                                  viewport={{ once: false, amount: 0.15 }}
                                  transition={{ duration: 0.7, delay: 0.08, ease: EASE_SMOOTH }}
                                  style={{ originX: 0 }}
                                  className="h-full bg-cyan-600 rounded-full w-[94%]"
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-slate-700 mb-1 font-medium">
                                <span>Korcam Tanjung Priok</span>
                                <span className="font-mono font-bold text-slate-900 tabular-nums">
                                  <AnimatedNumberCounter value={82} suffix="%" />
                                </span>
                              </div>
                              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  whileInView={{ scaleX: 1 }}
                                  viewport={{ once: false, amount: 0.15 }}
                                  transition={{ duration: 0.7, delay: 0.16, ease: EASE_SMOOTH }}
                                  style={{ originX: 0 }}
                                  className="h-full bg-teal-600 rounded-full w-[82%]"
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-slate-700 mb-1 font-medium">
                                <span>Korcam Kelapa Gading</span>
                                <span className="font-mono font-bold text-slate-900 tabular-nums">
                                  <AnimatedNumberCounter value={68} suffix="%" />
                                </span>
                              </div>
                              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  whileInView={{ scaleX: 1 }}
                                  viewport={{ once: false, amount: 0.15 }}
                                  transition={{ duration: 0.7, delay: 0.24, ease: EASE_SMOOTH }}
                                  style={{ originX: 0 }}
                                  className="h-full bg-amber-500 rounded-full w-[68%]"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollRevealBidirectional>
          </div>
        </section>

        {/* 2C. EKOSISTEM & STRUKTUR HIERARKI SWARAKU (DIAGRAM RADIAL INTERAKTIF) */}
        <div className="relative z-10 overflow-x-hidden">
          <ScrollRevealBidirectional variant="zoom-fade" durationMs={760}>
            <SwarakuEcosystemHierarchySection />
          </ScrollRevealBidirectional>
        </div>

        {/* 3. STRUKTUR KOMANDO & KEAMANAN AKSES BERTINGKAT */}
        <section
          id="struktur-komando"
          className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-[#E6F2FF]/65 via-[#EDF4FF]/30 to-white/35 border-b border-sky-100/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto space-y-3.5"
            >
              <NusantaraSectionBadge>Hierarki &amp; Pengamanan Data</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight text-balance">
                Struktur Komando &amp; Keamanan Akses Bertingkat
              </h2>
              <NusantaraTitleDivider />
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Setiap jenjang tim hanya melihat data sesuai wilayah tugasnya. Kerja lapangan rapi,
                database pemilih tetap aman dari kebocoran.
              </p>
            </ScrollRevealBidirectional>

            {/* 4 Kartu Bertingkat */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  level: 'Level 01',
                  levelColor: 'text-teal-700',
                  icon: <ShieldCheck className="w-6 h-6 text-teal-700" />,
                  title: 'Admin / Caleg',
                  role: 'Pusat Komando',
                  desc: 'Akses penuh satu Dapil untuk memantau peta kekuatan suara, progres tim, dan laporan lapangan.',
                  scope: 'Cakupan: Seluruh Dapil',
                  scopeColor: 'text-slate-600',
                },
                {
                  level: 'Level 02',
                  levelColor: 'text-cyan-700',
                  icon: <MapPin className="w-6 h-6 text-cyan-700" />,
                  title: 'Korwil',
                  role: 'Koordinator Wilayah',
                  desc: 'Memantau kerja seluruh kecamatan di zonanya agar target tiap wilayah berjalan sesuai rencana.',
                  scope: 'Cakupan: Zona / Kota penugasan',
                  scopeColor: 'text-slate-600',
                },
                {
                  level: 'Level 03',
                  levelColor: 'text-indigo-700',
                  icon: <Users className="w-6 h-6 text-indigo-700" />,
                  title: 'Korcam',
                  role: 'Koordinator Kecamatan',
                  desc: 'Mengatur target per desa/kelurahan, mengoordinasi relawan, dan membagi tugas saksi TPS.',
                  scope: 'Cakupan: Kecamatan penugasan',
                  scopeColor: 'text-slate-600',
                },
                {
                  level: 'Level 04',
                  levelColor: 'text-emerald-700',
                  icon: <Lock className="w-6 h-6 text-emerald-700" />,
                  title: 'Relawan & Saksi TPS',
                  role: 'Ujung Tombak Lapangan',
                  desc: 'Fokus mendata warga dan mengunggah foto C1 Plano di TPS masing-masing. Data wilayah lain terkunci otomatis.',
                  scope: 'Cakupan: Data inputan sendiri & TPS tugas',
                  scopeColor: 'text-emerald-700',
                },
              ].map((item, idx) => (
                <ScrollRevealBidirectional
                  key={item.level}
                  variant="card-scale"
                  delayMs={idx * 80}
                  durationMs={680}
                  className="h-full"
                >
                <motion.div
                  whileHover={{ y: -4 }}
                  className="relative overflow-hidden h-full bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between gap-5 shadow-2xs hover:shadow-md transition-shadow"
                >
                  <NusantaraCardAccent variant={idx % 2 === 0 ? 'sulur' : 'kawung'} />
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-mono font-bold ${item.levelColor}`}>
                        {item.level}
                      </span>
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">{item.title}</h3>
                      <p className="text-sm font-semibold text-cyan-700 mt-0.5">{item.role}</p>
                    </div>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div
                    className={`pt-3.5 border-t border-slate-100 text-xs sm:text-sm font-semibold ${item.scopeColor}`}
                  >
                    {item.scope}
                  </div>
                </motion.div>
                </ScrollRevealBidirectional>
              ))}
            </div>

            {/* Catatan fleksibilitas */}
            <ScrollRevealBidirectional variant="direction-fade" delayMs={80} durationMs={660}>
            <p className="text-center text-sm sm:text-base text-slate-600 max-w-3xl mx-auto bg-white border border-slate-200 rounded-xl px-6 py-4 leading-relaxed">
              Catatan: Struktur bersifat fleksibel menyesuaikan luas Dapil. Untuk wilayah yang
              lebih ringkas, level Korwil dapat dinonaktifkan agar alur kerja semakin simpel.
            </p>
            </ScrollRevealBidirectional>
          </div>
        </section>

        <NusantaraSectionDivider />

        {/* 4. KALKULATOR KEBUTUHAN SUARA & SAKSI TPS */}
        <section id="kalkulator" className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-white/35 via-[#F9FBFF]/30 to-[#EDF4FF]/28 border-b border-sky-100/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto mb-14 space-y-3.5"
            >
              <NusantaraSectionBadge>Simulator Pemenangan</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight text-balance">
                Kalkulator Kebutuhan Suara &amp; Saksi TPS
              </h2>
              <NusantaraTitleDivider />
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Hitung estimasi target suara aman, jumlah saksi TPS, kebutuhan relawan, dan sasaran
                broadcast di Dapil Anda.
              </p>
            </ScrollRevealBidirectional>

            <ScrollRevealBidirectional
              variant="zoom-fade"
              durationMs={740}
              className="bg-slate-50 rounded-2xl border border-slate-200 p-6 md:p-9"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Inputs */}
                <div className="lg:col-span-6 space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2.5">
                      1. Tingkat Kontestasi Pemilu
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleCalcLevelChange('dprd_kota')}
                        className={`py-3 px-3 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                          calcLevel === 'dprd_kota'
                            ? 'bg-cyan-700 text-white border-cyan-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        DPRD Kab/Kota
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalcLevelChange('dprd_prov')}
                        className={`py-3 px-3 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                          calcLevel === 'dprd_prov'
                            ? 'bg-cyan-700 text-white border-cyan-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        DPRD Provinsi
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalcLevelChange('dpr_ri')}
                        className={`py-3 px-3 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                          calcLevel === 'dpr_ri'
                            ? 'bg-cyan-700 text-white border-cyan-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        DPR RI
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCalcLevelChange('pilkada')}
                        className={`py-3 px-3 text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                          calcLevel === 'pilkada'
                            ? 'bg-cyan-700 text-white border-cyan-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        Pilkada Paslon
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-bold text-slate-800">
                        2. Total DPT di Wilayah Dapil
                      </label>
                      <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                        {calcDptTotal.toLocaleString('id-ID')} Pemilih
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50000}
                      max={2500000}
                      step={25000}
                      value={calcDptTotal}
                      onChange={(e) => setCalcDptTotal(Number(e.target.value))}
                      className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                      <span>50.000</span>
                      <span>1.250.000</span>
                      <span>2.500.000 DPT</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-2">
                        3. Target Perolehan Kursi
                      </label>
                      <select
                        value={calcTargetKursi}
                        onChange={(e) => setCalcTargetKursi(Number(e.target.value))}
                        className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
                      >
                        <option value={1}>1 Kursi Aman</option>
                        <option value={2}>2 Kursi Target</option>
                        <option value={3}>3 Kursi Fraksi</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-2">
                        4. Safety Margin Suara
                      </label>
                      <select
                        value={calcSafetyMargin}
                        onChange={(e) => setCalcSafetyMargin(Number(e.target.value))}
                        className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
                      >
                        <option value={110}>110% (Margin Tipis)</option>
                        <option value={120}>120% (Margin Direkomendasikan)</option>
                        <option value={135}>135% (Margin Kemenangan Mutlak)</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-4 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-bold text-slate-900">
                        Estimasi Sasaran WhatsApp Blast
                      </div>
                      <div className="text-slate-600 mt-0.5 text-xs sm:text-sm">
                        85% dari target suara aman untuk pengingat H-7 &amp; Hari-H
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-3">
                      <div className="text-lg sm:text-xl font-extrabold text-teal-800 font-mono tabular-nums">
                        <AnimatedNumberCounter value={estimasiKontakWa} durationMs={1100} />
                      </div>
                      <div className="text-xs text-slate-500">Nomor Pemilih</div>
                    </div>
                  </div>
                </div>

                {/* Outputs + Horizontal Comparison Bar Charts */}
                <div className="lg:col-span-6 bg-white p-6 sm:p-7 rounded-xl border border-slate-200 shadow-xs space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <Calculator className="w-5 h-5 text-cyan-600" />
                      <span className="font-bold text-slate-900 text-base">
                        Hasil Rekomendasi Mesin Suara
                      </span>
                    </div>
                    <span className="text-sm font-mono font-semibold text-emerald-700">
                      Margin <AnimatedNumberCounter value={calcSafetyMargin} suffix="%" durationMs={900} />
                    </span>
                  </div>

                  {/* Numeric Summary Strip */}
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="p-4 bg-cyan-50/60 rounded-xl border border-cyan-100">
                      <div className="text-xs sm:text-sm text-cyan-900 font-semibold">
                        Target Suara Aman
                      </div>
                      <div className="text-2xl sm:text-3xl font-black text-cyan-950 font-mono tabular-nums mt-0.5">
                        <AnimatedNumberCounter value={targetSuaraAman} durationMs={1150} />
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Dasar <AnimatedNumberCounter value={targetSuaraDasar} durationMs={1100} /> suara sah
                      </div>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-xs sm:text-sm text-slate-600 font-semibold">
                        Estimasi Total TPS
                      </div>
                      <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono tabular-nums mt-0.5">
                        <AnimatedNumberCounter value={estimasiTotalTps} suffix=" TPS" durationMs={1100} />
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">Rata-rata ~275 DPT / TPS</div>
                    </div>
                  </div>

                  {/* Visualisasi Grafik Batang Horizontal */}
                  <div className="space-y-4 pt-1">
                    {/* Bar 1 */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-bold text-slate-800">Target Suara Aman</span>
                        <span className="font-mono font-bold text-cyan-800 tabular-nums text-xs sm:text-sm">
                          <AnimatedNumberCounter value={targetSuaraAman} durationMs={1100} /> suara (
                          <AnimatedNumberCounter value={persenTargetDariDpt} suffix="% DPT" durationMs={1000} />)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                        <div
                          className="h-full bg-gradient-to-r from-teal-600 to-cyan-500 rounded-full transition-all duration-300"
                          style={{ width: `${persenTargetDariDpt}%` }}
                        />
                      </div>
                    </div>

                    {/* Bar 2 */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-bold text-slate-800">Kebutuhan Saksi TPS</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums text-xs sm:text-sm">
                          <AnimatedNumberCounter value={kebutuhanSaksiUtama} durationMs={1050} /> Utama +{' '}
                          <AnimatedNumberCounter value={kebutuhanSaksiCadangan} durationMs={1050} /> Cadangan
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex border border-slate-200/70">
                        <div
                          className="h-full bg-indigo-600 transition-all duration-300"
                          style={{ width: `${persenSaksiUtama}%` }}
                          title="Saksi Utama"
                        />
                        <div
                          className="h-full bg-indigo-300 transition-all duration-300"
                          style={{ width: `${persenSaksiCadangan}%` }}
                          title="Saksi Cadangan (25%)"
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Cakupan 100% TPS aktif</span>
                        <span>+25% cadangan siap ganti</span>
                      </div>
                    </div>

                    {/* Bar 3 */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-bold text-slate-800">Target Relawan Kader</span>
                        <span className="font-mono font-bold text-emerald-800 tabular-nums text-xs sm:text-sm">
                          <AnimatedNumberCounter value={kebutuhanKaderLapangan} durationMs={1050} /> Orang (~
                          <AnimatedNumberCounter value={suaraPerRelawan} durationMs={950} /> suara/orang)
                        </span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                          style={{ width: `${persenKapasitasRelawan}%` }}
                        />
                      </div>
                    </div>

                    {/* Bar 4 */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-bold text-slate-800">Jangkauan WhatsApp Blast</span>
                        <span className="font-mono font-bold text-teal-800 tabular-nums text-xs sm:text-sm">
                          <AnimatedNumberCounter value={estimasiKontakWa} durationMs={1100} /> Pemilih (
                          <AnimatedNumberCounter value={persenKontakWa} suffix="% target" durationMs={1000} />)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
                        <div
                          className="h-full bg-teal-500 rounded-full transition-all duration-300"
                          style={{ width: `${persenKontakWa}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        setFormData((prev) => ({
                          ...prev,
                          kontestasi:
                            calcLevel === 'dprd_kota'
                              ? 'Paket Starter'
                              : calcLevel === 'dprd_prov' || calcLevel === 'dpr_ri'
                              ? 'Paket Pro'
                              : 'Paket Enterprise',
                          estimasiDpt: `${calcDptTotal.toLocaleString(
                            'id-ID'
                          )} Pemilih (${estimasiTotalTps} TPS)`,
                        }));
                        scrollToSection('inquire');
                      }}
                      className="swaraku-btn-nusantara w-full py-3.5 bg-cyan-700 hover:bg-cyan-800 text-white text-sm sm:text-base font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Konsultasikan Sistem Sesuai Simulasi Ini</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              </div>
            </ScrollRevealBidirectional>
          </div>
        </section>

        <NusantaraSectionDivider />

        {/* 5. PAKET LAYANAN (3 KARTU RINGKAS TANPA HARGA) */}
        <section id="paket" className="relative z-10 overflow-x-hidden py-20 md:py-28 bg-gradient-to-b from-[#EDF4FF]/30 via-[#F8FAFC]/35 to-white/40 border-b border-sky-100/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollRevealBidirectional
              variant="direction-fade"
              durationMs={700}
              className="text-center max-w-3xl mx-auto mb-14 space-y-3.5"
            >
              <NusantaraSectionBadge>Paket Layanan</NusantaraSectionBadge>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight text-balance">
                Pilihan Paket Layanan Sesuai Skala Kontestasi
              </h2>
              <NusantaraTitleDivider />
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Cakupan jelas, pendampingan teknis penuh, dan sistem siap pakai hingga seluruh tahap
                pencoblosan selesai.
              </p>
            </ScrollRevealBidirectional>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
              {/* Paket 1: Starter */}
              <ScrollRevealBidirectional variant="card-scale" delayMs={0} durationMs={680} className="h-full">
              <motion.div
                whileHover={{ y: -5 }}
                className="relative overflow-hidden h-full bg-white p-8 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-6 transition-shadow hover:shadow-md"
              >
                <NusantaraCardAccent variant="sulur" />
                <div className="space-y-6">
                  <div className="space-y-2 pb-5 border-b border-slate-100">
                    <div className="text-sm font-semibold text-slate-500">Tingkat Dasar</div>
                    <h3 className="text-2xl sm:text-[28px] font-extrabold text-slate-900">
                      Paket Starter
                    </h3>
                    <p className="text-sm font-semibold text-teal-800 leading-snug">
                      Ideal untuk Caleg DPRD Kabupaten/Kota &amp; Dapil Ringkas
                    </p>
                  </div>

                  <ul className="space-y-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Database DPT KPU &amp; Scan e-KTP Otomatis anti data ganda</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Pemetaan kantong suara tingkat kecamatan &amp; kelurahan</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Koordinasi relawan terpusat &amp; survei dukungan berkala</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Panduan penggunaan &amp; dukungan teknis via email</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      kontestasi: 'Paket Starter',
                    }));
                    scrollToSection('inquire');
                  }}
                  className="swaraku-btn-nusantara w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm sm:text-base rounded-xl transition-colors cursor-pointer"
                >
                  Pilih Paket Starter
                </button>
              </motion.div>
              </ScrollRevealBidirectional>

              {/* Paket 2: Pro (Rekomendasi Utama) */}
              <ScrollRevealBidirectional variant="card-scale" delayMs={80} durationMs={680} className="h-full">
              <motion.div
                whileHover={{ y: -5 }}
                className="overflow-hidden h-full bg-white p-8 rounded-2xl border-2 border-cyan-600 shadow-lg flex flex-col justify-between gap-6 relative"
              >
                <NusantaraCardAccent
                  variant="kawung"
                  accentClass="bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-[#D97706]"
                />
                <div className="space-y-6">
                  <div className="space-y-2 pb-5 border-b border-cyan-100">
                    <div className="text-sm font-bold text-cyan-700">
                      Paling Diminati &middot; Rekomendasi Utama
                    </div>
                    <h3 className="text-2xl sm:text-[28px] font-extrabold text-slate-900">
                      Paket Pro
                    </h3>
                    <p className="text-sm font-semibold text-teal-800 leading-snug">
                      Ideal untuk Caleg DPRD Provinsi, DPR RI &amp; Calon Bupati/Walikota
                    </p>
                  </div>

                  <ul className="space-y-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Seluruh fitur Paket Starter + survei dukungan tanpa batas</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Peta kekuatan suara presisi hingga tingkat desa/kelurahan</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>WhatsApp Blast personal &amp; manajemen saksi lintas kecamatan</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Real Count &amp; rekap foto C1 Plano langsung di Hari-H</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Dukungan teknis respons cepat via WhatsApp tim ahli</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      kontestasi: 'Paket Pro',
                    }));
                    scrollToSection('inquire');
                  }}
                  className="swaraku-btn-nusantara w-full py-3.5 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white font-bold text-sm sm:text-base rounded-xl shadow-sm transition-all cursor-pointer active:scale-98"
                >
                  Pilih Paket Pro
                </button>
              </motion.div>
              </ScrollRevealBidirectional>

              {/* Paket 3: Enterprise */}
              <ScrollRevealBidirectional variant="card-scale" delayMs={160} durationMs={680} className="h-full">
              <motion.div
                whileHover={{ y: -5 }}
                className="relative overflow-hidden h-full bg-white p-8 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-6 transition-shadow hover:shadow-md"
              >
                <NusantaraCardAccent variant="sulur" />
                <div className="space-y-6">
                  <div className="space-y-2 pb-5 border-b border-slate-100">
                    <div className="text-sm font-semibold text-slate-500">Skala Penuh</div>
                    <h3 className="text-2xl sm:text-[28px] font-extrabold text-slate-900">
                      Paket Enterprise
                    </h3>
                    <p className="text-sm font-semibold text-teal-800 leading-snug">
                      Ideal untuk Calon Gubernur, Partai Politik &amp; Kontestasi Multi-Wilayah
                    </p>
                  </div>

                  <ul className="space-y-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Seluruh fitur Paket Pro dengan pemetaan detail hingga level TPS</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Pendampingan War Room intensif 3 hari penuh saat Hari-H</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Kapasitas ribuan saksi TPS dengan infrastruktur server khusus</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Dukungan prioritas telepon &amp; WhatsApp 24 jam (SLA 99,5%)</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                      <span>Pelatihan langsung tim Korwil, Korcam, dan Koordinator Saksi</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      kontestasi: 'Paket Enterprise',
                    }));
                    scrollToSection('inquire');
                  }}
                  className="swaraku-btn-nusantara w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm sm:text-base rounded-xl transition-colors cursor-pointer"
                >
                  Pilih Paket Enterprise
                </button>
              </motion.div>
              </ScrollRevealBidirectional>
            </div>

            <DashboardPreviewBanner
              onOpenDashboard={() => navigateWebsitePage('dashboard')}
            />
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

        <NusantaraSectionDivider />

        {/* Teaser Ringkas Pusat Informasi SWARAKU (3 Kartu Pintas: Berita, Artikel, Tutorial) */}
        <InformasiTeaserSection onNavigate={navigateWebsitePage} />

        <NusantaraSectionDivider />

        {/* Frequently Asked Questions (FAQ) */}
        <LandingFaqSection onOpenConsultation={() => scrollToSection('inquire')} />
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
                    <a href="#fitur" className="hover:text-white transition-colors">
                      Database DPT KPU
                    </a>
                  </li>
                  <li>
                    <a href="#fitur" className="hover:text-white transition-colors">
                      Scan e-KTP Otomatis
                    </a>
                  </li>
                  <li>
                    <a href="#fitur" className="hover:text-white transition-colors">
                      WhatsApp Blast Multi-Device
                    </a>
                  </li>
                  <li>
                    <a href="#fitur" className="hover:text-white transition-colors">
                      Real Count &amp; C1 Plano
                    </a>
                  </li>
                  <li>
                    <a href="#fitur" className="hover:text-white transition-colors">
                      Peta Geospasial Suara
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <div className="font-bold text-white mb-3.5 text-sm uppercase tracking-wider">
                  Kontestasi
                </div>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <a href="#paket" className="hover:text-white transition-colors">
                      DPRD Kabupaten / Kota
                    </a>
                  </li>
                  <li>
                    <a href="#paket" className="hover:text-white transition-colors">
                      DPRD Provinsi
                    </a>
                  </li>
                  <li>
                    <a href="#paket" className="hover:text-white transition-colors">
                      DPR RI
                    </a>
                  </li>
                  <li>
                    <a href="#paket" className="hover:text-white transition-colors">
                      Pilkada Bupati &amp; Walikota
                    </a>
                  </li>
                  <li>
                    <a href="#paket" className="hover:text-white transition-colors">
                      Pilkada Gubernur
                    </a>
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
