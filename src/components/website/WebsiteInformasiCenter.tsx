import React, { useEffect, useMemo, useState } from 'react';
import { collection, Firestore, onSnapshot } from 'firebase/firestore';
import {
  BookOpen,
  Calendar,
  Compass,
  Download,
  FileText,
  Layers,
  LayoutGrid,
  Newspaper,
  Search,
  ShieldCheck,
  X,
  ArrowRight,
} from 'lucide-react';
import {
  DEFAULT_INFORMASI_ITEMS,
  InformasiItem,
  TUTORIAL_MENU_GOALS,
  TUTORIAL_PRIVILEGES,
} from '../../data/informasiDefaultData';

export type InformasiTab = 'berita' | 'artikel' | 'tutorial';

interface WebsiteInformasiCenterProps {
  db?: Firestore | null;
  activeTab: InformasiTab;
  onTabChange: (tab: InformasiTab) => void;
}

export const WebsiteInformasiCenter: React.FC<WebsiteInformasiCenterProps> = ({
  db,
  activeTab,
  onTabChange,
}) => {
  const [firestoreItems, setFirestoreItems] = useState<InformasiItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedDetail, setSelectedDetail] = useState<InformasiItem | null>(null);
  const [tutorialChapter, setTutorialChapter] = useState<
    'overview' | 'privilege' | 'modul' | 'menu'
  >('overview');

  useEffect(() => {
    if (!db) return;
    const colRef = collection(db, 'website_informasi');
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const published = snapshot.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<InformasiItem, 'id'>),
          }))
          .filter((item) => item.status === 'published');

        published.sort((a, b) => (b.publishedDate || '').localeCompare(a.publishedDate || ''));
        setFirestoreItems(published);
      },
      (err) => {
        console.warn('Menggunakan data bawaan Informasi Website:', err.message);
      }
    );

    return () => unsubscribe();
  }, [db]);

  // Reset kategori filter ketika tab berpindah
  useEffect(() => {
    setSelectedCategory('Semua');
    setSearchQuery('');
  }, [activeTab]);

  // Gabungkan konten Firestore dengan default seed jika Firestore belum memiliki tipe terkait
  const activeList = useMemo(() => {
    if (activeTab === 'tutorial') return [];
    const fromDb = firestoreItems.filter((i) => i.type === activeTab);
    const sourceList =
      fromDb.length > 0
        ? fromDb
        : DEFAULT_INFORMASI_ITEMS.filter((i) => i.type === activeTab);

    const q = searchQuery.toLowerCase().trim();
    return sourceList.filter((item) => {
      if (selectedCategory !== 'Semua' && item.category !== selectedCategory) return false;
      if (q) {
        const hay = `${item.title} ${item.category} ${item.summary} ${item.sourceLabel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeTab, firestoreItems, searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    if (activeTab === 'tutorial') return [];
    const fromDb = firestoreItems.filter((i) => i.type === activeTab);
    const base =
      fromDb.length > 0
        ? fromDb
        : DEFAULT_INFORMASI_ITEMS.filter((i) => i.type === activeTab);
    return ['Semua', ...Array.from(new Set(base.map((i) => i.category)))];
  }, [activeTab, firestoreItems]);

  return (
    <section
      id="informasi-center"
      className="relative z-10 py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white via-[#F8FBFF] to-white border-t border-slate-100"
    >
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase px-4 py-1.5 rounded-full bg-blue-50 text-[#0B1E4A] border border-[#C89B3C]/30 mb-3">
            PUSAT INFORMASI &amp; PANDUAN SWARAKU
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B1E4A] tracking-tight">
            Regulasi Pemilu, Strategi Pemenangan &amp; Panduan Platform
          </h2>
          <p className="text-slate-600 mt-3 text-sm sm:text-base">
            Akses berita peraturan resmi KPU, artikel langkah strategis penguatan basis suara,
            hingga dokumentasi lengkap penggunaan ekosistem Platform SWARAKU.
          </p>
        </div>

        {/* 3 Main Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-10">
          {(
            [
              { id: 'berita', label: 'Berita', sub: 'Regulasi KPU & Pilkada', icon: Newspaper },
              { id: 'artikel', label: 'Artikel', sub: 'Strategi Pemenangan', icon: BookOpen },
              { id: 'tutorial', label: 'Tutorial', sub: 'Panduan Platform', icon: Compass },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center gap-2.5 px-5 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1E4A] text-white border-[#C89B3C] shadow-md -translate-y-0.5'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-400 hover:bg-blue-50/40'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#E5C158]' : 'text-cyan-600'}`} />
                <div>
                  <div className="text-sm font-bold leading-tight">{tab.label}</div>
                  <div
                    className={`text-[11px] ${
                      isActive ? 'text-blue-200' : 'text-slate-500'
                    }`}
                  >
                    {tab.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* TAB 1 & TAB 2: BERITA & ARTIKEL */}
        {activeTab !== 'tutorial' && (
          <div className="space-y-6">
            {/* Search & Category Filter */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-cyan-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Cari ${activeTab}...`}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            {/* Cards Grid */}
            {activeList.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-sm">
                Tidak ditemukan {activeTab} yang sesuai kata kunci pencarian Anda.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeList.map((item) => (
                  <article
                    key={item.id}
                    onClick={() => setSelectedDetail(item)}
                    className="group cursor-pointer bg-white border border-slate-200 hover:border-cyan-400 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span
                          className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            item.type === 'berita'
                              ? 'bg-blue-50 text-[#0B1E4A] border border-blue-200/70'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                          }`}
                        >
                          {item.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Calendar className="w-3.5 h-3.5" />
                          {item.publishedDate}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0B1E4A] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-2.5 leading-relaxed line-clamp-3">
                        {item.summary}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {item.sourceLabel && (
                          <span className="text-xs text-slate-500">{item.sourceLabel}</span>
                        )}
                        {item.pdfUrl && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                            <FileText className="w-3 h-3" /> PDF Resmi
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-cyan-700 group-hover:translate-x-1 transition-transform">
                        Baca Selengkapnya <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TUTORIAL INTERAKTIF */}
        {activeTab === 'tutorial' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar 4 Bab */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2">
              <div className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Daftar Panduan Platform
              </div>
              {(
                [
                  {
                    id: 'overview',
                    title: '1. Overview Sistem',
                    desc: 'Arsitektur 4 Platform & Alur Kerja',
                    icon: Compass,
                  },
                  {
                    id: 'privilege',
                    title: '2. User Privilege (Hak Akses)',
                    desc: 'Matriks 7 Peran, RBAC & Komunikasi',
                    icon: ShieldCheck,
                  },
                  {
                    id: 'modul',
                    title: '3. Modul & Fitur Utama',
                    desc: 'Panduan Login, OCR, Filter & Helpdesk',
                    icon: Layers,
                  },
                  {
                    id: 'menu',
                    title: '4. Tujuan Masing-Masing Menu',
                    desc: 'Fungsi & Output Setiap Menu',
                    icon: LayoutGrid,
                  },
                ] as const
              ).map((ch) => {
                const Icon = ch.icon;
                const active = tutorialChapter === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setTutorialChapter(ch.id)}
                    className={`w-full flex items-start gap-3 p-3.5 rounded-xl text-left transition cursor-pointer ${
                      active
                        ? 'bg-[#0B1E4A] text-white shadow-xs'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Icon
                      className={`w-5 h-5 mt-0.5 shrink-0 ${
                        active ? 'text-[#E5C158]' : 'text-cyan-600'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-bold">{ch.title}</div>
                      <div className={`text-xs mt-0.5 ${active ? 'text-blue-200' : 'text-slate-500'}`}>
                        {ch.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Konten Bab Terpilih */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
              {tutorialChapter === 'overview' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-[#0B1E4A]">
                      Overview Ekosistem Platform SWARAKU
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      SWARAKU beroperasi dalam satu basis kode terpadu dengan empat jalur akses
                      khusus untuk menjaga kecepatan kerja lapangan sekaligus keamanan pusat kendali.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        mode: '?mode=website',
                        name: 'Website Resmi SWARAKU',
                        desc: 'Halaman informasi publik, pratinjau sistem, kalkulator suara, pusat berita/artikel, FAQ, dan akses tombol Login Sistem.',
                      },
                      {
                        mode: '?mode=apps',
                        name: 'Platform Kelola Operasi Lapangan',
                        desc: 'Khusus Relawan, Korcam, dan Korwil untuk pendataan konstituen OCR, pemantauan wilayah binaan, dan komunikasi lapangan.',
                      },
                      {
                        mode: '?mode=pusat',
                        name: 'Platform Kelola Partai',
                        desc: 'Khusus Superadmin, Admin Pusat, dan Admin Daerah untuk Dashboard Hasil Utama, monitoring hierarki Operasi Lapangan, dan CMS.',
                      },
                      {
                        mode: '?mode=agent',
                        name: 'Platform Helpdesk Agent',
                        desc: 'Ruang kerja khusus Tim Support & Agen untuk melayani tiket Live Chat serta Email Support dari seluruh platform.',
                      },
                    ].map((p) => (
                      <div
                        key={p.mode}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/70"
                      >
                        <span className="text-[11px] font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded">
                          {p.mode}
                        </span>
                        <h4 className="font-bold text-slate-900 mt-2 text-sm">{p.name}</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.desc}</p>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2">
                    <h4 className="font-bold text-slate-900 text-sm mb-3">
                      Alur Kerja 5 Tahap Pemenangan Terpadu
                    </h4>
                    <ol className="space-y-2.5 text-sm text-slate-700">
                      {[
                        'Persiapan Data Wilayah & Target Suara pada Platform Kelola Partai.',
                        'Aktivasi Akun Berjenjang (Admin → Korwil → Korcam → Relawan).',
                        'Pendataan Konstituen Lapangan via Scan OCR e-KTP dengan validasi anti-duplikat NIK.',
                        'Monitoring Hierarki Operasi Lapangan & Pemetaan Zona Peta Suara secara real-time.',
                        'Rekapitulasi Cepat C1 Plano & Evaluasi Panel Hasil Utama di Dashboard Center.',
                      ].map((step, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-full bg-[#0B1E4A] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {tutorialChapter === 'privilege' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold text-[#0B1E4A]">
                      User Privilege (Hak Akses &amp; Komunikasi Berjenjang)
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5">
                      Setiap peran memiliki batas akses wilayah (RBAC) dan jalur komunikasi internal
                      yang terkunci otomatis.
                    </p>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                          <th className="p-3">Peran (Role)</th>
                          <th className="p-3">Platform Login</th>
                          <th className="p-3">Cakupan Data (RBAC)</th>
                          <th className="p-3">Batasan Komunikasi Tim</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {TUTORIAL_PRIVILEGES.map((row) => (
                          <tr key={row.role} className="hover:bg-slate-50/70">
                            <td className="p-3 font-bold text-[#0B1E4A]">{row.role}</td>
                            <td className="p-3 text-slate-600">{row.platform}</td>
                            <td className="p-3 text-slate-700">{row.rbacScope}</td>
                            <td className="p-3 text-slate-700">{row.commRules}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                    <strong>Aturan Tegas Hierarki Komunikasi:</strong> Relawan hanya berkomunikasi
                    dengan Korcam; Korcam dengan Relawan, Korwil &amp; membalas Superadmin; Korwil
                    dengan Korcam, Admin &amp; Superadmin; Admin dengan Korwil, sesama Admin &amp;
                    Superadmin; sedangkan <strong>Superadmin dapat berkomunikasi ke seluruh peran KECUALI Relawan</strong>.
                  </div>
                </div>
              )}

              {tutorialChapter === 'modul' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold text-[#0B1E4A]">
                      Panduan Modul &amp; Fitur Utama
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5">
                      Langkah praktis mengoperasikan modul inti harian di dalam ekosistem SWARAKU.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {[
                      {
                        title: '1. Login Sistem & Verifikasi Keamanan ("Saya bukan robot")',
                        steps: [
                          'Klik tombol "Login Sistem" di Website lalu pilih Platform sesuai peran Anda.',
                          'Masukkan Email/Username dan Password akun terdaftar.',
                          'Selesaikan verifikasi "Saya bukan robot" (geser slider atau isi kode) sebelum menekan Masuk.',
                        ],
                      },
                      {
                        title: '2. Scan OCR e-KTP & Anti-Duplikat NIK',
                        steps: [
                          'Buka menu Registrasi / Input Konstituen di Platform Kelola Operasi Lapangan.',
                          'Arahkan kamera ke e-KTP warga agar Nama, NIK, dan Alamat terisi otomatis.',
                          'Sistem otomatis mengecek duplikasi NIK 16 digit dan menyimpan status "Terverifikasi OCR".',
                        ],
                      },
                      {
                        title: '3. Filter Multivariabel & Ekspor CSV',
                        steps: [
                          'Masuk ke menu Database Voter, Relawan & Rekap Kelurahan.',
                          'Saring data berdasarkan Kota, Kecamatan, Kelurahan, Gender, Pekerjaan, atau Filter OCR.',
                          'Gunakan tombol "Ekspor CSV" untuk mengunduh laporan terstruktur sesuai hasil filter.',
                        ],
                      },
                      {
                        title: '4. Notifikasi Otomatis & Layanan Helpdesk',
                        steps: [
                          'Klik ikon lonceng untuk membaca pemberitahuan baru; item otomatis terhapus dari daftar aktif setelah dilihat.',
                          'Gunakan tombol "Layanan Helpdesk" di dalam aplikasi untuk terhubung real-time dengan Tim Support (?mode=agent) tanpa mengetik ulang identitas akun.',
                        ],
                      },
                    ].map((mod) => (
                      <div
                        key={mod.title}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50"
                      >
                        <h4 className="font-bold text-slate-900 text-sm">{mod.title}</h4>
                        <ol className="list-decimal list-inside mt-2 space-y-1 text-xs text-slate-600 leading-relaxed">
                          {mod.steps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tutorialChapter === 'menu' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-2xl font-bold text-[#0B1E4A]">
                      Tujuan Masing-Masing Menu Aplikasi
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5">
                      Ringkasan fungsi, pengguna utama, dan hasil yang diperoleh dari setiap menu.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5">
                    {TUTORIAL_MENU_GOALS.map((m) => (
                      <div
                        key={m.menu}
                        className="p-4 rounded-xl border border-slate-200 hover:border-cyan-300 transition bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-bold text-[#0B1E4A] text-sm">{m.menu}</h4>
                          <span className="text-[11px] font-medium bg-blue-50 text-blue-800 px-2.5 py-0.5 rounded-full">
                            {m.users}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">{m.goal}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal Baca Detail Berita / Artikel */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[88vh] overflow-y-auto border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white/95 backdrop-blur-xs border-b border-slate-100 px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold px-3 py-0.5 rounded-full bg-blue-50 text-[#0B1E4A]">
                    {selectedDetail.category}
                  </span>
                  <span className="text-xs text-slate-400">{selectedDetail.publishedDate}</span>
                  {selectedDetail.sourceLabel && (
                    <span className="text-xs text-slate-500">• {selectedDetail.sourceLabel}</span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mt-2 leading-snug">
                  {selectedDetail.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetail(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
                aria-label="Tutup detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {selectedDetail.coverImageUrl && (
                <img
                  src={selectedDetail.coverImageUrl}
                  alt={selectedDetail.title}
                  className="w-full max-h-64 object-cover rounded-xl border border-slate-100"
                />
              )}

              <div className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedDetail.content}
              </div>

              {selectedDetail.pdfUrl && (
                <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Dokumen salinan resmi peraturan tersedia untuk diunduh.
                  </span>
                  <a
                    href={selectedDetail.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#0B1E4A] hover:bg-[#132C66] text-white transition"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Salinan PDF Resmi
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default WebsiteInformasiCenter;
