import React, { useEffect, useState } from 'react';
import {
  AGENT_SESSION_STORAGE_KEY,
  type AgentPortalSession,
} from '../helpdesk/types';
import { updateAgentPresenceAndSettings } from '../helpdesk/helpdeskService';
import { ensureFirebaseAuthSession } from '../lib/firebase';
import { LoginAgent } from '../components/login/LoginAgent';
import type { AuthPortalMode } from '../utils/portalRoleGuard';
import { HelpdeskEnterprisePortal } from './enterprise/HelpdeskEnterprisePortal';

const VALID_PORTAL_ROLES = new Set([
  'agent',
  'helpdesk',
  'tim_support',
  'helpdesk_spv',
  'supervisor',
  'helpdesk_admin',
  'admin',
  'super_admin',
]);

function readSavedAgentSession(): AgentPortalSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(AGENT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AgentPortalSession;
    const normalizedRole = String(parsed?.role || '').trim().toLowerCase();
    if (parsed && parsed.id && VALID_PORTAL_ROLES.has(normalizedRole)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveAgentSession(session: AgentPortalSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      localStorage.removeItem(AGENT_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(AGENT_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export const AgentPortalApp: React.FC = () => {
  const [session, setSession] = useState<AgentPortalSession | null>(() =>
    readSavedAgentSession()
  );

  // Ensure Firebase Auth session (signInAnonymously fallback) is active for saved sessions
  useEffect(() => {
    if (!session) return;
    void ensureFirebaseAuthSession().catch(() => {
      // Non-blocking
    });
  }, [session]);

  const handleLoginSuccess = (nextSession: AgentPortalSession) => {
    saveAgentSession(nextSession);
    setSession(nextSession);
  };

  const handleUpdateSession = (nextSession: AgentPortalSession) => {
    saveAgentSession(nextSession);
    setSession(nextSession);
  };

  const handleLogout = async () => {
    const current = session;
    saveAgentSession(null);
    setSession(null);
    if (current && current.id) {
      try {
        await updateAgentPresenceAndSettings(current.id, {
          presenceStatus: 'Offline',
          presenceUpdatedAtMs: Date.now(),
        });
      } catch {
        // Non-blocking
      }
    }
  };

  const handleNavigatePortal = (mode: AuthPortalMode) => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('modewebsite');
      if (url.hash && url.hash.toLowerCase().startsWith('#/agent') && mode !== 'agent') {
        url.hash = '';
      }
      url.searchParams.set('mode', mode);
      window.history.replaceState({}, '', url.toString());
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch {
      window.location.search = `?mode=${mode}`;
    }
  };

  if (!session) {
    return (
      <LoginAgent
        onLoginSuccess={handleLoginSuccess}
        onNavigatePortal={handleNavigatePortal}
      />
    );
  }

  return (
    <HelpdeskEnterprisePortal
      session={session}
      onUpdateSession={handleUpdateSession}
      onLogout={handleLogout}
    />
  );
};
