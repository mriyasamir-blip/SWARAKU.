import React from 'react';
import { BarChart3, Layers, MapPin, PackageCheck } from 'lucide-react';

export type ProductPageKey = 'produk' | 'dashboard' | 'peta-suara' | 'paket';

interface ProductPillSwitcherProps {
  active: ProductPageKey;
  onSelect: (page: ProductPageKey) => void;
  className?: string;
}

const ITEMS: Array<{
  key: ProductPageKey;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  activeClass: string;
}> = [
  {
    key: 'produk',
    label: 'Produk & Modul',
    shortLabel: 'Produk',
    icon: Layers,
    activeClass:
      'bg-gradient-to-r from-[#0C2D57] to-[#0284C7] text-white border-[#0284C7] shadow-sm',
  },
  {
    key: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: BarChart3,
    activeClass:
      'bg-gradient-to-r from-[#071B2C] to-[#0F4C5C] text-white border-cyan-500/80 shadow-sm',
  },
  {
    key: 'peta-suara',
    label: 'Peta Kantong Suara (GIS)',
    shortLabel: 'Peta GIS',
    icon: MapPin,
    activeClass:
      'bg-gradient-to-r from-[#064E3B] to-[#0E7490] text-white border-emerald-500/80 shadow-sm',
  },
  {
    key: 'paket',
    label: 'Paket Layanan',
    shortLabel: 'Paket',
    icon: PackageCheck,
    activeClass:
      'bg-gradient-to-r from-[#0B1E4A] to-[#1D4ED8] text-white border-[#D4AF37]/80 shadow-sm',
  },
];

export const ProductPillSwitcher: React.FC<ProductPillSwitcherProps> = ({
  active,
  onSelect,
  className = '',
}) => {
  return (
    <nav
      aria-label="Navigasi sub-halaman Produk & Paket"
      className={`flex flex-wrap items-center gap-1.5 sm:gap-2 ${className}`}
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold border transition-all duration-200 cursor-pointer whitespace-nowrap ${
              isActive
                ? item.activeClass
                : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-300 hover:text-cyan-800 hover:bg-sky-50/60'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{item.label}</span>
            <span className="sm:hidden">{item.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
};
