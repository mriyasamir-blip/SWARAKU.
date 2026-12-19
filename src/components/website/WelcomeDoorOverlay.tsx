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

export const WelcomeDoorOverlay: React.FC<WelcomeDoorOverlayProps> = ({
  isPlaying,
  onToggleMusic,
  onEnterClick,
  onOpeningStart,
  onOpened,
}) => {
  const [phase, setPhase] = useState<'closed' | 'opening'>('closed');

  // Kunci scroll halaman Beranda selama gerbang pembuka tampil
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

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    setPhase('opening');
    onOpeningStart();

    const unmountDelay = prefersReduced ? 320 : 1260;
    window.setTimeout(() => {
      document.body.style.overflow = 'auto';
      onOpened();
    }, unmountDelay);
  };

  const isOpening = phase === 'opening';

  return (
    <div
      className="fixed inset-0 z-[9999] overflow-hidden select-none"
      style={{ perspective: '1600px' }}
      role="dialog"
      aria-modal="true"
      aria-label="Layar Sambutan Platform SWARAKU"
    >
      {/* DUA PANEL PINTU 3D (tanpa garis tengah, tanpa border, tanpa celah/shadow saat diam) */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-[#071426]"
        style={{
          width: 'calc(50% + 1px)',
          transformOrigin: 'left center',
          transform: isOpening
            ? 'rotateY(-102deg) translateX(-14%)'
            : 'rotateY(0deg) translateX(0)',
          transition: 'transform 1100ms cubic-bezier(0.77, 0, 0.175, 1) 120ms',
          backfaceVisibility: 'hidden',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 bg-[#071426]"
        style={{
          width: 'calc(50% + 1px)',
          transformOrigin: 'right center',
          transform: isOpening
            ? 'rotateY(102deg) translateX(14%)'
            : 'rotateY(0deg) translateX(0)',
          transition: 'transform 1100ms cubic-bezier(0.77, 0, 0.175, 1) 120ms',
          backfaceVisibility: 'hidden',
        }}
      />

      {/* LAPISAN UTUH TANPA SAMBUNGAN SAAT DIAM (menjamin 0% garis sub-pixel di tengah layar) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#071426] pointer-events-none"
        style={{
          opacity: isOpening ? 0 : 1,
          transition: 'opacity 140ms ease-out',
        }}
      >
        {/* Pendaran radial sangat lembut di tengah belakang logo */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(14, 116, 144, 0.18) 0%, rgba(13, 34, 74, 0.16) 32%, rgba(7, 20, 38, 0) 64%)',
          }}
        />

        {/* Aksen motif batik super halus (opacity 2.5%) */}
        <svg
          viewBox="0 0 800 800"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full opacity-[0.025]"
        >
          <defs>
            <pattern id="swkMinimalBatik" width="96" height="96" patternUnits="userSpaceOnUse">
              <circle cx="48" cy="48" r="32" fill="none" stroke="#D4AF37" strokeWidth="1" />
              <ellipse cx="48" cy="24" rx="11" ry="20" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="48" cy="72" rx="11" ry="20" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="24" cy="48" rx="20" ry="11" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
              <ellipse cx="72" cy="48" rx="20" ry="11" fill="none" stroke="#D4AF37" strokeWidth="0.9" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#swkMinimalBatik)" />
        </svg>
      </div>

      {/* Tombol Kontrol Suara Minimalis di Pojok Kanan Atas */}
      <button
        type="button"
        onClick={onToggleMusic}
        className={`fixed top-5 right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-md text-xs font-semibold transition-all duration-300 cursor-pointer ${
          isPlaying
            ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-[#F4DDA0]'
            : 'bg-white/8 hover:bg-white/14 border-white/18 text-slate-200'
        } ${isOpening ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        {isPlaying ? (
          <Volume2 className="w-3.5 h-3.5 text-[#E8C96B]" />
        ) : (
          <VolumeX className="w-3.5 h-3.5" />
        )}
        <span>{isPlaying ? 'Musik Nusantara' : 'Bisu'}</span>
      </button>

      {/* Konten Sambutan Minimalis Modern di Tengah Layar */}
      <div
        className="relative z-20 flex flex-col items-center justify-center min-h-full px-6 py-12 text-center"
        style={{
          opacity: isOpening ? 0 : 1,
          transform: isOpening ? 'translateY(-12px) scale(1.02)' : 'translateY(0) scale(1)',
          transition:
            'opacity 260ms cubic-bezier(0.16, 1, 0.3, 1), transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          pointerEvents: isOpening ? 'none' : 'auto',
        }}
      >
        {/* Logo SWARAKU Bersih dengan Pendaran Cahaya Sangat Halus */}
        <div className="relative mb-9 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(212,175,55,0.16) 0%, rgba(14,165,233,0.1) 45%, transparent 72%)',
            }}
          />
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-white shadow-[0_14px_45px_rgba(0,0,0,0.35)] flex items-center justify-center p-4">
            <SwarakuLogo variant="icon" size={68} />
          </div>
        </div>

        {/* Label Kecil Minimalis Emas Champagne */}
        <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.28em] text-[#D4AF37] mb-3.5">
          PLATFORM DIGITAL TIM PEMENANGAN
        </p>

        {/* Judul Utama Minimalis & Tegas */}
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-tight max-w-2xl text-balance">
          Selamat Datang di SWARAKU
        </h1>

        {/* Subjudul Ringkas 1-2 Baris */}
        <p className="mt-4 max-w-lg text-sm sm:text-base text-[#CBD5E1] leading-relaxed font-normal">
          Menyatukan data pemilih, menggerakkan barisan relawan, dan mengawal setiap suara dengan
          presisi menuju kemenangan yang terukur.
        </p>

        {/* Tombol "Masuk" Minimalis Premium */}
        <button
          type="button"
          onClick={handleEnter}
          className="group mt-9 inline-flex items-center justify-center gap-2.5 min-w-[184px] sm:min-w-[208px] px-9 py-3.5 rounded-full bg-white hover:bg-[#F8FAFC] text-[#071426] font-bold text-sm sm:text-base tracking-wide shadow-[0_10px_30px_rgba(0,0,0,0.28)] hover:shadow-[0_12px_36px_rgba(212,175,55,0.28),0_0_0_1px_rgba(212,175,55,0.5)] transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer"
        >
          <span>Masuk</span>
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
};
