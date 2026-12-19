import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import React from 'react';

/**
 * Konfigurasi opsional file audio kustom MP3 Nusantara/Gamelan.
 * Jika diisi (contoh: "/audio/gamelan-opening.mp3"), sistem otomatis memutar
 * file MP3 tersebut dengan loop halus + fade-in/fade-out.
 * Jika dikosongkan, synthesizer Web Audio API Gamelan Nusantara bawaan aktif otomatis.
 */
const CUSTOM_NUSANTARA_AUDIO_URL = '';

// Tangga nada pentatonis Nusantara lembut (Skala Slendro/Pelog harmonis)
const MELODY_NOTES_HZ = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
];

// Pola melodi tenang dan berwibawa khas gamelan modern (index ke MELODY_NOTES_HZ, -1 = jeda)
const GAMELAN_PHRASE: Array<{ note: number; beatMs: number; gain: number; decay: number }> = [
  { note: 4, beatMs: 780, gain: 0.42, decay: 2.6 },  // A4
  { note: 3, beatMs: 780, gain: 0.36, decay: 2.4 },  // G4
  { note: 2, beatMs: 820, gain: 0.4, decay: 2.7 },   // E4
  { note: 1, beatMs: 780, gain: 0.34, decay: 2.5 },  // D4
  { note: 0, beatMs: 1180, gain: 0.46, decay: 3.4 }, // C4
  { note: 2, beatMs: 760, gain: 0.35, decay: 2.3 },  // E4
  { note: 3, beatMs: 780, gain: 0.38, decay: 2.6 },  // G4
  { note: 5, beatMs: 1080, gain: 0.42, decay: 3.2 }, // C5
  { note: 4, beatMs: 780, gain: 0.36, decay: 2.6 },  // A4
  { note: 3, beatMs: 780, gain: 0.34, decay: 2.5 },  // G4
  { note: 2, beatMs: 920, gain: 0.38, decay: 2.8 },  // E4
  { note: 1, beatMs: 760, gain: 0.32, decay: 2.4 },  // D4
  { note: 3, beatMs: 800, gain: 0.36, decay: 2.5 },  // G4
  { note: 2, beatMs: 820, gain: 0.34, decay: 2.5 },  // E4
  { note: 0, beatMs: 1500, gain: 0.45, decay: 3.8 }, // C4 (penutup siklus)
  { note: -1, beatMs: 950, gain: 0, decay: 0 },      // Jeda nafas
];

const TARGET_MASTER_GAIN = 0.28; // Nyaman ~28%

interface AudioEngineRefs {
  ctx: AudioContext | null;
  masterGain: GainNode | null;
  filterNode: BiquadFilterNode | null;
  padOscs: OscillatorNode[];
  padGain: GainNode | null;
  stepTimer: number | null;
  customAudio: HTMLAudioElement | null;
  fadeTimer: number | null;
  phraseIdx: number;
}

export function useNusantaraGamelanAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(false);
  const refs = useRef<AudioEngineRefs>({
    ctx: null,
    masterGain: null,
    filterNode: null,
    padOscs: [],
    padGain: null,
    stepTimer: null,
    customAudio: null,
    fadeTimer: null,
    phraseIdx: 0,
  });

  const clearTimers = useCallback(() => {
    if (refs.current.stepTimer !== null) {
      window.clearTimeout(refs.current.stepTimer);
      refs.current.stepTimer = null;
    }
    if (refs.current.fadeTimer !== null) {
      window.clearInterval(refs.current.fadeTimer);
      refs.current.fadeTimer = null;
    }
  }, []);

  const ensureSynthContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!refs.current.ctx) {
      const ctx = new AudioCtx();
      const filterNode = ctx.createBiquadFilter();
      filterNode.type = 'lowpass';
      filterNode.frequency.setValueAtTime(1650, ctx.currentTime);
      filterNode.Q.setValueAtTime(0.7, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      filterNode.connect(masterGain);
      masterGain.connect(ctx.destination);

      refs.current.ctx = ctx;
      refs.current.filterNode = filterNode;
      refs.current.masterGain = masterGain;
    }
    return refs.current.ctx;
  }, []);

  // Instrumen 1: Gender / Saron Lembut (sine + subtle triangle harmonic + slight acoustic shimmer)
  const triggerGamelanNote = useCallback((freq: number, noteGain: number, decaySec: number) => {
    const ctx = refs.current.ctx;
    const dest = refs.current.filterNode;
    if (!ctx || !dest || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(noteGain, now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0008, now + decaySec);
    env.connect(dest);

    // Nada utama (sine hangat)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.connect(env);

    // Kembaran nada ombak tipis (shimmer akustik khas gamelan Jawa/Bali)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 1.0028, now);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.32, now);
    osc2.connect(osc2Gain);
    osc2Gain.connect(env);

    // Harmonik atas lembut (triangle)
    const osc3 = ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(freq * 2, now);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.08, now);
    osc3Gain.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(decaySec * 0.65, 1.4));
    osc3.connect(osc3Gain);
    osc3Gain.connect(env);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    const stopAt = now + decaySec + 0.08;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }, []);

  // Instrumen 2: Gong Ageng Hangat (dentuman bass dalam bergema lembut)
  const triggerGong = useCallback((strength = 0.72) => {
    const ctx = refs.current.ctx;
    const dest = refs.current.masterGain;
    if (!ctx || !dest || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const gongFilter = ctx.createBiquadFilter();
    gongFilter.type = 'lowpass';
    gongFilter.frequency.setValueAtTime(280, now);
    gongFilter.frequency.exponentialRampToValueAtTime(110, now + 5.5);

    const gongEnv = ctx.createGain();
    gongEnv.gain.setValueAtTime(0.0001, now);
    gongEnv.gain.linearRampToValueAtTime(strength, now + 0.09);
    gongEnv.gain.exponentialRampToValueAtTime(0.0008, now + 6.4);

    gongFilter.connect(gongEnv);
    gongEnv.connect(dest);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(65.41, now); // C2
    sub.frequency.exponentialRampToValueAtTime(64.2, now + 5.8);
    sub.connect(gongFilter);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(98.0, now); // G2 lembut
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.32, now);
    body.connect(bodyGain);
    bodyGain.connect(gongFilter);

    sub.start(now);
    body.start(now);
    sub.stop(now + 6.6);
    body.stop(now + 6.6);
  }, []);

  // Instrumen 3: Pad Suling / Ambience Nusantara
  const startPad = useCallback(() => {
    const ctx = refs.current.ctx;
    const dest = refs.current.filterNode;
    if (!ctx || !dest || refs.current.padOscs.length > 0) return;

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(580, ctx.currentTime);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    padGain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 2.2);

    padFilter.connect(padGain);
    padGain.connect(dest);

    const droneFreqs = [130.81, 196.0, 261.63]; // C3, G3, C4
    const oscs = droneFreqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (idx === 1 ? 0.35 : 0), ctx.currentTime);
      osc.connect(padFilter);
      osc.start(ctx.currentTime);
      return osc;
    });

    refs.current.padOscs = oscs;
    refs.current.padGain = padGain;
  }, []);

  const stopPad = useCallback(() => {
    const ctx = refs.current.ctx;
    const padGain = refs.current.padGain;
    const oscs = refs.current.padOscs;
    refs.current.padOscs = [];
    refs.current.padGain = null;
    if (!ctx || !padGain) {
      oscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      return;
    }
    const now = ctx.currentTime;
    try {
      padGain.gain.cancelScheduledValues(now);
      padGain.gain.setValueAtTime(Math.max(0.0001, padGain.gain.value), now);
      padGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    } catch {
      // ignore
    }
    oscs.forEach((o) => {
      try {
        o.stop(now + 0.65);
      } catch {
        // ignore
      }
    });
  }, []);

  const scheduleNextNote = useCallback(() => {
    if (!isPlayingRef.current) return;
    const step = GAMELAN_PHRASE[refs.current.phraseIdx];
    refs.current.phraseIdx = (refs.current.phraseIdx + 1) % GAMELAN_PHRASE.length;

    if (step.note >= 0) {
      triggerGamelanNote(MELODY_NOTES_HZ[step.note], step.gain, step.decay);
    }
    // Gong halus di akhir siklus melodi
    if (refs.current.phraseIdx === GAMELAN_PHRASE.length - 1) {
      triggerGong(0.36);
    }

    refs.current.stepTimer = window.setTimeout(scheduleNextNote, step.beatMs);
  }, [triggerGamelanNote, triggerGong]);

  const startMusic = useCallback(
    async (options?: { withGong?: boolean }) => {
      const withGong = Boolean(options?.withGong);

      // Mode MP3 kustom jika diisi
      if (CUSTOM_NUSANTARA_AUDIO_URL.trim().length > 0) {
        try {
          if (!refs.current.customAudio) {
            const audio = new Audio(CUSTOM_NUSANTARA_AUDIO_URL.trim());
            audio.loop = true;
            audio.volume = 0;
            refs.current.customAudio = audio;
          }
          const audio = refs.current.customAudio;
          await audio.play();
          isPlayingRef.current = true;
          setIsPlaying(true);
          if (refs.current.fadeTimer !== null) {
            window.clearInterval(refs.current.fadeTimer);
          }
          refs.current.fadeTimer = window.setInterval(() => {
            if (!refs.current.customAudio) return;
            const next = Math.min(TARGET_MASTER_GAIN, refs.current.customAudio.volume + 0.02);
            refs.current.customAudio.volume = next;
            if (next >= TARGET_MASTER_GAIN && refs.current.fadeTimer !== null) {
              window.clearInterval(refs.current.fadeTimer);
              refs.current.fadeTimer = null;
            }
          }, 80);
        } catch {
          // Autoplay mungkin diblokir browser — diam secara aman
        }
        return;
      }

      // Mode Synthesizer Web Audio API Gamelan Nusantara (default)
      const ctx = ensureSynthContext();
      if (!ctx || !refs.current.masterGain) return;

      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
      } catch {
        return;
      }

      const now = ctx.currentTime;
      refs.current.masterGain.gain.cancelScheduledValues(now);
      refs.current.masterGain.gain.setValueAtTime(
        Math.max(0.0001, refs.current.masterGain.gain.value),
        now
      );
      refs.current.masterGain.gain.linearRampToValueAtTime(TARGET_MASTER_GAIN, now + 0.9);

      startPad();

      if (withGong) {
        triggerGong(0.75);
      }

      if (!isPlayingRef.current) {
        isPlayingRef.current = true;
        setIsPlaying(true);
        if (refs.current.stepTimer !== null) {
          window.clearTimeout(refs.current.stepTimer);
        }
        // Beri jeda halus 450ms saat gong berbunyi ketika pintu terbuka
        refs.current.stepTimer = window.setTimeout(scheduleNextNote, withGong ? 520 : 120);
      }
    },
    [ensureSynthContext, scheduleNextNote, startPad, triggerGong]
  );

  const stopMusic = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    clearTimers();

    if (refs.current.customAudio) {
      const audio = refs.current.customAudio;
      audio.pause();
      audio.volume = 0;
    }

    const ctx = refs.current.ctx;
    const masterGain = refs.current.masterGain;
    stopPad();
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      try {
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      } catch {
        // ignore
      }
    }
  }, [clearTimers, stopPad]);

  const toggleMusic = useCallback(() => {
    if (isPlayingRef.current) {
      stopMusic();
    } else {
      void startMusic({ withGong: false });
    }
  }, [startMusic, stopMusic]);

  // Cleanup total saat keluar dari halaman Website
  useEffect(() => {
    return () => {
      isPlayingRef.current = false;
      clearTimers();
      if (refs.current.customAudio) {
        refs.current.customAudio.pause();
        refs.current.customAudio = null;
      }
      stopPad();
      if (refs.current.ctx) {
        const ctx = refs.current.ctx;
        refs.current.ctx = null;
        refs.current.masterGain = null;
        refs.current.filterNode = null;
        void ctx.close().catch(() => {});
      }
    };
  }, [clearTimers, stopPad]);

  return { isPlaying, startMusic, stopMusic, toggleMusic };
}

interface FloatingAudioControlProps {
  isPlaying: boolean;
  onToggle: () => void;
}

/**
 * Tombol kontrol musik mengambang di POJOK KIRI BAWAH agar tidak
 * bertabrakan dengan tombol Live Chat / Hubungi Kami di kanan bawah.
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
      className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-full bg-[#06132B]/92 hover:bg-[#0D224A] text-white border border-[#D4AF37]/55 shadow-[0_8px_24px_rgba(6,19,43,0.35)] backdrop-blur-md transition-all duration-200 cursor-pointer active:scale-95"
    >
      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-[#D4AF37]/20 text-[#F3D97E]">
        {isPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
      </span>

      <span className="flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
        {[0, 1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={`w-[2.5px] rounded-full transition-all duration-300 ${
              isPlaying ? 'bg-[#D4AF37] swaraku-eq-bar' : 'bg-slate-400/70 h-1'
            }`}
            style={
              isPlaying
                ? {
                    animationDelay: `${bar * 0.16}s`,
                    height: bar % 2 === 0 ? '100%' : '65%',
                  }
                : undefined
            }
          />
        ))}
      </span>

      <span className="text-[11px] font-bold tracking-wide text-[#F9EBB8] hidden sm:inline whitespace-nowrap">
        {isPlaying ? 'Musik Nusantara' : 'Bisu'}
      </span>
    </button>
  );
};
