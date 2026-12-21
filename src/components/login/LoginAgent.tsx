import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MessageSquare,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { loginAgentPortal } from '../../helpdesk/helpdeskService';
import type { AgentPortalSession } from '../../helpdesk/types';
import { SwarakuLogo } from '../common/SwarakuLogo';
import {
  HumanVerificationWidget,
  useLoginSecurityGuard,
} from '../common/HumanVerificationWidget';
import {
  createRoleMismatchInfo,
  isRoleAllowedForPortal,
  type AuthPortalMode,
  type RoleMismatchInfo,
} from '../../utils/portalRoleGuard';

interface LoginAgentProps {
  onLoginSuccess: (session: AgentPortalSession) => void;
  onNavigatePortal?: (mode: AuthPortalMode) => void;
}

export const LoginAgent: React.FC<LoginAgentProps> = ({
  onLoginSuccess,
  onNavigatePortal,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleMismatch, setRoleMismatch] = useState<RoleMismatchInfo | null>(null);
  const security = useLoginSecurityGuard('agent');

  const handleNavigate = (mode: AuthPortalMode) => {
    if (onNavigatePortal) {
      onNavigatePortal(mode);
      return;
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.hash = '';
      url.searchParams.set('mode', mode);
      window.location.href = url.toString();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRoleMismatch(null);
    if (!security.ensureVerified()) {
      return;
    }
    if (!username.trim() || !password.trim()) {
      setError('Mohon isi Email/Username dan Kata Sandi terlebih dahulu.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await loginAgentPortal(username, password);
      if (!res.success || !res.session) {
        setError(res.message || 'Username dan Password Tidak Terdaftar');
        security.recordFailedAttempt();
        return;
      }
      if (!isRoleAllowedForPortal(res.session.role, 'agent')) {
        setRoleMismatch(createRoleMismatchInfo(res.session.role));
        security.recordFailedAttempt();
        return;
      }
      security.recordSuccess();
      onLoginSuccess(res.session);
    } catch {
      setError('Terjadi kendala koneksi saat verifikasi akun Agent.');
      security.recordFailedAttempt();
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setError(null);
    setRoleMismatch(null);
  };

  return (
    <div className="min-h-screen w-full bg-white flex flex-col lg:flex-row">
      {/* Left Column (45% Desktop): Light Indigo / Ice Blue Omnichannel Service Panel */}
      <section
        className="relative w-full lg:w-[45%] flex flex-col justify-between p-8 sm:p-10 lg:p-14 border-b lg:border-b-0 lg:border-r border-indigo-100 overflow-hidden"
        style={{
          background: 'linear-gradient(155deg, #EEF2FF 0%, #E0E7FF 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-indigo-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-blue-300/25 blur-3xl"
        />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-2.5">
          <SwarakuLogo variant="horizontal" size={34} />
        </div>

        {/* Omnichannel Status Card + Copy */}
        <div className="relative z-10 py-8 lg:py-10 space-y-6 max-w-md">
          <div className="bg-white/95 backdrop-blur-xs rounded-2xl border border-indigo-200/80 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-900">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                </span>
                <span>Omnichannel Desk Aktif</span>
              </div>
              <Headphones className="w-4 h-4 text-indigo-600 shrink-0" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-xs font-semibold text-indigo-800">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Live Chat</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-xs font-semibold text-blue-800">
                <Mail className="w-3.5 h-3.5" />
                <span>Email Support</span>
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
              Platform Helpdesk SWARAKU
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              Kelola percakapan warga, antrean tiket masuk, dan dukungan email dalam satu ruang kerja respons cepat.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-900/65 font-medium">
          swaraku.online &middot; Ruang Kerja Internal Helpdesk &amp; Support
        </p>
      </section>

      {/* Right Column (55% Desktop): Clean White Agent Login Form */}
      <section className="w-full lg:w-[55%] bg-white flex flex-col items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="w-full max-w-[420px] space-y-6">
          <div className="space-y-3">
            <SwarakuLogo variant="icon" size={44} />
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-[11px] font-bold tracking-wider text-indigo-800 uppercase">
                Platform Helpdesk Agent
              </span>
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Masuk Ruang Kerja Agen
              </h2>
              <p className="text-sm text-slate-500">
                Khusus akun Agent, Supervisor (SPV), Admin Helpdesk, atau Superadmin.
              </p>
            </div>
          </div>

          {/* Polite Role Mismatch Notice */}
          {roleMismatch && (
            <div
              role="alert"
              className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3 text-amber-950"
            >
              <div className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="font-medium">{roleMismatch.message}</p>
              </div>
              <button
                type="button"
                onClick={() => handleNavigate(roleMismatch.target.mode)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Buka {roleMismatch.target.label}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-rose-700 text-xs sm:text-sm font-medium flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="agent-login-username"
                className="block text-xs font-bold text-slate-700"
              >
                Email atau Username
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="agent-login-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username atau email internal"
                  className="w-full min-h-[48px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="agent-login-password"
                className="block text-xs font-bold text-slate-700"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="agent-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-600 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[42px] min-h-[42px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <HumanVerificationWidget
              theme="agent"
              resetSignal={security.resetSignal}
              shakeSignal={security.shakeSignal}
              errorMessage={security.verifyError}
              cooldownSeconds={security.cooldownSeconds}
              disabled={isLoading}
              onVerifiedChange={security.onVerifiedChange}
            />

            <button
              type="submit"
              disabled={isLoading || security.isCoolingDown}
              style={{
                background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)',
              }}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl text-white font-bold text-sm shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2 transition-opacity cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <LogIn className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isLoading
                  ? 'Memverifikasi Akses...'
                  : security.isCoolingDown
                    ? `Tunggu ${security.cooldownSeconds} detik...`
                    : 'Masuk Ruang Kerja Agen'}
              </span>
            </button>
          </form>

          {/* Existing Internal Demo Quick Fill (Preserved for Testing) */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Akun Demo Internal (Klik untuk mengisi cepat)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('agent.jaksel', 'agent123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 text-left transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900">Agent Regional</p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">agent.jaksel</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('agent.global', 'agent123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 text-left transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900">Agent Global</p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">agent.global</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('spv.helpdesk', 'spv123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 text-left transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900">Supervisor (SPV)</p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">spv.helpdesk</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin.helpdesk', 'admin123')}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 text-left transition-colors cursor-pointer"
              >
                <p className="text-xs font-semibold text-slate-900">Admin Helpdesk</p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">admin.helpdesk</p>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
