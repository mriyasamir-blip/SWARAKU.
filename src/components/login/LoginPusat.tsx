import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  MapPin,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { SwarakuLogo } from '../common/SwarakuLogo';
import {
  HumanVerificationWidget,
  useLoginSecurityGuard,
} from '../common/HumanVerificationWidget';
import type { AuthPortalMode, RoleMismatchInfo } from '../../utils/portalRoleGuard';
import type { PortalAuthResult } from './LoginApps';

interface LoginPusatProps {
  onLogin: (usernameOrEmail: string, password: string) => Promise<PortalAuthResult>;
  onGoogleLogin: () => Promise<PortalAuthResult>;
  onNavigatePortal: (mode: AuthPortalMode) => void;
  isSigningIn: boolean;
  authError: string | null;
  roleMismatch?: RoleMismatchInfo | null;
  onClearRoleMismatch?: () => void;
}

const BATIK_PATTERN_STYLE: React.CSSProperties = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg width='72' height='72' viewBox='0 0 72 72' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23C89B3C' stroke-width='1.1'%3E%3Ccircle cx='36' cy='36' r='20'/%3E%3Ccircle cx='36' cy='36' r='8'/%3E%3Cpath d='M36 0 L72 36 L36 72 L0 36 Z'/%3E%3Ccircle cx='0' cy='0' r='10'/%3E%3Ccircle cx='72' cy='0' r='10'/%3E%3Ccircle cx='0' cy='72' r='10'/%3E%3Ccircle cx='72' cy='72' r='10'/%3E%3C/g%3E%3C/svg%3E")`,
  backgroundSize: '72px 72px',
};

export const LoginPusat: React.FC<LoginPusatProps> = ({
  onLogin,
  onGoogleLogin,
  onNavigatePortal,
  isSigningIn,
  authError,
  roleMismatch: externalMismatch = null,
  onClearRoleMismatch,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localBusy, setLocalBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localMismatch, setLocalMismatch] = useState<RoleMismatchInfo | null>(null);

  const security = useLoginSecurityGuard('pusat');
  const busy = isSigningIn || localBusy;
  const activeMismatch = localMismatch || externalMismatch;
  const activeError = activeMismatch ? null : localError || authError;

  const clearFeedback = () => {
    setLocalError(null);
    setLocalMismatch(null);
    onClearRoleMismatch?.();
  };

  const handleSubmit = async (e: React.FormEvent) => {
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
          res.message ||
            'Akun Anda belum terdaftar atau tidak memiliki akses Platform Kelola Partai.'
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
          res.message ||
            'Akun Google Anda belum terdaftar atau tidak memiliki akses Platform Kelola Partai.'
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

  return (
    <div className="min-h-screen w-full bg-white flex flex-col lg:flex-row">
      {/* Left Column (45% Desktop): Executive Navy Panel with Nusantara Gold & Subtle Batik */}
      <section
        className="relative w-full lg:w-[45%] flex flex-col justify-between p-8 sm:p-10 lg:p-14 text-white overflow-hidden"
        style={{
          background: 'linear-gradient(155deg, #0B1E4A 0%, #132C66 100%)',
        }}
      >
        {/* Subtle Batik Watermark (opacity 7%) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={BATIK_PATTERN_STYLE}
        />

        {/* Nusantara Gold Accent Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-1"
          style={{
            background: 'linear-gradient(90deg, #C89B3C 0%, #E7C97B 50%, #C89B3C 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block absolute inset-y-0 right-0 w-[2px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(200,155,60,0.8) 0%, rgba(200,155,60,0.2) 50%, rgba(200,155,60,0.8) 100%)',
          }}
        />

        {/* Brand Mark */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="bg-white/95 rounded-xl p-1.5 shadow-sm">
            <SwarakuLogo variant="icon" size={34} />
          </div>
          <span className="text-lg font-black tracking-[0.16em] uppercase text-white">
            SWARAKU
          </span>
        </div>

        {/* Main Executive Copy */}
        <div className="relative z-10 py-8 lg:py-10 space-y-6 max-w-md">
          <span
            className="inline-flex items-center px-3.5 py-1 rounded-full text-[11px] font-bold tracking-[0.12em] uppercase border"
            style={{
              borderColor: 'rgba(200, 155, 60, 0.65)',
              backgroundColor: 'rgba(200, 155, 60, 0.14)',
              color: '#F3DC9B',
            }}
          >
            Kelola Partai
          </span>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
              Platform Kelola Partai SWARAKU
            </h1>
            <div
              className="w-16 h-0.5 rounded-full"
              style={{ backgroundColor: '#C89B3C' }}
            />
            <p className="text-sm sm:text-[15px] text-blue-100/85 leading-relaxed">
              Akses terpadu pimpinan dan administrator untuk mengelola operasi pemenangan secara terukur dan terkendali.
            </p>
          </div>

          <ul className="space-y-3.5 pt-2">
            <li className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: 'rgba(200, 155, 60, 0.14)',
                  borderColor: 'rgba(200, 155, 60, 0.45)',
                  color: '#F3DC9B',
                }}
              >
                <Database className="w-4 h-4" />
              </div>
              <div className="pt-1">
                <p className="text-sm font-semibold text-white">
                  Manajemen Data Nasional &amp; Daerah
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: 'rgba(200, 155, 60, 0.14)',
                  borderColor: 'rgba(200, 155, 60, 0.45)',
                  color: '#F3DC9B',
                }}
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="pt-1">
                <p className="text-sm font-semibold text-white">
                  Kontrol Hierarki &amp; Struktur
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: 'rgba(200, 155, 60, 0.14)',
                  borderColor: 'rgba(200, 155, 60, 0.45)',
                  color: '#F3DC9B',
                }}
              >
                <MapPin className="w-4 h-4" />
              </div>
              <div className="pt-1">
                <p className="text-sm font-semibold text-white">
                  Pemantauan Peta Suara Real-Time
                </p>
              </div>
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-blue-200/70">
          swaraku.online &middot; Jalur Khusus Pimpinan &amp; Administrator
        </p>
      </section>

      {/* Right Column (55% Desktop): Minimal Clean White Form */}
      <section className="w-full lg:w-[55%] bg-white flex flex-col items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="w-full max-w-[420px] space-y-6">
          <div className="space-y-2.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] sm:text-[11px] font-bold tracking-wider text-[#0B1E4A] uppercase">
              Akses Terbatas: Superadmin &bull; Admin Pusat &bull; Admin Daerah
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Masuk Platform Kelola Partai
            </h2>
            <p className="text-sm text-slate-500">
              Gunakan kredensial resmi Administrator yang telah terdaftar dan aktif.
            </p>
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

          {activeError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-800 text-xs sm:text-sm leading-relaxed font-medium"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="pusat-username"
                className="block text-xs font-bold text-slate-700"
              >
                Email atau Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pusat-username"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Masukkan email atau username admin"
                  className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B1E4A]/20 focus:border-[#0B1E4A] transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pusat-password"
                className="block text-xs font-bold text-slate-700"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pusat-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B1E4A]/20 focus:border-[#0B1E4A] transition-colors"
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
              theme="pusat"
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
              className="group relative w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0B1E4A] hover:bg-[#132C66] disabled:bg-slate-400 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all duration-200 hover:ring-2 hover:ring-[#C89B3C]/60 overflow-hidden cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background:
                    'linear-gradient(110deg, transparent 20%, rgba(200,155,60,0.22) 50%, transparent 80%)',
                }}
              />
              <span className="relative z-10 inline-flex items-center gap-2">
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <LogIn className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {busy
                    ? 'Memverifikasi Akses...'
                    : security.isCoolingDown
                      ? `Tunggu ${security.cooldownSeconds} detik...`
                      : 'Masuk Kelola Partai'}
                </span>
              </span>
            </button>
          </form>

          {/* Google SSO option for existing admin whitelist accounts */}
          <div className="relative flex items-center py-0.5">
            <div className="grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-semibold text-slate-400">
              atau akun Google terdaftar
            </span>
            <div className="grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSubmit}
            disabled={busy || security.isCoolingDown}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-60 border border-slate-300 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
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
            <span>{busy ? 'Memverifikasi Akses...' : 'Masuk dengan Akun Google'}</span>
          </button>

          <p className="text-[11px] text-slate-400 text-center pt-2">
            Pendaftaran akun publik dinonaktifkan untuk Platform Kelola Partai. Hubungi Superadmin untuk penerbitan akses baru.
          </p>
        </div>
      </section>
    </div>
  );
};
