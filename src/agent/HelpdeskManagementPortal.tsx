import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Headphones,
  Users,
  Activity,
  BarChart3,
  MessageSquare,
  LogOut,
  X,
} from 'lucide-react';
import {
  formatHelpdeskRoleLabel,
  type AgentPortalSession,
  type HelpdeskAgent,
  type HelpdeskTicket,
} from '../helpdesk/types';
import {
  subscribeAllHelpdeskTickets,
  subscribeHelpdeskAgents,
} from '../helpdesk/helpdeskService';
import { HelpdeskAccountManagerPanel } from './HelpdeskAccountManagerPanel';
import { SupervisorAgentMonitorPanel } from './SupervisorAgentMonitorPanel';
import { HelpdeskAnalyticsReportPanel } from './HelpdeskAnalyticsReportPanel';
import { AgentWorkspace } from './AgentWorkspace';

interface HelpdeskManagementPortalProps {
  session: AgentPortalSession;
  onUpdateSession: (next: AgentPortalSession) => void;
  onLogout: () => void;
}

type ManagementTab = 'monitoring' | 'accounts' | 'reports' | 'workspace';

export const HelpdeskManagementPortal: React.FC<HelpdeskManagementPortalProps> = ({
  session,
  onUpdateSession,
  onLogout,
}) => {
  const isSpv = session.role === 'helpdesk_spv';
  const isHelpdeskAdmin = session.role === 'helpdesk_admin';
  const isPlatformAdmin = session.role === 'admin' || session.role === 'super_admin';

  const navTabs = useMemo(() => {
    const tabs: { id: ManagementTab; label: string; icon: React.ReactNode }[] = [];
    if (isSpv || isPlatformAdmin) {
      tabs.push({
        id: 'monitoring',
        label: 'Monitoring Agent Aktif',
        icon: <Activity className="w-4 h-4 shrink-0" />,
      });
    }
    if (isHelpdeskAdmin || isPlatformAdmin) {
      tabs.push({
        id: 'accounts',
        label: 'Kelola Akun Helpdesk',
        icon: <Users className="w-4 h-4 shrink-0" />,
      });
    }
    tabs.push({
      id: 'reports',
      label: 'Dashboard Tagging & Report',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    });
    if (isPlatformAdmin) {
      tabs.push({
        id: 'workspace',
        label: 'Workspace Live Chat',
        icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      });
    }
    return tabs;
  }, [isSpv, isHelpdeskAdmin, isPlatformAdmin]);

  const [activeTab, setActiveTab] = useState<ManagementTab>(() => {
    if (isHelpdeskAdmin) return 'accounts';
    return 'monitoring';
  });

  const [accounts, setAccounts] = useState<HelpdeskAgent[]>([]);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Subscribe once at portal level to share real-time Firestore state across tabs
  useEffect(() => {
    const unsubAgents = subscribeHelpdeskAgents(setAccounts);
    const unsubTickets = subscribeAllHelpdeskTickets(setTickets);
    return () => {
      unsubAgents();
      unsubTickets();
    };
  }, []);

  const portalBrandTitle = isHelpdeskAdmin
    ? 'Admin Helpdesk'
    : isSpv
    ? 'Supervisor Helpdesk'
    : 'Supervisi Helpdesk';

  // Fullscreen Workspace Live Chat mode for platform admin/super_admin supervision
  if (activeTab === 'workspace' && isPlatformAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {navTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 min-h-0">
          <AgentWorkspace
            session={session}
            onUpdateSession={onUpdateSession}
            onLogout={onLogout}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col print:bg-white">
      {/* Clean 3-Zone Top Bar (No back buttons to Website / Apps) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 print:hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Title */}
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              {portalBrandTitle}
            </span>
          </div>

          {/* Zone 2: Single-line Navigation Links */}
          <nav
            aria-label="Navigasi Portal Helpdesk"
            className="hidden md:flex items-center gap-1 overflow-x-auto"
          >
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account Info + Primary Logout Action */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-semibold text-slate-900 leading-tight truncate max-w-[160px]">
                {session.nama}
              </p>
              <p className="text-[11px] text-slate-500 leading-tight">
                {formatHelpdeskRoleLabel(session.role)}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-1.5 overflow-x-auto bg-white">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Action Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`px-4 sm:px-6 py-2.5 text-xs font-semibold border-b print:hidden ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 print:px-0 print:py-0">
        {activeTab === 'monitoring' && (isSpv || isPlatformAdmin) && (
          <SupervisorAgentMonitorPanel
            session={session}
            accounts={accounts}
            tickets={tickets}
            onNotify={notify}
          />
        )}

        {activeTab === 'accounts' && (isHelpdeskAdmin || isPlatformAdmin) && (
          <HelpdeskAccountManagerPanel
            session={session}
            accounts={accounts}
            tickets={tickets}
            onNotify={notify}
          />
        )}

        {activeTab === 'reports' && (
          <HelpdeskAnalyticsReportPanel
            session={session}
            accounts={accounts}
            tickets={tickets}
            onNotify={notify}
          />
        )}
      </main>
    </div>
  );
};
