import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { auth, ensureFirebaseAuthSession } from '../../lib/firebase';
import {
  subscribeAllHelpdeskTickets,
  subscribeHelpdeskAgents,
} from '../../helpdesk/helpdeskService';
import type {
  AgentPortalSession,
  HelpdeskAgent,
  HelpdeskTicket,
} from '../../helpdesk/types';
import {
  DEFAULT_HELPDESK_SETTINGS,
  deriveAuxCodeFromAgent,
  getAuxStatusOption,
  getSafeAgentId,
  isHelpdeskSupervisorOrAdminRole,
  subscribeAgentLiveStatuses,
  subscribeAuxLogs,
  subscribeHelpdeskSettings,
  switchAgentAuxStatus,
  type AuxStatusCode,
  type HelpdeskAgentLiveStatus,
  type HelpdeskAuxLog,
  type HelpdeskSettingsConfig,
} from '../../helpdesk/helpdeskEnterpriseService';
import type { HelpdeskNotificationAlert } from '../../components/common/NotificationCenter';
import {
  HelpdeskShellLayout,
  type HelpdeskMenuKey,
} from './HelpdeskShellLayout';
import { HelpdeskAnalyticsView } from './HelpdeskAnalyticsView';
import { HelpdeskMessageView } from './HelpdeskMessageView';
import { HelpdeskTicketView } from './HelpdeskTicketView';
import { HelpdeskReportView } from './HelpdeskReportView';
import { HelpdeskSettingView } from './HelpdeskSettingView';
import { HelpdeskAgentAuxView } from './HelpdeskAgentAuxView';

interface HelpdeskEnterprisePortalProps {
  session: AgentPortalSession;
  onUpdateSession: (next: AgentPortalSession) => void;
  onLogout: () => void;
}

const MANAGER_ALLOWED_MENUS = new Set<HelpdeskMenuKey>([
  'analytics',
  'message',
  'ticket',
  'report',
  'setting',
]);

const AGENT_ALLOWED_MENUS = new Set<HelpdeskMenuKey>([
  'message',
  'ticket',
  'aux',
]);

function isOwnedBySession(ticket: HelpdeskTicket, session: AgentPortalSession): boolean {
  if (!ticket.assignedAgentId && !ticket.assignedAgentName) return false;
  if (ticket.assignedAgentId && ticket.assignedAgentId === session.id) return true;
  if (
    ticket.assignedAgentName &&
    ticket.assignedAgentName.trim().toLowerCase() === session.nama.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
}

export const HelpdeskEnterprisePortal: React.FC<HelpdeskEnterprisePortalProps> = ({
  session,
  onUpdateSession,
  onLogout,
}) => {
  const isManager = isHelpdeskSupervisorOrAdminRole(session.role);
  const [activeMenu, setActiveMenu] = useState<HelpdeskMenuKey>(
    isManager ? 'analytics' : 'message'
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);

  const [agents, setAgents] = useState<HelpdeskAgent[]>([]);
  const [agentStatuses, setAgentStatuses] = useState<HelpdeskAgentLiveStatus[]>([]);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [auxLogs, setAuxLogs] = useState<HelpdeskAuxLog[]>([]);
  const [settings, setSettings] = useState<HelpdeskSettingsConfig>(
    DEFAULT_HELPDESK_SETTINGS
  );

  // Lifted optimistic AUX state synchronized between Top Header Quick AUX & AUX View
  const [optimisticAuxCode, setOptimisticAuxCode] = useState<AuxStatusCode | null>(null);
  const [optimisticAuxStartMs, setOptimisticAuxStartMs] = useState<number | null>(null);
  const [isUpdatingAux, setIsUpdatingAux] = useState(false);
  const [auxError, setAuxError] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState<boolean>(() => Boolean(auth.currentUser));
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);
  const initializedAuxRef = useRef(false);
  const safeAgentId = useMemo(() => getSafeAgentId(session), [session]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Ensure valid RBAC menu if session role changes
  useEffect(() => {
    const allowed = isManager ? MANAGER_ALLOWED_MENUS : AGENT_ALLOWED_MENUS;
    if (!allowed.has(activeMenu)) {
      setActiveMenu(isManager ? 'analytics' : 'message');
    }
  }, [isManager, activeMenu]);

  // Step 1: Ensure Firebase Auth session (signInAnonymously fallback) is ready BEFORE any listener/shell mounts
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        if (!auth.currentUser) {
          await ensureFirebaseAuthSession();
        }
      } catch (err) {
        console.error('[Helpdesk Auth Error] Gagal menyiapkan sesi Firebase Auth:', err);
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.id]);

  // Step 2: Real-time Firestore listeners only AFTER authReady is true
  useEffect(() => {
    if (!authReady) return;
    const unsubAgents = subscribeHelpdeskAgents(setAgents);
    const unsubStatuses = subscribeAgentLiveStatuses(setAgentStatuses);
    const unsubTickets = subscribeAllHelpdeskTickets(setTickets);
    const unsubAux = subscribeAuxLogs(setAuxLogs);
    const unsubSettings = subscribeHelpdeskSettings(setSettings);

    return () => {
      unsubAgents();
      unsubStatuses();
      unsubTickets();
      unsubAux();
      unsubSettings();
    };
  }, [authReady]);

  const currentAgentDoc = useMemo(
    () => agents.find((a) => a.id === session.id) || null,
    [agents, session.id]
  );

  const myLiveStatusDoc = useMemo(() => {
    return (
      agentStatuses.find(
        (s) =>
          s.agentId === safeAgentId ||
          s.agentId === session.id ||
          (session.email && s.agentEmail.toLowerCase() === session.email.toLowerCase())
      ) || null
    );
  }, [agentStatuses, safeAgentId, session.id, session.email]);

  // Active open AUX log for this Agent (match safeAgentId or legacy session.id)
  const activeAuxLog = useMemo(() => {
    return (
      auxLogs.find(
        (log) =>
          !log.endedAtMs &&
          (log.agentId === safeAgentId || log.agentId === session.id)
      ) || null
    );
  }, [auxLogs, safeAgentId, session.id]);

  // Current AUX status: optimistic override -> live status doc -> open log -> agent doc -> session fallback
  const currentAuxCode: AuxStatusCode = useMemo(() => {
    if (optimisticAuxCode) return optimisticAuxCode;
    if (myLiveStatusDoc) return myLiveStatusDoc.currentAuxStatus;
    if (activeAuxLog) return activeAuxLog.statusCode;
    if (currentAgentDoc) {
      return deriveAuxCodeFromAgent(currentAgentDoc);
    }
    return session.presenceStatus === 'Busy'
      ? 'ACW'
      : session.presenceStatus === 'Offline'
        ? 'OFFLINE'
        : 'READY';
  }, [optimisticAuxCode, myLiveStatusDoc, activeAuxLog, currentAgentDoc, session.presenceStatus]);

  const auxChangedAtMs = useMemo(() => {
    if (optimisticAuxStartMs) return optimisticAuxStartMs;
    if (myLiveStatusDoc?.auxChangedAtMs) return myLiveStatusDoc.auxChangedAtMs;
    if (activeAuxLog?.startedAtMs) return activeAuxLog.startedAtMs;
    const maybeAux = (currentAgentDoc as { auxChangedAt?: number } | null)?.auxChangedAt;
    if (typeof maybeAux === 'number' && maybeAux > 0) return maybeAux;
    if (currentAgentDoc?.presenceUpdatedAtMs) return currentAgentDoc.presenceUpdatedAtMs;
    return Date.now();
  }, [optimisticAuxStartMs, myLiveStatusDoc, activeAuxLog, currentAgentDoc]);

  // Clear optimistic override once Firestore confirms the same status
  useEffect(() => {
    if (
      optimisticAuxCode &&
      myLiveStatusDoc?.currentAuxStatus === optimisticAuxCode &&
      !isUpdatingAux
    ) {
      setOptimisticAuxCode(null);
    }
  }, [optimisticAuxCode, myLiveStatusDoc, isUpdatingAux]);

  // Automatically start a READY AUX session log when an Agent logs in without an active open log
  useEffect(() => {
    if (!authReady || isManager || initializedAuxRef.current) return;
    if (activeAuxLog || myLiveStatusDoc) {
      initializedAuxRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      if (initializedAuxRef.current) return;
      initializedAuxRef.current = true;
      const nowMs = Date.now();
      setOptimisticAuxCode('READY');
      setOptimisticAuxStartMs(nowMs);
      void switchAgentAuxStatus({
        session,
        nextCode: 'READY',
        note: 'Memulai shift di Platform Helpdesk',
        activeLog: null,
        startedAtMsOverride: nowMs,
      })
        .then(() => {
          onUpdateSession({
            ...session,
            presenceStatus: 'Online',
          });
        })
        .catch((err) => {
          console.error('[Helpdesk AUX Init Error]', err);
        });
    }, 1800);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isManager, activeAuxLog, myLiveStatusDoc, session.id]);

  const handleSwitchAux = useCallback(
    async (code: AuxStatusCode, note: string = '') => {
      if (code === currentAuxCode || isUpdatingAux) return;
      const opt = getAuxStatusOption(code);
      const prevCode = currentAuxCode;
      const prevStart = auxChangedAtMs;
      const nowMs = Date.now();

      // Optimistic Update: stopwatch & UI switch immediately to 00:00:00
      setAuxError(null);
      setIsUpdatingAux(true);
      setOptimisticAuxCode(code);
      setOptimisticAuxStartMs(nowMs);

      try {
        await switchAgentAuxStatus({
          session,
          nextCode: code,
          note,
          activeLog: activeAuxLog,
          startedAtMsOverride: nowMs,
        });
        onUpdateSession({
          ...session,
          presenceStatus: opt.presenceStatus,
        });
        showToast('success', `Status berubah ke ${opt.label}`);
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Gagal menyimpan status AUX ke Firestore.';
        console.error('[Helpdesk AUX Switch Error]', err);
        setOptimisticAuxCode(prevCode);
        setOptimisticAuxStartMs(prevStart);
        setAuxError(msg);
        showToast('error', `Gagal ubah AUX: ${msg}`);
      } finally {
        setIsUpdatingAux(false);
      }
    },
    [currentAuxCode, auxChangedAtMs, isUpdatingAux, session, activeAuxLog, onUpdateSession, showToast]
  );

  const handleQuickSwitchAux = useCallback(
    (code: AuxStatusCode) => {
      void handleSwitchAux(code, '');
    },
    [handleSwitchAux]
  );

  const handleSelectMenu = useCallback(
    (menu: HelpdeskMenuKey) => {
      const allowed = isManager ? MANAGER_ALLOWED_MENUS : AGENT_ALLOWED_MENUS;
      if (!allowed.has(menu)) return;
      setActiveMenu(menu);
    },
    [isManager]
  );

  const handleLogoutWithAuxClose = useCallback(async () => {
    if (!isManager && activeAuxLog && !activeAuxLog.endedAtMs) {
      try {
        await switchAgentAuxStatus({
          session,
          nextCode: 'OFFLINE',
          note: 'Logout dari Platform Helpdesk',
          activeLog: activeAuxLog,
        });
      } catch {
        // Non-blocking logout
      }
    }
    onLogout();
  }, [isManager, activeAuxLog, session, onLogout]);

  // Header & badge metrics
  const onlineAgentCount = useMemo(() => {
    return agents.filter((a) => {
      if (a.status !== 'Aktif') return false;
      const agSafeId = getSafeAgentId(a);
      const liveStatus = agentStatuses.find(
        (s) =>
          s.agentId === agSafeId ||
          s.agentId === a.id ||
          (a.email && s.agentEmail.toLowerCase() === a.email.toLowerCase())
      );
      const code = liveStatus?.currentAuxStatus || deriveAuxCodeFromAgent(a);
      return code !== 'OFFLINE';
    }).length;
  }, [agents, agentStatuses]);

  const scopedTickets = useMemo(() => {
    if (isManager) return tickets;
    return tickets.filter((t) => isOwnedBySession(t, session));
  }, [isManager, tickets, session]);

  const unreadMessageCount = useMemo(() => {
    return scopedTickets.reduce((acc, t) => {
      if (t.status === 'RESOLVED') return acc;
      return acc + (Number(t.unreadByAgent || 0) > 0 ? 1 : 0);
    }, 0);
  }, [scopedTickets]);

  const activeTicketCount = useMemo(() => {
    return scopedTickets.filter((t) => t.status !== 'RESOLVED').length;
  }, [scopedTickets]);

  const helpdeskAlerts = useMemo<HelpdeskNotificationAlert[]>(() => {
    const relevant = tickets.filter((t) => {
      if (t.status === 'RESOLVED') return false;
      const hasUnread = Number(t.unreadByAgent || 0) > 0;
      const isEscalated = t.status === 'ESCALATED';
      const isUnassigned = !t.assignedAgentId && t.status === 'OPEN';
      if (isManager) {
        return hasUnread || isEscalated || isUnassigned;
      }
      return (isOwnedBySession(t, session) && hasUnread) || isUnassigned;
    });

    return relevant
      .slice()
      .sort((a, b) => Number(b.updatedAtMs || 0) - Number(a.updatedAtMs || 0))
      .slice(0, 15)
      .map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        reporterName: t.reporterName || 'Pelapor',
        preview:
          t.lastMessagePreview ||
          t.initialMessage ||
          (t.status === 'ESCALATED' ? 'Tiket dieskalasi ke SPV' : 'Pesan baru masuk'),
        unreadCount: Math.max(1, Number(t.unreadByAgent || 0)),
        updatedAtMs: Number(t.updatedAtMs || t.createdAtMs || Date.now()),
      }));
  }, [tickets, isManager, session]);

  const handleSelectNotificationTicket = useCallback((ticketId: string) => {
    setSelectedTicketId(ticketId);
    setActiveMenu('message');
  }, []);

  const handleOpenTicketDrawer = useCallback((ticketId: string) => {
    setDrawerTicketId(ticketId);
    setActiveMenu('ticket');
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl px-6 py-5 shadow-xs flex items-center gap-3 text-sm font-medium text-slate-700">
          <Loader2 className="w-5 h-5 text-[#2563EB] animate-spin shrink-0" />
          <span>Menyiapkan sesi aman Platform Helpdesk...</span>
        </div>
      </div>
    );
  }

  return (
    <HelpdeskShellLayout
      session={session}
      workspaceName={settings.workspaceName || 'SWARAKU Helpdesk'}
      isManager={isManager}
      activeMenu={activeMenu}
      onSelectMenu={handleSelectMenu}
      globalSearch={globalSearch}
      onGlobalSearchChange={setGlobalSearch}
      onlineAgentCount={onlineAgentCount}
      unreadMessageCount={unreadMessageCount}
      activeTicketCount={activeTicketCount}
      currentAuxCode={currentAuxCode}
      auxChangedAtMs={auxChangedAtMs}
      activeAuxCodes={settings.activeAuxCodes}
      isUpdatingAux={isUpdatingAux}
      onQuickSwitchAux={handleQuickSwitchAux}
      helpdeskAlerts={helpdeskAlerts}
      onSelectNotificationTicket={handleSelectNotificationTicket}
      onLogout={() => {
        void handleLogoutWithAuxClose();
      }}
    >
      {/* Floating Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-xs sm:text-sm font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-white border-emerald-200 text-emerald-800'
              : 'bg-white border-rose-200 text-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active View */}
      {isManager && activeMenu === 'analytics' && (
        <HelpdeskAnalyticsView
          tickets={tickets}
          agents={agents}
          agentStatuses={agentStatuses}
          auxLogs={auxLogs}
          onNotify={showToast}
        />
      )}

      {activeMenu === 'message' && (
        <HelpdeskMessageView
          session={session}
          isManager={isManager}
          tickets={tickets}
          agents={agents}
          settings={settings}
          globalSearch={globalSearch}
          selectedTicketId={selectedTicketId}
          onSelectTicketId={setSelectedTicketId}
          currentAuxCode={currentAuxCode}
          onQuickBackToReady={() => void handleSwitchAux('READY', '')}
          onNotify={showToast}
          onOpenTicketDrawer={handleOpenTicketDrawer}
        />
      )}

      {activeMenu === 'ticket' && (
        <HelpdeskTicketView
          session={session}
          isManager={isManager}
          tickets={tickets}
          agents={agents}
          settings={settings}
          globalSearch={globalSearch}
          externalDrawerTicketId={drawerTicketId}
          onClearExternalDrawer={() => setDrawerTicketId(null)}
          onNotify={showToast}
        />
      )}

      {isManager && activeMenu === 'report' && (
        <HelpdeskReportView
          tickets={tickets}
          agents={agents}
          agentStatuses={agentStatuses}
          auxLogs={auxLogs}
          settings={settings}
          onNotify={showToast}
        />
      )}

      {isManager && activeMenu === 'setting' && (
        <HelpdeskSettingView
          agents={agents}
          settings={settings}
          onNotify={showToast}
        />
      )}

      {!isManager && activeMenu === 'aux' && (
        <HelpdeskAgentAuxView
          session={session}
          currentAuxCode={currentAuxCode}
          auxChangedAtMs={auxChangedAtMs}
          auxLogs={auxLogs}
          settings={settings}
          isUpdatingAux={isUpdatingAux}
          auxError={auxError}
          onSwitchAux={handleSwitchAux}
        />
      )}
    </HelpdeskShellLayout>
  );
};
