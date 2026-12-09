import React from 'react';

/**
 * Lightweight 3.5px decorative Batik Tumpal / Kawung geometric ribbon
 * for the top edge of Navbar and Footer (SWARAKU Blue + Nusantara Champagne Gold).
 */
export const NusantaraRibbonBar: React.FC<{ className?: string }> = ({ className = '' }) => {
  const patternId = React.useId();
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative h-[3.5px] w-full overflow-hidden ${className}`}
      style={{
        background:
          'linear-gradient(90deg, #0B1E4A 0%, #2563EB 22%, #06B6D4 46%, #C89B3C 54%, #D97706 62%, #06B6D4 78%, #0B1E4A 100%)',
      }}
    >
      <svg
        className="h-full w-full opacity-55"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={patternId}
            width="24"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <polygon points="0,4 6,0 12,4" fill="#FFFFFF" fillOpacity="0.45" />
            <polygon points="12,4 18,0 24,4" fill="#FFFBEB" fillOpacity="0.35" />
            <circle cx="12" cy="2" r="0.9" fill="#FFFBEB" fillOpacity="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};

/**
 * Clean thin blue-gold framed section kicker badge with micro Kawung / Ketupat diamond ornament.
 */
export const NusantaraSectionBadge: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`inline-flex items-center gap-2 rounded-lg border border-[#C89B3C]/40 bg-gradient-to-r from-[#F0F7FF] via-white to-[#FFFBEB]/85 px-3 py-1 text-xs font-bold tracking-wide text-[#0B1E4A] shadow-[0_2px_10px_-4px_rgba(200,155,60,0.22)] sm:text-[13px] ${className}`}
  >
    <svg
      viewBox="0 0 14 14"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7 1L13 7L7 13L1 7L7 1Z"
        stroke="#C89B3C"
        strokeWidth="1.2"
        fill="#06B6D4"
        fillOpacity="0.16"
      />
      <circle cx="7" cy="7" r="1.8" fill="#06B6D4" />
    </svg>
    <span>{children}</span>
    <svg
      viewBox="0 0 14 14"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M7 1L13 7L7 13L1 7L7 1Z"
        stroke="#C89B3C"
        strokeWidth="1.2"
        fill="#D97706"
        fillOpacity="0.14"
      />
      <circle cx="7" cy="7" r="1.8" fill="#C89B3C" />
    </svg>
  </div>
);

/**
 * Short horizontal batik-knotted accent divider beneath primary section headings.
 */
export const NusantaraTitleDivider: React.FC<{ align?: 'center' | 'left' }> = ({
  align = 'center',
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none flex items-center gap-2.5 pt-1 ${
      align === 'center' ? 'justify-center' : 'justify-start'
    }`}
  >
    <span className="h-[1.5px] w-12 rounded-full bg-gradient-to-r from-transparent via-[#06B6D4]/70 to-[#C89B3C]" />
    <svg
      viewBox="0 0 22 14"
      className="h-3.5 w-5.5 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M11 1.5L16.5 7L11 12.5L5.5 7L11 1.5Z" stroke="#C89B3C" strokeWidth="1.25" />
      <circle cx="11" cy="7" r="2" fill="#06B6D4" />
      <circle cx="2.5" cy="7" r="1.4" fill="#2563EB" fillOpacity="0.6" />
      <circle cx="19.5" cy="7" r="1.4" fill="#2563EB" fillOpacity="0.6" />
    </svg>
    <span className="h-[1.5px] w-12 rounded-full bg-gradient-to-l from-transparent via-[#06B6D4]/70 to-[#C89B3C]" />
  </div>
);

/**
 * Subtle horizontal Nusantara hairline divider between major landing sections (20%-30% opacity).
 */
export const NusantaraSectionDivider: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none relative z-10 mx-auto flex max-w-6xl items-center justify-center px-6 opacity-35"
  >
    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#2563EB]/60 to-[#C89B3C]/80" />
    <svg
      viewBox="0 0 36 12"
      className="mx-3 h-3 w-9 shrink-0"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M18 1L23 6L18 11L13 6L18 1Z" stroke="#C89B3C" strokeWidth="1.2" />
      <circle cx="18" cy="6" r="1.6" fill="#06B6D4" />
      <path d="M9 6H3" stroke="#2563EB" strokeWidth="1" strokeLinecap="round" />
      <path d="M33 6H27" stroke="#2563EB" strokeWidth="1" strokeLinecap="round" />
    </svg>
    <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#2563EB]/60 to-[#C89B3C]/80" />
  </div>
);

/**
 * Subtle luxury Nusantara card overlay:
 * - 2.5px top gradient accent line (SWARAKU Blue-Cyan to Nusantara Champagne Gold)
 * - Ultra-delicate corner Batik Sulur/Kawung SVG watermark (5%-7% opacity, pointer-events-none)
 */
export const NusantaraCardAccent: React.FC<{
  variant?: 'sulur' | 'kawung';
  accentClass?: string;
}> = ({ variant = 'sulur', accentClass }) => (
  <>
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 h-[2.5px] ${
        accentClass || 'bg-gradient-to-r from-[#0B1E4A] via-[#06B6D4] to-[#C89B3C]'
      }`}
    />
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      className="pointer-events-none absolute -bottom-2 -right-2 h-24 w-24 opacity-[0.065] sm:h-28 sm:w-28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {variant === 'sulur' ? (
        <g>
          <path
            d="M116 116C84 116 58 92 54 62C51 38 68 20 88 22C102 24 110 38 102 50C96 59 84 59 80 51C77 45 82 38 88 40"
            stroke="#0B1E4A"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M116 96C94 94 78 78 76 58C75 45 84 35 95 36"
            stroke="#C89B3C"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M44 116C34 94 40 72 54 62"
            stroke="#06B6D4"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="42" cy="78" r="2.8" fill="#C89B3C" />
          <circle cx="64" cy="40" r="2.5" fill="#06B6D4" />
          <circle cx="96" cy="76" r="2.5" fill="#0B1E4A" />
        </g>
      ) : (
        <g>
          <ellipse cx="86" cy="64" rx="10" ry="20" stroke="#0B1E4A" strokeWidth="1.8" />
          <ellipse cx="86" cy="108" rx="10" ry="20" stroke="#0B1E4A" strokeWidth="1.8" />
          <ellipse cx="64" cy="86" rx="20" ry="10" stroke="#06B6D4" strokeWidth="1.8" />
          <ellipse cx="108" cy="86" rx="20" ry="10" stroke="#06B6D4" strokeWidth="1.8" />
          <circle cx="86" cy="86" r="5" fill="#C89B3C" />
          <circle cx="42" cy="86" r="2.5" fill="#C89B3C" />
          <circle cx="86" cy="42" r="2.5" fill="#C89B3C" />
        </g>
      )}
    </svg>
  </>
);
