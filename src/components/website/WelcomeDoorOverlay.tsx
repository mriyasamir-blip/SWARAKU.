import React, { useEffect, useState } from 'react';
import { ArrowRight, Volume2, VolumeX } from 'lucide-react';
import { SwarakuLogo } from '../common/SwarakuLogo';

interface WelcomeDoorOverlayProps {
  isPlaying: boolean;
  onToggleMusic: () => void;
  onEnterClick: () => void;
  onOpeningStart: () => void;
  onOpened: () => void;
}

const GOLD_PARTICLES = [
  { left: '12%', top: '20%', size: 3, delay: '0s', duration: '9s' },
  { left: '24%', top: '72%', size: 2.5, delay: '1.2s', duration: '11s' },
  { left: '38%', top: '34%', size: 2, delay: '2.4s', duration: '10s' },
  { left: '62%', top: '24%', size: 3, delay: '0.8s', duration: '12s' },
  { left: '75%', top: '68%', size: 2.5, delay: '1.9s', duration: '9.5s' },
  { left: '88%', top: '32%', size: 3, delay: '3.1s', duration: '11.5s' },
  { left: '18%', top: '52%', size: 2, delay: '2.8s', duration: '10.5s' },
  { left: '82%', top: '82%', size: 2, delay: '0.5s', duration: '13s' },
  { left: '47%', top: '16%', size: 2.5, delay: '1.5s', duration: '9s' },
  { left: '53%', top: '80%', size: 2.5, delay: '2.1s', duration: '11s' },
];

export const WelcomeDoorOverlay: React.FC<WelcomeDoorOverlayProps> = ({
  isPlaying,
  onToggleMusic,
  onEnterClick,
  onOpeningStart,
  onOpened,
}) => {
  const [phase, setPhase] = useState<'closed' | 'bloom' | 'opening'>('closed');

  // Kunci scroll halaman Beranda selama gerbang pembuka belum selesai terbuka
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow || 'auto';
    };
  }, []);

  const handleEnter = () => {
    if (phase !== 'closed') return;
    onEnterClick();
    setPhase('bloom');

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onOpeningStart();
      window.setTimeout(() => {
        document.body.style.overflow = 'auto';
        onOpened();
      }, 280);
      return;
    }

    // 250ms: Mulai ayunan pintu 3D & transisi masuk halaman Beranda
    window.setTimeout(() => {
      setPhase('opening');
      onOpeningStart();
    }, 250);

    // 1350ms: Lepas kunci scroll & bersihkan overlay dari DOM
    window.setTimeout(() => {
      document.body.style.overflow = 'auto';
      onOpened();
    }, 1350);
  };

  const isLeavingContent = phase !== 'closed';
  const isDoorsOpen = phase === 'opening';

  return (
    <div
      className="fixed inset-0 z-[9999] overflow-hidden select-none"
      style={{ perspective: '1600px' }}
      role="dialog"
      aria-modal="true"
      aria-label="Layar Sambutan Platform SWARAKU"
    >
      {/* Tombol Kontrol Suara di Pojok Kanan Atas */}
      <button
        type="button"
        onClick={onToggleMusic}
        className={`fixed top-5 right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-md text-xs font-bold transition-all duration-300 cursor-pointer ${
          isPlaying
            ? 'bg-[#D4AF37]/20 border-[#D4AF37]/60 text-[#F9EBB8]'
            : 'bg-white/10 hover:bg-white/15 border-white/25 text-white/90'
        } ${isLeavingContent ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        {isPlaying ? <Volume2 className="w-3.5 h-3.5 text-[#F3D97E]" /> : <VolumeX className="w-3.5 h-3.5" />}
        <span>{isPlaying ? 'Musik Nusantara' : 'Bisu'}</span>
      </button>

      {/* Pintu Kiri (50%) */}
      <div
        className="absolute inset-y-0 left-0 w-1/2 overflow-hidden bg-gradient-to-br from-[#06132B] via-[#091A3B] to-[#0D224A]"
        style={{
          transformOrigin: 'left center',
          transform: isDoorsOpen ? 'rotateY(-105deg) translateX(-12%)' : 'rotateY(0deg) translateX(0)',
          transition: 'transform 1050ms cubic-bezier(0.77, 0, 0.175, 1)',
          boxShadow: isDoorsOpen ? '28px 0 80px rgba(0,0,0,0.65)' : 'inset -2px 0 24px rgba(0,0,0,0.4)',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Bingkai Geometris Emas Champagne */}
        <div className="absolute inset-4 sm:inset-7 right-2 sm:right-3 border border-[#D4AF37]/35 rounded-l-sm pointer-events-none" />
        <div className="absolute inset-6 sm:inset-10 right-3 sm:right-5 border border-[#C89B3C]/18 pointer-events-none" />

        {/* Watermark Sulur / Batik Nusantara Halus */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 800"
          preserveAspectRatio="xMaxYMid slice"
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
        >
          <defs>
            <pattern id="swkDoorBatikLeft" width="80" height="80" patternUnits="userSpaceOnUse">
              <circle cx="40" cy="40" r="28" fill="none" stroke="#D4AF37" strokeWidth="1" />
              <ellipse cx="40" cy="18" rx="10" ry="18" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="40" cy="62" rx="10" ry="18" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="18" cy="40" rx="18" ry="10" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="62" cy="40" rx="18" ry="10" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <circle cx="40" cy="40" r="4" fill="#D4AF37" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#swkDoorBatikLeft)" />
        </svg>

        {/* Tepi Cahaya Emas di Sisi Pertemuan */}
        <div className="absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b from-transparent via-[#D4AF37]/75 to-transparent" />
      </div>

      {/* Pintu Kanan (50%) */}
      <div
        className="absolute inset-y-0 right-0 w-1/2 overflow-hidden bg-gradient-to-bl from-[#06132B] via-[#091A3B] to-[#0D224A]"
        style={{
          transformOrigin: 'right center',
          transform: isDoorsOpen ? 'rotateY(105deg) translateX(12%)' : 'rotateY(0deg) translateX(0)',
          transition: 'transform 1050ms cubic-bezier(0.77, 0, 0.175, 1)',
          boxShadow: isDoorsOpen ? '-28px 0 80px rgba(0,0,0,0.65)' : 'inset 2px 0 24px rgba(0,0,0,0.4)',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Bingkai Geometris Emas Champagne */}
        <div className="absolute inset-4 sm:inset-7 left-2 sm:left-3 border border-[#D4AF37]/35 rounded-r-sm pointer-events-none" />
        <div className="absolute inset-6 sm:inset-10 left-3 sm:left-5 border border-[#C89B3C]/18 pointer-events-none" />

        {/* Watermark Sulur / Batik Nusantara Halus */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 800"
          preserveAspectRatio="xMinYMid slice"
          className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
        >
          <defs>
            <pattern id="swkDoorBatikRight" width="80" height="80" patternUnits="userSpaceOnUse">
              <circle cx="40" cy="40" r="28" fill="none" stroke="#D4AF37" strokeWidth="1" />
              <ellipse cx="40" cy="18" rx="10" ry="18" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="40" cy="62" rx="10" ry="18" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="18" cy="40" rx="18" ry="10" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="62" cy="40" rx="18" ry="10" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <circle cx="40" cy="40" r="4" fill="#D4AF37" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#swkDoorBatikRight)" />
        </svg>

        {/* Tepi Cahaya Emas di Sisi Pertemuan */}
        <div className="absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b from-transparent via-[#D4AF37]/75 to-transparent" />
      </div>

      {/* Partikel Cahaya Emas Lembut */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
          isLeavingContent ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {GOLD_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-[#F3D97E] swaraku-door-particle"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              animationDuration: p.duration,
              boxShadow: '0 0 10px rgba(212,175,55,0.65)',
            }}
          />
        ))}
      </div>

      {/* Celah Cahaya Vertikal Tengah + Light Bloom Saat Membuka */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 transition-all duration-300"
        style={{
          width: phase === 'bloom' ? '14px' : isDoorsOpen ? '160px' : '2px',
          opacity: isDoorsOpen ? 0 : phase === 'bloom' ? 1 : 0.78,
          background:
            phase === 'bloom'
              ? 'linear-gradient(to bottom, transparent, rgba(255,250,230,0.95) 28%, rgba(212,175,55,0.95) 50%, rgba(34,211,238,0.85) 72%, transparent)'
              : 'linear-gradient(to bottom, transparent, rgba(212,175,55,0.85) 35%, rgba(34,211,238,0.8) 65%, transparent)',
          boxShadow:
            phase === 'bloom'
              ? '0 0 60px 24px rgba(253,230,138,0.72), 0 0 120px 40px rgba(34,211,238,0.35)'
              : '0 0 18px 2px rgba(212,175,55,0.45)',
        }}
      />

      {/* Konten Sambutan Melayang di Tengah Pertemuan Pintu */}
      <div
        className="relative z-20 flex flex-col items-center justify-center min-h-full px-6 py-12 text-center"
        style={{
          opacity: isLeavingContent ? 0 : 1,
          transform: isLeavingContent ? 'translateY(-18px) scale(1.05)' : 'translateY(0) scale(1)',
          transition: 'opacity 300ms cubic-bezier(0.16, 1, 0.3, 1), transform 300ms cubic-bezier(0.16, 1, 0.3, 1)',
          pointerEvents: isLeavingContent ? 'none' : 'auto',
        }}
      >
        {/* Medali Lingkaran Bercahaya Logo SWARAKU */}
        <div className="relative mb-7 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-full swaraku-orbit-ring-1"
            style={{
              background:
                'conic-gradient(from 0deg, rgba(212,175,55,0.9), rgba(6,182,212,0.75), transparent 45%, rgba(212,175,55,0.6), transparent 80%, rgba(212,175,55,0.9))',
              maskImage: 'radial-gradient(closest-side, transparent 88%, black 90%)',
              WebkitMaskImage: 'radial-gradient(closest-side, transparent 88%, black 90%)',
            }}
          />
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white shadow-[0_0_50px_rgba(212,175,55,0.35),0_0_24px_rgba(6,182,212,0.28)] border-2 border-[#D4AF37]/75 flex items-center justify-center p-4">
            <SwarakuLogo variant="icon" size={76} />
          </div>
        </div>

        {/* Label Kecil Kapital Emas */}
        <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.26em] text-[#E6C76B] mb-3">
          PLATFORM DIGITAL TIM PEMENANGAN
        </p>

        {/* Judul Utama */}
        <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-50 leading-tight max-w-3xl text-balance">
          Selamat Datang di{' '}
          <span className="bg-gradient-to-r from-[#F3D97E] via-[#D4AF37] to-[#67E8F9] bg-clip-text text-transparent">
            SWARAKU
          </span>
        </h1>

        {/* Kalimat Opening */}
        <p className="mt-4 sm:mt-5 max-w-2xl text-sm sm:text-base lg:text-lg text-sky-100/85 leading-relaxed">
          Menyatukan data pemilih, menggerakkan barisan relawan, dan mengawal setiap suara dengan
          presisi menuju kemenangan yang terukur.
        </p>

        {/* Garis Hias Emas Tipis */}
        <div
          aria-hidden="true"
          className="mt-6 mb-8 w-28 h-[1.5px] bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent"
        />

        {/* Tombol Utama "Masuk" dengan Shimmer */}
        <button
          type="button"
          onClick={handleEnter}
          className="group relative overflow-hidden inline-flex items-center justify-center gap-2.5 min-w-[200px] sm:min-w-[230px] px-9 py-4 rounded-full bg-gradient-to-r from-[#C89B3C] via-[#0D9488] to-[#1D4ED8] text-white font-extrabold text-sm sm:text-base tracking-wide shadow-[0_12px_36px_rgba(6,182,212,0.32),0_0_0_1px_rgba(243,217,126,0.55)] hover:shadow-[0_16px_44px_rgba(212,175,55,0.45),0_0_0_1.5px_rgba(243,217,126,0.85)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />
          <span className="relative z-10">Masuk</span>
          <ArrowRight className="relative z-10 w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
};
