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
import {
  NusantaraCardAccent,
  NusantaraSectionBadge,
  NusantaraTitleDivider,
} from './NusantaraOrnamentKit';

const GOOGLE_DRIVE_VIDEO_EMBED_URL =
  'https://drive.google.com/file/d/1-1sNtDzEIDwkFZjX8A9K1TYK5_wITsLq/preview';
const GOOGLE_DRIVE_VIDEO_VIEW_URL =
  'https://drive.google.com/file/d/1-1sNtDzEIDwkFZjX8A9K1TYK5_wITsLq/view?usp=drive_link';

interface BerandaVideoSectionProps {
  id?: string;
  isMusicPlaying: boolean;
  onPauseMusic: () => void;
  onResumeMusic: () => void;
  onOpenDashboard: () => void;
}

const KEY_HIGHLIGHTS = [
  {
    title: 'AI OCR e-KTP & Validasi DPT',
    desc: 'Cocokkan NIK 16 digit otomatis per TPS.',
    icon: ScanLine,
    iconBg: 'bg-cyan-50 text-cyan-700 border-cyan-100',
    accent: 'from-cyan-500 to-teal-500',
  },
  {
    title: 'Struktur Tim Berjenjang',
    desc: '6 tier RBAC terkunci per wilayah.',
    icon: Network,
    iconBg: 'bg-amber-50 text-amber-800 border-amber-200',
    accent: 'from-[#0B1E4A] to-[#D4AF37]',
  },
  {
    title: 'Aman dengan Offline Sync',
    desc: 'Tetap jalan di TPS tanpa sinyal.',
    icon: WifiOff,
    iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    accent: 'from-emerald-600 to-teal-600',
  },
  {
    title: 'Rekap C1 Plano & Peta GIS',
    desc: 'Pantau hasil & zona suara real-time.',
    icon: BarChart3,
    iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    accent: 'from-indigo-600 to-sky-600',
  },
] as const;

export const BerandaVideoSection: React.FC<BerandaVideoSectionProps> = ({
  id = 'video-profil-beranda',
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
      id={id}
      className="bg-white border-b border-slate-200/80 py-16 md:py-20 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Header selaras desain Tentang Kami (Navy-Gold Nusantara) */}
        <ScrollRevealBidirectional
          variant="direction-fade"
          durationMs={660}
          className="text-center max-w-3xl mx-auto space-y-3"
        >
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <NusantaraSectionBadge>
              <span className="inline-flex items-center gap-1.5">
                <Play className="w-3 h-3 fill-current" />
                <span>Video Profil Resmi &bull; 1 Menit</span>
              </span>
            </NusantaraSectionBadge>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B1E4A] tracking-tight leading-tight text-balance">
            Lihat Cara Kerja Ekosistem SWARAKU
          </h2>

          <NusantaraTitleDivider />

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
            Dari AI OCR e-KTP, struktur tim berjenjang, Offline Sync di pelosok, pengawalan Form
            C1 Plano, hingga Pusat Komando real-time.
          </p>
        </ScrollRevealBidirectional>

        {/* Bingkai Teater Video selaras kartu Tentang Kami */}
        <ScrollRevealBidirectional
          variant="zoom-fade"
          delayMs={80}
          durationMs={720}
          className="max-w-5xl mx-auto space-y-6"
        >
          <div className="relative rounded-3xl bg-gradient-to-br from-[#0B1E4A] via-[#12295F] to-[#17326B] p-2 sm:p-3 border border-[#D4AF37]/55 shadow-[0_24px_56px_-18px_rgba(11,30,74,0.32)]">
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-[#071426] ring-1 ring-white/10">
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

            {/* Footer bar ringkas di dalam bingkai Navy-Gold */}
            <div className="px-2.5 sm:px-3 pt-3 pb-1 flex flex-col sm:flex-row items-center justify-between gap-3">
              <a
                href={GOOGLE_DRIVE_VIDEO_VIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <Maximize2 className="w-4 h-4 text-[#F4D675]" />
                <span>Buka Video di Layar Penuh</span>
              </a>

              <button
                type="button"
                onClick={onOpenDashboard}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#E5C55B] hover:from-[#C5A028] hover:to-[#D4AF37] text-[#0B1E4A] text-xs sm:text-sm font-extrabold shadow-md transition-all cursor-pointer"
              >
                <span>Coba Simulasi Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Catatan Auto-Pause Musik Latar */}
          {autoPausedMusic && !isMusicPlaying && (
            <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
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

          {/* Bilah Ringkasan 4 Poin Kunci (mengikuti pola kartu Tentang Kami) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {KEY_HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="relative overflow-hidden bg-slate-50 rounded-2xl border border-slate-200/90 p-4 flex flex-col gap-2.5 hover:bg-sky-50/40 hover:border-[#D4AF37]/65 hover:shadow-sm transition-all"
                >
                  <NusantaraCardAccent
                    variant={idx % 2 === 0 ? 'kawung' : 'sulur'}
                    accentClass={`bg-gradient-to-r ${item.accent}`}
                  />
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollRevealBidirectional>
      </div>
    </section>
  );
};
