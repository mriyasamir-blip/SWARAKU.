import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, MessageSquare, ArrowRight } from 'lucide-react';
import {
  NusantaraSectionBadge,
  NusantaraTitleDivider,
  NusantaraCardAccent,
} from './NusantaraOrnamentKit';

type FaqCategory =
  | 'Semua'
  | 'Cara Kerja & Akses'
  | 'Paket & Kustomisasi'
  | 'Keamanan & Dukungan';

interface FaqItem {
  id: number;
  category: Exclude<FaqCategory, 'Semua'>;
  q: string;
  a: string;
}

const FAQ_CATEGORIES: FaqCategory[] = [
  'Semua',
  'Cara Kerja & Akses',
  'Paket & Kustomisasi',
  'Keamanan & Dukungan',
];

const FAQ_ITEMS: FaqItem[] = [
  // Kategori: Cara Kerja & Akses
  {
    id: 1,
    category: 'Cara Kerja & Akses',
    q: 'Bagaimana cara mulai menggunakan sistem SWARAKU?',
    a: 'SWARAKU adalah platform digital berbasis cloud yang dapat langsung diakses secara online melalui komputer maupun smartphone. Anda cukup menghubungi tim konsultan kami melalui formulir konsultasi atau WhatsApp untuk aktivasi sistem sesuai Dapil dan paket yang dipilih.',
  },
  {
    id: 2,
    category: 'Cara Kerja & Akses',
    q: 'Saya tidak memiliki server dan tim IT khusus, apakah tetap bisa menggunakan SWARAKU?',
    a: 'Bisa. Seluruh infrastruktur server, keamanan, pembaruan sistem, hingga pemeliharaan teknis ditangani sepenuhnya oleh tim SWARAKU. Anda dan tim sukses cukup fokus pada strategi pemenangan dan penggerakan lapangan.',
  },
  {
    id: 3,
    category: 'Cara Kerja & Akses',
    q: 'Bagaimana cara relawan dan koordinator masuk ke dalam aplikasi?',
    a: 'SWARAKU membagi akses secara terstruktur ke dalam Platform Kelola Operasi Lapangan (untuk Relawan, Korcam, dan Korwil) dan Platform Kelola Partai (untuk Admin Daerah, Admin Pusat, dan Superadmin). Akun relawan maupun koordinator dapat dibuat dan diaktifkan secara berjenjang oleh pimpinan tim sesuai wilayah tugasnya masing-masing.',
  },
  {
    id: 4,
    category: 'Cara Kerja & Akses',
    q: 'Bagaimana jika relawan atau saksi berada di wilayah atau TPS tanpa sinyal internet?',
    a: 'Aplikasi SWARAKU mendukung Offline Sync. Saksi dan relawan tetap dapat memotret formulir C1 Plano serta menginput data tanpa koneksi internet; saat perangkat kembali mendapat sinyal, data otomatis tersinkronisasi ke pusat kendali.',
  },
  // Kategori: Paket & Kustomisasi
  {
    id: 5,
    category: 'Paket & Kustomisasi',
    q: 'Apakah sistem SWARAKU berbayar dan bagaimana pilihan paketnya?',
    a: 'Ya. SWARAKU menyediakan tiga pilihan paket sesuai skala kontestasi: Paket Starter (DPRD Kab/Kota & Dapil ringkas), Paket Pro (DPRD Provinsi, DPR RI, Bupati/Walikota), dan Paket Enterprise (Calon Gubernur, Partai Politik, serta kontestasi multi-wilayah).',
  },
  {
    id: 6,
    category: 'Paket & Kustomisasi',
    q: 'Apakah bisa mencoba sistem terlebih dahulu sebelum memesan?',
    a: 'Tentu. Anda dapat menjadwalkan sesi presentasi dan uji coba sistem bersama tim konsultan kami, atau mengakses tombol Login Sistem untuk melihat alur kerja platform sebelum melakukan pemesanan resmi.',
  },
  {
    id: 7,
    category: 'Paket & Kustomisasi',
    q: 'Apakah SWARAKU bisa digunakan untuk beberapa wilayah atau Dapil sekaligus?',
    a: 'Untuk Paket Starter dan Pro, sistem difokuskan pada satu Dapil atau satu wilayah kontestasi agar pemetaan dan validasi DPT tetap presisi. Jika Anda mewakili Partai Politik, koalisi, atau membutuhkan pengelolaan lintas kota/provinsi secara bersamaan, tersedia Paket Enterprise Multi-Wilayah.',
  },
  {
    id: 8,
    category: 'Paket & Kustomisasi',
    q: 'Apakah tampilan sistem bisa disesuaikan dengan branding kandidat/partai (White-Label) atau ditambah fitur khusus?',
    a: 'Bisa. Untuk kebutuhan khusus—seperti penyesuaian identitas visual (custom branding / white-label) maupun penambahan modul sesuai strategi tim Anda—silakan konsultasikan langsung dengan tim kami untuk skema Paket Enterprise.',
  },
  // Kategori: Keamanan & Dukungan
  {
    id: 9,
    category: 'Keamanan & Dukungan',
    q: 'Apakah data pemilih di SWARAKU aman dan sesuai regulasi?',
    a: 'Ya. SWARAKU mengacu pada regulasi KPU serta standar UU Perlindungan Data Pribadi (UU PDP No. 27 Tahun 2022). Seluruh data dienkripsi dengan standar SSL 256-Bit, tersimpan di database terpisah untuk setiap kandidat, dilengkapi hak akses bertingkat (RBAC), serta dilindungi perjanjian kerahasiaan data tertulis (NDA).',
  },
  {
    id: 10,
    category: 'Keamanan & Dukungan',
    q: 'Berapa lama waktu implementasi dan apakah ada pelatihan untuk tim?',
    a: 'Sistem siap beroperasi dalam 1x24 jam setelah data Dapil ditetapkan. Kami menyediakan panduan penggunaan (PDF/video) serta sesi pelatihan secara online maupun tatap muka bagi Admin, Korwil, Korcam, hingga Koordinator Saksi.',
  },
  {
    id: 11,
    category: 'Keamanan & Dukungan',
    q: 'Bagaimana jika tim lapangan mengalami kendala teknis saat menggunakan sistem?',
    a: 'Setiap platform di dalam ekosistem SWARAKU telah dilengkapi akses Layanan Helpdesk terintegrasi (Live Chat & Email Support) yang terhubung langsung dengan tim dukungan teknis kami untuk memastikan kendala lapangan tertangani cepat, termasuk pendampingan penuh saat Hari-H.',
  },
];

const EASE_SMOOTH: [number, number, number, number] = [0.16, 1, 0.3, 1];
const REVEAL_VIEWPORT = { once: true, amount: 0.12 } as const;

interface LandingFaqSectionProps {
  onOpenConsultation: () => void;
}

export const LandingFaqSection: React.FC<LandingFaqSectionProps> = ({
  onOpenConsultation,
}) => {
  const [activeCategory, setActiveCategory] = useState<FaqCategory>('Semua');
  const [openId, setOpenId] = useState<number | null>(null);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'Semua') return FAQ_ITEMS;
    return FAQ_ITEMS.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  const handleCategoryChange = (cat: FaqCategory) => {
    setActiveCategory(cat);
    setOpenId(null);
  };

  const toggleItem = (id: number) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="relative z-10 py-20 md:py-28 bg-gradient-to-b from-[#EDF4FF]/32 via-[#F8FAFC]/40 to-white/45 border-t border-sky-100/60"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={REVEAL_VIEWPORT}
          transition={{ duration: 0.5, ease: EASE_SMOOTH }}
          className="text-center space-y-3"
        >
          <NusantaraSectionBadge>Pertanyaan Umum</NusantaraSectionBadge>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight text-balance">
            Pertanyaan yang Sering Diajukan Seputar SWARAKU
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Temukan jawaban lengkap mengenai cara kerja sistem, pilihan paket, keamanan data, hingga
            dukungan teknis.
          </p>
          <NusantaraTitleDivider />
        </motion.div>

        {/* 4 Category Filter Pill Tabs */}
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
                    ? 'bg-gradient-to-r from-[#0B1E4A] via-teal-700 to-cyan-700 text-white border-[#C89B3C]/80 shadow-sm shadow-cyan-900/15'
                    : 'bg-white/95 text-slate-700 border-slate-200 hover:border-cyan-300 hover:text-cyan-800 hover:bg-sky-50/60'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                    isActive
                      ? 'bg-white/20 text-amber-200'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Accordion List */}
        <div key={activeCategory} className="space-y-3 swaraku-tab-enter">
          {filteredItems.map((item, idx) => {
            const isOpen = openId === item.id;
            const panelId = `faq-answer-${item.id}`;
            const buttonId = `faq-question-${item.id}`;

            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.025, ease: EASE_SMOOTH }}
                className={`relative overflow-hidden bg-white rounded-2xl border transition-all duration-200 ${
                  isOpen
                    ? 'border-[#C89B3C]/70 ring-1 ring-sky-200/80 shadow-md shadow-sky-900/5'
                    : 'border-slate-200 hover:border-sky-300/80 shadow-2xs'
                }`}
              >
                <NusantaraCardAccent variant={idx % 2 === 0 ? 'kawung' : 'sulur'} />

                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  className="relative z-10 w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-start sm:items-center justify-between gap-4 cursor-pointer group"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    {activeCategory === 'Semua' && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-teal-700/90">
                        {item.category}
                      </span>
                    )}
                    <h3
                      className={`text-sm sm:text-base font-bold leading-snug transition-colors ${
                        isOpen
                          ? 'text-[#0B1E4A]'
                          : 'text-slate-900 group-hover:text-cyan-800'
                      }`}
                    >
                      {item.q}
                    </h3>
                  </div>

                  <span
                    className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 mt-0.5 sm:mt-0 ${
                      isOpen
                        ? 'bg-gradient-to-br from-cyan-600 to-teal-700 border-[#C89B3C]/80 text-white rotate-180 shadow-xs'
                        : 'bg-sky-50/70 border-sky-200/80 text-cyan-800 group-hover:bg-sky-100 group-hover:border-cyan-300'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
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
              </motion.div>
            );
          })}
        </div>

        {/* Bottom Compact Consultation CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={REVEAL_VIEWPORT}
          transition={{ duration: 0.4, ease: EASE_SMOOTH }}
          className="pt-2"
        >
          <div className="bg-white/95 rounded-2xl border border-sky-200/80 px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-center gap-3 text-center sm:text-left">
              <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200/80 text-cyan-700 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <p className="text-sm sm:text-base font-bold text-slate-900">
                Masih memiliki pertanyaan lain?
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenConsultation}
              className="swaraku-btn-nusantara w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-xs"
            >
              <span>Formulir Konsultasi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
