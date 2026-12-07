import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Headphones,
  Volume2,
  VolumeX,
  BellRing,
  Search,
  Clock,
  AlertTriangle,
  Send,
  Lock,
  CheckCircle2,
  ArrowRightLeft,
  ShieldAlert,
  PauseCircle,
  PlayCircle,
  LogOut,
  MapPin,
  Phone,
  Tag,
  Plus,
  X,
  FileText,
  Star,
  UserCheck,
  SlidersHorizontal,
  History,
  MessageSquare,
  Mail,
} from 'lucide-react';
import {
  HELPDESK_CATEGORIES,
  HELPDESK_PRIORITIES,
  HELPDESK_QUICK_REPLIES,
  doesTicketMatchAgentScope,
  formatDurationShort,
  formatEmailSlaClock,
  formatWaitClock,
  getTicketSlaSeverity,
  type AgentPortalSession,
  type AgentPresenceStatus,
  type HelpdeskAgent,
  type HelpdeskAuditLog,
  type HelpdeskCategory,
  type HelpdeskMessage,
  type HelpdeskPriority,
  type HelpdeskTicket,
} from '../helpdesk/types';
import {
  claimHelpdeskTicketAtomic,
  escalateHelpdeskTicket,
  markTicketRead,
  resolveHelpdeskTicket,
  sendEmailReplyViaAppsScript,
  sendHelpdeskMessage,
  subscribeAllHelpdeskTickets,
  subscribeHelpdeskAgents,
  subscribeTicketAuditLogs,
  subscribeTicketMessages,
  transferHelpdeskTicket,
  updateAgentPresenceAndSettings,
  updateHelpdeskTicketMeta,
  updateTicketStatusPendingOrActive,
} from '../helpdesk/helpdeskService';
import {
  isAgentAudioAllowed,
  playNewMessagePop,
  playNewTicketChime,
} from '../helpdesk/soundNotifications';

interface AgentWorkspaceProps {
  session: AgentPortalSession;
  onUpdateSession: (next: AgentPortalSession) => void;
  onLogout: () => void;
}

type QueueTab = 'open' | 'mine' | 'escalated' | 'resolved';

const PRESENCE_OPTIONS: { value: AgentPresenceStatus; label: string; dot: string }[] = [
  { value: 'Online', label: 'Online', dot: 'bg-emerald-600' },
  { value: 'Busy', label: 'Busy', dot: 'bg-amber-500' },
  { value: 'AUX', label: 'AUX / Istirahat', dot: 'bg-slate-400' },
  { value: 'Offline', label: 'Offline', dot: 'bg-rose-500' },
];

function formatTimeHm(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatDateTimeShort(ms: number): string {
  try {
    return new Date(ms).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function isSameCalendarDay(ms: number, now: Date): boolean {
  const d = new Date(ms);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export const AgentWorkspace: React.FC<AgentWorkspaceProps> = ({
  session,
  onUpdateSession,
  onLogout,
}) => {
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [agents, setAgents] = useState<HelpdeskAgent[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<HelpdeskMessage[]>([]);
  const [auditLogs, setAuditLogs] = useState<HelpdeskAuditLog[]>([]);

  // Header Controls
  const [presence, setPresence] = useState<AgentPresenceStatus>(session.presenceStatus || 'Online');
  const [autoAssign, setAutoAssign] = useState<boolean>(session.autoAssignEnabled ?? true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Left Column Queue Filters
  const [queueTab, setQueueTab] = useState<QueueTab>('open');
  const [channelFilter, setChannelFilter] = useState<'all' | 'live_chat' | 'email'>('all');
  const [regionFilter, setRegionFilter] = useState<'my_region' | 'all'>(
    session.isGlobal ? 'all' : 'my_region'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | HelpdeskPriority>('ALL');

  // Center Column Composer & Actions
  const [composerMode, setComposerMode] = useState<'public' | 'internal_note'>('public');
  const [messageInput, setMessageInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [actionToast, setActionToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Action Modals
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveSummary, setResolveSummary] = useState('');
  const [isRunningAction, setIsRunningAction] = useState(false);

  // Right Column Detail Tags
  const [newTagText, setNewTagText] = useState('');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Notification & Hidden Title Blinker Refs
  const initialTicketsLoadedRef = useRef(false);
  const prevTicketMapRef = useRef<Map<string, HelpdeskTicket>>(new Map());
  const hiddenNewTicketCountRef = useRef<number>(0);
  const originalTitleRef = useRef<string>(
    typeof document !== 'undefined' ? document.title : 'Agent Helpdesk'
  );
  const titleBlinkTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setActionToast({ type, text });
    window.setTimeout(() => {
      setActionToast((cur) => (cur?.text === text ? null : cur));
    }, 3500);
  };

  // Live SLA clock ticker (every 10 seconds)
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 10000);
    return () => window.clearInterval(id);
  }, []);

  // Hidden Tab Title Blinker cleanup & visibilitychange reset
  useEffect(() => {
    if (typeof document === 'undefined') return;
    originalTitleRef.current = document.title;

    const handleVisibility = () => {
      if (!document.hidden) {
        hiddenNewTicketCountRef.current = 0;
        if (titleBlinkTimerRef.current) {
          window.clearInterval(titleBlinkTimerRef.current);
          titleBlinkTimerRef.current = null;
        }
        document.title = originalTitleRef.current;
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (titleBlinkTimerRef.current) {
        window.clearInterval(titleBlinkTimerRef.current);
        titleBlinkTimerRef.current = null;
      }
      document.title = originalTitleRef.current;
    };
  }, []);

  const triggerHiddenTabBlink = () => {
    if (typeof document === 'undefined' || !document.hidden) return;
    hiddenNewTicketCountRef.current += 1;
    const count = hiddenNewTicketCountRef.current;
    const alertTitle = `(${count}) Tiket Baru! — Agent Helpdesk`;
    document.title = alertTitle;

    if (titleBlinkTimerRef.current) {
      window.clearInterval(titleBlinkTimerRef.current);
    }
    let showAlert = true;
    titleBlinkTimerRef.current = window.setInterval(() => {
      if (!document.hidden) {
        hiddenNewTicketCountRef.current = 0;
        if (titleBlinkTimerRef.current) {
          window.clearInterval(titleBlinkTimerRef.current);
          titleBlinkTimerRef.current = null;
        }
        document.title = originalTitleRef.current;
        return;
      }
      showAlert = !showAlert;
      document.title = showAlert
        ? `(${hiddenNewTicketCountRef.current}) Tiket Baru! — Agent Helpdesk`
        : originalTitleRef.current;
    }, 1200);
  };

  // Subscribe to Agents
  useEffect(() => {
    const unsub = subscribeHelpdeskAgents((list) => {
      setAgents(list);
      const mine = list.find((a) => a.id === session.id);
      if (mine) {
        setPresence(mine.presenceStatus);
        setAutoAssign(mine.autoAssignEnabled ?? true);
      }
    });
    return () => unsub();
  }, [session.id]);

  // Subscribe to Tickets + Audio & Hidden Tab Notifications
  const soundEnabledRef = useRef(soundEnabled);
  const presenceRef = useRef(presence);
  soundEnabledRef.current = soundEnabled;
  presenceRef.current = presence;

  useEffect(() => {
    const unsub = subscribeAllHelpdeskTickets((nextList) => {
      if (!initialTicketsLoadedRef.current) {
        // Initial load: NEVER play sound
        const map = new Map<string, HelpdeskTicket>();
        nextList.forEach((t) => map.set(t.id, t));
        prevTicketMapRef.current = map;
        initialTicketsLoadedRef.current = true;
        setTickets(nextList);
        return;
      }

      const prevMap = prevTicketMapRef.current;
      let shouldChime = false;
      let shouldPop = false;

      for (const ticket of nextList) {
        const prev = prevMap.get(ticket.id);
        const matchesScope = doesTicketMatchAgentScope(session, ticket);
        const assignedToMe = ticket.assignedAgentId === session.id;

        if (!prev) {
          // Brand new ticket arrived
          if (
            (ticket.status === 'OPEN' && matchesScope) ||
            assignedToMe
          ) {
            shouldChime = true;
          }
        } else {
          // Existing ticket assigned to me just now
          if (prev.assignedAgentId !== session.id && assignedToMe) {
            shouldChime = true;
          }
          // Visitor sent a new message on one of my active tickets
          if (
            assignedToMe &&
            ticket.lastMessageSender === 'visitor' &&
            ticket.updatedAtMs > prev.updatedAtMs &&
            (ticket.unreadByAgent || 0) > (prev.unreadByAgent || 0)
          ) {
            shouldPop = true;
          }
        }
      }

      const updatedMap = new Map<string, HelpdeskTicket>();
      nextList.forEach((t) => updatedMap.set(t.id, t));
      prevTicketMapRef.current = updatedMap;
      setTickets(nextList);

      const audioAllowed = isAgentAudioAllowed(soundEnabledRef.current, presenceRef.current);
      if (shouldChime) {
        if (audioAllowed) playNewTicketChime();
        triggerHiddenTabBlink();
      } else if (shouldPop) {
        if (audioAllowed) playNewMessagePop();
      }
    });

    return () => unsub();
  }, [session]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) || null,
    [tickets, selectedTicketId]
  );

  // Subscribe to selected ticket messages & audit logs
  useEffect(() => {
    if (!selectedTicketId) {
      setMessages([]);
      setAuditLogs([]);
      return;
    }

    const unsubMsgs = subscribeTicketMessages(selectedTicketId, (list) => {
      setMessages(list);
    });
    const unsubLogs = subscribeTicketAuditLogs(selectedTicketId, (list) => {
      setAuditLogs(list);
    });

    return () => {
      unsubMsgs();
      unsubLogs();
    };
  }, [selectedTicketId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedTicketId]);

  useEffect(() => {
    if (selectedTicket && selectedTicket.unreadByAgent > 0 && selectedTicket.assignedAgentId === session.id) {
      markTicketRead(selectedTicket.id, 'agent');
    }
  }, [selectedTicket, session.id]);

  // Real-time KPI calculations
  const kpis = useMemo(() => {
    const openQueueCount = tickets.filter((t) => t.status === 'OPEN').length;
    const myActiveCount = tickets.filter(
      (t) =>
        t.assignedAgentId === session.id &&
        (t.status === 'IN_PROGRESS' || t.status === 'PENDING')
    ).length;

    const myTicketsWithFrt = tickets.filter(
      (t) =>
        (t.assignedAgentId === session.id || session.role !== 'agent') &&
        t.firstResponseAtMs != null &&
        t.firstResponseAtMs >= t.createdAtMs
    );
    const avgFrtMs =
      myTicketsWithFrt.length > 0
        ? myTicketsWithFrt.reduce(
            (sum, t) => sum + ((t.firstResponseAtMs || t.createdAtMs) - t.createdAtMs),
            0
          ) / myTicketsWithFrt.length
        : null;

    const today = new Date(nowMs);
    const resolvedToday = tickets.filter(
      (t) =>
        t.status === 'RESOLVED' &&
        t.resolvedAtMs != null &&
        isSameCalendarDay(t.resolvedAtMs, today) &&
        (session.role !== 'agent' || t.assignedAgentId === session.id)
    ).length;

    const escalatedCount = tickets.filter((t) => t.status === 'ESCALATED').length;

    return {
      openQueueCount,
      myActiveCount,
      avgFrtMs,
      resolvedToday,
      escalatedCount,
    };
  }, [tickets, session.id, session.role, nowMs]);

  // Tab Counts
  const tabCounts = useMemo(() => {
    const open = tickets.filter((t) => {
      if (t.status !== 'OPEN') return false;
      if (regionFilter === 'my_region' && !session.isGlobal) {
        return doesTicketMatchAgentScope(session, t);
      }
      return true;
    }).length;

    const mine = tickets.filter(
      (t) =>
        (t.status === 'IN_PROGRESS' || t.status === 'PENDING') &&
        (session.role !== 'agent' ? true : t.assignedAgentId === session.id)
    ).length;

    const escalated = tickets.filter((t) => t.status === 'ESCALATED').length;
    const resolved = tickets.filter((t) => t.status === 'RESOLVED').length;

    return { open, mine, escalated, resolved };
  }, [tickets, regionFilter, session]);

  // Channel counts within active queueTab
  const channelCounts = useMemo(() => {
    const baseList = tickets.filter((t) => {
      if (queueTab === 'open') {
        if (t.status !== 'OPEN') return false;
        if (regionFilter === 'my_region' && !session.isGlobal) {
          if (!doesTicketMatchAgentScope(session, t)) return false;
        }
        return true;
      }
      if (queueTab === 'mine') {
        if (t.status !== 'IN_PROGRESS' && t.status !== 'PENDING') return false;
        if (session.role === 'agent' && t.assignedAgentId !== session.id) return false;
        return true;
      }
      if (queueTab === 'escalated') return t.status === 'ESCALATED';
      return t.status === 'RESOLVED';
    });

    const email = baseList.filter((t) => t.channel === 'email').length;
    const liveChat = baseList.length - email;
    return { all: baseList.length, liveChat, email };
  }, [tickets, queueTab, regionFilter, session]);

  // Filtered & SLA-Sorted Queue
  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = tickets.filter((t) => {
      if (queueTab === 'open') {
        if (t.status !== 'OPEN') return false;
        if (regionFilter === 'my_region' && !session.isGlobal) {
          if (!doesTicketMatchAgentScope(session, t)) return false;
        }
      } else if (queueTab === 'mine') {
        if (t.status !== 'IN_PROGRESS' && t.status !== 'PENDING') return false;
        if (session.role === 'agent' && t.assignedAgentId !== session.id) return false;
      } else if (queueTab === 'escalated') {
        if (t.status !== 'ESCALATED') return false;
      } else if (queueTab === 'resolved') {
        if (t.status !== 'RESOLVED') return false;
      }

      if (channelFilter === 'email' && t.channel !== 'email') {
        return false;
      }
      if (channelFilter === 'live_chat' && t.channel === 'email') {
        return false;
      }

      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) {
        return false;
      }

      if (q) {
        const hay = `${t.ticketNumber} ${t.reporterName} ${t.senderEmail || ''} ${t.subject || ''} ${t.kota} ${t.kecamatan} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    // Sort: For OPEN queue, SLA Breach (>15m Live Chat / >24h Email) always rises to the very top, then oldest waiting first!
    return [...list].sort((a, b) => {
      if (queueTab === 'open') {
        const sevRank = (t: HelpdeskTicket) => {
          const s = getTicketSlaSeverity(t, nowMs);
          return s === 'breach' ? 3 : s === 'warning' ? 2 : 1;
        };
        const diff = sevRank(b) - sevRank(a);
        if (diff !== 0) return diff;
        return a.createdAtMs - b.createdAtMs;
      }
      return b.updatedAtMs - a.updatedAtMs;
    });
  }, [tickets, queueTab, channelFilter, regionFilter, session, priorityFilter, searchQuery, nowMs]);

  // Presence & Auto-Assign handlers
  const handleChangePresence = async (next: AgentPresenceStatus) => {
    setPresence(next);
    onUpdateSession({ ...session, presenceStatus: next });
    if (session.role === 'agent') {
      try {
        await updateAgentPresenceAndSettings(session.id, { presenceStatus: next });
      } catch {
        // Non-blocking
      }
    }
  };

  const handleToggleAutoAssign = async () => {
    const next = !autoAssign;
    setAutoAssign(next);
    onUpdateSession({ ...session, autoAssignEnabled: next });
    if (session.role === 'agent') {
      try {
        await updateAgentPresenceAndSettings(session.id, { autoAssignEnabled: next });
      } catch {
        // Non-blocking
      }
    }
  };

  const handleTestSound = () => {
    const played = playNewTicketChime();
    if (played) {
      showToast('success', 'Suara notifikasi Web Audio berhasil diputar.');
    } else {
      showToast('error', 'Audio browser belum aktif. Klik ulang untuk mengizinkan audio.');
    }
  };

  const handleClaimTicket = async () => {
    if (!selectedTicket || isClaiming) return;
    if (
      session.role === 'agent' &&
      kpis.myActiveCount >= (session.maxConcurrentTickets || 5)
    ) {
      showToast(
        'error',
        `Batas kapasitas tiket aktif tercapai (${kpis.myActiveCount}/${session.maxConcurrentTickets}). Selesaikan tiket lain terlebih dahulu.`
      );
      return;
    }

    setIsClaiming(true);
    try {
      await claimHelpdeskTicketAtomic(selectedTicket.id, session);
      setQueueTab('mine');
      showToast('success', `Tiket ${selectedTicket.ticketNumber} berhasil Anda klaim.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal mengklaim tiket.'
      );
    } finally {
      setIsClaiming(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || isSending) return;
    const text = messageInput.trim();
    if (!text) return;

    // Expand slash macro if exact match
    const matchedMacro = HELPDESK_QUICK_REPLIES.find((m) => m.command === text.toLowerCase());
    const finalText = matchedMacro ? matchedMacro.body : text;

    setIsSending(true);
    try {
      await sendHelpdeskMessage({
        ticket: selectedTicket,
        senderType: 'agent',
        senderId: session.id,
        senderName: session.nama,
        visibility: composerMode,
        text: finalText,
      });
      setMessageInput('');

      // For public replies on Email tickets, simultaneously dispatch outbound email via Google Apps Script
      if (composerMode === 'public' && selectedTicket.channel === 'email') {
        const emailResult = await sendEmailReplyViaAppsScript(selectedTicket, finalText);
        if (emailResult.ok) {
          showToast(
            'success',
            `Balasan tersimpan & dikirim via email ke ${selectedTicket.senderEmail || 'pengirim'}.`
          );
        } else {
          showToast(
            'error',
            `Balasan tersimpan di tiket, namun pengiriman email gagal: ${emailResult.error || 'Kesalahan jaringan'}`
          );
        }
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengirim pesan.');
    } finally {
      setIsSending(false);
    }
  };

  const handleApplyQuickReply = (body: string) => {
    setMessageInput(body);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !transferTargetId || isRunningAction) return;
    const target = agents.find((a) => a.id === transferTargetId);
    if (!target) return;

    setIsRunningAction(true);
    try {
      await transferHelpdeskTicket(selectedTicket, session, target);
      setShowTransferModal(false);
      setTransferTargetId('');
      showToast('success', `Tiket berhasil ditransfer ke Agent ${target.nama}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mentransfer tiket.');
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !escalateReason.trim() || isRunningAction) return;
    setIsRunningAction(true);
    try {
      await escalateHelpdeskTicket(selectedTicket, session, escalateReason);
      setShowEscalateModal(false);
      setEscalateReason('');
      showToast('success', 'Tiket telah dieskalasikan ke Admin Supervisor.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengeskalasikan tiket.');
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !resolveSummary.trim() || isRunningAction) return;
    setIsRunningAction(true);
    try {
      await resolveHelpdeskTicket(selectedTicket, session, resolveSummary);
      setShowResolveModal(false);
      setResolveSummary('');
      showToast('success', `Tiket ${selectedTicket.ticketNumber} ditandai Selesai (Resolved).`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal menyelesaikan tiket.');
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleTogglePending = async () => {
    if (!selectedTicket || isRunningAction) return;
    const nextStatus = selectedTicket.status === 'PENDING' ? 'IN_PROGRESS' : 'PENDING';
    setIsRunningAction(true);
    try {
      await updateTicketStatusPendingOrActive(selectedTicket, session, nextStatus);
      showToast(
        'success',
        nextStatus === 'PENDING'
          ? 'Status tiket diubah ke Pending (Menunggu Pelapor).'
          : 'Status tiket kembali In Progress.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gagal mengubah status.');
    } finally {
      setIsRunningAction(false);
    }
  };

  const handleUpdateCategory = async (category: HelpdeskCategory) => {
    if (!selectedTicket) return;
    try {
      await updateHelpdeskTicketMeta(selectedTicket, session, { category });
    } catch {
      showToast('error', 'Gagal memperbarui kategori.');
    }
  };

  const handleUpdatePriority = async (priority: HelpdeskPriority) => {
    if (!selectedTicket) return;
    try {
      await updateHelpdeskTicketMeta(selectedTicket, session, { priority });
    } catch {
      showToast('error', 'Gagal memperbarui prioritas.');
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    const tag = newTagText.trim();
    if (!tag) return;
    const existingTags = selectedTicket.tags || [];
    if (existingTags.includes(tag)) {
      setNewTagText('');
      return;
    }
    try {
      await updateHelpdeskTicketMeta(selectedTicket, session, {
        tags: [...existingTags, tag],
      });
      setNewTagText('');
    } catch {
      showToast('error', 'Gagal menambahkan tag.');
    }
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    if (!selectedTicket) return;
    const nextTags = (selectedTicket.tags || []).filter((t) => t !== tagToRemove);
    try {
      await updateHelpdeskTicketMeta(selectedTicket, session, { tags: nextTags });
    } catch {
      showToast('error', 'Gagal menghapus tag.');
    }
  };

  // Online agents eligible for Transfer
  const onlineTransferAgents = useMemo(
    () =>
      agents.filter(
        (a) =>
          (a.role === 'agent' || !a.role) &&
          a.status === 'Aktif' &&
          a.presenceStatus === 'Online' &&
          a.id !== selectedTicket?.assignedAgentId
      ),
    [agents, selectedTicket?.assignedAgentId]
  );

  // Slash command matching when user types '/'
  const matchingMacros = useMemo(() => {
    const trimmed = messageInput.trim().toLowerCase();
    if (!trimmed.startsWith('/')) return [];
    return HELPDESK_QUICK_REPLIES.filter((m) => m.command.startsWith(trimmed));
  }, [messageInput]);

  const canReplyToSelected = useMemo(() => {
    if (!selectedTicket) return false;
    if (selectedTicket.status === 'OPEN') return false; // Claim lock active
    if (selectedTicket.status === 'RESOLVED') return false;
    if (session.role !== 'agent') return true; // Admin/SuperAdmin supervision
    return selectedTicket.assignedAgentId === session.id;
  }, [selectedTicket, session]);

  const scopeSummary = session.isGlobal
    ? 'Semua Wilayah (Global)'
    : [
        ...(session.assignedDistricts || []),
        ...(session.assignedCities || []),
        ...(session.assignedProvinces || []),
      ]
        .slice(0, 3)
        .join(', ') || 'Regional';

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      {/* A. HEADER BAR (Presence, KPI, Auto-Assign, Sound & Test) */}
      <header className="bg-white border-b border-slate-200 px-4 py-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Identity & Presence */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900 truncate">
                  Agent Helpdesk Workspace
                </h1>
                <span className="hidden sm:inline text-xs text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline text-xs font-medium text-teal-700 truncate max-w-[200px]">
                  {session.nama} ({scopeSummary})
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                <label htmlFor="presence-select" className="sr-only">
                  Status Kehadiran
                </label>
                <select
                  id="presence-select"
                  value={presence}
                  onChange={(e) => handleChangePresence(e.target.value as AgentPresenceStatus)}
                  className="text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
                >
                  {PRESENCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Status: {opt.label}
                    </option>
                  ))}
                </select>
                {(presence === 'AUX' || presence === 'Offline') && (
                  <span className="text-[11px] text-amber-700 font-medium">
                    Suara otomatis senyap
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center: Real-Time KPIs */}
          <div className="hidden xl:flex items-center gap-5 px-4 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 block text-[11px]">Antrean OPEN</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                {kpis.openQueueCount}
              </span>
            </div>
            <div className="w-px h-7 bg-slate-200" />
            <div>
              <span className="text-slate-500 block text-[11px]">Tiket Aktif</span>
              <span className="font-mono tabular-nums font-bold text-teal-700 text-sm">
                {kpis.myActiveCount}/{session.maxConcurrentTickets}
              </span>
            </div>
            <div className="w-px h-7 bg-slate-200" />
            <div>
              <span className="text-slate-500 block text-[11px]">Rata-rata FRT</span>
              <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
                {formatDurationShort(kpis.avgFrtMs)}
              </span>
            </div>
            <div className="w-px h-7 bg-slate-200" />
            <div>
              <span className="text-slate-500 block text-[11px]">Selesai Hari Ini</span>
              <span className="font-mono tabular-nums font-bold text-emerald-700 text-sm">
                {kpis.resolvedToday}
              </span>
            </div>
          </div>

          {/* Right: Auto-Assign, Sound Controls & Logout */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleAutoAssign}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                autoAssign
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Auto-Assign: {autoAssign ? 'Aktif' : 'Nonaktif'}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Matikan suara notifikasi' : 'Aktifkan suara notifikasi'}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                soundEnabled
                  ? 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-teal-700" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{soundEnabled ? 'Suara Aktif' : 'Mute'}</span>
            </button>

            <button
              type="button"
              onClick={handleTestSound}
              className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden md:inline">Tes Suara</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Compact KPI row for screens < xl */}
        <div className="xl:hidden mt-2 pt-2 border-t border-slate-100 grid grid-cols-4 gap-2 text-center text-xs">
          <div>
            <span className="text-[11px] text-slate-500 block">OPEN</span>
            <span className="font-mono tabular-nums font-bold text-slate-900">
              {kpis.openQueueCount}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Aktif</span>
            <span className="font-mono tabular-nums font-bold text-teal-700">
              {kpis.myActiveCount}/{session.maxConcurrentTickets}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Avg FRT</span>
            <span className="font-mono tabular-nums font-bold text-slate-900">
              {formatDurationShort(kpis.avgFrtMs)}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 block">Selesai</span>
            <span className="font-mono tabular-nums font-bold text-emerald-700">
              {kpis.resolvedToday}
            </span>
          </div>
        </div>
      </header>

      {/* Action Toast */}
      {actionToast && (
        <div
          className={`px-4 py-2 text-xs font-semibold flex items-center justify-between border-b shrink-0 ${
            actionToast.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <span>{actionToast.text}</span>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="p-1 cursor-pointer"
            aria-label="Tutup pemberitahuan"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* B. LEFT COLUMN: Ticket Queue, Regional Filter & Live SLA Timer */}
        <aside
          className={`lg:col-span-3 bg-white border-r border-slate-200 flex flex-col min-h-0 ${
            selectedTicket ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Queue Tabs */}
          <div className="p-2.5 border-b border-slate-200 grid grid-cols-2 gap-1.5 bg-slate-50/70 shrink-0">
            {(
              [
                { id: 'open', label: 'Antrean Baru', count: tabCounts.open },
                { id: 'mine', label: 'Tiket Saya', count: tabCounts.mine },
                { id: 'escalated', label: 'Eskalasi', count: tabCounts.escalated },
                { id: 'resolved', label: 'Selesai', count: tabCounts.resolved },
              ] as { id: QueueTab; label: string; count: number }[]
            ).map((tab) => {
              const active = queueTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setQueueTab(tab.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-teal-700 text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={`font-mono tabular-nums text-[11px] ml-1.5 ${
                      active ? 'text-teal-100' : 'text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search, Channel Filter, Priority & Quick Regional Filter */}
          <div className="p-2.5 border-b border-slate-200 space-y-2 shrink-0">
            {/* Channel Filter Tabs: Semua / Live Chat / Email */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Semua', count: channelCounts.all },
                  { id: 'live_chat', label: 'Live Chat', count: channelCounts.liveChat },
                  { id: 'email', label: 'Email', count: channelCounts.email },
                ] as const
              ).map((ch) => {
                const active = channelFilter === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannelFilter(ch.id)}
                    className={`py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                      active
                        ? ch.id === 'email'
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{ch.label}</span>
                    <span
                      className={`font-mono tabular-nums text-[10px] ${
                        active
                          ? ch.id === 'email'
                            ? 'text-indigo-100'
                            : 'text-slate-500'
                          : 'text-slate-400'
                      }`}
                    >
                      {ch.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {queueTab === 'open' && !session.isGlobal && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setRegionFilter('my_region')}
                  className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    regionFilter === 'my_region'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Wilayah Saya
                </button>
                <button
                  type="button"
                  onClick={() => setRegionFilter('all')}
                  className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    regionFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semua Wilayah
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari Tiket / Nama / Email / Subjek..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <select
                aria-label="Filter Prioritas"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | HelpdeskPriority)}
                className="px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer"
              >
                <option value="ALL">Semua</option>
                {HELPDESK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ticket Cards List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center space-y-2 text-slate-500">
                <MessageSquare className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-semibold text-slate-700">
                  Tidak ada tiket pada daftar ini
                </p>
                <p className="text-xs text-slate-500">
                  Tiket baru dari Live Chat Website akan muncul secara otomatis di sini.
                </p>
              </div>
            ) : (
              filteredTickets.map((t) => {
                const isSelected = t.id === selectedTicketId;
                const isEmail = t.channel === 'email';
                const sla = getTicketSlaSeverity(t, nowMs);
                const waitClock = formatWaitClock(t.createdAtMs, nowMs);
                const emailSla = isEmail ? formatEmailSlaClock(t.createdAtMs, nowMs) : null;

                const cardSurface = isSelected
                  ? isEmail
                    ? 'bg-indigo-50/80'
                    : 'bg-teal-50/70'
                  : sla === 'breach'
                  ? 'bg-rose-50/70 hover:bg-rose-50'
                  : sla === 'warning'
                  ? 'bg-amber-50/70 hover:bg-amber-50'
                  : 'bg-white hover:bg-slate-50';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`w-full p-3.5 text-left transition-colors cursor-pointer space-y-1.5 ${cardSurface}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono tabular-nums text-xs font-bold text-slate-900 truncate">
                          {t.ticketNumber}
                        </span>
                        {isEmail && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold tracking-wide shrink-0">
                            <Mail className="w-2.5 h-2.5" />
                            <span>EMAIL</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {t.status === 'OPEN' && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-mono tabular-nums font-bold ${
                              sla === 'breach'
                                ? 'text-rose-700'
                                : sla === 'warning'
                                ? 'text-amber-700'
                                : isEmail
                                ? 'text-indigo-700'
                                : 'text-slate-600'
                            }`}
                          >
                            {sla === 'breach' ? (
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            <span>{isEmail && emailSla ? emailSla.text : waitClock}</span>
                            {!isEmail && sla === 'breach' && <span>SLA</span>}
                          </span>
                        )}
                        {t.unreadByAgent > 0 && t.assignedAgentId === session.id && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-teal-700 text-white text-[10px] font-mono tabular-nums font-bold flex items-center justify-center">
                            {t.unreadByAgent}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {t.reporterName}
                      </p>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          t.priority === 'Urgent'
                            ? 'text-rose-700'
                            : t.priority === 'High'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </div>

                    {isEmail && t.subject && (
                      <p className="text-xs font-semibold text-indigo-900 line-clamp-1">
                        {t.subject}
                      </p>
                    )}

                    <p className="text-xs text-slate-600 line-clamp-1">
                      {t.lastMessagePreview || t.initialMessage}
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5">
                      <span className="truncate">
                        {isEmail
                          ? t.senderEmail || 'Email Pengunjung'
                          : `${t.kecamatan}, ${t.kota}`}
                      </span>
                      <span className="shrink-0">
                        {isEmail ? 'SLA 24j' : t.category}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* C. CENTER COLUMN: Live Chat & Ticket Controls */}
        <section
          className={`lg:col-span-6 bg-slate-50 flex flex-col min-h-0 border-r border-slate-200 ${
            selectedTicket ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!selectedTicket ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                <Headphones className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Pilih Tiket untuk Memulai Penanganan
                </h2>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Klik salah satu tiket pada antrean di sebelah kiri untuk melihat percakapan, mengklaim tiket, atau membalas pelapor.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Ticket Conversation Header & Action Bar */}
              <div className="px-4 py-3 bg-white border-b border-slate-200 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedTicketId(null)}
                      className="lg:hidden px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      ← Antrean
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-bold text-slate-900 truncate">
                          {selectedTicket.reporterName}
                        </h2>
                        {selectedTicket.channel === 'email' && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold tracking-wide">
                            <Mail className="w-3 h-3" />
                            <span>EMAIL</span>
                          </span>
                        )}
                        <span className="text-xs font-mono tabular-nums text-slate-500">
                          {selectedTicket.ticketNumber}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-semibold text-teal-700">
                          {selectedTicket.status}
                        </span>
                        {selectedTicket.channel === 'email' &&
                          selectedTicket.status !== 'RESOLVED' && (() => {
                            const emailSla = formatEmailSlaClock(selectedTicket.createdAtMs, nowMs);
                            return (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono tabular-nums font-bold ${
                                  emailSla.breached
                                    ? 'bg-rose-100 text-rose-800'
                                    : emailSla.warning
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-indigo-50 text-indigo-700'
                                }`}
                              >
                                <Clock className="w-3 h-3" />
                                <span>{emailSla.text}</span>
                              </span>
                            );
                          })()}
                      </div>
                      {selectedTicket.channel === 'email' ? (
                        <div className="mt-1 space-y-0.5">
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            Subjek: {selectedTicket.subject || '(Tanpa Subjek)'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            <span className="font-mono text-indigo-700 font-medium">
                              {selectedTicket.senderEmail || '-'}
                            </span>
                            {selectedTicket.assignedAgentName
                              ? ` · Agent: ${selectedTicket.assignedAgentName}`
                              : ' · Belum diklaim'}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {selectedTicket.kecamatan}, {selectedTicket.kota} · {selectedTicket.category}
                          {selectedTicket.assignedAgentName
                            ? ` · Agent: ${selectedTicket.assignedAgentName}`
                            : ' · Belum diklaim'}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMobileDetailOpen((p) => !p)}
                    className="lg:hidden px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Detail</span>
                  </button>
                </div>

                {/* Action Toolbar (Only when ticket is claimed/active and not RESOLVED) */}
                {selectedTicket.status !== 'OPEN' && selectedTicket.status !== 'RESOLVED' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowTransferModal(true)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                      <span>Transfer Agent</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePending}
                      disabled={isRunningAction}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {selectedTicket.status === 'PENDING' ? (
                        <>
                          <PlayCircle className="w-3.5 h-3.5 text-teal-600" />
                          <span>Lanjutkan Aktif</span>
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Tandai Pending</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowEscalateModal(true)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Eskalasi Admin</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowResolveModal(true)}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ml-auto"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Selesaikan Tiket</span>
                    </button>
                  </div>
                )}

                {selectedTicket.status === 'ESCALATED' && selectedTicket.escalatedReason && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    <span className="font-semibold">Alasan Eskalasi ({selectedTicket.escalatedBy || 'Agent'}): </span>
                    {selectedTicket.escalatedReason}
                  </div>
                )}
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => {
                  if (msg.visibility === 'system' || msg.senderType === 'system') {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-[85%] px-3 py-1.5 rounded-lg bg-slate-200/70 text-slate-600 text-xs text-center">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  if (msg.visibility === 'internal_note') {
                    return (
                      <div key={msg.id} className="flex flex-col items-end">
                        <span className="text-[11px] text-amber-800 font-medium mb-1 px-1 flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Catatan Internal · {msg.senderName} ·{' '}
                          <span className="font-mono tabular-nums">
                            {formatTimeHm(msg.createdAtMs)}
                          </span>
                        </span>
                        <div className="max-w-[80%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-amber-50 border border-amber-200 text-amber-950 text-sm leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  const isAgent = msg.senderType === 'agent';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] text-slate-500 mb-1 px-1">
                        {msg.senderName} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatTimeHm(msg.createdAtMs)}
                        </span>
                      </span>
                      <div
                        className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isAgent
                            ? 'bg-teal-700 text-white rounded-br-sm'
                            : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Bottom Composer OR Claim Lock Banner OR Resolved Banner */}
              {selectedTicket.status === 'OPEN' ? (
                <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-amber-600" />
                      <span>Tiket Belum Diklaim (Anti-Rebutan Aktif)</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Ambil tiket ini terlebih dahulu untuk membuka kolom balas dan mengunci tiket ke akun Anda.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isClaiming}
                    onClick={handleClaimTicket}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{isClaiming ? 'Mengklaim...' : 'Ambil Tiket (Claim)'}</span>
                  </button>
                </div>
              ) : selectedTicket.status === 'RESOLVED' ? (
                <div className="p-4 bg-emerald-50/70 border-t border-emerald-200 text-xs text-emerald-900 space-y-1 shrink-0">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    <span>Tiket Telah Diselesaikan</span>
                  </p>
                  {selectedTicket.resolutionSummary && (
                    <p className="text-emerald-800">
                      Ringkasan: {selectedTicket.resolutionSummary}
                    </p>
                  )}
                </div>
              ) : !canReplyToSelected ? (
                <div className="p-4 bg-slate-100 border-t border-slate-200 text-xs text-slate-600 shrink-0">
                  Tiket ini sedang ditangani oleh{' '}
                  <strong className="text-slate-900">
                    {selectedTicket.assignedAgentName || 'Agent lain'}
                  </strong>
                  . Anda hanya dapat membaca percakapan.
                </div>
              ) : (
                <div className="bg-white border-t border-slate-200 p-3 space-y-2 shrink-0">
                  {/* Mode Toggle: Public Reply vs Internal Note + Quick Replies */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setComposerMode('public')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                          composerMode === 'public'
                            ? 'bg-white text-teal-800 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Balasan Publik
                      </button>
                      <button
                        type="button"
                        onClick={() => setComposerMode('internal_note')}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                          composerMode === 'internal_note'
                            ? 'bg-amber-100 text-amber-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        <span>Catatan Internal</span>
                      </button>
                    </div>

                    {/* Quick Replies / Macros */}
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {HELPDESK_QUICK_REPLIES.map((qr) => (
                        <button
                          key={qr.command}
                          type="button"
                          onClick={() => handleApplyQuickReply(qr.body)}
                          title={qr.body}
                          className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {qr.command}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Slash Command Suggestions Popup */}
                  {matchingMacros.length > 0 && (
                    <div className="p-1.5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-1">
                      {matchingMacros.map((m) => (
                        <button
                          key={m.command}
                          type="button"
                          onClick={() => handleApplyQuickReply(m.body)}
                          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-teal-50 text-left flex items-center justify-between gap-2 text-xs cursor-pointer"
                        >
                          <span className="font-mono font-bold text-teal-800 shrink-0">
                            {m.command}
                          </span>
                          <span className="text-slate-600 truncate">{m.body}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                      placeholder={
                        composerMode === 'internal_note'
                          ? 'Tulis catatan internal antar-Agent / Admin (tidak tampil ke pelapor)...'
                          : selectedTicket.channel === 'email'
                          ? `Ketik balasan email untuk ${selectedTicket.senderEmail || 'pelapor'}...`
                          : 'Ketik balasan publik untuk pelapor (atau ketik /salam, /tunggu, /proses, /selesai)...'
                      }
                      className={`flex-1 px-3 py-2 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 resize-none ${
                        composerMode === 'internal_note'
                          ? 'bg-amber-50/70 border-amber-300 focus:ring-amber-500'
                          : selectedTicket.channel === 'email'
                          ? 'bg-indigo-50/40 border-indigo-200 focus:bg-white focus:ring-indigo-600'
                          : 'bg-slate-50 border-slate-200 focus:bg-white focus:ring-teal-600'
                      }`}
                    />
                    <button
                      type="submit"
                      disabled={!messageInput.trim() || isSending}
                      className={`min-h-[44px] px-4 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                        composerMode === 'internal_note'
                          ? 'bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300'
                          : selectedTicket.channel === 'email'
                          ? 'bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300'
                          : 'bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300'
                      }`}
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">
                        {isSending
                          ? 'Mengirim...'
                          : composerMode === 'internal_note'
                          ? 'Simpan'
                          : 'Kirim Balasan'}
                      </span>
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </section>

        {/* D. RIGHT COLUMN: Ticket Details, Metadata & Audit Trail */}
        <aside
          className={`lg:col-span-3 bg-white flex flex-col min-h-0 overflow-y-auto ${
            selectedTicket && mobileDetailOpen
              ? 'fixed inset-0 z-50 lg:static'
              : 'hidden lg:flex'
          }`}
        >
          {!selectedTicket ? (
            <div className="p-6 text-xs text-slate-500 text-center my-auto">
              Detail pelapor dan audit trail akan tampil di sini saat tiket dipilih.
            </div>
          ) : (
            <div className="p-4 space-y-5">
              {/* Mobile close button */}
              <div className="flex items-center justify-between lg:hidden pb-3 border-b border-slate-200">
                <h3 className="text-sm font-bold text-slate-900">Detail Tiket &amp; Audit Trail</h3>
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="p-1.5 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Reporter Info */}
              <div className="space-y-2.5 pb-4 border-b border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-500">Informasi Pelapor</h3>
                  {selectedTicket.channel === 'email' ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                      <Mail className="w-2.5 h-2.5" />
                      <span>EMAIL</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold">
                      <MessageSquare className="w-2.5 h-2.5" />
                      <span>LIVE CHAT</span>
                    </span>
                  )}
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-slate-500 block">Nama Pelapor</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {selectedTicket.reporterName}
                    </span>
                  </div>
                  {selectedTicket.channel === 'email' ? (
                    <>
                      <div className="flex items-start gap-1.5 text-indigo-800 font-mono break-all">
                        <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{selectedTicket.senderEmail || '-'}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Subjek Email</span>
                        <span className="text-xs font-semibold text-slate-800">
                          {selectedTicket.subject || '(Tanpa Subjek)'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1">
                        <span className="text-slate-500">Target SLA Kanal</span>
                        <span className="font-mono font-bold text-indigo-700">24 Jam</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Gmail Thread</span>
                        <span className="font-mono text-slate-700">
                          {selectedTicket.gmailThreadId ? 'Tersambung' : 'Thread Baru'}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 text-slate-700 font-mono">
                        <Phone className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span>{selectedTicket.reporterWhatsapp}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                        <span>
                          Kec. {selectedTicket.kecamatan}, {selectedTicket.kota}
                          {selectedTicket.provinsi ? `, ${selectedTicket.provinsi}` : ''}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 2. Editable Ticket Properties */}
              <div className="space-y-3 pb-4 border-b border-slate-200">
                <h3 className="text-xs font-bold text-slate-500">Klasifikasi &amp; SLA</h3>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 block">Kategori</label>
                  <select
                    value={selectedTicket.category}
                    onChange={(e) => handleUpdateCategory(e.target.value as HelpdeskCategory)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {HELPDESK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-600 block">Prioritas</label>
                  <select
                    value={selectedTicket.priority}
                    onChange={(e) => handleUpdatePriority(e.target.value as HelpdeskPriority)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {HELPDESK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tags */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    <span>Tag Tiket</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(selectedTicket.tags || []).length === 0 ? (
                      <span className="text-xs text-slate-400">Belum ada tag</span>
                    ) : (
                      (selectedTicket.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            aria-label={`Hapus tag ${tag}`}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))
                    )}
                  </div>
                  <form onSubmit={handleAddTag} className="flex items-center gap-1.5 pt-1">
                    <input
                      type="text"
                      maxLength={32}
                      value={newTagText}
                      onChange={(e) => setNewTagText(e.target.value)}
                      placeholder="Tambah tag..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center cursor-pointer"
                      aria-label="Tambah tag"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>

                {/* FRT & Resolution Time Metrics */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-500 block">First Response (FRT)</span>
                    <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
                      {selectedTicket.firstResponseAtMs
                        ? formatDurationShort(
                            selectedTicket.firstResponseAtMs - selectedTicket.createdAtMs
                          )
                        : 'Menunggu'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[11px] text-slate-500 block">Resolution Time</span>
                    <span className="font-mono tabular-nums text-xs font-bold text-slate-900">
                      {selectedTicket.resolvedAtMs
                        ? formatDurationShort(
                            selectedTicket.resolvedAtMs - selectedTicket.createdAtMs
                          )
                        : '-'}
                    </span>
                  </div>
                </div>

                {/* CSAT Rating Display */}
                {selectedTicket.csatRating != null && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-900">Rating CSAT Pelapor</span>
                      <span className="font-mono tabular-nums font-bold text-emerald-800 inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                        {selectedTicket.csatRating}/5
                      </span>
                    </div>
                    {selectedTicket.csatComment && (
                      <p className="text-xs text-emerald-800 italic">
                        &ldquo;{selectedTicket.csatComment}&rdquo;
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* 3. Chronological Audit Trail */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  <span>Audit Trail Kronologis</span>
                </h3>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada catatan aktivitas.</p>
                ) : (
                  <ol className="space-y-3 border-l border-slate-200 pl-3 ml-1.5">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="relative space-y-0.5 text-xs">
                        <span className="w-2 h-2 rounded-full bg-teal-600 absolute -left-[16.5px] top-1.5" />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{log.action}</span>
                          <span className="text-[10px] font-mono tabular-nums text-slate-400 shrink-0">
                            {formatDateTimeShort(log.createdAtMs)}
                          </span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">{log.detail}</p>
                        <p className="text-[11px] text-slate-400">Oleh: {log.actorName}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* MODAL: Transfer ke Agent Lain */}
      {showTransferModal && selectedTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleTransferSubmit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Transfer Tiket ke Agent Lain</h3>
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Pilih Agent yang sedang berstatus <strong>Online</strong> untuk menerima alih tiket{' '}
              <span className="font-mono font-semibold">{selectedTicket.ticketNumber}</span>.
            </p>
            {onlineTransferAgents.length === 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Saat ini tidak ada Agent lain yang berstatus Online.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {onlineTransferAgents.map((ag) => (
                  <label
                    key={ag.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                      transferTargetId === ag.id
                        ? 'bg-teal-50 border-teal-500'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="transferAgent"
                        value={ag.id}
                        checked={transferTargetId === ag.id}
                        onChange={() => setTransferTargetId(ag.id)}
                        className="accent-teal-700"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{ag.nama}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {ag.isGlobal
                            ? 'Semua Wilayah (Global)'
                            : (ag.assignedCities || []).join(', ') || 'Regional'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-slate-600 shrink-0">
                      {ag.activeTicketCount || 0}/{ag.maxConcurrentTickets || 5}
                    </span>
                  </label>
                ))}
              </div>
            )}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!transferTargetId || isRunningAction}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
              >
                {isRunningAction ? 'Memproses...' : 'Konfirmasi Transfer'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Eskalasi ke Admin (Wajib Alasan) */}
      {showEscalateModal && selectedTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleEscalateSubmit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Eskalasi Tiket ke Admin</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Alasan Eskalasi <span className="text-rose-600">*</span>
              </label>
              <textarea
                required
                rows={3}
                maxLength={500}
                value={escalateReason}
                onChange={(e) => setEscalateReason(e.target.value)}
                placeholder="Jelaskan kendala yang membutuhkan intervensi Admin / Supervisor..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-amber-500 resize-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!escalateReason.trim() || isRunningAction}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
              >
                {isRunningAction ? 'Mengirim...' : 'Eskalasi Sekarang'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Selesaikan Tiket (Wajib Ringkasan Penyelesaian) */}
      {showResolveModal && selectedTicket && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResolveSubmit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                <span>Selesaikan Tiket (Resolve)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Setelah diselesaikan, kolom chat pelapor akan dikunci dan kartu penilaian <strong>CSAT (1–5 bintang)</strong> akan tampil di chat Website.
            </p>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Ringkasan Penyelesaian <span className="text-rose-600">*</span>
              </label>
              <textarea
                required
                rows={3}
                maxLength={1000}
                value={resolveSummary}
                onChange={(e) => setResolveSummary(e.target.value)}
                placeholder="Tuliskan solusi atau tindak lanjut yang telah diberikan..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-600 resize-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResolveModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!resolveSummary.trim() || isRunningAction}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold cursor-pointer"
              >
                {isRunningAction ? 'Menyimpan...' : 'Tandai Selesai'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
