import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

/**
 * Sumber file audio asli pembuka Website SWARAKU (HTML5 Audio murni, tanpa synthesizer).
 * Menggunakan file MP3 yang diunggah di: public/assets/aistudio/u8ZaMQIF9uM-WeIiIG5qEyCGjvdn_da6231e1.mp3
 */
const OPENING_AUDIO_SRC = '/assets/aistudio/u8ZaMQIF9uM-WeIiIG5qEyCGjvdn_da6231e1.mp3';
const TARGET_VOLUME = 0.7;
const FADE_IN_DURATION_MS = 1000;
const FADE_STEP_MS = 50;

export function useNusantaraGamelanAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);

  const clearFadeTimer = useCallback(() => {
    if (fadeTimerRef.current !== null) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const ensureAudio = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioRef.current) {
      const audio = new Audio(OPENING_AUDIO_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audio.addEventListener('error', () => {
        clearFadeTimer();
        isPlayingRef.current = false;
        setIsPlaying(false);
      });
      audioRef.current = audio;
    }
    return audioRef.current;
  }, [clearFadeTimer]);

  const fadeInToTarget = useCallback(
    (audio: HTMLAudioElement) => {
      clearFadeTimer();
      const steps = Math.max(1, Math.round(FADE_IN_DURATION_MS / FADE_STEP_MS));
      const increment = TARGET_VOLUME / steps;
      audio.volume = 0;
      let currentStep = 0;

      fadeTimerRef.current = window.setInterval(() => {
        currentStep += 1;
        const nextVol = Math.min(TARGET_VOLUME, currentStep * increment);
        try {
          audio.volume = nextVol;
        } catch {
          clearFadeTimer();
          return;
        }
        if (currentStep >= steps || nextVol >= TARGET_VOLUME) {
          clearFadeTimer();
        }
      }, FADE_STEP_MS);
    },
    [clearFadeTimer]
  );

  const startMusic = useCallback(
    async (options?: { withGong?: boolean; resetToStart?: boolean }) => {
      const audio = ensureAudio();
      if (!audio) return;

      try {
        if (options?.withGong || options?.resetToStart) {
          audio.currentTime = 0;
        }
        audio.volume = 0;
        await audio.play();
        isPlayingRef.current = true;
        setIsPlaying(true);
        fadeInToTarget(audio);
      } catch {
        // File belum tersedia atau diblokir kebijakan autoplay — tangani aman tanpa crash
        clearFadeTimer();
        isPlayingRef.current = false;
        setIsPlaying(false);
      }
    },
    [clearFadeTimer, ensureAudio, fadeInToTarget]
  );

  const stopMusic = useCallback(() => {
    clearFadeTimer();
    isPlayingRef.current = false;
    setIsPlaying(false);
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.volume = 0;
      } catch {
        // ignore
      }
    }
  }, [clearFadeTimer]);

  const toggleMusic = useCallback(() => {
    if (isPlayingRef.current) {
      stopMusic();
    } else {
      void startMusic({ resetToStart: false });
    }
  }, [startMusic, stopMusic]);

  // Otomatis hentikan lagu saat pengguna keluar dari tab/halaman/browser atau berpindah mode
  useEffect(() => {
    const pauseImmediately = () => {
      clearFadeTimer();
      isPlayingRef.current = false;
      setIsPlaying(false);
      const audio = audioRef.current;
      if (audio) {
        try {
          audio.pause();
          audio.volume = 0;
        } catch {
          // ignore
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseImmediately();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', pauseImmediately);
    window.addEventListener('beforeunload', pauseImmediately);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', pauseImmediately);
      window.removeEventListener('beforeunload', pauseImmediately);
      clearFadeTimer();
      isPlayingRef.current = false;
      const audio = audioRef.current;
      if (audio) {
        try {
          audio.pause();
          audio.src = '';
        } catch {
          // ignore
        }
        audioRef.current = null;
      }
    };
  }, [clearFadeTimer]);

  return { isPlaying, startMusic, stopMusic, toggleMusic };
}

interface FloatingAudioControlProps {
  isPlaying: boolean;
  onToggle: () => void;
}

/**
 * Tombol kontrol musik minimalis di POJOK KIRI BAWAH agar tidak bertabrakan
 * dengan tombol Hubungi Kami / Live Chat di kanan bawah.
 */
export const NusantaraAudioFloatingControl: React.FC<FloatingAudioControlProps> = ({
  isPlaying,
  onToggle,
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPlaying ? 'Bisukan Musik Nusantara' : 'Putar Musik Nusantara'}
      title={isPlaying ? 'Jeda / Bisukan Musik Nusantara' : 'Putar Musik Nusantara'}
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#071426]/92 hover:bg-[#0D224A] text-white border border-[#D4AF37]/40 shadow-[0_8px_24px_rgba(7,20,38,0.32)] backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95"
    >
      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#D4AF37]/15 text-[#E8C96B]">
        {isPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
      </span>

      <span className="flex items-end gap-[2.5px] h-3" aria-hidden="true">
        {[0, 1, 2].map((bar) => (
          <span
            key={bar}
            className={`w-[2px] rounded-full transition-all duration-300 ${
              isPlaying ? 'bg-[#D4AF37] swaraku-eq-bar' : 'bg-slate-400/70 h-1'
            }`}
            style={
              isPlaying
                ? {
                    animationDelay: `${bar * 0.16}s`,
                    height: bar === 1 ? '100%' : '60%',
                  }
                : undefined
            }
          />
        ))}
      </span>

      <span className="text-[11px] font-semibold tracking-wide text-slate-100 hidden sm:inline whitespace-nowrap">
        {isPlaying ? 'Musik Nusantara' : 'Bisu'}
      </span>
    </button>
  );
};
