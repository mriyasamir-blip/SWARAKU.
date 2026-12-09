import React, { useState } from 'react';
import { APP_IMAGES } from '../../assets/images';

/**
 * Full-card pure CSS/SVG SWARAKU Glowing Core Orb & Concentric Rotating Orbital Rings showcase.
 * Fills 100% of the Hero showcase card from top to bottom with bright futuristic light-blue gradient
 * (#F4FAFF -> #E4F2FE), centered orb, 4 counter-rotating rings, and 4-corner diagonal network accents.
 */
export const SwarakuOrbPreviewBox: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative flex min-h-[340px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#F4FAFF] via-[#ECF6FF] to-[#E4F2FE] select-none sm:min-h-[410px] lg:min-h-[452px]">
      {/* Subtle 2.5px Nusantara Blue-Cyan-Gold Top Accent Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2.5px] bg-gradient-to-r from-[#0B1E4A] via-[#06B6D4] to-[#C89B3C]"
      />

      {/* Soft Center Atmosphere Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[420px] sm:w-[420px]"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.24) 0%, rgba(6,182,212,0.10) 46%, rgba(228,242,254,0) 74%)',
        }}
      />

      {/* SVG Layer: 4-Corner Diagonal Network Lines + Nodes & 4 Concentric Rotating Orbit Rings */}
      <svg
        viewBox="0 0 460 440"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid meet"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <filter id="swarakuHeroOrbGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="swarakuDiagLineTL" x1="230" y1="220" x2="26" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="swarakuDiagLineTR" x1="230" y1="220" x2="434" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="swarakuDiagLineBL" x1="230" y1="220" x2="26" y2="412" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="swarakuDiagLineBR" x1="230" y1="220" x2="434" y2="412" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#38BDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Aksen Garis Jaringan Diagonal ke 4 Arah Sudut + Simpul Kecil */}
        <g>
          {/* Top-Left Diagonal */}
          <line x1="120" y1="116" x2="26" y2="28" stroke="url(#swarakuDiagLineTL)" strokeWidth="1.3" />
          <line x1="78" y1="77" x2="34" y2="77" stroke="#38BDF8" strokeOpacity="0.24" strokeWidth="1" />
          <circle cx="120" cy="116" r="3.6" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="78" cy="77" r="3" fill="#06B6D4" fillOpacity="0.68" />
          <circle cx="34" cy="77" r="2.2" fill="#38BDF8" fillOpacity="0.45" />
          <circle cx="46" cy="47" r="2.4" fill="#C89B3C" fillOpacity="0.55" />

          {/* Top-Right Diagonal */}
          <line x1="340" y1="116" x2="434" y2="28" stroke="url(#swarakuDiagLineTR)" strokeWidth="1.3" />
          <line x1="382" y1="77" x2="426" y2="77" stroke="#38BDF8" strokeOpacity="0.24" strokeWidth="1" />
          <circle cx="340" cy="116" r="3.6" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="382" cy="77" r="3" fill="#06B6D4" fillOpacity="0.68" />
          <circle cx="426" cy="77" r="2.2" fill="#38BDF8" fillOpacity="0.45" />
          <circle cx="414" cy="47" r="2.4" fill="#C89B3C" fillOpacity="0.55" />

          {/* Bottom-Left Diagonal */}
          <line x1="120" y1="324" x2="26" y2="412" stroke="url(#swarakuDiagLineBL)" strokeWidth="1.3" />
          <line x1="78" y1="363" x2="34" y2="363" stroke="#38BDF8" strokeOpacity="0.24" strokeWidth="1" />
          <circle cx="120" cy="324" r="3.6" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="78" cy="363" r="3" fill="#06B6D4" fillOpacity="0.68" />
          <circle cx="34" cy="363" r="2.2" fill="#38BDF8" fillOpacity="0.45" />
          <circle cx="46" cy="393" r="2.4" fill="#C89B3C" fillOpacity="0.55" />

          {/* Bottom-Right Diagonal */}
          <line x1="340" y1="324" x2="434" y2="412" stroke="url(#swarakuDiagLineBR)" strokeWidth="1.3" />
          <line x1="382" y1="363" x2="426" y2="363" stroke="#38BDF8" strokeOpacity="0.24" strokeWidth="1" />
          <circle cx="340" cy="324" r="3.6" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="382" cy="363" r="3" fill="#06B6D4" fillOpacity="0.68" />
          <circle cx="426" cy="363" r="2.2" fill="#38BDF8" fillOpacity="0.45" />
          <circle cx="414" cy="393" r="2.4" fill="#C89B3C" fillOpacity="0.55" />
        </g>

        {/* 4 Lapis Cincin Orbit Berputar Berlawanan Arah + Glowing Dots */}
        {/* Ring 1 — Inner Solid Cyan (CW) */}
        <g className="swaraku-orbit-ring-1" style={{ transformOrigin: '230px 220px' }}>
          <circle cx="230" cy="220" r="112" stroke="#22D3EE" strokeOpacity="0.55" strokeWidth="1.35" />
          <circle cx="342" cy="220" r="4" fill="#22D3EE" filter="url(#swarakuHeroOrbGlow)" />
          <circle cx="118" cy="220" r="3" fill="#06B6D4" filter="url(#swarakuHeroOrbGlow)" />
        </g>

        {/* Ring 2 — Dashed Cyan Ring (CCW) */}
        <g className="swaraku-orbit-ring-2" style={{ transformOrigin: '230px 220px' }}>
          <circle
            cx="230"
            cy="220"
            r="132"
            stroke="#06B6D4"
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeDasharray="7 7"
          />
          <circle cx="230" cy="88" r="3.8" fill="#38BDF8" filter="url(#swarakuHeroOrbGlow)" />
          <circle cx="323.3" cy="313.3" r="3.2" fill="#22D3EE" filter="url(#swarakuHeroOrbGlow)" />
          <circle cx="136.7" cy="126.7" r="2.8" fill="#0891B2" />
        </g>

        {/* Ring 3 — Thin Orbit with Highlighted Arc (CW) */}
        <g className="swaraku-orbit-ring-3" style={{ transformOrigin: '230px 220px' }}>
          <circle cx="230" cy="220" r="152" stroke="#0284C7" strokeOpacity="0.28" strokeWidth="1.15" />
          <circle
            cx="230"
            cy="220"
            r="152"
            stroke="#06B6D4"
            strokeOpacity="0.7"
            strokeWidth="2.2"
            strokeDasharray="44 210"
            strokeLinecap="round"
          />
          <circle cx="78" cy="220" r="4.2" fill="#22D3EE" filter="url(#swarakuHeroOrbGlow)" />
          <circle cx="306" cy="88.4" r="3.2" fill="#06B6D4" filter="url(#swarakuHeroOrbGlow)" />
        </g>

        {/* Ring 4 — Outer Fine Dashed Ring (CCW) */}
        <g className="swaraku-orbit-ring-4" style={{ transformOrigin: '230px 220px' }}>
          <circle
            cx="230"
            cy="220"
            r="172"
            stroke="#06B6D4"
            strokeOpacity="0.34"
            strokeWidth="1.15"
            strokeDasharray="4 7"
          />
          <circle cx="230" cy="392" r="3.6" fill="#22D3EE" filter="url(#swarakuHeroOrbGlow)" />
          <circle cx="379" cy="134" r="3" fill="#38BDF8" />
          <circle cx="81" cy="306" r="3" fill="#38BDF8" />
        </g>
      </svg>

      {/* Pusat Lingkaran 3D Glowing Orb dengan Logo SWARAKU */}
      <div className="relative z-10 flex items-center justify-center p-6">
        {/* Breathing Outer Cyan Halo */}
        <div
          aria-hidden="true"
          className="swaraku-orb-halo absolute -inset-2 rounded-full sm:-inset-3"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.55) 0%, rgba(6,182,212,0.25) 48%, rgba(6,182,212,0) 74%)',
          }}
        />

        {/* Luminous Rim */}
        <div className="relative flex h-[176px] w-[176px] items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-600 p-[3px] shadow-[0_18px_48px_-10px_rgba(6,182,212,0.56)] sm:h-[196px] sm:w-[196px]">
          {/* Deep Navy 3D Sphere Interior */}
          <div
            className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-full px-4 text-center"
            style={{
              background:
                'radial-gradient(circle at 32% 24%, #1E448F 0%, #132C66 44%, #0B1E4A 84%, #071436 100%)',
            }}
          >
            {/* Subtle 3D Top Specular Highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-7 left-1/2 h-20 w-32 -translate-x-1/2 rounded-full opacity-25 blur-md"
              style={{
                background:
                  'radial-gradient(circle, rgba(165,243,252,0.95) 0%, rgba(165,243,252,0) 72%)',
              }}
            />

            {/* White Glowing Logo Medallion */}
            <div className="relative mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/95 p-2 shadow-[0_0_20px_rgba(34,211,238,0.5)] ring-2 ring-cyan-300/70 sm:h-14 sm:w-14">
              {!imgFailed ? (
                <img
                  src={APP_IMAGES.swarakuOfficialIcon || '/images/swaraku_icon.png'}
                  alt="Logo SWARAKU"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-7 w-7 object-contain sm:h-9 sm:w-9"
                />
              ) : (
                <svg
                  viewBox="0 0 280 230"
                  className="h-7 w-7 sm:h-9 sm:w-9"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <rect x="66" y="52" width="10.5" height="108" rx="5.25" fill="#00A4C6" />
                  <rect x="203" y="52" width="10.5" height="108" rx="5.25" fill="#00A4C6" />
                  <path
                    d="M 186 64 C 180 46, 163 34, 140 34 C 107 34, 91 55, 91 80 C 91 106, 111 120, 137 131 L 165 142 L 185 110 C 165 101, 126 92, 126 78 C 126 67, 134 58, 144 58 C 157 58, 165 67, 168 76 Z"
                    fill="#0B1E4A"
                  />
                  <path
                    d="M 165 142 L 137 131 L 112 168 C 130 178, 161 185, 161 197 C 161 206, 151 213, 138 213 C 120 213, 108 200, 106 186 L 89 196 L 93 203 C 100 224, 118 236, 142 236 C 174 236, 192 216, 192 192 C 192 168, 174 154, 156 142 Z"
                    fill="#00A4C6"
                  />
                </svg>
              )}
            </div>

            {/* Wordmark */}
            <span className="relative text-base font-black uppercase tracking-[0.18em] text-white sm:text-lg">
              SWARAKU
            </span>

            {/* Subtext */}
            <span className="relative mt-1 max-w-[140px] text-[9.5px] font-medium leading-tight tracking-wide text-cyan-200/90 sm:text-[10px]">
              Sistem Ekosistem Terintegrasi
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
