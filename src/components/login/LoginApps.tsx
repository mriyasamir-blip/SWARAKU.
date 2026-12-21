import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  Users,
} from 'lucide-react';
import { SwarakuLogo } from '../common/SwarakuLogo';
import { WilayahSelector, type WilayahValue } from '../common/WilayahSelector';
import {
  HumanVerificationWidget,
  useLoginSecurityGuard,
} from '../common/HumanVerificationWidget';
import type { SignUpAccountPayload } from '../../services/userApiService';
import type { AuthPortalMode, RoleMismatchInfo } from '../../utils/portalRoleGuard';

export interface PortalAuthResult {
  success: boolean;
  message?: string;
  roleMismatch?: RoleMismatchInfo;
}

interface LoginAppsProps {
  onLogin: (usernameOrEmail: string, password: string) => Promise<PortalAuthResult>;
  onGoogleLogin: () => Promise<PortalAuthResult>;
  onSignUpAccount?: (
    payload: SignUpAccountPayload
  ) => Promise<{ success: boolean; duplicateFields?: string[]; message: string }>;
  onNavigatePortal: (mode: AuthPortalMode) => void;
  isSigningIn: boolean;
  authError: string | null;
  roleMismatch?: RoleMismatchInfo | null;
  onClearRoleMismatch?: () => void;
}

export const LoginApps: React.FC<LoginAppsProps> = ({
  onLogin,
  onGoogleLogin,
  onSignUpAccount,
  onNavigatePortal,
  isSigningIn,
  authError,
  roleMismatch: externalMismatch = null,
  onClearRoleMismatch,
}) => {
  const [authView, setAuthView] = useState<'login' | 'signup'>('login');

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Sign Up State (preserves existing manual Relawan / Korcam registration)
  const [signupRole, setSignupRole] = useState<'relawan' | 'kader'>('relawan');
  const [signupNama, setSignupNama] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupNoHp, setSignupNoHp] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupNik, setSignupNik] = useState('');
  const [signupWilayah, setSignupWilayah] = useState<WilayahValue>({
    kota: '',
    kecamatan: '',
    kelurahan: '',
  });
  const [signupSuccessMessage, setSignupSuccessMessage] = useState<string | null>(null);

  const [localBusy, setLocalBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localMismatch, setLocalMismatch] = useState<RoleMismatchInfo | null>(null);

  const security = useLoginSecurityGuard('apps');
  const busy = isSigningIn || localBusy;
  const activeMismatch = localMismatch || externalMismatch;
  const activeError = activeMismatch ? null : localError || authError;

  const clearFeedback = () => {
    setLocalError(null);
    setLocalMismatch(null);
    onClearRoleMismatch?.();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!security.ensureVerified()) {
      return;
    }
    if (!identifier.trim() || !password.trim()) {
      setLocalError('Mohon isi Email/Username dan Kata Sandi terlebih dahulu.');
      return;
    }
    setLocalBusy(true);
    try {
      const res = await onLogin(identifier.trim(), password.trim());
      if (res.roleMismatch) {
        setLocalMismatch(res.roleMismatch);
        security.recordFailedAttempt();
        return;
      }
      if (!res.success) {
        setLocalError(
          res.message || 'Username dan Password Tidak Terdaftar'
        );
        security.recordFailedAttempt();
        return;
      }
      security.recordSuccess();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Terjadi kendala koneksi ke server. Silakan coba lagi.'
      );
      security.recordFailedAttempt();
    } finally {
      setLocalBusy(false);
    }
  };

  const handleGoogleSubmit = async () => {
    clearFeedback();
    if (!security.ensureVerified()) {
      return;
    }
    setLocalBusy(true);
    try {
      const res = await onGoogleLogin();
      if (res.roleMismatch) {
        setLocalMismatch(res.roleMismatch);
        security.recordFailedAttempt();
        return;
      }
      if (!res.success) {
        setLocalError(
          res.message || 'Username dan Password Tidak Terdaftar'
        );
        security.recordFailedAttempt();
        return;
      }
      security.recordSuccess();
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Login Google dibatalkan atau gagal.'
      );
      security.recordFailedAttempt();
    } finally {
      setLocalBusy(false);
    }
  };

  const resetSignUpForm = () => {
    setSignupNama('');
    setSignupUsername('');
    setSignupEmail('');
    setSignupNoHp('');
    setSignupPassword('');
    setSignupNik('');
    setSignupWilayah({ kota: '', kecamatan: '', kelurahan: '' });
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setSignupSuccessMessage(null);

    const cleanNik = signupNik.replace(/\D/g, '');
    if (!signupNama.trim() || signupNama.trim().length < 3) {
      setLocalError('Nama Lengkap wajib diisi (minimal 3 karakter).');
      return;
    }
    if (!signupUsername.trim() || /\s/.test(signupUsername.trim())) {
      setLocalError('Username Login wajib diisi tanpa spasi.');
      return;
    }
    if (!signupEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signupEmail.trim())) {
      setLocalError('Alamat Email wajib diisi dengan format yang valid.');
      return;
    }
    if (!signupNoHp.trim() || signupNoHp.replace(/\D/g, '').length < 10) {
      setLocalError('Nomor WhatsApp / HP wajib diisi minimal 10 digit.');
      return;
    }
    if (!signupPassword.trim() || signupPassword.trim().length < 6) {
      setLocalError('Password wajib diisi minimal 6 karakter.');
      return;
    }
    if (cleanNik.length !== 16) {
      setLocalError('NIK wajib diisi tepat 16 digit angka.');
      return;
    }
    if (!signupWilayah.kota || !signupWilayah.kecamatan || !signupWilayah.kelurahan) {
      setLocalError(
        'Wilayah Penugasan wajib dipilih lengkap (Kota / Kabupaten, Kecamatan, dan Kelurahan).'
      );
      return;
    }
    if (!onSignUpAccount) {
      setLocalError('Layanan pendaftaran akun belum tersedia.');
      return;
    }

    setLocalBusy(true);
    try {
      const res = await onSignUpAccount({
        role: signupRole,
        nama: signupNama.trim(),
        username: signupUsername.trim(),
        email: signupEmail.trim(),
        noHp: signupNoHp.trim(),
        password: signupPassword.trim(),
        nik: cleanNik,
        kota: signupWilayah.kota,
        kecamatan: signupWilayah.kecamatan,
        kelurahan: signupWilayah.kelurahan,
      });

      if (!res.success) {
        setLocalError(res.message);
      } else {
        setSignupSuccessMessage(res.message);
        resetSignUpForm();
      }
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal mengirim pendaftaran akun. Silakan coba lagi.'
      );
    } finally {
      setLocalBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-8 sm:py-10 relative overflow-hidden"
      style={{
        background:
          'radial-gradient(circle, rgba(2, 132, 199, 0.12) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(160deg, #F0F9FF 0%, #E0F2FE 100%)',
      }}
    >
      {/* Subtle Ambient Light Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-cyan-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl"
      />

      <div
        className={`relative z-10 w-full ${
          authView === 'signup' ? 'max-w-lg' : 'max-w-[440px]'
        } bg-white rounded-3xl border border-sky-100/90 shadow-[0_20px_50px_-20px_rgba(2,132,199,0.2)] p-6 sm:p-8 space-y-6 transition-all`}
      >
        {/* Header: Logo + Badge + Title + Subtitle */}
        <div className="flex flex-col items-center text-center space-y-3">
          <SwarakuLogo variant="icon" size={56} className="drop-shadow-xs" />
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200/80 text-[11px] font-bold tracking-wider text-sky-800 uppercase">
            Kelola Operasi Lapangan
          </span>
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {authView === 'signup'
                ? 'Daftar Akun Lapangan'
                : 'Platform Kelola Operasi Lapangan'}
            </h1>
            <p className="text-sm text-slate-600 font-medium">
              {authView === 'signup'
                ? 'Pendaftaran manual Relawan & Korcam'
                : 'Khusus Relawan, Korcam & Korwil'}
            </p>
          </div>
        </div>

        {/* Polite Role Mismatch Notice */}
        {activeMismatch && (
          <div
            role="alert"
            className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3 text-amber-950"
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="font-medium">{activeMismatch.message}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                clearFeedback();
                onNavigatePortal(activeMismatch.target.mode);
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Buka {activeMismatch.target.label}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        )}

        {/* Inline Error */}
        {activeError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-800 text-xs sm:text-sm leading-relaxed font-medium"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{activeError}</span>
          </div>
        )}

        {authView === 'signup' ? (
          /* ================= SIGN UP MANUAL VIEW ================= */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthView('login');
                  clearFeedback();
                  setSignupSuccessMessage(null);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Login</span>
              </button>
              <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                Status Awal: Pending
              </span>
            </div>

            {signupSuccessMessage ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-4 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-extrabold text-emerald-950">
                    Pendaftaran Berhasil Dikirim
                  </h2>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    {signupSuccessMessage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthView('login');
                    setSignupSuccessMessage(null);
                    clearFeedback();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Kembali ke Halaman Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
                {/* Role Switcher */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Daftar Sebagai <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-sky-50 border border-sky-100">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('relawan');
                        clearFeedback();
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        signupRole === 'relawan'
                          ? 'bg-white text-sky-800 shadow-xs border border-sky-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>Relawan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('kader');
                        clearFeedback();
                      }}
                      className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        signupRole === 'kader'
                          ? 'bg-white text-sky-800 shadow-xs border border-sky-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Korcam</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {signupRole === 'relawan'
                      ? 'Akun Relawan akan diaktivasi oleh Korcam di kecamatan penugasan Anda.'
                      : 'Akun Korcam akan diaktivasi oleh Korwil di kota/wilayah penugasan Anda.'}
                  </p>
                </div>

                {/* Nama */}
                <div className="space-y-1">
                  <label
                    htmlFor="apps-signup-nama"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-sky-700" />
                    <span>
                      Nama Lengkap <span className="text-rose-600">*</span>
                    </span>
                  </label>
                  <input
                    id="apps-signup-nama"
                    type="text"
                    required
                    maxLength={120}
                    value={signupNama}
                    onChange={(e) => setSignupNama(e.target.value)}
                    placeholder="Sesuai KTP (contoh: Ahmad Fauzi)"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                  />
                </div>

                {/* Username & Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="apps-signup-username"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
                    >
                      <UserPlus className="w-3.5 h-3.5 text-sky-700" />
                      <span>
                        Username <span className="text-rose-600">*</span>
                      </span>
                    </label>
                    <input
                      id="apps-signup-username"
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="username"
                      value={signupUsername}
                      onChange={(e) => setSignupUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="contoh: ahmad.relawan"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="apps-signup-email"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
                    >
                      <Mail className="w-3.5 h-3.5 text-sky-700" />
                      <span>
                        Email <span className="text-rose-600">*</span>
                      </span>
                    </label>
                    <input
                      id="apps-signup-email"
                      type="email"
                      required
                      maxLength={150}
                      autoComplete="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* No HP & NIK */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="apps-signup-nohp"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
                    >
                      <Phone className="w-3.5 h-3.5 text-sky-700" />
                      <span>
                        No. WhatsApp / HP <span className="text-rose-600">*</span>
                      </span>
                    </label>
                    <input
                      id="apps-signup-nohp"
                      type="tel"
                      required
                      maxLength={20}
                      value={signupNoHp}
                      onChange={(e) => setSignupNoHp(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="apps-signup-nik"
                      className="flex items-center justify-between text-xs font-bold text-slate-700"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="w-3.5 h-3.5 text-sky-700" />
                        <span>
                          NIK <span className="text-rose-600">*</span>
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-bold tabular-nums ${
                          signupNik.length === 16 ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {signupNik.length}/16
                      </span>
                    </label>
                    <input
                      id="apps-signup-nik"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={16}
                      value={signupNik}
                      onChange={(e) => setSignupNik(e.target.value.replace(/\D/g, '').slice(0, 16))}
                      placeholder="16 digit NIK KTP"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50/70 text-sm font-mono text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1">
                  <label
                    htmlFor="apps-signup-password"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <Lock className="w-3.5 h-3.5 text-sky-700" />
                    <span>
                      Password <span className="text-rose-600">*</span>
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      id="apps-signup-password"
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      maxLength={120}
                      autoComplete="new-password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full min-h-[44px] pl-3.5 pr-11 py-2 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((prev) => !prev)}
                      aria-label={showSignupPassword ? 'Sembunyikan password' : 'Lihat password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                    >
                      {showSignupPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Wilayah */}
                <div className="space-y-2 rounded-2xl bg-sky-50/70 border border-sky-100 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-sky-700" />
                    <span>
                      Wilayah Penugasan <span className="text-rose-600">*</span>
                    </span>
                  </div>
                  <WilayahSelector
                    value={signupWilayah}
                    onChange={setSignupWilayah}
                    required
                    compact
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  style={{
                    background: 'linear-gradient(135deg, #0284C7 0%, #06B6D4 100%)',
                  }}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl text-white font-bold text-sm shadow-md shadow-cyan-500/20 hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 transition-opacity cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <UserPlus className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {busy
                      ? 'Mendaftarkan Akun...'
                      : `Daftar sebagai ${signupRole === 'relawan' ? 'Relawan' : 'Korcam'}`}
                  </span>
                </button>
              </form>
            )}
          </div>
        ) : (
          /* ================= LOGIN FORM VIEW ================= */
          <div className="space-y-4">
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="apps-username"
                  className="block text-xs font-bold text-slate-700"
                >
                  Email atau Username
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="apps-username"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan email atau username Anda"
                    className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="apps-password"
                  className="block text-xs font-bold text-slate-700"
                >
                  Kata Sandi / PIN
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="apps-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl border border-slate-300 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[42px] min-h-[42px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <HumanVerificationWidget
                theme="apps"
                resetSignal={security.resetSignal}
                shakeSignal={security.shakeSignal}
                errorMessage={security.verifyError}
                cooldownSeconds={security.cooldownSeconds}
                disabled={busy}
                onVerifiedChange={security.onVerifiedChange}
              />

              <button
                type="submit"
                disabled={busy || security.isCoolingDown}
                style={{
                  background: 'linear-gradient(135deg, #0284C7 0%, #06B6D4 100%)',
                }}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl text-white font-bold text-sm shadow-md shadow-cyan-500/25 hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 transition-opacity cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <LogIn className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {busy
                    ? 'Memverifikasi Akun...'
                    : security.isCoolingDown
                      ? `Tunggu ${security.cooldownSeconds} detik...`
                      : 'Masuk Kelola Operasi Lapangan'}
                </span>
              </button>
            </form>

            {/* Google SSO divider + button */}
            <div className="relative flex items-center py-0.5">
              <div className="grow border-t border-slate-200" />
              <span className="shrink mx-3 text-[11px] font-semibold text-slate-500">
                atau masuk dengan Google
              </span>
              <div className="grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSubmit}
              disabled={busy || security.isCoolingDown}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white hover:bg-sky-50/70 disabled:opacity-60 border border-slate-300 text-slate-800 font-bold text-sm shadow-2xs flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.1-1.7.4-2.5L1.6 7C.6 9 0 10.9 0 13s.6 4 1.6 5.9l3.7-2.9v-1.2z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 21.4 7.4 24 12 24z"
                />
              </svg>
              <span>{busy ? 'Memverifikasi Akun...' : 'Masuk dengan Akun Google'}</span>
            </button>

            {/* Manual Sign Up Link (Preserved for Relawan & Korcam) */}
            {onSignUpAccount && (
              <div className="pt-3 border-t border-slate-100 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  Belum punya akun Relawan atau Korcam?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setSignupSuccessMessage(null);
                    setAuthView('signup');
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200/90 text-sky-800 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>Daftar Akun Manual (Relawan / Korcam)</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer trust note */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Hanya akun resmi berstatus Aktif yang dapat mengakses platform.</span>
        </div>
      </div>

      <p className="relative z-10 mt-6 text-xs text-sky-900/70 font-medium text-center">
        swaraku.online &middot; Platform Kelola Operasi Lapangan
      </p>
    </div>
  );
};
