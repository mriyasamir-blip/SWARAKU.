import React, { useEffect, useRef, useState } from 'react';

export type BidirectionalVariant =
  | 'direction-fade'
  | 'fade-up-hero'
  | 'card-scale'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-fade';

interface ScrollRevealBidirectionalProps {
  children: React.ReactNode;
  variant?: BidirectionalVariant;
  delayMs?: number;
  durationMs?: number;
  className?: string;
}

type ScrollDirection = 'down' | 'up';

// Shared lightweight scroll direction tracker across all instances (passive + rAF)
let lastScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
let currentScrollDir: ScrollDirection = 'down';
let subscriberCount = 0;
let rafId: number | null = null;

function handleGlobalScroll() {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(() => {
    const nextY = window.scrollY || window.pageYOffset || 0;
    const delta = nextY - lastScrollY;
    if (Math.abs(delta) > 2) {
      currentScrollDir = delta > 0 ? 'down' : 'up';
      lastScrollY = nextY;
    }
    rafId = null;
  });
}

function attachScrollTracker(): () => void {
  if (typeof window === 'undefined') return () => {};
  subscriberCount += 1;
  if (subscriberCount === 1) {
    lastScrollY = window.scrollY || window.pageYOffset || 0;
    window.addEventListener('scroll', handleGlobalScroll, { passive: true });
  }
  return () => {
    subscriberCount = Math.max(0, subscriberCount - 1);
    if (subscriberCount === 0) {
      window.removeEventListener('scroll', handleGlobalScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}

function getHiddenTransform(variant: BidirectionalVariant, direction: ScrollDirection): string {
  const yOffset = direction === 'down' ? 32 : -32;
  switch (variant) {
    case 'fade-up-hero':
      return `translate3d(0, ${direction === 'down' ? 28 : -28}px, 0)`;
    case 'card-scale':
      return `translate3d(0, ${yOffset}px, 0) scale(0.96)`;
    case 'slide-left':
      return 'translate3d(-36px, 0, 0)';
    case 'slide-right':
      return 'translate3d(36px, 0, 0)';
    case 'zoom-fade':
      return 'scale(0.94)';
    case 'direction-fade':
    default:
      return `translate3d(0, ${yOffset}px, 0)`;
  }
}

/**
 * Pembungkus animasi scroll DUA ARAH (scroll ke bawah & kembali ke atas) berbasis
 * murni IntersectionObserver + GPU-accelerated CSS transitions tanpa library eksternal.
 * - Anti-berkedip: reset hanya saat elemen benar-benar keluar penuh dari area pandang.
 * - Anti-hilang di HP: threshold rendah (0.08) + rootMargin "0px 0px -40px 0px".
 * - Menghormati prefers-reduced-motion: reduce (tampil instan tanpa animasi).
 */
export const ScrollRevealBidirectional: React.FC<ScrollRevealBidirectionalProps> = ({
  children,
  variant = 'direction-fade',
  delayMs = 0,
  durationMs = 700,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [hiddenDir, setHiddenDir] = useState<ScrollDirection>('down');
  const isVisibleRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setReducedMotion(true);
      setIsVisible(true);
      isVisibleRef.current = true;
      return;
    }

    const detachScroll = attachScrollTracker();
    const node = ref.current;
    if (!node) {
      setIsVisible(true);
      isVisibleRef.current = true;
      return detachScroll;
    }

    // Helper: cek apakah elemen benar-benar di luar viewport untuk mencegah flicker di tepi layar
    const isFullyOutsideViewport = (rect: DOMRect): boolean => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      return rect.bottom <= -4 || rect.top >= vh + 4;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const rect = entry.boundingClientRect;
          if (entry.isIntersecting) {
            // Pilih arah masuk sesuai posisi relatif elemen & arah scroll terbaru
            if (!isVisibleRef.current) {
              const vh = window.innerHeight || document.documentElement.clientHeight || 800;
              const enteredFromTop = rect.top < vh * 0.25 && rect.bottom < vh * 0.95;
              const dir: ScrollDirection =
                enteredFromTop && currentScrollDir === 'up' ? 'up' : currentScrollDir;
              setHiddenDir(dir);
              // Picu reflow ringan di frame berikutnya bila sebelumnya berada di sisi berlawanan
              isVisibleRef.current = true;
              setIsVisible(true);
            }
          } else if (isVisibleRef.current && isFullyOutsideViewport(rect)) {
            // Reset hanya ketika elemen sudah benar-benar keluar penuh dari layar
            const nextResetDir: ScrollDirection = rect.bottom <= 0 ? 'up' : 'down';
            setHiddenDir(nextResetDir);
            isVisibleRef.current = false;
            setIsVisible(false);
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    observer.observe(node);

    // Pastikan elemen yang sudah terlihat tepat di atas lipatan layar (Hero) langsung muncul halus
    const initRect = node.getBoundingClientRect();
    const initVh = window.innerHeight || document.documentElement.clientHeight || 800;
    if (initRect.top < initVh && initRect.bottom > 0) {
      const timer = window.setTimeout(() => {
        if (!isVisibleRef.current) {
          setHiddenDir('down');
          isVisibleRef.current = true;
          setIsVisible(true);
        }
      }, 30);
      return () => {
        window.clearTimeout(timer);
        observer.disconnect();
        detachScroll();
      };
    }

    return () => {
      observer.disconnect();
      detachScroll();
    };
  }, []);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible
          ? 'translate3d(0, 0, 0) scale(1)'
          : getHiddenTransform(variant, hiddenDir),
        transition: `opacity ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${
          isVisible ? delayMs : 0
        }ms, transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${
          isVisible ? delayMs : 0
        }ms`,
        willChange: 'transform, opacity',
      }}
    >
      {children}
    </div>
  );
};

/**
 * Indikator progres baca tipis 3px (gradasi Biru Cyan #06B6D4 -> Emas Nusantara #D4AF37)
 * menempel di tepi paling atas layar halaman Website publik.
 */
export const WebsiteScrollProgressBar: React.FC = () => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let raf: number | null = null;

    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));
      setProgress(ratio);
      raf = null;
    };

    const onScrollOrResize = () => {
      if (raf !== null) return;
      raf = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (raf !== null) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-transparent"
    >
      <div
        className="h-full w-full origin-left"
        style={{
          background: 'linear-gradient(90deg, #06B6D4 0%, #D4AF37 100%)',
          transform: `scaleX(${progress})`,
          willChange: 'transform',
        }}
      />
    </div>
  );
};
