import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  LogIn,
  PackageCheck,
  TrendingUp,
} from 'lucide-react';
import { AnimatedNumberCounter } from './AnimatedNumberCounter';

export type CalcLevelKey = 'dprd_kota' | 'dprd_prov' | 'dpr_ri' | 'pilkada';

interface KalkulatorSuaraPageProps {
  calcLevel: CalcLevelKey;
  calcDptTotal: number;
  calcTargetKursi: number;
  calcSafetyMargin: number;
  onChangeLevel: (lvl: CalcLevelKey) => void;
  onChangeDptTotal: (val: number) => void;
  onChangeTargetKursi: (val: number) => void;
  onChangeSafetyMargin: (val: number) => void;
  onBackHome: () => void;
  onViewPackages: () => void;
  onConsultSimulation: (payload: {
    kontestasi: string;
    estimasiDpt: string;
  }) => void;
  onOpenLogin: () => void;
}

const PAGE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const KalkulatorSuaraPage: React.FC<KalkulatorSuaraPageProps> = ({
  calcLevel,
  calcDptTotal,
  calcTargetKursi,
  calcSafetyMargin,
  onChangeLevel,
  onChangeDptTotal,
  onChangeTargetKursi,
  onChangeSafetyMargin,
  onBackHome,
  onViewPackages,
  onConsultSimulation,
  onOpenLogin,
}) => {
  const bppEstimasi =
    calcLevel === 'dprd_kota'
      ? 22000
      : calcLevel === 'dprd_prov'
      ? 65000
      : calcLevel === 'dpr_ri'
      ? 140000
      : 180000;
  const targetSuaraDasar = bppEstimasi * calcTargetKursi;
  const targetSuaraAman = Math.round((targetSuaraDasar * calcSafetyMargin) / 100);
  const rataRataPemilihPerTps = 275;
  const estimasiTotalTps = Math.round(calcDptTotal / rataRataPemilihPerTps);
  const kebutuhanSaksiUtama = estimasiTotalTps;
  const kebutuhanSaksiCadangan = Math.round(estimasiTotalTps * 0.25);
  const kebutuhanKaderLapangan = Math.max(15, Math.round(estimasiTotalTps * 1.5));
  const estimasiKontakWa = Math.round(targetSuaraAman * 0.85);

  const persenTargetDariDpt = Math.min(
    100,
    Math.max(4, Math.round((targetSuaraAman / Math.max(1, calcDptTotal)) * 100))
  );
  const totalSaksiDibutuhkan = kebutuhanSaksiUtama + kebutuhanSaksiCadangan;
  const persenSaksiUtama = Math.round(
    (kebutuhanSaksiUtama / Math.max(1, totalSaksiDibutuhkan)) * 100
  );
  const persenSaksiCadangan = 100 - persenSaksiUtama;
  const suaraPerRelawan = Math.max(
    1,
    Math.round(targetSuaraAman / Math.max(1, kebutuhanKaderLapangan))
  );
  const persenKapasitasRelawan = Math.min(
    100,
    Math.max(18, Math.round((kebutuhanKaderLapangan / Math.max(1, estimasiTotalTps * 2)) * 100))
  );
  const persenKontakWa = Math.min(
    100,
    Math.round((estimasiKontakWa / Math.max(1, targetSuaraAman)) * 100)
  );

  const recommendedPackage =
    calcLevel === 'dprd_kota'
      ? 'Paket Starter'
      : calcLevel === 'dprd_prov' || calcLevel === 'dpr_ri'
      ? 'Paket Pro'
      : 'Paket Enterprise';

  return (
    <motion.div
      key="kalkulator-suara-page"
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.42, ease: PAGE_EASE }}
      className="relative z-10 min-h-[75vh] pb-20 bg-slate-50/95"
    >
      {/* Top Quick Navigation Bar */}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0C2D57] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={onViewPackages}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-cyan-800 border border-sky-200 text-xs font-bold transition-colors cursor-pointer"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>Lihat Paket Layanan</span>
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0C2D57] hover:bg-[#0284C7] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login Sistem</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cyan-Blue Analytics Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#072643] via-[#0C4A6E] to-[#0891B2] text-white border-b-4 border-cyan-300/80">
        <div
          className="absolute inset-0 opacity-12"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-18">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/25 text-cyan-100 text-xs font-bold uppercase tracking-wider">
              <Calculator className="w-3.5 h-3.5" />
              Simulator Pemenangan Interaktif
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
              Kalkulator Kebutuhan Suara &amp; Saksi TPS
            </h1>
            <p className="text-base sm:text-lg text-cyan-50/90 leading-relaxed">
              Hitung estimasi target suara aman, jumlah saksi TPS utama &amp; cadangan, kebutuhan
              relawan kader, hingga sasaran WhatsApp Blast sesuai Dapil Anda.
            </p>
          </div>
        </div>
      </section>

      {/* Calculator Body */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 md:p-10 shadow-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Inputs */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2.5">
                  1. Tingkat Kontestasi Pemilu
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { key: 'dprd_kota' as const, label: 'DPRD Kab/Kota' },
                    { key: 'dprd_prov' as const, label: 'DPRD Provinsi' },
                    { key: 'dpr_ri' as const, label: 'DPR RI' },
                    { key: 'pilkada' as const, label: 'Pilkada Paslon' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onChangeLevel(item.key)}
                      className={`py-3 px-3 text-xs sm:text-sm font-bold rounded-xl border transition-colors cursor-pointer ${
                        calcLevel === item.key
                          ? 'bg-cyan-700 text-white border-cyan-700 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    2. Total DPT di Wilayah Dapil
                  </label>
                  <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                    {calcDptTotal.toLocaleString('id-ID')} Pemilih
                  </span>
                </div>
                <input
                  type="range"
                  min={50000}
                  max={2500000}
                  step={25000}
                  value={calcDptTotal}
                  onChange={(e) => onChangeDptTotal(Number(e.target.value))}
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-600"
                />
                <div className="flex justify-between text-xs text-slate-500 mt-1.5 font-mono tabular-nums">
                  <span>50.000</span>
                  <span>1.250.000</span>
                  <span>2.500.000 DPT</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    3. Target Perolehan Kursi
                  </label>
                  <select
                    value={calcTargetKursi}
                    onChange={(e) => onChangeTargetKursi(Number(e.target.value))}
                    className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
                  >
                    <option value={1}>1 Kursi Aman</option>
                    <option value={2}>2 Kursi Target</option>
                    <option value={3}>3 Kursi Fraksi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    4. Safety Margin Suara
                  </label>
                  <select
                    value={calcSafetyMargin}
                    onChange={(e) => onChangeSafetyMargin(Number(e.target.value))}
                    className="w-full py-3 px-3.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800"
                  >
                    <option value={110}>110% (Margin Tipis)</option>
                    <option value={120}>120% (Margin Direkomendasikan)</option>
                    <option value={135}>135% (Margin Kemenangan Mutlak)</option>
                  </select>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between text-sm">
                <div>
                  <div className="font-bold text-slate-900">
                    Estimasi Sasaran WhatsApp Blast
                  </div>
                  <div className="text-slate-600 mt-0.5 text-xs sm:text-sm">
                    85% dari target suara aman untuk pengingat H-7 &amp; Hari-H
                  </div>
                </div>
                <div className="text-right shrink-0 pl-3">
                  <div className="text-lg sm:text-xl font-extrabold text-teal-800 font-mono tabular-nums">
                    <AnimatedNumberCounter value={estimasiKontakWa} durationMs={1100} />
                  </div>
                  <div className="text-xs text-slate-500">Nomor Pemilih</div>
                </div>
              </div>

              <div className="p-4 bg-cyan-50/70 rounded-2xl border border-cyan-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-cyan-700 shrink-0 mt-0.5" />
                <div className="text-sm text-cyan-950">
                  <span className="font-bold">Rekomendasi Paket: {recommendedPackage}.</span>{' '}
                  Disesuaikan otomatis dengan skala kontestasi dan proyeksi{' '}
                  <span className="font-mono font-bold tabular-nums">
                    {estimasiTotalTps.toLocaleString('id-ID')} TPS
                  </span>{' '}
                  di wilayah Anda.
                </div>
              </div>
            </div>

            {/* Outputs + Horizontal Bar Charts */}
            <div className="lg:col-span-6 bg-slate-50/80 p-6 sm:p-7 rounded-2xl border border-slate-200 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                <div className="flex items-center gap-2.5">
                  <TrendingUp className="w-5 h-5 text-cyan-700" />
                  <span className="font-bold text-slate-900 text-base">
                    Hasil Rekomendasi Mesin Suara
                  </span>
                </div>
                <span className="text-sm font-mono font-bold text-emerald-700 tabular-nums">
                  Margin <AnimatedNumberCounter value={calcSafetyMargin} suffix="%" durationMs={900} />
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-4 bg-white rounded-xl border border-cyan-200">
                  <div className="text-xs sm:text-sm text-cyan-900 font-semibold">
                    Target Suara Aman
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-cyan-950 font-mono tabular-nums mt-0.5">
                    <AnimatedNumberCounter value={targetSuaraAman} durationMs={1150} />
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Dasar <AnimatedNumberCounter value={targetSuaraDasar} durationMs={1100} /> suara sah
                  </div>
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <div className="text-xs sm:text-sm text-slate-600 font-semibold">
                    Estimasi Total TPS
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 font-mono tabular-nums mt-0.5">
                    <AnimatedNumberCounter value={estimasiTotalTps} suffix=" TPS" durationMs={1100} />
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">Rata-rata ~275 DPT / TPS</div>
                </div>
              </div>

              {/* 4 Horizontal Bars */}
              <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-bold text-slate-800">Target Suara Aman</span>
                    <span className="font-mono font-bold text-cyan-800 tabular-nums text-xs sm:text-sm">
                      <AnimatedNumberCounter value={targetSuaraAman} durationMs={1100} /> suara (
                      <AnimatedNumberCounter value={persenTargetDariDpt} suffix="% DPT" durationMs={1000} />)
                    </span>
                  </div>
                  <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-gradient-to-r from-teal-600 to-cyan-500 rounded-full transition-all duration-300"
                      style={{ width: `${persenTargetDariDpt}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-bold text-slate-800">Kebutuhan Saksi TPS</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums text-xs sm:text-sm">
                      <AnimatedNumberCounter value={kebutuhanSaksiUtama} durationMs={1050} /> Utama +{' '}
                      <AnimatedNumberCounter value={kebutuhanSaksiCadangan} durationMs={1050} /> Cadangan
                    </span>
                  </div>
                  <div className="w-full h-3 bg-white rounded-full overflow-hidden flex border border-slate-200">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-300"
                      style={{ width: `${persenSaksiUtama}%` }}
                    />
                    <div
                      className="h-full bg-indigo-300 transition-all duration-300"
                      style={{ width: `${persenSaksiCadangan}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Cakupan 100% TPS aktif</span>
                    <span>+25% cadangan siap ganti</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-bold text-slate-800">Target Relawan Kader</span>
                    <span className="font-mono font-bold text-emerald-800 tabular-nums text-xs sm:text-sm">
                      <AnimatedNumberCounter value={kebutuhanKaderLapangan} durationMs={1050} /> Orang (~
                      <AnimatedNumberCounter value={suaraPerRelawan} durationMs={950} /> suara/orang)
                    </span>
                  </div>
                  <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                      style={{ width: `${persenKapasitasRelawan}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-bold text-slate-800">Jangkauan WhatsApp Blast</span>
                    <span className="font-mono font-bold text-teal-800 tabular-nums text-xs sm:text-sm">
                      <AnimatedNumberCounter value={estimasiKontakWa} durationMs={1100} /> Pemilih (
                      <AnimatedNumberCounter value={persenKontakWa} suffix="% target" durationMs={1000} />)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-teal-500 rounded-full transition-all duration-300"
                      style={{ width: `${persenKontakWa}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onConsultSimulation({
                      kontestasi: recommendedPackage,
                      estimasiDpt: `${calcDptTotal.toLocaleString('id-ID')} Pemilih (${estimasiTotalTps} TPS)`,
                    })
                  }
                  className="flex-1 py-3.5 px-4 bg-gradient-to-r from-[#0C2D57] to-cyan-700 hover:opacity-95 text-white text-sm font-extrabold rounded-xl transition-opacity cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>Konsultasikan Hasil Simulasi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
