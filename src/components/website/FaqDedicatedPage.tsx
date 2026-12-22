import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  HelpCircle,
  LogIn,
  MessageSquare,
  Search,
  X,
} from 'lucide-react';
import {
  FAQ_CATEGORIES,
  FAQ_ITEMS,
  type FaqCategory,
} from './LandingFaqSection';
import { NusantaraCardAccent } from './NusantaraOrnamentKit';

interface FaqDedicatedPageProps {
  onBackHome: () => void;
  onOpenConsultation: () => void;
  onOpenLogin: () => void;
}

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_SMOOTH: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const FaqDedicatedPage: React.FC<FaqDedicatedPageProps> = ({
  onBackHome,
  onOpenConsultation,
  onOpenLogin,
}) => {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [openId, setOpenId] = useState<number | null>(FAQ_ITEMS[0]?.id ?? null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return FAQ_ITEMS.filter((item) => {
      if (activeCategory !== 'Semua' && item.category !== activeCategory) return false;
      if (q) {
        const hay = `${item.q} ${item.a} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeCategory, searchQuery]);

  const handleCategoryChange = (cat: FaqCategory) => {
    setActiveCategory(cat);
    setOpenId(null);
  };

  return (
    <motion.div
      key="faq-dedicated-page"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/90"
    >
      {/* Top Quick Navigation Bar */}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0B1E4A] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B1E4A] hover:bg-[#17326B] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login Sistem</span>
          </button>
        </div>
      </div>

      {/* Light-Mode Nusantara Hero + Search Box */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F0F7FF] via-white to-[#FFFBEB]/85 border-b border-[#C89B3C]/35">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-18 text-center space-y-5">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#C89B3C]/50 text-[#0B1E4A] text-xs font-bold uppercase tracking-wider shadow-2xs">
            <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
            Pusat Bantuan &amp; Pertanyaan Umum
          </span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight text-balance">
            Pertanyaan yang Sering Diajukan Seputar SWARAKU
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Temukan jawaban lengkap mengenai cara kerja sistem, pilihan paket, keamanan data UU
            PDP, hingga dukungan teknis selama Hari-H.
          </p>

          {/* Search Input */}
          <div className="max-w-xl mx-auto pt-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari pertanyaan (mis. offline, paket, NDA, relawan)..."
                aria-label="Cari pertanyaan FAQ"
                className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-white border border-slate-300 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-200/60 outline-none text-sm text-slate-800 shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter Tabs + Accordion */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div
          role="tablist"
          aria-label="Filter kategori pertanyaan FAQ"
          className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5"
        >
          {FAQ_CATEGORIES.map((category) => {
            const isActive = activeCategory === category;
            const count =
              category === 'Semua'
                ? FAQ_ITEMS.length
                : FAQ_ITEMS.filter((item) => item.category === category).length;

            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => handleCategoryChange(category)}
                className={`px-4 py-2 sm:px-5 sm:py-2.5 rounded-full text-xs sm:text-sm font-bold border transition-all duration-200 cursor-pointer inline-flex items-center gap-2 ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0B1E4A] via-teal-700 to-cyan-700 text-white border-[#C89B3C]/80 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-300 hover:text-cyan-800 hover:bg-sky-50/60'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                    isActive ? 'bg-white/20 text-amber-200' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Accordion List */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <p className="text-base font-bold text-slate-800">
              Pertanyaan tidak ditemukan untuk kata kunci &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('Semua');
              }}
              className="px-4 py-2 rounded-xl bg-cyan-50 text-cyan-800 font-bold text-xs border border-cyan-200 cursor-pointer hover:bg-cyan-100"
            >
              Tampilkan Semua 11 Pertanyaan
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item, idx) => {
              const isOpen = openId === item.id;
              return (
                <div
                  key={item.id}
                  className={`relative overflow-hidden bg-white rounded-2xl border transition-all duration-200 ${
                    isOpen
                      ? 'border-[#C89B3C]/70 ring-1 ring-sky-200/80 shadow-md'
                      : 'border-slate-200 hover:border-sky-300/80 shadow-2xs'
                  }`}
                >
                  <NusantaraCardAccent variant={idx % 2 === 0 ? 'kawung' : 'sulur'} />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId((prev) => (prev === item.id ? null : item.id))}
                    className="relative z-10 w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-start sm:items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-teal-700/90">
                        {item.category}
                      </span>
                      <h2
                        className={`text-sm sm:text-base font-bold leading-snug transition-colors ${
                          isOpen
                            ? 'text-[#0B1E4A]'
                            : 'text-slate-900 group-hover:text-cyan-800'
                        }`}
                      >
                        {item.q}
                      </h2>
                    </div>

                    <span
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 mt-0.5 sm:mt-0 ${
                        isOpen
                          ? 'bg-gradient-to-br from-cyan-600 to-teal-700 border-[#C89B3C]/80 text-white rotate-180 shadow-xs'
                          : 'bg-sky-50/70 border-sky-200/80 text-cyan-800 group-hover:bg-sky-100'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                        className="overflow-hidden"
                      >
                        <div className="relative z-10 px-5 sm:px-6 pb-5 pt-1 border-t border-slate-100">
                          <p className="pt-3 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                            {item.a}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Consultation CTA */}
        <div className="bg-white rounded-2xl border border-sky-200/80 px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-cyan-700 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-extrabold text-slate-900">
                Masih memiliki pertanyaan lain?
              </p>
              <p className="text-xs text-slate-500">
                Tim konsultan SWARAKU siap menjelaskan kebutuhan khusus Dapil Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenConsultation}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-xs"
          >
            <span>Formulir Konsultasi</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </motion.div>
  );
};
