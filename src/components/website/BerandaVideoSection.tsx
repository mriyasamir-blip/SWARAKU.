import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Maximize2,
  Network,
  Play,
  ScanLine,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { ScrollRevealBidirectional } from './ScrollRevealBidirectional';
import { NusantaraTitleDivider } from './NusantaraOrnamentKit';

const GOOGLE_DRIVE_VIDEO_EMBED_URL =
  'https://drive.google.com/file/d/1-1sNtDzEIDwkFZjX8A9K1TYK5_wITsLq/preview';
const GOOGLE_DRIVE_VIDEO_VIEW_URL =
  'https://drive.google.com/file/d/1-1sNtDzEIDwkFZjX8A9K1TYK5_wITsLq/view?usp=drive_link';

interface BerandaVideoSectionProps {
  isMusicPlaying: boolean;
  onPauseMusic: () => void;
  onResumeMusic: () => void;
  onOpenDashboard: () => void;
}

const KEY_HIGHLIGHTS = [
  {
    title: 'AI OCR e-KTP & Validasi DPT',
    icon: ScanLine,
    iconWrapClass: 'bg-sky-100 text-[#0B1E4A]',
  },
  {
    title: 'Struktur Tim Berjenjang',
    icon: Network,
    iconWrapClass: 'bg-amber-100 text-amber-800',
  },
  {
    title: 'Aman dengan Offline Sync',
    icon: WifiOff,
    iconWrapClass: 'bg-emerald-100 text-emerald-800',
  },
  {
    title: 'Rekap C1 Plano & Peta GIS',
    icon: BarChart3,
    iconWrapClass: 'bg-cyan-100 text-[#0E7490]',
  },
] as const;

export const BerandaVideoSection: React.FC<BerandaVideoSectionProps> = ({
  isMusicPlaying,
  onPauseMusic,
  onResumeMusic,
  onOpenDashboard,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const isMusicPlayingRef = useRef(isMusicPlaying);
  const onPauseMusicRef = useRef(onPauseMusic);
  const [autoPausedMusic, setAutoPausedMusic] = useState(false);

  isMusicPlayingRef.current = isMusicPlaying;
  onPauseMusicRef.current = onPauseMusic;

  // Deteksi klik/interaksi di dalam iframe Google Drive agar musik latar otomatis dijeda
  useEffect(() => {
    const handleWindowBlur = () => {
      if (document.activeElement === iframeRef.current) {
        if (isMusicPlayingRef.current) {
          onPauseMusicRef.current();
          setAutoPausedMusic(true);
        }
      }
    };

    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, []);

  // Sembunyikan catatan auto-pause bila musik kembali diputar secara manual
  useEffect(() => {
    if (isMusicPlaying && autoPausedMusic) {
      setAutoPausedMusic(false);
    }
  }, [isMusicPlaying, autoPausedMusic]);

  const handleResumeMusicClick = () => {
    setAutoPausedMusic(false);
    onResumeMusic();
  };

  return (
    <section
      id="video-profil-beranda"
      className="relative z-10 overflow-x-hidden py-20 md:py-24 bg-gradient-to-b from-white/75 via-[#F4F8FF]/70 to-white/70 border-b border-sky-100/70 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header Tengah Ringkas */}
        <ScrollRevealBidirectional
          variant="direction-fade"
          durationMs={680}
          className="text-center max-w-3xl mx-auto space-y-3.5"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#0B1E4A] to-[#17326B] text-[#F4D675] border border-[#D4AF37]/50 text-xs font-bold uppercase tracking-wider shadow-xs">
            <Play className="w-3 h-3 fill-[#F4D675]" />
            <span>VIDEO PROFIL RESMI &bull; 1 MENIT</span>
          </span>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B1E4A] tracking-tight leading-tight text-balance">
            Lihat Cara Kerja Ekosistem SWARAKU
          </h2>

          <NusantaraTitleDivider />

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Dari AI OCR e-KTP, struktur tim berjenjang, Offline Sync di pelosok, pengawalan Form
            C1 Plano, hingga Pusat Komando real-time.
          </p>
        </ScrollRevealBidirectional>

        {/* Bingkai Teater Video + Ringkasan */}
        <ScrollRevealBidirectional
          variant="zoom-fade"
          delayMs={100}
          durationMs={740}
          className="max-w-5xl mx-auto space-y-5"
        >
          <div className="rounded-2xl p-1.5 sm:p-2 bg-gradient-to-br from-[#0B1E4A]/12 via-[#D4AF37]/30 to-[#0E7490]/15 border border-[#D4AF37]/40 shadow-[0_24px_60px_-20px_rgba(11,30,74,0.28)]">
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-[#071426] border border-[#0B1E4A]/20">
              <iframe
                ref={iframeRef}
                src={GOOGLE_DRIVE_VIDEO_EMBED_URL}
                title="Video Profil SWARAKU"
                className="w-full h-full border-0"
                allow="autoplay; fullscreen"
                allowFullScreen
                loading="lazy"
              />
            </div>
          </div>

          {/* Catatan Auto-Pause Musik Latar */}
          {autoPausedMusic && !isMusicPlaying && (
            <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200/90 text-xs text-amber-950">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Volume2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Musik latar dijeda otomatis agar suara video jernih</span>
              </span>
              <button
                type="button"
                onClick={handleResumeMusicClick}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0B1E4A] hover:bg-[#17326B] text-[#F4D675] font-bold text-[11px] transition-colors cursor-pointer"
              >
                <span>Putar Kembali Musik</span>
              </button>
            </div>
          )}

          {/* Bilah Ringkasan 4 Poin Kunci */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {KEY_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-white border border-sky-100 shadow-2xs hover:border-[#D4AF37]/55 transition-colors"
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.iconWrapClass}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs sm:text-[13px] font-bold text-[#0B1E4A] leading-snug">
                    {item.title}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Baris Aksi Bawah Bingkai */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <a
              href={GOOGLE_DRIVE_VIDEO_VIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#0B1E4A] border border-slate-200 hover:border-[#D4AF37]/60 text-xs sm:text-sm font-bold shadow-2xs transition-colors"
            >
              <Maximize2 className="w-4 h-4 text-[#0E7490]" />
              <span>Buka Video di Layar Penuh</span>
            </a>

            <button
              type="button"
              onClick={onOpenDashboard}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B1E4A] to-[#0E7490] hover:from-[#17326B] hover:to-[#0C657D] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
            >
              <span>Coba Simulasi Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </ScrollRevealBidirectional>
      </div>
    </section>
  );
};
