import React, { useState } from 'react';
import { Headphones, Lock, User, AlertCircle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { loginAgentPortal } from '../helpdesk/helpdeskService';
import type { AgentPortalSession } from '../helpdesk/types';

interface AgentLoginScreenProps {
  onLoginSuccess: (session: AgentPortalSession) => void;
}

export const AgentLoginScreen: React.FC<AgentLoginScreenProps> = ({
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await loginAgentPortal(username, password);
      if (!res.success || !res.session) {
        setError(res.message || 'Kredensial tidak valid atau tidak memiliki akses.');
        return;
      }
      onLoginSuccess(res.session);
    } catch {
      setError('Terjadi kendala koneksi saat verifikasi akun Agent.');
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="space-y-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-teal-700 text-white flex items-center justify-center mx-auto">
            <Headphones className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Portal Internal Helpdesk
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Masuk dengan akun Agent, Supervisor (SPV), atau Admin Helpdesk
            </p>
          </div>
        </div>

        {/* Error feedback */}
        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="agent-username"
              className="block text-xs font-semibold text-slate-700"
            >
              Username atau Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="agent-username"
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username atau email internal"
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="agent-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="agent-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {isLoading ? 'Memverifikasi Akses...' : 'Masuk ke Portal Helpdesk'}
          </button>
        </form>

        {/* Demo Internal Accounts Quick Fill for Testing */}
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
            <span>Akun Demo Internal (Klik untuk mengisi cepat)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('agent.jaksel', 'agent123')}
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-900">Agent Regional</p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">agent.jaksel</p>
              <p className="text-[11px] text-teal-700 mt-0.5">Jakarta Selatan</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('agent.global', 'agent123')}
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-900">Agent Global</p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">agent.global</p>
              <p className="text-[11px] text-teal-700 mt-0.5">Semua Wilayah</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('spv.helpdesk', 'spv123')}
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-900">Supervisor (SPV)</p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">spv.helpdesk</p>
              <p className="text-[11px] text-indigo-700 mt-0.5">Monitoring &amp; Report</p>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin.helpdesk', 'admin123')}
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors cursor-pointer"
            >
              <p className="text-xs font-semibold text-slate-900">Admin Helpdesk</p>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">admin.helpdesk</p>
              <p className="text-[11px] text-slate-700 mt-0.5">Akun &amp; Report</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
