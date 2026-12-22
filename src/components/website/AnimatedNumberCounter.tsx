import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberCounterProps {
  /** Angka target numerik (gunakan ini ATAU textValue) */
  value?: number;
  /** String berformat Indonesia seperti "100%", "< 2 Detik", "99,8%", "24 / 7", "1.541.238" */
  textValue?: string;
  /** Jumlah digit desimal (koma Indonesia) */
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Durasi animasi count-up dalam ms (1100–1400ms direkomendasikan) */
  durationMs?: number;
  /** Ubah key ini untuk memicu ulang animasi saat berpindah tab */
  replayKey?: string | number;
  className?: string;
  /** Callback opsional untuk menyinkronkan progress visual (0..1) */
  onProgressChange?: (progress: number) => void;
}

interface ParsedSpec {
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
  useGrouping: boolean;
}

function parseTextValue(raw: string): ParsedSpec | null {
  const match = raw.match(/^([^0-9]*)(\d+(?:\.\d{3})*(?:,\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numRaw, suffix] = match;
  const hasGrouping = numRaw.includes('.');
  const commaIdx = numRaw.indexOf(',');
  const decimals = commaIdx >= 0 ? numRaw.length - commaIdx - 1 : 0;
  const normalized = numRaw.replace(/\./g, '').replace(',', '.');
  const target = parseFloat(normalized);
  if (!Number.isFinite(target)) return null;
  return {
    prefix,
    target,
    decimals,
    suffix,
    useGrouping: hasGrouping || target >= 1000,
  };
}

function formatIdNumber(num: number, decimals: number, useGrouping: boolean): string {
  return num.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping,
  });
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Komponen animasi angka bergerak naik di tempat (tanpa slide/translate).
 * - Menggunakan IntersectionObserver (threshold: 0.15) + requestAnimationFrame.
 * - Aktif dua arah (reset saat keluar viewport penuh, hitung naik lagi saat masuk kembali).
 * - Mendukung perubahan target dinamis (misalnya slider Kalkulator Suara).
 * - Memakai tabular-nums agar tata letak sekitar tidak bergoyang.
 */
export const AnimatedNumberCounter: React.FC<AnimatedNumberCounterProps> = ({
  value,
  textValue,
  decimals,
  prefix = '',
  suffix = '',
  durationMs = 1250,
  replayKey,
  className = '',
  onProgressChange,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const isInViewRef = useRef(false);
  const currentNumRef = useRef(0);
  const lastReplayKeyRef = useRef<string | number | undefined>(replayKey);

  const spec: ParsedSpec | null = (() => {
    if (typeof textValue === 'string') {
      return parseTextValue(textValue);
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return {
        prefix,
        target: value,
        decimals: decimals ?? 0,
        suffix,
        useGrouping: true,
      };
    }
    return null;
  })();

  const [displayText, setDisplayText] = useState<string>(() => {
    if (typeof textValue === 'string' && !spec) return textValue;
    if (!spec) return '';
    return `${spec.prefix}${formatIdNumber(0, spec.decimals, spec.useGrouping)}${spec.suffix}`;
  });

  useEffect(() => {
    if (!spec) {
      if (typeof textValue === 'string') setDisplayText(textValue);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const finalFormatted = `${spec.prefix}${formatIdNumber(
      spec.target,
      spec.decimals,
      spec.useGrouping
    )}${spec.suffix}`;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      currentNumRef.current = spec.target;
      setDisplayText(finalFormatted);
      onProgressChange?.(1);
      return;
    }

    const stopRaf = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const runAnimation = (from: number, to: number, dur: number) => {
      stopRaf();
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const rawProgress = dur > 0 ? Math.min(1, elapsed / dur) : 1;
        const eased = easeOutCubic(rawProgress);
        const current = from + (to - from) * eased;
        currentNumRef.current = current;
        setDisplayText(
          `${spec.prefix}${formatIdNumber(current, spec.decimals, spec.useGrouping)}${spec.suffix}`
        );
        onProgressChange?.(eased);

        if (rawProgress < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          currentNumRef.current = to;
          setDisplayText(finalFormatted);
          onProgressChange?.(1);
          rafRef.current = null;
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    };

    const replayChanged = lastReplayKeyRef.current !== replayKey;
    lastReplayKeyRef.current = replayKey;

    if (replayChanged && isInViewRef.current) {
      currentNumRef.current = 0;
      onProgressChange?.(0);
      runAnimation(0, spec.target, durationMs);
    } else if (isInViewRef.current) {
      // Dynamic target update (e.g., slider drag in Kalkulator Suara)
      if (Math.abs(currentNumRef.current - spec.target) > 0.0001) {
        runAnimation(currentNumRef.current, spec.target, Math.min(680, durationMs));
      } else {
        setDisplayText(finalFormatted);
      }
    }

    const node = ref.current;
    if (!node) return () => stopRaf();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!isInViewRef.current) {
              isInViewRef.current = true;
              currentNumRef.current = 0;
              onProgressChange?.(0);
              runAnimation(0, spec.target, durationMs);
            }
          } else if (entry.intersectionRatio === 0) {
            isInViewRef.current = false;
            stopRaf();
            currentNumRef.current = 0;
            onProgressChange?.(0);
            setDisplayText(
              `${spec.prefix}${formatIdNumber(0, spec.decimals, spec.useGrouping)}${spec.suffix}`
            );
          }
        }
      },
      { threshold: [0, 0.15] }
    );

    observer.observe(node);

    return () => {
      stopRaf();
      observer.disconnect();
    };
  }, [
    spec?.prefix,
    spec?.target,
    spec?.decimals,
    spec?.suffix,
    spec?.useGrouping,
    textValue,
    durationMs,
    replayKey,
  ]);

  return (
    <span
      ref={ref}
      className={`tabular-nums inline-block ${className}`}
      style={{ fontVariantNumeric: 'tabular-nums', transform: 'none' }}
    >
      {displayText}
    </span>
  );
};

export default AnimatedNumberCounter;
