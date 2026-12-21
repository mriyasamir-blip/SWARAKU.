import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Keyboard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';

export type HumanVerificationTheme = 'apps' | 'pusat' | 'agent';

type ChallengeMode = 'slide' | 'captcha';

const VALIDITY_SECONDS = 120; // Berlaku 2 menit
const VERIFY_SPINNER_MS = 420; // Indikator loading putar singkat (~400ms)
const MAX_FAILED_ATTEMPTS = 5;
const COOLDOWN_DURATION_SECONDS = 30;
const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface ThemeTokens {
  shieldIcon: string;
  checkboxHover: string;
  checkboxActiveBorder: string;
  sliderFill: string;
  sliderThumb: string;
  sliderThumbRing: string;
  modeLink: string;
  verifyBtn: string;
  focusRing: string;
}

const THEME_MAP: Record<HumanVerificationTheme, ThemeTokens> = {
  apps: {
    shieldIcon: 'text-cyan-600',
    checkboxHover: 'hover:border-sky-500',
    checkboxActiveBorder: 'border-sky-600 bg-sky-50',
    sliderFill: 'from-sky-500/20 to-cyan-500/30',
    sliderThumb: 'bg-gradient-to-br from-sky-600 to-cyan-500 text-white shadow-sky-500/25',
    sliderThumbRing: 'ring-sky-300',
    modeLink: 'text-sky-700 hover:text-sky-900',
    verifyBtn: 'bg-sky-600 hover:bg-sky-700 text-white',
    focusRing: 'focus:ring-sky-500/25 focus:border-sky-500',
  },
  pusat: {
    shieldIcon: 'text-[#C89B3C]',
    checkboxHover: 'hover:border-[#0B1E4A]',
    checkboxActiveBorder: 'border-[#0B1E4A] bg-slate-100',
    sliderFill: 'from-[#0B1E4A]/15 to-[#C89B3C]/30',
    sliderThumb: 'bg-gradient-to-br from-[#0B1E4A] to-[#1E3A8A] text-[#F3DC9B] shadow-[#0B1E4A]/25',
    sliderThumbRing: 'ring-[#C89B3C]/60',
    modeLink: 'text-[#0B1E4A] hover:text-[#132C66]',
    verifyBtn: 'bg-[#0B1E4A] hover:bg-[#132C66] text-white',
    focusRing: 'focus:ring-[#0B1E4A]/20 focus:border-[#0B1E4A]',
  },
  agent: {
    shieldIcon: 'text-indigo-600',
    checkboxHover: 'hover:border-indigo-500',
    checkboxActiveBorder: 'border-indigo-600 bg-indigo-50',
    sliderFill: 'from-indigo-500/20 to-blue-500/30',
    sliderThumb: 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-indigo-500/25',
    sliderThumbRing: 'ring-indigo-300',
    modeLink: 'text-indigo-700 hover:text-indigo-900',
    verifyBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    focusRing: 'focus:ring-indigo-500/25 focus:border-indigo-600',
  },
};

function generateCaptchaCode(length = 5): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => CAPTCHA_CHARS[b % CAPTCHA_CHARS.length]).join('');
}

function formatRemainingTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface LoginSecurityGuard {
  isVerified: boolean;
  resetSignal: number;
  shakeSignal: number;
  verifyError: string | null;
  cooldownSeconds: number;
  isCoolingDown: boolean;
  onVerifiedChange: (verified: boolean) => void;
  ensureVerified: () => boolean;
  recordFailedAttempt: () => void;
  recordSuccess: () => void;
  resetVerification: () => void;
}

/**
 * Hook keamanan ringan di sisi klien untuk memaksa verifikasi manusia
 * dan memberi jeda 30 detik setelah 5 kali percobaan login gagal berturut-turut.
 */
export function useLoginSecurityGuard(storageKey: string): LoginSecurityGuard {
  const failsKey = `swaraku_login_fails_${storageKey}`;
  const lockKey = `swaraku_login_lock_${storageKey}`;

  const [isVerified, setIsVerified] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [shakeSignal, setShakeSignal] = useState(0);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      const saved = Number(sessionStorage.getItem(lockKey) || 0);
      return Number.isFinite(saved) && saved > Date.now() ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!cooldownUntil || cooldownUntil <= Date.now()) {
      if (cooldownUntil !== 0) {
        setCooldownUntil(0);
        try {
          sessionStorage.removeItem(lockKey);
        } catch {
          // ignore
        }
      }
      return;
    }
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= cooldownUntil) {
        setCooldownUntil(0);
        try {
          sessionStorage.removeItem(lockKey);
        } catch {
          // ignore
        }
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownUntil, lockKey]);

  const cooldownSeconds =
    cooldownUntil > nowMs ? Math.ceil((cooldownUntil - nowMs) / 1000) : 0;

  const onVerifiedChange = useCallback((verified: boolean) => {
    setIsVerified(verified);
    if (verified) {
      setVerifyError(null);
    }
  }, []);

  const resetVerification = useCallback(() => {
    setIsVerified(false);
    setVerifyError(null);
    setResetSignal((prev) => prev + 1);
  }, []);

  const ensureVerified = useCallback((): boolean => {
    if (cooldownUntil > Date.now()) {
      setShakeSignal((prev) => prev + 1);
      return false;
    }
    if (!isVerified) {
      setVerifyError("Harap selesaikan verifikasi 'Saya bukan robot' terlebih dahulu.");
      setShakeSignal((prev) => prev + 1);
      return false;
    }
    setVerifyError(null);
    return true;
  }, [cooldownUntil, isVerified]);

  const recordFailedAttempt = useCallback(() => {
    setIsVerified(false);
    setResetSignal((prev) => prev + 1);
    setVerifyError(null);

    if (typeof window === 'undefined') return;
    try {
      const nextFails = (Number(sessionStorage.getItem(failsKey) || 0) || 0) + 1;
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        const until = Date.now() + COOLDOWN_DURATION_SECONDS * 1000;
        sessionStorage.setItem(lockKey, String(until));
        sessionStorage.setItem(failsKey, '0');
        setNowMs(Date.now());
        setCooldownUntil(until);
      } else {
        sessionStorage.setItem(failsKey, String(nextFails));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [failsKey, lockKey]);

  const recordSuccess = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.removeItem(failsKey);
      sessionStorage.removeItem(lockKey);
    } catch {
      // ignore
    }
    setCooldownUntil(0);
    setVerifyError(null);
  }, [failsKey, lockKey]);

  return {
    isVerified,
    resetSignal,
    shakeSignal,
    verifyError,
    cooldownSeconds,
    isCoolingDown: cooldownSeconds > 0,
    onVerifiedChange,
    ensureVerified,
    recordFailedAttempt,
    recordSuccess,
    resetVerification,
  };
}

export interface HumanVerificationWidgetProps {
  theme?: HumanVerificationTheme;
  resetSignal?: number;
  shakeSignal?: number;
  errorMessage?: string | null;
  cooldownSeconds?: number;
  disabled?: boolean;
  onVerifiedChange: (verified: boolean) => void;
}

export const HumanVerificationWidget: React.FC<HumanVerificationWidgetProps> = ({
  theme = 'apps',
  resetSignal = 0,
  shakeSignal = 0,
  errorMessage = null,
  cooldownSeconds = 0,
  disabled = false,
  onVerifiedChange,
}) => {
  const tokens = useMemo(() => THEME_MAP[theme], [theme]);

  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<ChallengeMode>('slide');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(VALIDITY_SECONDS);

  // Slide-to-verify state
  const trackRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const [slideProgress, setSlideProgress] = useState(0); // 0 to 1
  const [isDragging, setIsDragging] = useState(false);

  // Canvas captcha state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [captchaCode, setCaptchaCode] = useState(() => generateCaptchaCode(5));
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState<string | null>(null);

  // Refs for cleanup
  const verifyTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (verifyTimerRef.current !== null) {
        window.clearTimeout(verifyTimerRef.current);
      }
    };
  }, []);

  const performReset = useCallback(() => {
    if (verifyTimerRef.current !== null) {
      window.clearTimeout(verifyTimerRef.current);
      verifyTimerRef.current = null;
    }
    isDraggingRef.current = false;
    setIsDragging(false);
    setSlideProgress(0);
    setVerifying(false);
    setVerified(false);
    setExpanded(false);
    setRemainingSeconds(VALIDITY_SECONDS);
    setCaptchaInput('');
    setCaptchaError(null);
    setCaptchaCode(generateCaptchaCode(5));
    onVerifiedChange(false);
  }, [onVerifiedChange]);

  // External reset trigger (failed login / logout)
  const initialResetRef = useRef(true);
  useEffect(() => {
    if (initialResetRef.current) {
      initialResetRef.current = false;
      return;
    }
    performReset();
  }, [resetSignal, performReset]);

  // Verified 2-minute expiration countdown
  useEffect(() => {
    if (!verified) return;
    setRemainingSeconds(VALIDITY_SECONDS);
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          performReset();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [verified, performReset]);

  // Draw HTML5 canvas captcha with light noise lines and slight per-char rotation
  const drawCaptcha = useCallback(
    (code: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      // Soft light background gradient
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#F1F5F9');
      bg.addColorStop(1, '#E2E8F0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Subtle noise lines
      const lineColors =
        theme === 'pusat'
          ? ['rgba(11,30,74,0.18)', 'rgba(200,155,60,0.35)']
          : theme === 'agent'
            ? ['rgba(79,70,229,0.22)', 'rgba(37,99,235,0.20)']
            : ['rgba(2,132,199,0.22)', 'rgba(6,182,212,0.28)'];

      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.strokeStyle = lineColors[i % lineColors.length];
        ctx.lineWidth = 1 + Math.random() * 0.8;
        ctx.moveTo(Math.random() * width, Math.random() * height);
        ctx.bezierCurveTo(
          width * 0.3,
          Math.random() * height,
          width * 0.7,
          Math.random() * height,
          Math.random() * width,
          Math.random() * height
        );
        ctx.stroke();
      }

      // Subtle dots
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = 'rgba(100,116,139,0.24)';
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Characters
      const charColor =
        theme === 'pusat' ? '#0B1E4A' : theme === 'agent' ? '#312E81' : '#0C4A6E';
      const spacing = (width - 28) / code.length;
      for (let i = 0; i < code.length; i++) {
        ctx.save();
        const x = 20 + i * spacing + spacing * 0.25;
        const y = height * 0.65 + (Math.random() * 8 - 4);
        const angle = (Math.random() * 24 - 12) * (Math.PI / 180);
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = charColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(code[i], 0, 0);
        ctx.restore();
      }
    },
    [theme]
  );

  useEffect(() => {
    if (expanded && mode === 'captcha' && !verified && !verifying) {
      const raf = window.requestAnimationFrame(() => drawCaptcha(captchaCode));
      return () => window.cancelAnimationFrame(raf);
    }
  }, [expanded, mode, captchaCode, verified, verifying, drawCaptcha]);

  const completeVerification = useCallback(() => {
    if (verifying || verified) return;
    setVerifying(true);
    setCaptchaError(null);
    if (verifyTimerRef.current !== null) {
      window.clearTimeout(verifyTimerRef.current);
    }
    verifyTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      setVerifying(false);
      setVerified(true);
      setExpanded(false);
      setRemainingSeconds(VALIDITY_SECONDS);
      onVerifiedChange(true);
    }, VERIFY_SPINNER_MS);
  }, [verifying, verified, onVerifiedChange]);

  const handleCheckboxToggle = () => {
    if (disabled || cooldownSeconds > 0 || verifying) return;
    if (verified) return;
    setExpanded((prev) => !prev);
    setCaptchaError(null);
  };

  // Slide-to-verify pointer handlers (mouse + touch)
  const updateSlideFromClientX = useCallback((clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const thumbSize = 44;
    const maxDistance = Math.max(1, rect.width - thumbSize - 6);
    const delta = Math.max(0, Math.min(maxDistance, clientX - dragStartXRef.current));
    const ratio = delta / maxDistance;
    setSlideProgress(ratio);
    return ratio;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || cooldownSeconds > 0 || verifying || verified) return;
    e.preventDefault();
    isDraggingRef.current = true;
    setIsDragging(true);
    const track = trackRef.current;
    if (track) {
      const rect = track.getBoundingClientRect();
      dragStartXRef.current = e.clientX - slideProgress * Math.max(1, rect.width - 50);
    } else {
      dragStartXRef.current = e.clientX;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isDraggingRef.current) return;
    const ratio = updateSlideFromClientX(e.clientX);
    if (ratio >= 0.92) {
      isDraggingRef.current = false;
      setIsDragging(false);
      setSlideProgress(1);
      completeVerification();
    }
  };

  const handlePointerEnd = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    if (slideProgress >= 0.92) {
      setSlideProgress(1);
      completeVerification();
    } else {
      setSlideProgress(0);
    }
  };

  const handleSliderKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || cooldownSeconds > 0 || verifying || verified) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSlideProgress(1);
      completeVerification();
    }
  };

  // Captcha actions
  const refreshCaptcha = () => {
    setCaptchaCode(generateCaptchaCode(5));
    setCaptchaInput('');
    setCaptchaError(null);
  };

  const verifyCaptcha = () => {
    if (disabled || cooldownSeconds > 0 || verifying || verified) return;
    const normalized = captchaInput.trim().toUpperCase();
    if (!normalized) {
      setCaptchaError('Masukkan 5 karakter kode pada gambar di atas.');
      return;
    }
    if (normalized === captchaCode) {
      completeVerification();
    } else {
      setCaptchaError('Kode belum cocok. Silakan ketik kode baru.');
      setCaptchaCode(generateCaptchaCode(5));
      setCaptchaInput('');
    }
  };

  const cardBorderClass = verified
    ? 'border-[#10B981] bg-emerald-50/45 shadow-xs shadow-emerald-500/10'
    : errorMessage || cooldownSeconds > 0
      ? 'border-rose-300 bg-[#F8FAFC]'
      : expanded
        ? 'border-slate-400 bg-[#F8FAFC]'
        : 'border-[#CBD5E1] bg-[#F8FAFC]';

  return (
    <div className="space-y-1.5">
      <motion.div
        key={`hv-shake-${shakeSignal}`}
        animate={
          shakeSignal > 0
            ? { x: [0, -7, 7, -5, 5, -2, 2, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.42, ease: 'easeInOut' }}
        className={`rounded-xl border transition-colors duration-200 overflow-hidden ${cardBorderClass}`}
      >
        {/* Top Row: Checkbox + Label | SWARAKU Shield */}
        <div className="px-3.5 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={verified}
            disabled={disabled || cooldownSeconds > 0 || verifying}
            onClick={handleCheckboxToggle}
            className="flex items-center gap-3 text-left min-h-[34px] focus:outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-65 group"
          >
            <span
              className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${
                verified
                  ? 'border-[#10B981] bg-[#10B981] text-white'
                  : verifying
                    ? `${tokens.checkboxActiveBorder}`
                    : `border-slate-400 bg-white ${tokens.checkboxHover}`
              }`}
            >
              {verifying ? (
                <Loader2 className={`w-3.5 h-3.5 animate-spin ${tokens.shieldIcon}`} />
              ) : verified ? (
                <motion.span
                  initial={{ scale: 0, rotate: -15 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                  className="inline-flex"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </motion.span>
              ) : null}
            </span>

            <span className="flex flex-col">
              <span
                className={`text-xs sm:text-[13px] font-bold leading-tight ${
                  verified ? 'text-emerald-800' : 'text-slate-800'
                }`}
              >
                {verifying
                  ? 'Memverifikasi...'
                  : verified
                    ? 'Terverifikasi bukan robot'
                    : 'Saya bukan robot'}
              </span>
              {verified && (
                <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 tabular-nums">
                  <Clock className="w-2.5 h-2.5 shrink-0" />
                  <span>Aktif {formatRemainingTime(remainingSeconds)}</span>
                </span>
              )}
            </span>
          </button>

          {/* Right Brand Mark: SWARAKU Shield */}
          <div className="flex flex-col items-center justify-center shrink-0 select-none pl-2 border-l border-slate-200/80">
            <ShieldCheck
              className={`w-5 h-5 ${verified ? 'text-[#10B981]' : tokens.shieldIcon}`}
            />
            <span className="text-[9px] font-bold tracking-wide text-slate-500 leading-none mt-0.5">
              SWARAKU Shield
            </span>
          </div>
        </div>

        {/* Inline Challenge Panel (Slide-to-Verify or 5-char Canvas Captcha) */}
        <AnimatePresence initial={false}>
          {expanded && !verified && (
            <motion.div
              key="hv-challenge-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="overflow-hidden border-t border-slate-200/90 bg-white"
            >
              <div className="p-3.5 space-y-2.5">
                {verifying ? (
                  <div className="py-3 flex items-center justify-center gap-2 text-xs font-semibold text-slate-600">
                    <Loader2 className={`w-4 h-4 animate-spin ${tokens.shieldIcon}`} />
                    <span>Memeriksa keaslian interaksi...</span>
                  </div>
                ) : mode === 'slide' ? (
                  <div className="space-y-2">
                    <div
                      ref={trackRef}
                      className="relative h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden select-none touch-none"
                    >
                      {/* Filled progress bar */}
                      <div
                        style={{ width: `calc(${slideProgress * 100}% + ${slideProgress > 0 ? 22 : 0}px)` }}
                        className={`absolute inset-y-0 left-0 bg-gradient-to-r ${tokens.sliderFill} ${
                          isDragging ? '' : 'transition-[width] duration-200 ease-out'
                        }`}
                      />

                      {/* Instruction label */}
                      <div className="absolute inset-0 flex items-center justify-center pl-12 pr-3 pointer-events-none">
                        <span
                          className={`text-[11px] font-semibold text-slate-600 text-center leading-tight transition-opacity ${
                            slideProgress > 0.35 ? 'opacity-25' : 'opacity-100'
                          }`}
                        >
                          Geser tombol panah ke kanan untuk verifikasi
                        </span>
                      </div>

                      {/* Draggable Thumb */}
                      <button
                        type="button"
                        aria-label="Geser ke kanan untuk verifikasi bukan robot"
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                        onKeyDown={handleSliderKeyDown}
                        style={{
                          left: `calc(${slideProgress} * (100% - 50px) + 3px)`,
                        }}
                        className={`absolute top-[3px] w-11 h-[40px] rounded-lg shadow-sm flex items-center justify-center cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 ${tokens.sliderThumb} ${tokens.sliderThumbRing} ${
                          isDragging ? 'scale-[1.03]' : 'transition-[left] duration-200 ease-out'
                        }`}
                      >
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500">
                        Mendukung sentuhan HP &amp; mouse desktop
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('captcha');
                          setSlideProgress(0);
                          setCaptchaError(null);
                          setCaptchaCode(generateCaptchaCode(5));
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${tokens.modeLink}`}
                      >
                        <Keyboard className="w-3 h-3 shrink-0" />
                        <span>Kode Angka/Huruf</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <canvas
                        ref={canvasRef}
                        width={176}
                        height={46}
                        aria-label="Kode verifikasi keamanan"
                        className="rounded-lg border border-slate-300 bg-slate-100 shrink-0"
                      />
                      <button
                        type="button"
                        onClick={refreshCaptcha}
                        title="Ganti kode baru"
                        aria-label="Muat ulang kode verifikasi"
                        className="min-w-[42px] h-[46px] rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={captchaInput}
                        maxLength={5}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        onChange={(e) => {
                          setCaptchaInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                          if (captchaError) setCaptchaError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            verifyCaptcha();
                          }
                        }}
                        placeholder="Ketik 5 karakter"
                        className={`flex-1 min-w-0 min-h-[40px] px-3 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white text-sm font-mono font-bold tracking-[0.18em] text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 ${tokens.focusRing}`}
                      />
                      <button
                        type="button"
                        onClick={verifyCaptcha}
                        className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${tokens.verifyBtn}`}
                      >
                        Cek
                      </button>
                    </div>

                    {captchaError && (
                      <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{captchaError}</span>
                      </p>
                    )}

                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setMode('slide');
                          setCaptchaError(null);
                          setCaptchaInput('');
                          setSlideProgress(0);
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer ${tokens.modeLink}`}
                      >
                        <SlidersHorizontal className="w-3 h-3 shrink-0" />
                        <span>Gunakan Geser Verifikasi</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Cooldown warning after 5 failed attempts */}
      {cooldownSeconds > 0 && (
        <div
          role="alert"
          className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-amber-900"
        >
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="tabular-nums">
            Terlalu banyak percobaan gagal. Silakan tunggu {cooldownSeconds} detik sebelum mencoba lagi.
          </span>
        </div>
      )}

      {/* Validation warning when user clicks submit before verifying */}
      {errorMessage && cooldownSeconds === 0 && (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 px-0.5"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
};
