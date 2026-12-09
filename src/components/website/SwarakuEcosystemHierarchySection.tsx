import React, { useState } from 'react';
import {
  Building2,
  Crown,
  Megaphone,
  Settings,
  Target,
  Users,
} from 'lucide-react';
import { APP_IMAGES } from '../../assets/images';

interface HierarchyNodeItem {
  id: string;
  order: string;
  title: string;
  subtitle: string;
  summary: string;
  iconBg: string;
  iconShadow: string;
  Icon: React.ComponentType<{ className?: string }>;
  side: 'left' | 'right';
  // Coordinates in the 1160 x 640 desktop radial SVG stage
  anchorX: number;
  anchorY: number;
  // Percentage positioning matching the exact SVG anchor
  posStyle: React.CSSProperties;
}

const STAGE_WIDTH = 1160;
const STAGE_HEIGHT = 640;
const CENTER_X = STAGE_WIDTH / 2; // 580
const CENTER_Y = STAGE_HEIGHT / 2; // 320
const ORBIT_SPOKE_START_RADIUS = 182;

const HIERARCHY_NODES: HierarchyNodeItem[] = [
  {
    id: 'superadmin',
    order: '01',
    title: 'Superadmin',
    subtitle: 'Kendali Utama Sistem',
    summary:
      'Otoritas tertinggi yang mengatur kebijakan sistem, keamanan data menyeluruh, dan konfigurasi ekosistem lintas wilayah.',
    iconBg: 'from-orange-500 via-orange-500 to-rose-500',
    iconShadow: 'shadow-orange-500/25',
    Icon: Crown,
    side: 'left',
    anchorX: 354,
    anchorY: 138,
    posStyle: { top: '21.56%', right: '69.48%' },
  },
  {
    id: 'admin_pusat',
    order: '02',
    title: 'Admin Pusat',
    subtitle: 'Manajemen Data Nasional',
    summary:
      'Mengelola konsolidasi database konstituen nasional, distribusi akun wilayah, serta pengawasan pelaporan terpusat.',
    iconBg: 'from-violet-600 via-purple-600 to-fuchsia-600',
    iconShadow: 'shadow-purple-500/25',
    Icon: Settings,
    side: 'left',
    anchorX: 302,
    anchorY: 320,
    posStyle: { top: '50%', right: '73.97%' },
  },
  {
    id: 'admin_daerah',
    order: '03',
    title: 'Admin Daerah',
    subtitle: 'Koordinasi Wilayah Daerah',
    summary:
      'Mengoordinasikan operasional tingkat provinsi/kabupaten, memantau kelengkapan data wilayah, dan menjaga sinkronisasi tim.',
    iconBg: 'from-blue-600 via-indigo-600 to-indigo-700',
    iconShadow: 'shadow-indigo-500/25',
    Icon: Building2,
    side: 'left',
    anchorX: 354,
    anchorY: 502,
    posStyle: { top: '78.44%', right: '69.48%' },
  },
  {
    id: 'korwil',
    order: '04',
    title: 'Korwil',
    subtitle: 'Koordinator Wilayah',
    summary:
      'Memantau capaian target suara antar-kecamatan pada zona binaan dan memastikan progres tim berjalan tepat sasaran.',
    iconBg: 'from-pink-500 via-rose-500 to-fuchsia-600',
    iconShadow: 'shadow-pink-500/25',
    Icon: Target,
    side: 'right',
    anchorX: 806,
    anchorY: 138,
    posStyle: { top: '21.56%', left: '69.48%' },
  },
  {
    id: 'korcam',
    order: '05',
    title: 'Korcam',
    subtitle: 'Koordinator Kecamatan',
    summary:
      'Membina relawan di setiap kelurahan/desa dalam kecamatan penugasan serta memverifikasi kelengkapan data lapangan.',
    iconBg: 'from-sky-500 via-blue-500 to-blue-600',
    iconShadow: 'shadow-sky-500/25',
    Icon: Users,
    side: 'right',
    anchorX: 858,
    anchorY: 320,
    posStyle: { top: '50%', left: '73.97%' },
  },
  {
    id: 'relawan',
    order: '06',
    title: 'Relawan',
    subtitle: 'Tim Lapangan & Konstituen',
    summary:
      'Ujung tombak pendataan warga langsung di lapangan via Scan KTP OCR, input manual tervalidasi, dan pemetaan titik suara.',
    iconBg: 'from-cyan-500 via-teal-500 to-emerald-500',
    iconShadow: 'shadow-cyan-500/25',
    Icon: Megaphone,
    side: 'right',
    anchorX: 806,
    anchorY: 502,
    posStyle: { top: '78.44%', left: '69.48%' },
  },
];

function computeSpokeGeometry(anchorX: number, anchorY: number) {
  const dx = anchorX - CENTER_X;
  const dy = anchorY - CENTER_Y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const startX = CENTER_X + ux * ORBIT_SPOKE_START_RADIUS;
  const startY = CENTER_Y + uy * ORBIT_SPOKE_START_RADIUS;
  return { startX, startY, endX: anchorX, endY: anchorY };
}

const SwarakuCenterLogoMark: React.FC<{ sizeClass: string }> = ({ sizeClass }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <svg
        viewBox="0 0 280 230"
        className={`${sizeClass} shrink-0`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="24" y="95" width="9" height="22" rx="4.5" fill="#64748B" />
        <rect x="44" y="76" width="10.5" height="60" rx="5.25" fill="#64748B" />
        <rect x="66" y="52" width="10.5" height="108" rx="5.25" fill="#00A4C6" />
        <rect x="203" y="52" width="10.5" height="108" rx="5.25" fill="#00A4C6" />
        <rect x="225" y="76" width="10.5" height="60" rx="5.25" fill="#64748B" />
        <rect x="247" y="95" width="9" height="22" rx="4.5" fill="#64748B" />
        <path
          d="M 186 64 C 180 46, 163 34, 140 34 C 107 34, 91 55, 91 80 C 91 106, 111 120, 137 131 L 165 142 L 185 110 C 165 101, 126 92, 126 78 C 126 67, 134 58, 144 58 C 157 58, 165 67, 168 76 Z"
          fill="#0B1E4A"
        />
        <path
          d="M 165 142 L 137 131 L 112 168 C 130 178, 161 185, 161 197 C 161 206, 151 213, 138 213 C 120 213, 108 200, 106 186 L 89 196 L 93 203 C 100 224, 118 236, 142 236 C 174 236, 192 216, 192 192 C 192 168, 174 154, 156 142 Z"
          fill="#00A4C6"
        />
      </svg>
    );
  }

  return (
    <img
      src={APP_IMAGES.swarakuOfficialIcon || '/images/swaraku_icon.png'}
      alt="Logo Resmi SWARAKU"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} object-contain select-none`}
    />
  );
};

export const SwarakuEcosystemHierarchySection: React.FC = () => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>('superadmin');

  const activeId = hoveredId ?? selectedId;
  const activeNode =
    HIERARCHY_NODES.find((node) => node.id === activeId) ?? HIERARCHY_NODES[0];

  return (
    <section
      id="ekosistem-hierarki"
      aria-labelledby="ekosistem-hierarki-heading"
      className="relative w-full overflow-hidden border-b border-sky-200/70 bg-gradient-to-b from-[#F8FBFF] via-[#F0F7FF] to-[#E6F2FF] py-20 md:py-28"
    >
      {/* Latar Belakang Aksen Geometris 3D Blur & Jaring Konstelasi Futuristik */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {/* Soft radial atmosphere light */}
        <div
          className="absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(34,211,238,0.18) 0%, rgba(56,189,248,0.08) 44%, rgba(230,242,255,0) 72%)',
          }}
        />

        {/* Thin futuristic constellation mesh */}
        <svg
          className="absolute inset-0 h-full w-full opacity-55"
          viewBox="0 0 1440 860"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <g stroke="#06B6D4" strokeOpacity="0.18" strokeWidth="1">
            <line x1="80" y1="120" x2="260" y2="210" />
            <line x1="260" y1="210" x2="180" y2="390" />
            <line x1="260" y1="210" x2="430" y2="115" />
            <line x1="80" y1="120" x2="430" y2="115" />
            <line x1="110" y1="690" x2="290" y2="610" />
            <line x1="290" y1="610" x2="420" y2="760" />
            <line x1="110" y1="690" x2="420" y2="760" />
            <line x1="1030" y1="110" x2="1220" y2="195" />
            <line x1="1220" y1="195" x2="1360" y2="120" />
            <line x1="1220" y1="195" x2="1290" y2="360" />
            <line x1="1060" y1="730" x2="1240" y2="620" />
            <line x1="1240" y1="620" x2="1370" y2="710" />
            <line x1="1240" y1="620" x2="1150" y2="495" />
          </g>
          <g fill="#0891B2" fillOpacity="0.32">
            <circle cx="80" cy="120" r="3" />
            <circle cx="260" cy="210" r="3.5" />
            <circle cx="180" cy="390" r="2.5" />
            <circle cx="430" cy="115" r="2.5" />
            <circle cx="110" cy="690" r="3" />
            <circle cx="290" cy="610" r="3" />
            <circle cx="420" cy="760" r="2.5" />
            <circle cx="1030" cy="110" r="2.5" />
            <circle cx="1220" cy="195" r="3.5" />
            <circle cx="1360" cy="120" r="3" />
            <circle cx="1290" cy="360" r="2.5" />
            <circle cx="1060" cy="730" r="2.5" />
            <circle cx="1240" cy="620" r="3.5" />
            <circle cx="1370" cy="710" r="3" />
            <circle cx="1150" cy="495" r="2.5" />
          </g>
        </svg>

        {/* 3D Isometric Blurred Cube — Top Left */}
        <svg
          viewBox="0 0 140 140"
          className="swaraku-float-a absolute -left-6 top-14 h-36 w-36 opacity-45 blur-[2px] md:left-8 md:top-16 md:h-44 md:w-44"
          fill="none"
        >
          <polygon points="70,12 124,42 70,72 16,42" fill="#38BDF8" fillOpacity="0.45" />
          <polygon points="16,42 70,72 70,128 16,98" fill="#4F46E5" fillOpacity="0.34" />
          <polygon points="124,42 70,72 70,128 124,98" fill="#06B6D4" fillOpacity="0.28" />
        </svg>

        {/* 3D Isometric Blurred Polygon — Top Right */}
        <svg
          viewBox="0 0 150 150"
          className="swaraku-float-b absolute -right-8 top-20 h-40 w-40 opacity-40 blur-[3px] md:right-10 md:top-14 md:h-48 md:w-48"
          fill="none"
        >
          <polygon points="75,14 134,50 118,120 32,120 16,50" fill="#6366F1" fillOpacity="0.26" />
          <polygon points="75,14 134,50 75,78" fill="#22D3EE" fillOpacity="0.4" />
          <polygon points="75,14 16,50 75,78" fill="#3B82F6" fillOpacity="0.24" />
        </svg>

        {/* 3D Isometric Blurred Cube — Bottom Left */}
        <svg
          viewBox="0 0 130 130"
          className="swaraku-float-c absolute bottom-10 left-4 h-32 w-32 opacity-35 blur-[4px] md:bottom-12 md:left-16 md:h-40 md:w-40"
          fill="none"
        >
          <polygon points="65,14 114,42 65,70 16,42" fill="#22D3EE" fillOpacity="0.45" />
          <polygon points="16,42 65,70 65,118 16,90" fill="#2563EB" fillOpacity="0.3" />
          <polygon points="114,42 65,70 65,118 114,90" fill="#6366F1" fillOpacity="0.25" />
        </svg>

        {/* 3D Soft Diamond — Bottom Right */}
        <svg
          viewBox="0 0 140 140"
          className="swaraku-float-a absolute bottom-8 right-2 h-36 w-36 opacity-40 blur-[3px] md:bottom-14 md:right-14 md:h-44 md:w-44"
          fill="none"
        >
          <polygon points="70,10 124,70 70,130 16,70" fill="#06B6D4" fillOpacity="0.24" />
          <polygon points="70,10 124,70 70,70" fill="#4F46E5" fillOpacity="0.32" />
          <polygon points="70,70 124,70 70,130" fill="#38BDF8" fillOpacity="0.3" />
        </svg>
      </div>

      {/* Konten Utama */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="mx-auto mb-12 max-w-3xl space-y-3.5 text-center md:mb-14">
          <p className="text-sm font-semibold tracking-wide text-cyan-700">
            Arsitektur Komando Terintegrasi
          </p>
          <h2
            id="ekosistem-hierarki-heading"
            className="text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px]"
          >
            Ekosistem &amp; Struktur Hierarki SWARAKU
          </h2>
          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            Enam jenjang peran terhubung langsung dalam satu pusat kendali terpadu untuk
            memastikan alur koordinasi, keamanan data, dan pergerakan lapangan berjalan selaras.
          </p>
        </div>

        {/* ================================================================ */}
        {/* DESKTOP & LARGE TABLET: RADIAL HUB-AND-SPOKE DIAGRAM (lg+)       */}
        {/* ================================================================ */}
        <div className="relative mx-auto hidden w-full max-w-[1160px] lg:block">
          <div className="relative w-full" style={{ aspectRatio: '1160 / 640' }}>
            {/* SVG Layer: Orbital Rings + Glowing Orbit Dots + Radial Hub-and-Spoke Connectors */}
            <svg
              viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <filter id="swarakuCyanGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <linearGradient id="swarakuSpokeIdle" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.45" />
                  <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#06B6D4" stopOpacity="0.45" />
                </linearGradient>
                <linearGradient id="swarakuSpokeActive" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#06B6D4" stopOpacity="1" />
                  <stop offset="50%" stopColor="#22D3EE" stopOpacity="1" />
                  <stop offset="100%" stopColor="#0284C7" stopOpacity="1" />
                </linearGradient>
              </defs>

              {/* 4 Concentric Animated Orbital Rings around Center Orb */}
              <g>
                {/* Ring 1 (Inner Solid + Glowing Dots, CW) */}
                <g
                  className="swaraku-orbit-ring-1"
                  style={{ transformOrigin: `${CENTER_X}px ${CENTER_Y}px` }}
                >
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y}
                    r="128"
                    stroke="#22D3EE"
                    strokeOpacity="0.5"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx={CENTER_X + 128}
                    cy={CENTER_Y}
                    r="4"
                    fill="#22D3EE"
                    filter="url(#swarakuCyanGlow)"
                  />
                  <circle
                    cx={CENTER_X - 128}
                    cy={CENTER_Y}
                    r="3"
                    fill="#06B6D4"
                    filter="url(#swarakuCyanGlow)"
                  />
                </g>

                {/* Ring 2 (Dashed Fine Ring + Nodes, CCW) */}
                <g
                  className="swaraku-orbit-ring-2"
                  style={{ transformOrigin: `${CENTER_X}px ${CENTER_Y}px` }}
                >
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y}
                    r="148"
                    stroke="#06B6D4"
                    strokeOpacity="0.42"
                    strokeWidth="1.25"
                    strokeDasharray="8 7"
                  />
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y - 148}
                    r="3.8"
                    fill="#38BDF8"
                    filter="url(#swarakuCyanGlow)"
                  />
                  <circle
                    cx={CENTER_X + 105}
                    cy={CENTER_Y + 105}
                    r="3"
                    fill="#22D3EE"
                    filter="url(#swarakuCyanGlow)"
                  />
                  <circle
                    cx={CENTER_X - 105}
                    cy={CENTER_Y - 105}
                    r="2.8"
                    fill="#0891B2"
                  />
                </g>

                {/* Ring 3 (Thin Tech Ring with Arc Accent, CW) */}
                <g
                  className="swaraku-orbit-ring-3"
                  style={{ transformOrigin: `${CENTER_X}px ${CENTER_Y}px` }}
                >
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y}
                    r="168"
                    stroke="#0284C7"
                    strokeOpacity="0.28"
                    strokeWidth="1.15"
                  />
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y}
                    r="168"
                    stroke="#06B6D4"
                    strokeOpacity="0.65"
                    strokeWidth="2.2"
                    strokeDasharray="42 220"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={CENTER_X - 168}
                    cy={CENTER_Y}
                    r="4.2"
                    fill="#22D3EE"
                    filter="url(#swarakuCyanGlow)"
                  />
                  <circle
                    cx={CENTER_X + 84}
                    cy={CENTER_Y - 145.5}
                    r="3.2"
                    fill="#06B6D4"
                    filter="url(#swarakuCyanGlow)"
                  />
                </g>

                {/* Ring 4 (Outer Dashed Connection Ring, CCW) */}
                <g
                  className="swaraku-orbit-ring-4"
                  style={{ transformOrigin: `${CENTER_X}px ${CENTER_Y}px` }}
                >
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y}
                    r={ORBIT_SPOKE_START_RADIUS}
                    stroke="#06B6D4"
                    strokeOpacity="0.34"
                    strokeWidth="1.2"
                    strokeDasharray="4 6"
                  />
                  <circle
                    cx={CENTER_X}
                    cy={CENTER_Y + ORBIT_SPOKE_START_RADIUS}
                    r="3.5"
                    fill="#22D3EE"
                    filter="url(#swarakuCyanGlow)"
                  />
                  <circle
                    cx={CENTER_X + 157.6}
                    cy={CENTER_Y - 91}
                    r="3"
                    fill="#38BDF8"
                  />
                  <circle
                    cx={CENTER_X - 157.6}
                    cy={CENTER_Y + 91}
                    r="3"
                    fill="#38BDF8"
                  />
                </g>
              </g>

              {/* 6 Radial Straight Hub-and-Spoke Lines + Cyan Junction Dots */}
              {HIERARCHY_NODES.map((node) => {
                const { startX, startY, endX, endY } = computeSpokeGeometry(
                  node.anchorX,
                  node.anchorY
                );
                const isActive = activeId === node.id;

                return (
                  <g key={node.id}>
                    {/* Soft glow halo line when hovered/active */}
                    {isActive && (
                      <line
                        x1={startX}
                        y1={startY}
                        x2={endX}
                        y2={endY}
                        stroke="#22D3EE"
                        strokeOpacity="0.4"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Main radial connector line */}
                    <line
                      x1={startX}
                      y1={startY}
                      x2={endX}
                      y2={endY}
                      stroke={isActive ? 'url(#swarakuSpokeActive)' : 'url(#swarakuSpokeIdle)'}
                      strokeWidth={isActive ? '2.4' : '1.4'}
                      strokeLinecap="round"
                      className="transition-all duration-200"
                    />

                    {/* Inner ring junction dot */}
                    <circle
                      cx={startX}
                      cy={startY}
                      r={isActive ? '5.5' : '4'}
                      fill={isActive ? '#22D3EE' : '#06B6D4'}
                      stroke="#FFFFFF"
                      strokeWidth="1.8"
                      filter={isActive ? 'url(#swarakuCyanGlow)' : undefined}
                      className="transition-all duration-200"
                    />

                    {/* Card-edge junction dot */}
                    <circle
                      cx={endX}
                      cy={endY}
                      r={isActive ? '5.5' : '4.2'}
                      fill={isActive ? '#06B6D4' : '#38BDF8'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      filter={isActive ? 'url(#swarakuCyanGlow)' : undefined}
                      className="transition-all duration-200"
                    />
                  </g>
                );
              })}
            </svg>

            {/* CENTER 3D GLOWING ORB WITH OFFICIAL SWARAKU LOGO */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
              {/* Breathing Outer Cyan Halo */}
              <div
                className="swaraku-orb-halo absolute -inset-6 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(34,211,238,0.52) 0%, rgba(6,182,212,0.24) 48%, rgba(6,182,212,0) 74%)',
                }}
              />

              {/* Outer Luminous Rim */}
              <div className="relative flex h-[206px] w-[206px] items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-600 p-[3px] shadow-[0_18px_50px_-10px_rgba(6,182,212,0.55)]">
                {/* Deep Navy 3D Sphere Interior */}
                <div
                  className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-full px-4 text-center"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 24%, #1E448F 0%, #132C66 42%, #0B1E4A 82%, #071436 100%)',
                  }}
                >
                  {/* Subtle 3D Specular Gloss Arc */}
                  <div
                    className="pointer-events-none absolute -top-8 left-1/2 h-24 w-36 -translate-x-1/2 rounded-full opacity-25 blur-md"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(165,243,252,0.9) 0%, rgba(165,243,252,0) 72%)',
                    }}
                  />

                  {/* Official SWARAKU Logo Medallion */}
                  <div className="relative mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-white/95 p-2 shadow-[0_0_20px_rgba(34,211,238,0.45)] ring-2 ring-cyan-300/65">
                    <SwarakuCenterLogoMark sizeClass="h-9 w-9" />
                  </div>

                  {/* Bold SWARAKU Wordmark */}
                  <span className="relative text-lg font-black uppercase tracking-[0.18em] text-white drop-shadow-xs">
                    SWARAKU
                  </span>

                  {/* Subtext */}
                  <span className="relative mt-1 max-w-[148px] text-[10px] font-medium leading-tight tracking-wide text-cyan-200/90">
                    Sistem Ekosistem Terintegrasi
                  </span>
                </div>
              </div>
            </div>

            {/* 6 FLOATING HIERARCHY CARDS */}
            {HIERARCHY_NODES.map((node) => {
              const IconComp = node.Icon;
              const isActive = activeId === node.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setSelectedId(node.id)}
                  onClick={() => setSelectedId(node.id)}
                  style={node.posStyle}
                  aria-pressed={selectedId === node.id}
                  className={`group absolute z-20 flex w-[256px] cursor-pointer items-center gap-3.5 rounded-2xl border bg-white p-4 text-left transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 xl:w-[276px] xl:p-4.5 ${
                    isActive
                      ? '-translate-y-[calc(50%+6px)] scale-[1.02] border-cyan-400 shadow-[0_18px_36px_-10px_rgba(6,182,212,0.32)] ring-2 ring-cyan-200/70'
                      : '-translate-y-1/2 border-slate-200/90 shadow-[0_10px_28px_-10px_rgba(15,23,42,0.10)] hover:border-cyan-300'
                  }`}
                >
                  {/* Gradient Icon Container */}
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-200 group-hover:scale-105 ${node.iconBg} ${node.iconShadow}`}
                  >
                    <IconComp className="h-5 w-5" />
                  </div>

                  {/* Title & Subtitle */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-[15px] font-extrabold text-slate-900 xl:text-base">
                        {node.title}
                      </h3>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-400">
                        {node.order}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-500 xl:text-[13px]">
                      {node.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ================================================================ */}
        {/* MOBILE & TABLET: VERTICAL CENTER ORB + CLEAN STACKED GRID (<lg)  */}
        {/* ================================================================ */}
        <div className="flex flex-col items-center lg:hidden">
          {/* Top Glowing Orb with Orbital Rings */}
          <div className="relative flex h-[248px] w-[248px] items-center justify-center">
            <svg
              viewBox="0 0 248 248"
              className="pointer-events-none absolute inset-0 h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              <g className="swaraku-orbit-ring-1" style={{ transformOrigin: '124px 124px' }}>
                <circle
                  cx="124"
                  cy="124"
                  r="96"
                  stroke="#22D3EE"
                  strokeOpacity="0.52"
                  strokeWidth="1.2"
                />
                <circle cx="220" cy="124" r="3.5" fill="#22D3EE" />
              </g>
              <g className="swaraku-orbit-ring-2" style={{ transformOrigin: '124px 124px' }}>
                <circle
                  cx="124"
                  cy="124"
                  r="110"
                  stroke="#06B6D4"
                  strokeOpacity="0.4"
                  strokeWidth="1.15"
                  strokeDasharray="6 6"
                />
                <circle cx="124" cy="14" r="3" fill="#38BDF8" />
                <circle cx="124" cy="234" r="3" fill="#06B6D4" />
              </g>
              <g className="swaraku-orbit-ring-3" style={{ transformOrigin: '124px 124px' }}>
                <circle
                  cx="124"
                  cy="124"
                  r="121"
                  stroke="#0284C7"
                  strokeOpacity="0.25"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />
                <circle cx="3" cy="124" r="3" fill="#22D3EE" />
              </g>
            </svg>

            <div className="relative">
              <div
                className="swaraku-orb-halo absolute -inset-4 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(34,211,238,0.5) 0%, rgba(6,182,212,0.2) 50%, rgba(6,182,212,0) 74%)',
                }}
              />
              <div className="relative flex h-[162px] w-[162px] items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 via-sky-400 to-blue-600 p-[2.5px] shadow-[0_14px_38px_-8px_rgba(6,182,212,0.5)]">
                <div
                  className="flex h-full w-full flex-col items-center justify-center rounded-full px-3 text-center"
                  style={{
                    background:
                      'radial-gradient(circle at 32% 24%, #1E448F 0%, #132C66 44%, #0B1E4A 84%, #071436 100%)',
                  }}
                >
                  <div className="mb-1.5 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 p-1.5 shadow-[0_0_16px_rgba(34,211,238,0.45)] ring-2 ring-cyan-300/60">
                    <SwarakuCenterLogoMark sizeClass="h-7 w-7" />
                  </div>
                  <span className="text-sm font-black uppercase tracking-[0.18em] text-white">
                    SWARAKU
                  </span>
                  <span className="mt-0.5 text-[9.5px] font-medium leading-tight text-cyan-200/90">
                    Sistem Ekosistem Terintegrasi
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Vertical Cyan Connector Stem */}
          <div className="flex flex-col items-center" aria-hidden="true">
            <div className="h-2.5 w-2.5 rounded-full border-2 border-white bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.75)]" />
            <div className="h-8 w-[2px] bg-gradient-to-b from-cyan-400 to-sky-300/60" />
            <div className="h-2 w-2 rounded-full bg-cyan-500" />
          </div>

          {/* 6 Hierarchy Cards (1 col mobile / 2 col small tablet) */}
          <div className="relative mt-2 grid w-full max-w-2xl grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
            {HIERARCHY_NODES.map((node) => {
              const IconComp = node.Icon;
              const isActive = activeId === node.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  aria-pressed={selectedId === node.id}
                  className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border bg-white p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    isActive
                      ? '-translate-y-0.5 border-cyan-400 shadow-[0_14px_28px_-10px_rgba(6,182,212,0.28)] ring-2 ring-cyan-200/70'
                      : 'border-slate-200/90 shadow-xs hover:border-cyan-300'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${node.iconBg} ${node.iconShadow}`}
                  >
                    <IconComp className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-[15px] font-extrabold text-slate-900">
                        {node.title}
                      </h3>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-400">
                        {node.order}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                      {node.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Focus Readout Bar (Clean, single-elevation context for hovered/selected role) */}
        <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-sky-200/80 bg-white/90 px-5 py-4 shadow-xs backdrop-blur-xs md:mt-6">
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-800 shrink-0">
              <span className="font-mono tabular-nums text-slate-400">{activeNode.order}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-900">{activeNode.title}</span>
              <span aria-hidden="true">·</span>
              <span className="text-cyan-700">{activeNode.subtitle}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 sm:border-l sm:border-slate-200 sm:pl-4 sm:text-sm">
              {activeNode.summary}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
