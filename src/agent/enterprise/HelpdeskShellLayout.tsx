import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  Clock,
  FileBarChart2,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Ticket,
  X,
} from 'lucide-react';
import { SwarakuLogo } from '../../components/common/SwarakuLogo';
import {
  NotificationCenter,
  type HelpdeskNotificationAlert,
} from '../../components/common/NotificationCenter';
import {
  AUX_STATUS_OPTIONS,
  formatStopwatch,
  getAuxStatusOption,
  getUserInitials,
  type AuxStatusCode,
} from '../../helpdesk/helpdeskEnterpriseService';
import {
  formatHelpdeskRoleLabel,
  type AgentPortalSession,
} from '../../helpdesk/types';

export type HelpdeskMenuKey =
  | 'analytics'
  | 'message'
  | 'ticket'
  | 'report'
  | 'setting'
  | 'aux';

interface HelpdeskShellLayoutProps {
  session: AgentPortalSession;
  workspaceName: string;
  isManager: boolean;
  activeMenu: HelpdeskMenuKey;
  onSelectMenu: (menu: HelpdeskMenuKey) => void;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  onlineAgentCount: number;
  unreadMessageCount: number;
  activeTicketCount: number;
  // Agent Quick AUX Pill
  currentAuxCode: AuxStatusCode;
  auxChangedAtMs: number;
  activeAuxCodes: AuxStatusCode[];
  isUpdatingAux?: boolean;
  onQuickSwitchAux: (code: AuxStatusCode) => void;
  // Notifications
  helpdeskAlerts: HelpdeskNotificationAlert[];
  onSelectNotificationTicket?: (ticketId: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const MANAGER_MENUS: {
  key: HelpdeskMenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'message', label: 'Message', icon: MessageSquare },
  { key: 'ticket', label: 'Ticket', icon: Ticket },
  { key: 'report', label: 'Report', icon: FileBarChart2 },
  { key: 'setting', label: 'Setting', icon: Settings },
];

const AGENT_MENUS: {
  key: HelpdeskMenuKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'message', label: 'Message', icon: MessageSquare },
  { key: 'ticket', label: 'Ticket', icon: Ticket },
  { key: 'aux', label: 'AUX', icon: Clock },
];

export const HelpdeskShellLayout: React.FC<HelpdeskShellLayoutProps> = ({
  session,
  workspaceName,
  isManager,
  activeMenu,
  onSelectMenu,
  globalSearch,
  onGlobalSearchChange,
  onlineAgentCount,
  unreadMessageCount,
  activeTicketCount,
  currentAuxCode,
  auxChangedAtMs,
  activeAuxCodes,
  isUpdatingAux = false,
  onQuickSwitchAux,
  helpdeskAlerts,
  onSelectNotificationTicket,
  onLogout,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [auxDropdownOpen, setAuxDropdownOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const auxDropdownRef = useRef<HTMLDivElement | null>(null);

  const navMenus = isManager ? MANAGER_MENUS : AGENT_MENUS;
  const activeAuxOpt = getAuxStatusOption(currentAuxCode);
  const auxElapsedMs = Math.max(0, nowMs - auxChangedAtMs);

  // Live stopwatch tick (1 second) for Agent AUX Pill
  useEffect(() => {
    if (isManager) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isManager]);

  useEffect(() => {
    if (!auxDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (auxDropdownRef.current && !auxDropdownRef.current.contains(e.target as Node)) {
        setAuxDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [auxDropdownOpen]);

  const roleBadgeText =
    session.role === 'helpdesk_spv'
      ? 'SPV Helpdesk'
      : session.role === 'helpdesk_admin'
      ? 'Admin Helpdesk'
      : session.role === 'super_admin'
      ? 'Superadmin'
      : session.role === 'admin'
      ? 'Admin'
      : formatHelpdeskRoleLabel(session.role);

  const availableAuxOptions = AUX_STATUS_OPTIONS.filter((opt) =>
    activeAuxCodes.includes(opt.code)
  );

  const renderBadge = (key: HelpdeskMenuKey) => {
    if (key === 'message' && unreadMessageCount > 0) {
      return (
        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
          {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
        </span>
      );
    }
    if (key === 'ticket' && activeTicketCount > 0 && !isManager) {
      return (
        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center leading-none">
          {activeTicketCount > 99 ? '99+' : activeTicketCount}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] text-slate-900 flex">
      {/* Desktop Slim Icon-Rail Sidebar (76px) */}
      <aside className="hidden lg:flex flex-col items-center w-[76px] shrink-0 bg-white border-r border-[#E5E7EB] sticky top-0 h-screen z-30 py-3 select-none">
        <div className="mb-5">
          <div className="w-10 h-10 rounded-full bg-[#EEF2FF] border border-[#DBEAFE] flex items-center justify-center shadow-xs overflow-hidden">
            <SwarakuLogo variant="icon" size={28} />
          </div>
        </div>

        <nav
          aria-label="Menu Platform Helpdesk"
          className="flex-1 w-full flex flex-col items-center gap-1.5 px-1.5"
        >
          {navMenus.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.key;
            const badge = renderBadge(item.key);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectMenu(item.key)}
                className={`relative w-full py-2.5 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer group ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB]'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-[#0B1E4A]'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#2563EB]" />
                )}
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.9]'}`} />
                  {badge && (
                    <span className="absolute -top-2 -right-3">{badge}</span>
                  )}
                </div>
                <span
                  className={`text-[10px] leading-tight tracking-tight ${
                    isActive ? 'font-bold text-[#2563EB]' : 'font-medium text-slate-600'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onLogout}
          title="Keluar dari Platform Helpdesk"
          className="mt-2 w-14 py-2 rounded-xl flex flex-col items-center gap-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="text-[10px] font-medium">Keluar</span>
        </button>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-white h-full border-r border-[#E5E7EB] shadow-xl flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <SwarakuLogo variant="icon" size={30} />
                <div>
                  <div className="text-sm font-extrabold text-[#0B1E4A] leading-tight">
                    {workspaceName}
                  </div>
                  <div className="text-[11px] text-slate-500">{roleBadgeText}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1">
              {navMenus.map((item) => {
                const Icon = item.icon;
                const isActive = activeMenu === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectMenu(item.key);
                      setMobileDrawerOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {renderBadge(item.key)}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar (60px) */}
        <header className="sticky top-0 z-20 h-[60px] bg-white border-b border-[#E5E7EB] px-3 sm:px-5 flex items-center justify-between gap-3">
          {/* Left: Mobile Drawer Toggle + Workspace Label + Global Search */}
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2 shrink-0 pr-3 border-r border-slate-200">
              <span className="text-sm font-extrabold text-[#0B1E4A] tracking-tight whitespace-nowrap">
                {workspaceName}
              </span>
            </div>

            <div className="relative flex-1 max-w-xs sm:max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F5F7FA] border border-transparent focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all"
              />
            </div>
          </div>

          {/* Right: Status Connected / Quick AUX Pill + Notification + Logout + Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isManager ? (
              <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Connected</span>
                <span className="text-emerald-700/80 font-mono tabular-nums">
                  &bull; {onlineAgentCount} Agent
                </span>
              </div>
            ) : (
              <div className="relative" ref={auxDropdownRef}>
                <button
                  type="button"
                  onClick={() => setAuxDropdownOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 h-9 px-2.5 sm:px-3 rounded-full border text-xs font-bold transition-all cursor-pointer ${activeAuxOpt.pillBg} ${activeAuxOpt.pillText} ${activeAuxOpt.pillBorder}`}
                  title="Klik untuk mengganti status AUX"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeAuxOpt.dotColor }}
                  />
                  <span className="hidden sm:inline whitespace-nowrap">
                    {activeAuxOpt.shortLabel}
                  </span>
                  <span className="font-mono tabular-nums text-[11px]">
                    {formatStopwatch(auxElapsedMs)}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                </button>

                {auxDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl p-2 z-40">
                    <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Ganti Status AUX Cepat
                    </div>
                    <div className="space-y-0.5">
                      {availableAuxOptions.map((opt) => {
                        const isSelected = opt.code === currentAuxCode;
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            disabled={isUpdatingAux}
                            onClick={(e) => {
                              e.stopPropagation();
                              setAuxDropdownOpen(false);
                              if (!isSelected) {
                                onQuickSwitchAux(opt.code);
                              }
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-60 ${
                              isSelected
                                ? 'bg-[#EFF6FF] text-[#0B1E4A] ring-1 ring-[#2563EB]/40'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: opt.dotColor }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{opt.label}</div>
                              </div>
                            </div>
                            {isSelected && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-100 text-[10px] font-bold text-[#2563EB] shrink-0">
                                Aktif
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-1.5 pt-1.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => {
                          setAuxDropdownOpen(false);
                          onSelectMenu('aux');
                        }}
                        className="w-full py-1.5 rounded-lg text-[11px] font-bold text-[#2563EB] hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        Buka Panel &amp; Log AUX Lengkap
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Existing Auto-Dismissing Notification Center */}
            <NotificationCenter
              userId={session.id}
              userName={session.nama}
              userRole={session.role}
              userWilayah={
                session.assignedCities?.[0] || session.assignedProvinces?.[0] || ''
              }
              audience="agent"
              helpdeskTicketAlerts={helpdeskAlerts}
              onJumpToHelpdeskTicket={(ticketId: string) =>
                onSelectNotificationTicket?.(ticketId)
              }
              compact
            />

            {/* Profile Avatar + Name + Role Badge */}
            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#0B1E4A] flex items-center justify-center text-xs font-extrabold shrink-0">
                {getUserInitials(session.nama)}
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold text-slate-900 max-w-[130px] truncate">
                  {session.nama}
                </div>
                <span className="inline-block text-[10px] font-semibold text-[#2563EB]">
                  {roleBadgeText}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              title="Keluar"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-500 transition-colors cursor-pointer"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 p-3 sm:p-5 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
