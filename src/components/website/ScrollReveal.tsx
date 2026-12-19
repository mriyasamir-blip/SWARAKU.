import React, { useEffect, useRef, useState } from 'react';

export type ScrollRevealVariant = 'fade-up' | 'fade-left' | 'fade-right' | 'zoom-in';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: ScrollRevealVariant;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

const HIDDEN_TRANSFORM: Record<ScrollRevealVariant, string> = {
  'fade-up': 'translate3d(0, 22px, 0)',
  'fade-left': 'translate3d(-24px, 0, 0)',
  'fade-right': 'translate3d(24px, 0, 0)',
  'zoom-in': 'scale(0.95)',
};

/**
 * Pembungkus scroll-reveal ringan berbasis IntersectionObserver + CSS Transitions.
 * Otomatis memicu sekali saja (once: true) dengan fallback opacity: 1 untuk
 * prefers-reduced-motion maupun browser tanpa IntersectionObserver.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'fade-up',
  delayMs = 0,
  durationMs = 560,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1)' : HIDDEN_TRANSFORM[variant],
        transition: `opacity ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform ${durationMs}ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
};

interface CountUpStatProps {
  value: string;
  className?: string;
}

/**
 * Animasi hitung naik (count-up) otomatis saat metrik pertama kali terlihat di layar.
 * Mendukung format Indonesia (contoh: "100%", "< 2 Detik", "99,8%", "24 / 7").
 */
export const CountUpStat: React.FC<CountUpStatProps> = ({ value, className = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const startedRef = useRef(false);

  useEffect(() => {
    const match = value.match(/^([^0-9]*)(\d+(?:,\d+)?)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setDisplay(value);
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const hasDecimal = numStr.includes(',');
    const targetNum = parseFloat(numStr.replace(',', '.'));
    if (!Number.isFinite(targetNum)) {
      setDisplay(value);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const runAnimation = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      const start = performance.now();
      const duration = 1100;

      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = targetNum * eased;
        const formatted = hasDecimal
          ? current.toLocaleString('id-ID', {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            })
          : Math.round(current).toLocaleString('id-ID');
        setDisplay(`${prefix}${formatted}${suffix}`);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          setDisplay(value);
        }
      };
      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
};
