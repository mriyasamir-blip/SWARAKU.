import React, { useState } from 'react';
import {
  AGENT_SESSION_STORAGE_KEY,
  type AgentPortalSession,
} from '../helpdesk/types';
import { updateAgentPresenceAndSettings } from '../helpdesk/helpdeskService';
import { AgentLoginScreen } from './AgentLoginScreen';
import { AgentWorkspace } from './AgentWorkspace';
import { HelpdeskManagementPortal } from './HelpdeskManagementPortal';

const VALID_PORTAL_ROLES = new Set([
  'agent',
  'helpdesk_spv',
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
    if (parsed && parsed.id && VALID_PORTAL_ROLES.has(parsed.role)) {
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
    if (
      current &&
      (current.role === 'agent' ||
        current.role === 'helpdesk_spv' ||
        current.role === 'helpdesk_admin')
    ) {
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

  if (!session) {
    return <AgentLoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Role 'agent' tetap masuk ke Workspace Agent Live Chat eksisting tanpa perubahan
  if (session.role === 'agent') {
    return (
      <AgentWorkspace
        session={session}
        onUpdateSession={handleUpdateSession}
        onLogout={handleLogout}
      />
    );
  }

  // Role 'helpdesk_spv', 'helpdesk_admin', serta 'admin' / 'super_admin' (supervisi)
  return (
    <HelpdeskManagementPortal
      session={session}
      onUpdateSession={handleUpdateSession}
      onLogout={handleLogout}
    />
  );
};
