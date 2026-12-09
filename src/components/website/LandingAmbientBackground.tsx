import React, { useEffect, useRef } from 'react';

interface SparkParticle {
  id: number;
  leftPct: number;
  startBottomPct: number;
  sizePx: number;
  tone: 'gold' | 'cyan';
  durationSec: number;
  delaySec: number;
  mobileVisible: boolean;
}

// 22 lightweight ambient firefly/sparkle particles (only 8 rendered on small mobile screens for 60 FPS)
const AMBIENT_SPARKS: SparkParticle[] = [
  { id: 1, leftPct: 6, startBottomPct: -4, sizePx: 4, tone: 'gold', durationSec: 18, delaySec: -2, mobileVisible: true },
  { id: 2, leftPct: 12, startBottomPct: 8, sizePx: 3, tone: 'cyan', durationSec: 22, delaySec: -9, mobileVisible: false },
  { id: 3, leftPct: 18, startBottomPct: -6, sizePx: 5, tone: 'gold', durationSec: 20, delaySec: -14, mobileVisible: true },
  { id: 4, leftPct: 24, startBottomPct: 4, sizePx: 3.5, tone: 'cyan', durationSec: 25, delaySec: -5, mobileVisible: false },
  { id: 5, leftPct: 30, startBottomPct: -8, sizePx: 4, tone: 'gold', durationSec: 19, delaySec: -11, mobileVisible: true },
  { id: 6, leftPct: 36, startBottomPct: 10, sizePx: 3, tone: 'cyan', durationSec: 24, delaySec: -17, mobileVisible: false },
  { id: 7, leftPct: 42, startBottomPct: -5, sizePx: 4.5, tone: 'gold', durationSec: 21, delaySec: -3, mobileVisible: false },
  { id: 8, leftPct: 48, startBottomPct: 6, sizePx: 3, tone: 'cyan', durationSec: 26, delaySec: -13, mobileVisible: true },
  { id: 9, leftPct: 54, startBottomPct: -7, sizePx: 5, tone: 'gold', durationSec: 17, delaySec: -7, mobileVisible: false },
  { id: 10, leftPct: 60, startBottomPct: 2, sizePx: 3.5, tone: 'cyan', durationSec: 23, delaySec: -16, mobileVisible: true },
  { id: 11, leftPct: 66, startBottomPct: -6, sizePx: 4, tone: 'gold', durationSec: 20, delaySec: -1, mobileVisible: false },
  { id: 12, leftPct: 72, startBottomPct: 9, sizePx: 3, tone: 'cyan', durationSec: 25, delaySec: -10, mobileVisible: true },
  { id: 13, leftPct: 78, startBottomPct: -4, sizePx: 4.5, tone: 'gold', durationSec: 19, delaySec: -15, mobileVisible: false },
  { id: 14, leftPct: 84, startBottomPct: 5, sizePx: 3.5, tone: 'cyan', durationSec: 22, delaySec: -6, mobileVisible: true },
  { id: 15, leftPct: 90, startBottomPct: -8, sizePx: 4, tone: 'gold', durationSec: 24, delaySec: -12, mobileVisible: false },
  { id: 16, leftPct: 95, startBottomPct: 3, sizePx: 3.5, tone: 'cyan', durationSec: 18, delaySec: -4, mobileVisible: true },
  { id: 17, leftPct: 15, startBottomPct: 14, sizePx: 3, tone: 'gold', durationSec: 27, delaySec: -19, mobileVisible: false },
  { id: 18, leftPct: 33, startBottomPct: 12, sizePx: 4, tone: 'cyan', durationSec: 21, delaySec: -8, mobileVisible: false },
  { id: 19, leftPct: 51, startBottomPct: 15, sizePx: 3.5, tone: 'gold', durationSec: 23, delaySec: -20, mobileVisible: false },
  { id: 20, leftPct: 69, startBottomPct: 11, sizePx: 4, tone: 'cyan', durationSec: 19, delaySec: -14, mobileVisible: false },
  { id: 21, leftPct: 81, startBottomPct: 16, sizePx: 3, tone: 'gold', durationSec: 26, delaySec: -18, mobileVisible: false },
  { id: 22, leftPct: 27, startBottomPct: 18, sizePx: 3.5, tone: 'cyan', durationSec: 24, delaySec: -22, mobileVisible: false },
];

/**
 * Intricate Modern Nusantara Batik Sulur & Lung-Lungan Floral Spiral Medallion (Pure Inline SVG).
 * Uses soft slate-blue (#3B82F6) and pale champagne-gold (#D97706) at delicate low opacities.
 */
const BatikSulurMedallionSvg: React.FC<{ idPrefix: string; className?: string }> = ({
  idPrefix,
  className = '',
}) => {
  const petalAngles = [0, 45, 90, 135, 180, 225, 270, 315];
  const outerAngles = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];

  return (
    <svg
      viewBox="0 0 560 560"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${idPrefix}-coreGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#D97706" stopOpacity="0.10" />
          <stop offset="48%" stopColor="#3B82F6" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft Aura Behind Medallion */}
      <circle cx="280" cy="280" r="248" fill={`url(#${idPrefix}-coreGlow)`} />

      {/* Outer Ornamental Concentric Batik Guide Rings */}
      <circle
        cx="280"
        cy="280"
        r="242"
        stroke="#3B82F6"
        strokeOpacity="0.065"
        strokeWidth="1.2"
        strokeDasharray="6 8"
      />
      <circle
        cx="280"
        cy="280"
        r="214"
        stroke="#D97706"
        strokeOpacity="0.05"
        strokeWidth="1"
      />
      <circle
        cx="280"
        cy="280"
        r="146"
        stroke="#3B82F6"
        strokeOpacity="0.07"
        strokeWidth="1.2"
      />

      {/* 8 Primary Lung-Lungan Swirling Vine & Batik Petal Arms */}
      {petalAngles.map((deg) => (
        <g key={`p-${deg}`} transform={`rotate(${deg} 280 280)`}>
          {/* Main Stylized Batik Lotus / Kawung Petal */}
          <path
            d="M 280 242 C 254 202, 250 148, 280 96 C 310 148, 306 202, 280 242 Z"
            fill="#3B82F6"
            fillOpacity="0.038"
            stroke="#3B82F6"
            strokeOpacity="0.08"
            strokeWidth="1.25"
          />
          {/* Inner Champagne Gold Vein Line */}
          <path
            d="M 280 232 C 268 198, 268 158, 280 116 C 292 158, 292 198, 280 232 Z"
            stroke="#D97706"
            strokeOpacity="0.055"
            strokeWidth="1.1"
          />
          {/* Swirling Sulur Tendril Left */}
          <path
            d="M 264 176 C 234 156, 224 126, 240 104 C 252 88, 270 96, 262 110 C 257 118, 246 116, 248 108"
            stroke="#3B82F6"
            strokeOpacity="0.075"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Swirling Sulur Tendril Right (Gold Accent) */}
          <path
            d="M 296 176 C 326 156, 336 126, 320 104 C 308 88, 290 96, 298 110 C 303 118, 314 116, 312 108"
            stroke="#D97706"
            strokeOpacity="0.052"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Cecek Isen-Isen Micro Dots along Petal Spine */}
          <circle cx="280" cy="144" r="2.2" fill="#D97706" fillOpacity="0.08" />
          <circle cx="280" cy="160" r="1.9" fill="#3B82F6" fillOpacity="0.09" />
          <circle cx="280" cy="176" r="1.6" fill="#D97706" fillOpacity="0.075" />
          {/* Crown Tip Finial */}
          <circle cx="280" cy="84" r="3" fill="#3B82F6" fillOpacity="0.08" />
          <circle cx="280" cy="72" r="1.8" fill="#D97706" fillOpacity="0.07" />
        </g>
      ))}

      {/* 8 Secondary Interleaved Megamendung Curl & Leaf Accents */}
      {outerAngles.map((deg) => (
        <g key={`o-${deg}`} transform={`rotate(${deg} 280 280)`}>
          <path
            d="M 280 144 C 266 118, 266 84, 280 56 C 294 84, 294 118, 280 144 Z"
            stroke="#3B82F6"
            strokeOpacity="0.06"
            strokeWidth="1.1"
          />
          <path
            d="M 270 112 C 254 96, 250 74, 264 62 C 272 55, 282 62, 276 70"
            stroke="#D97706"
            strokeOpacity="0.048"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <circle cx="280" cy="44" r="2.3" fill="#D97706" fillOpacity="0.065" />
          <circle cx="268" cy="128" r="1.7" fill="#3B82F6" fillOpacity="0.08" />
          <circle cx="292" cy="128" r="1.7" fill="#3B82F6" fillOpacity="0.08" />
        </g>
      ))}

      {/* Inner Breathing Pulse Spiral Rosette */}
      <g className="swaraku-batik-breathe">
        <circle
          cx="280"
          cy="280"
          r="92"
          stroke="#D97706"
          strokeOpacity="0.08"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <circle
          cx="280"
          cy="280"
          r="66"
          fill="#3B82F6"
          fillOpacity="0.045"
          stroke="#3B82F6"
          strokeOpacity="0.09"
          strokeWidth="1.3"
        />
        <circle
          cx="280"
          cy="280"
          r="42"
          stroke="#D97706"
          strokeOpacity="0.085"
          strokeWidth="1.25"
        />
        {/* Kawung Core 4-Lobe Center */}
        <ellipse
          cx="280"
          cy="256"
          rx="11"
          ry="18"
          fill="#D97706"
          fillOpacity="0.055"
          stroke="#3B82F6"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
        <ellipse
          cx="280"
          cy="304"
          rx="11"
          ry="18"
          fill="#D97706"
          fillOpacity="0.055"
          stroke="#3B82F6"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
        <ellipse
          cx="256"
          cy="280"
          rx="18"
          ry="11"
          fill="#D97706"
          fillOpacity="0.055"
          stroke="#3B82F6"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
        <ellipse
          cx="304"
          cy="280"
          rx="18"
          ry="11"
          fill="#D97706"
          fillOpacity="0.055"
          stroke="#3B82F6"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
        <circle cx="280" cy="280" r="8" fill="#3B82F6" fillOpacity="0.09" />
      </g>
    </svg>
  );
};

/**
 * Non-destructive full-page Light Luxury Nusantara / Modern Batik animated background layer.
 * Fixed at -z-10 with pointer-events-none, pure CSS + inline SVG, and smooth 0.15x scroll parallax.
 */
export const LandingAmbientBackground: React.FC = () => {
  const parallaxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const el = parallaxRef.current;
      if (!el) return;
      // Subtle 0.15 speed factor parallax clamped smoothly so ornaments remain gracefully framed
      const offsetY = Math.min(260, window.scrollY * 0.15);
      el.style.transform = `translate3d(0, ${-offsetY.toFixed(1)}px, 0)`;
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* 1. BASE CANVAS: Light Luxury Nusantara (Pearl White -> Soft Ice Blue + Warm Champagne Hints) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #F8FAFC 0%, #EDF4FF 34%, #FFFFFF 64%, #F0F6FF 86%, #F8FAFC 100%)',
        }}
      />

      {/* Ambient Color Washes: Royal Blue, Cyan, Indigo & Warm Pale Champagne Gold (#FFFBEB) */}
      <div
        className="swaraku-ambient-drift-a absolute -left-24 -top-24 h-[300px] w-[300px] rounded-full opacity-75 sm:h-[460px] sm:w-[460px] sm:opacity-100 lg:-left-20 lg:-top-28 lg:h-[620px] lg:w-[620px]"
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.11) 0%, rgba(59, 130, 246, 0.045) 46%, rgba(37, 99, 235, 0) 74%)',
        }}
      />
      <div
        className="swaraku-ambient-drift-b absolute -right-24 -top-12 h-[300px] w-[300px] rounded-full opacity-80 sm:h-[460px] sm:w-[460px] sm:opacity-100 lg:-right-16 lg:-top-20 lg:h-[600px] lg:w-[600px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 251, 235, 0.92) 0%, rgba(217, 119, 6, 0.06) 40%, rgba(6, 182, 212, 0.06) 64%, rgba(6, 182, 212, 0) 80%)',
        }}
      />
      <div
        className="swaraku-ambient-drift-c absolute -right-28 top-[42%] h-[260px] w-[260px] rounded-full opacity-65 sm:h-[420px] sm:w-[420px] sm:opacity-100 lg:right-[-6%] lg:h-[560px] lg:w-[560px]"
        style={{
          background:
            'radial-gradient(circle, rgba(6, 182, 212, 0.11) 0%, rgba(79, 70, 229, 0.045) 48%, rgba(6, 182, 212, 0) 76%)',
        }}
      />
      <div
        className="swaraku-ambient-drift-b absolute -bottom-28 -left-20 h-[300px] w-[300px] rounded-full opacity-75 sm:h-[460px] sm:w-[460px] sm:opacity-100 lg:-bottom-32 lg:-left-16 lg:h-[620px] lg:w-[620px]"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 251, 235, 0.85) 0%, rgba(217, 119, 6, 0.055) 42%, rgba(59, 130, 246, 0.05) 66%, rgba(59, 130, 246, 0) 80%)',
        }}
      />

      {/* 2. MICRO-BATIK GEOMETRIC KAWUNG & CECEK CENTER TEXTURE */}
      <svg
        className="absolute inset-0 h-full w-full opacity-85 sm:opacity-100"
        style={{
          maskImage: 'radial-gradient(ellipse 84% 78% at 50% 48%, #000 32%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 84% 78% at 50% 48%, #000 32%, transparent 100%)',
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="swaraku-kawung-micro"
            width="76"
            height="76"
            patternUnits="userSpaceOnUse"
          >
            {/* Subtle 4-lobe Batik Kawung motif */}
            <ellipse
              cx="38"
              cy="20"
              rx="6.5"
              ry="12.5"
              stroke="#3B82F6"
              strokeOpacity="0.045"
              strokeWidth="0.9"
              fill="none"
            />
            <ellipse
              cx="38"
              cy="56"
              rx="6.5"
              ry="12.5"
              stroke="#3B82F6"
              strokeOpacity="0.045"
              strokeWidth="0.9"
              fill="none"
            />
            <ellipse
              cx="20"
              cy="38"
              rx="12.5"
              ry="6.5"
              stroke="#3B82F6"
              strokeOpacity="0.045"
              strokeWidth="0.9"
              fill="none"
            />
            <ellipse
              cx="56"
              cy="38"
              rx="12.5"
              ry="6.5"
              stroke="#3B82F6"
              strokeOpacity="0.045"
              strokeWidth="0.9"
              fill="none"
            />
            {/* Delicate Champagne Cecek Dots */}
            <circle cx="38" cy="38" r="1.4" fill="#D97706" fillOpacity="0.055" />
            <circle cx="0" cy="0" r="1.2" fill="#3B82F6" fillOpacity="0.05" />
            <circle cx="76" cy="0" r="1.2" fill="#3B82F6" fillOpacity="0.05" />
            <circle cx="0" cy="76" r="1.2" fill="#3B82F6" fillOpacity="0.05" />
            <circle cx="76" cy="76" r="1.2" fill="#3B82F6" fillOpacity="0.05" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#swaraku-kawung-micro)" />
      </svg>

      {/* 3. PARALLAX LAYER (0.15x scroll depth): Batik Corner Medallions & Flowing Megamendung Waves */}
      <div
        ref={parallaxRef}
        className="absolute -inset-y-24 inset-x-0 will-change-transform"
      >
        {/* TOP-LEFT CORNER: Large Circular Batik Sulur / Lung-Lungan Medallion (Radial Fade Mask) */}
        <div
          className="swaraku-batik-float-a absolute -left-24 top-4 h-[300px] w-[300px] sm:-left-28 sm:top-6 sm:h-[440px] sm:w-[440px] lg:-left-28 lg:top-8 lg:h-[580px] lg:w-[580px]"
          style={{
            maskImage: 'radial-gradient(circle at 46% 46%, #000 38%, transparent 74%)',
            WebkitMaskImage: 'radial-gradient(circle at 46% 46%, #000 38%, transparent 74%)',
          }}
        >
          <BatikSulurMedallionSvg idPrefix="tl" className="h-full w-full" />
        </div>

        {/* BOTTOM-RIGHT CORNER: Large Circular Batik Sulur / Lung-Lungan Medallion (Radial Fade Mask) */}
        <div
          className="swaraku-batik-float-b absolute -right-24 bottom-8 h-[300px] w-[300px] sm:-right-28 sm:bottom-6 sm:h-[440px] sm:w-[440px] lg:-right-28 lg:bottom-4 lg:h-[580px] lg:w-[580px]"
          style={{
            maskImage: 'radial-gradient(circle at 54% 54%, #000 38%, transparent 74%)',
            WebkitMaskImage: 'radial-gradient(circle at 54% 54%, #000 38%, transparent 74%)',
          }}
        >
          <BatikSulurMedallionSvg idPrefix="br" className="h-full w-full" />
        </div>

        {/* MID-LEFT & MID-RIGHT: Graceful Flowing Batik / Megamendung Wave Ribbons */}
        <svg
          className="swaraku-batik-float-c absolute inset-0 h-full w-full"
          viewBox="0 0 1440 1080"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <linearGradient id="swarakuBatikWaveBlue" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0" />
              <stop offset="28%" stopColor="#3B82F6" stopOpacity="0.075" />
              <stop offset="68%" stopColor="#06B6D4" stopOpacity="0.075" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="swarakuBatikWaveGold" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#D97706" stopOpacity="0" />
              <stop offset="32%" stopColor="#D97706" stopOpacity="0.05" />
              <stop offset="70%" stopColor="#D97706" stopOpacity="0.045" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Left-to-Center Flowing Batik Sulur Wave */}
          <path
            d="M -90 470 C 120 390, 290 545, 520 460 C 640 416, 725 462, 810 438"
            stroke="url(#swarakuBatikWaveBlue)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M -70 502 C 140 426, 315 574, 545 492 C 655 452, 740 494, 830 472"
            stroke="url(#swarakuBatikWaveGold)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Subtle Megamendung Spiral Curl on Left Edge */}
          <path
            d="M 118 456 C 142 436, 172 442, 174 462 C 176 476, 160 482, 152 472 C 147 466, 154 456, 162 460"
            stroke="#3B82F6"
            strokeOpacity="0.075"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="194" cy="462" r="2.2" fill="#D97706" fillOpacity="0.07" />
          <circle cx="206" cy="468" r="1.6" fill="#3B82F6" fillOpacity="0.08" />

          {/* Right-to-Center Flowing Batik Sulur Wave */}
          <path
            d="M 1530 610 C 1310 688, 1140 538, 910 622 C 790 666, 705 620, 620 644"
            stroke="url(#swarakuBatikWaveBlue)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M 1510 578 C 1295 654, 1120 508, 888 592 C 775 632, 690 588, 600 612"
            stroke="url(#swarakuBatikWaveGold)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          {/* Subtle Megamendung Spiral Curl on Right Edge */}
          <path
            d="M 1320 622 C 1296 642, 1266 636, 1264 616 C 1262 602, 1278 596, 1286 606 C 1291 612, 1284 622, 1276 618"
            stroke="#D97706"
            strokeOpacity="0.06"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="1244" cy="616" r="2.2" fill="#3B82F6" fillOpacity="0.075" />
          <circle cx="1232" cy="610" r="1.6" fill="#D97706" fillOpacity="0.065" />

          {/* Upper Sweeping Diagonal Nusantara Connectivity Line */}
          <path
            d="M -60 220 C 260 120, 560 290, 920 185 C 1160 115, 1320 188, 1510 130"
            stroke="url(#swarakuBatikWaveBlue)"
            strokeWidth="1.15"
          />
          {/* Lower Sweeping Diagonal Nusantara Connectivity Line */}
          <path
            d="M -60 880 C 280 785, 580 940, 940 845 C 1185 780, 1335 855, 1510 795"
            stroke="url(#swarakuBatikWaveGold)"
            strokeWidth="1.1"
          />
        </svg>
      </div>

      {/* 4. AMBIENT PARTICLES (Kunang-Kunang / Golden & Cyan Floating Sparks) */}
      <div className="absolute inset-0 overflow-hidden">
        {AMBIENT_SPARKS.map((spark) => (
          <span
            key={spark.id}
            className={`swaraku-spark-particle absolute rounded-full ${
              spark.mobileVisible ? 'block' : 'hidden md:block'
            }`}
            style={{
              left: `${spark.leftPct}%`,
              bottom: `${spark.startBottomPct}%`,
              width: `${spark.sizePx}px`,
              height: `${spark.sizePx}px`,
              backgroundColor:
                spark.tone === 'gold'
                  ? 'rgba(217, 119, 6, 0.42)'
                  : 'rgba(6, 182, 212, 0.40)',
              boxShadow:
                spark.tone === 'gold'
                  ? '0 0 10px 2px rgba(245, 158, 11, 0.28)'
                  : '0 0 10px 2px rgba(34, 211, 238, 0.28)',
              animationDuration: `${spark.durationSec}s`,
              animationDelay: `${spark.delaySec}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
};
