import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Headphones,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Star,
  X,
  ArrowLeft,
} from 'lucide-react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { UserAccount } from '../../types/vore';
import {
  HELPDESK_CATEGORIES,
  type HelpdeskCategory,
  type HelpdeskMessage,
  type HelpdeskTicket,
} from '../../helpdesk/types';
import {
  HELPDESK_COLLECTIONS,
  createHelpdeskTicket,
  getVisitorStatusLabel,
  markTicketRead,
  sendHelpdeskMessage,
  submitTicketCsat,
  subscribeSingleHelpdeskTicket,
  subscribeTicketMessages,
} from '../../helpdesk/helpdeskService';
import { getRoleDisplayLabel } from '../../utils/portalRoleGuard';

export type HelpdeskPlatformOrigin = 'Kelola Operasi Lapangan' | 'Kelola Partai';

interface InAppHelpdeskProps {
  staffUser: UserAccount;
  platformOrigin: HelpdeskPlatformOrigin;
}

const SUPPORT_EMAIL = 'swarakuonline@gmail.com';

function sanitizeTokenSegment(val: string): string {
  return String(val || 'user')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 80);
}

function getUserRegionSummary(user: UserAccount): {
  kota: string;
  kecamatan: string;
  label: string;
} {
  const kota = String(user.kota || '').trim() || String(user.wilayah || '').trim() || 'Indonesia';
  const kecamatan = String(user.kecamatan || '').trim() || 'Umum';
  const kel = String(user.kelurahan || '').trim();
  const parts = [kota, kecamatan !== 'Umum' ? kecamatan : '', kel].filter(
    (p) => p && p !== '-'
  );
  return {
    kota: kota.slice(0, 120),
    kecamatan: kecamatan.slice(0, 120),
    label: parts.length > 0 ? parts.join(' / ') : 'Nasional / Belum Diisi',
  };
}

function formatShortTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatShortDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function statusPillClass(tone: 'amber' | 'teal' | 'indigo' | 'emerald' | 'rose'): string {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'teal':
      return 'bg-cyan-50 text-cyan-800 border-cyan-200';
    case 'indigo':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'rose':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export const InAppHelpdesk: React.FC<InAppHelpdeskProps> = ({
  staffUser,
  platformOrigin,
}) => {
  const [open, setOpen] = useState(false);
  const [channelTab, setChannelTab] = useState<'live_chat' | 'email'>('live_chat');
  const [liveView, setLiveView] = useState<'history' | 'new' | 'chat'>('history');

  // Ticket list & active chat
  const [myTickets, setMyTickets] = useState<HelpdeskTicket[]>([]);
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<HelpdeskTicket | null>(null);
  const [messages, setMessages] = useState<HelpdeskMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // New live chat ticket form
  const [category, setCategory] = useState<HelpdeskCategory>('Teknis Aplikasi');
  const [initialMessage, setInitialMessage] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // CSAT
  const [csatRating, setCsatRating] = useState<number>(5);
  const [csatComment, setCsatComment] = useState('');
  const [submittingCsat, setSubmittingCsat] = useState(false);

  // Email complaint state
  const [emailCategory, setEmailCategory] = useState<HelpdeskCategory>('Teknis Aplikasi');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const userSessionToken = useMemo(
    () => `inapp_${sanitizeTokenSegment(staffUser.id)}`,
    [staffUser.id]
  );

  const roleLabel = useMemo(() => getRoleDisplayLabel(staffUser.role), [staffUser.role]);
  const regionInfo = useMemo(() => getUserRegionSummary(staffUser), [staffUser]);
  const senderContact = staffUser.email || staffUser.username || '-';

  // Subscribe real-time list of this user's own helpdesk tickets (bounded query)
  useEffect(() => {
    const q = query(
      collection(db, HELPDESK_COLLECTIONS.TICKETS),
      where('sessionToken', '==', userSessionToken),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: HelpdeskTicket[] = [];
        snap.forEach((docSnap) => {
          const raw = docSnap.data() as Record<string, unknown>;
          if (!raw) return;
          list.push({
            id: String(raw.id || docSnap.id),
            ticketNumber: String(raw.ticketNumber || docSnap.id),
            sessionToken: String(raw.sessionToken || userSessionToken),
            reporterName: String(raw.reporterName || staffUser.nama),
            reporterWhatsapp: String(raw.reporterWhatsapp || '-'),
            provinsi: String(raw.provinsi || ''),
            kota: String(raw.kota || regionInfo.kota),
            kecamatan: String(raw.kecamatan || regionInfo.kecamatan),
            category: (raw.category as HelpdeskCategory) || 'Aspirasi/Umum',
            priority: (raw.priority as HelpdeskTicket['priority']) || 'Normal',
            status: String(raw.status || 'OPEN').toUpperCase() as HelpdeskTicket['status'],
            tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
            initialMessage: String(raw.initialMessage || ''),
            lastMessagePreview: String(raw.lastMessagePreview || raw.initialMessage || ''),
            lastMessageSender:
              (raw.lastMessageSender as HelpdeskTicket['lastMessageSender']) || 'visitor',
            unreadByAgent: Number(raw.unreadByAgent || 0),
            unreadByVisitor: Number(raw.unreadByVisitor || 0),
            assignedAgentId:
              typeof raw.assignedAgentId === 'string' ? raw.assignedAgentId : null,
            assignedAgentName:
              typeof raw.assignedAgentName === 'string' ? raw.assignedAgentName : null,
            escalatedReason:
              typeof raw.escalatedReason === 'string' ? raw.escalatedReason : null,
            escalatedBy: typeof raw.escalatedBy === 'string' ? raw.escalatedBy : null,
            resolutionSummary:
              typeof raw.resolutionSummary === 'string' ? raw.resolutionSummary : null,
            csatRating: typeof raw.csatRating === 'number' ? raw.csatRating : null,
            csatComment: typeof raw.csatComment === 'string' ? raw.csatComment : null,
            createdAtMs: Number(raw.createdAtMs || Date.now()),
            firstResponseAtMs:
              typeof raw.firstResponseAtMs === 'number' ? raw.firstResponseAtMs : null,
            resolvedAtMs: typeof raw.resolvedAtMs === 'number' ? raw.resolvedAtMs : null,
            updatedAtMs: Number(raw.updatedAtMs || raw.createdAtMs || Date.now()),
          });
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setMyTickets(list);
      },
      (err) => {
        console.warn('[InAppHelpdesk] Ticket list listener error:', err);
      }
    );
    return () => unsub();
  }, [userSessionToken, staffUser.nama, regionInfo.kota, regionInfo.kecamatan]);

  // Subscribe active ticket & public messages when viewing chat
  useEffect(() => {
    if (!open || liveView !== 'chat' || !activeTicketId) return;
    const unsubTicket = subscribeSingleHelpdeskTicket(activeTicketId, (t) => {
      setActiveTicket(t);
      if (t && t.unreadByVisitor > 0) {
        markTicketRead(t.id, 'visitor').catch(() => {});
      }
    });
    const unsubMsgs = subscribeTicketMessages(activeTicketId, (list) => {
      setMessages(list.filter((m) => m.visibility !== 'internal_note'));
    });
    return () => {
      unsubTicket();
      unsubMsgs();
    };
  }, [open, liveView, activeTicketId]);

  useEffect(() => {
    if (open && liveView === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open, liveView]);

  const totalUnread = useMemo(
    () => myTickets.reduce((acc, t) => acc + (t.unreadByVisitor || 0), 0),
    [myTickets]
  );

  const handleOpenModal = () => {
    setFormError(null);
    setOpen(true);
    if (myTickets.length === 0) {
      setLiveView('new');
    } else if (liveView === 'new' && !activeTicketId) {
      setLiveView('history');
    }
  };

  const handleOpenTicket = (ticket: HelpdeskTicket) => {
    setActiveTicketId(ticket.id);
    setActiveTicket(ticket);
    setLiveView('chat');
    setFormError(null);
    if (ticket.unreadByVisitor > 0) {
      markTicketRead(ticket.id, 'visitor').catch(() => {});
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = initialMessage.trim();
    if (trimmed.length < 5) {
      setFormError('Mohon jelaskan kendala atau pertanyaan Anda minimal 5 karakter.');
      return;
    }

    setCreatingTicket(true);
    try {
      const contextPrefix = `[${platformOrigin}] ${staffUser.nama} (${roleLabel} • ${senderContact} • ${regionInfo.label})`;
      const fullMessage = `${contextPrefix}\n\n${trimmed}`.slice(0, 2000);

      const created = await createHelpdeskTicket({
        reporterName: staffUser.nama.slice(0, 120),
        reporterWhatsapp: (staffUser.noHp || staffUser.username || '-').slice(0, 30),
        kota: regionInfo.kota,
        kecamatan: regionInfo.kecamatan,
        category,
        initialMessage: fullMessage,
        sessionToken: userSessionToken,
      });

      setInitialMessage('');
      setActiveTicketId(created.id);
      setActiveTicket(created);
      setLiveView('chat');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim tiket ke Helpdesk. Silakan coba lagi.'
      );
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      await sendHelpdeskMessage({
        ticket: activeTicket,
        senderType: 'visitor',
        senderId: userSessionToken,
        senderName: staffUser.nama,
        visibility: 'public',
        text: replyText.trim(),
      });
      setReplyText('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengirim balasan.');
    } finally {
      setSendingReply(false);
    }
  };

  const handleSubmitCsat = async () => {
    if (!activeTicket || submittingCsat) return;
    setSubmittingCsat(true);
    try {
      await submitTicketCsat(activeTicket, csatRating, csatComment.trim());
      setCsatComment('');
    } finally {
      setSubmittingCsat(false);
    }
  };

  const composedEmailSubject = useMemo(() => {
    const cleanSub = emailSubject.trim() || `Laporan ${emailCategory}`;
    return `[${platformOrigin}] ${cleanSub} - ${staffUser.nama}`;
  }, [emailSubject, emailCategory, platformOrigin, staffUser.nama]);

  const composedEmailBody = useMemo(() => {
    return [
      'Halo Tim Helpdesk SWARAKU,',
      '',
      'Berikut rincian laporan / kendala saya:',
      `- Nama Lengkap : ${staffUser.nama}`,
      `- Email / User : ${senderContact}`,
      `- Role         : ${roleLabel}`,
      `- Wilayah      : ${regionInfo.label}`,
      `- Asal Platform: ${platformOrigin}`,
      `- Kategori     : ${emailCategory}`,
      '',
      'Isi Laporan:',
      emailBody.trim() || '(Mohon tuliskan detail kendala Anda di sini)',
      '',
      'Terima kasih.',
    ].join('\n');
  }, [
    staffUser.nama,
    senderContact,
    roleLabel,
    regionInfo.label,
    platformOrigin,
    emailCategory,
    emailBody,
  ]);

  const mailtoHref = useMemo(() => {
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
      composedEmailSubject
    )}&body=${encodeURIComponent(composedEmailBody)}`;
  }, [composedEmailSubject, composedEmailBody]);

  const handleCopyEmailBody = async () => {
    try {
      const fullText = `Kepada: ${SUPPORT_EMAIL}\nSubjek: ${composedEmailSubject}\n\n${composedEmailBody}`;
      await navigator.clipboard.writeText(fullText);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <>
      {/* Floating Helpdesk Button (clear of mobile bottom nav & primary buttons) */}
      <button
        type="button"
        onClick={handleOpenModal}
        aria-label="Buka Layanan Helpdesk"
        className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 h-12 px-4 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-900/20 flex items-center gap-2 text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer"
      >
        <Headphones className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">Layanan Helpdesk</span>
        <span className="sm:hidden">Bantuan</span>
        {totalUnread > 0 && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold font-mono tabular-nums flex items-center justify-center">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>

      {/* Modal / Panel */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[88vh] sm:max-h-[82vh] bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                    Layanan Helpdesk
                  </h2>
                  <p className="text-[11px] text-indigo-100 truncate">
                    {platformOrigin}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup Layanan Helpdesk"
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Auto-Filled Sender Identity Summary */}
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
              <span className="font-bold text-slate-800">{staffUser.nama}</span>
              <span>{roleLabel}</span>
              <span className="truncate max-w-[180px]">{senderContact}</span>
              <span className="truncate max-w-[200px]">{regionInfo.label}</span>
            </div>

            {/* 2 Channel Tabs */}
            <div className="px-4 pt-3 pb-2 bg-white border-b border-slate-100 shrink-0">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                <button
                  type="button"
                  onClick={() => setChannelTab('live_chat')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    channelTab === 'live_chat'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Live Chat Helpdesk</span>
                  {totalUnread > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono tabular-nums leading-none">
                      {totalUnread}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setChannelTab('email')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    channelTab === 'email'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Kirim Email Bantuan</span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
              {channelTab === 'live_chat' ? (
                liveView === 'chat' && activeTicket ? (
                  /* LIVE CHAT ROOM */
                  <div className="flex-1 flex flex-col min-h-[340px]">
                    <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setLiveView('history')}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-indigo-700 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Riwayat</span>
                      </button>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-mono font-bold text-slate-700 truncate">
                          {activeTicket.ticketNumber}
                        </span>
                        {(() => {
                          const meta = getVisitorStatusLabel(activeTicket);
                          return (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${statusPillClass(
                                meta.tone
                              )}`}
                            >
                              {meta.label}
                            </span>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/70">
                      {messages.map((msg) => {
                        if (msg.senderType === 'system' || msg.visibility === 'system') {
                          return (
                            <div
                              key={msg.id}
                              className="text-center text-[11px] text-slate-500 bg-white border border-slate-200 rounded-xl px-3 py-2"
                            >
                              {msg.text}
                            </div>
                          );
                        }
                        const isMe = msg.senderType === 'visitor';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                                isMe
                                  ? 'bg-indigo-600 text-white rounded-br-sm'
                                  : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                              }`}
                            >
                              {!isMe && (
                                <p className="text-[10px] font-bold text-indigo-600 mb-1">
                                  {msg.senderName}
                                </p>
                              )}
                              <p>{msg.text}</p>
                            </div>
                            <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                              {formatShortTime(msg.createdAtMs)}
                            </span>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>

                    {activeTicket.status === 'RESOLVED' ? (
                      <div className="p-4 bg-white border-t border-slate-200 space-y-3 shrink-0">
                        {activeTicket.csatRating ? (
                          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              Terima kasih atas penilaian {activeTicket.csatRating}/5 bintang.
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-slate-800">
                              Tiket telah selesai. Beri penilaian layanan kami:
                            </p>
                            <div className="flex items-center gap-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => setCsatRating(star)}
                                  className="p-1 cursor-pointer"
                                  aria-label={`${star} bintang`}
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      star <= csatRating
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-slate-300'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                            <input
                              type="text"
                              value={csatComment}
                              onChange={(e) => setCsatComment(e.target.value)}
                              placeholder="Komentar singkat (opsional)"
                              className="w-full min-h-[38px] px-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
                            />
                            <button
                              type="button"
                              onClick={handleSubmitCsat}
                              disabled={submittingCsat}
                              className="w-full min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                            >
                              {submittingCsat ? 'Menyimpan...' : 'Kirim Penilaian'}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <form
                        onSubmit={handleSendReply}
                        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
                      >
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Tulis balasan ke Agent..."
                          className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                        />
                        <button
                          type="submit"
                          disabled={sendingReply || !replyText.trim()}
                          aria-label="Kirim balasan"
                          className="w-11 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          {sendingReply ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                      </form>
                    )}
                  </div>
                ) : liveView === 'new' ? (
                  /* NEW TICKET FORM */
                  <form onSubmit={handleCreateTicket} className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Buat Tiket Live Chat Baru
                      </h3>
                      {myTickets.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setLiveView('history')}
                          className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Lihat Riwayat ({myTickets.length})
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed">
                      Identitas akun Anda ({staffUser.nama}, {roleLabel}, {regionInfo.label}) dan asal platform{' '}
                      <span className="font-semibold text-slate-700">{platformOrigin}</span>{' '}
                      akan disertakan otomatis ke antrean Agent.
                    </p>

                    {formError && (
                      <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                        {formError}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Kategori Kendala
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as HelpdeskCategory)}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                      >
                        {HELPDESK_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700">
                        Pesan / Uraian Kendala
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={initialMessage}
                        onChange={(e) => setInitialMessage(e.target.value)}
                        placeholder="Jelaskan kendala yang Anda alami agar tim Helpdesk dapat membantu lebih cepat..."
                        className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50/70 text-xs sm:text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={creatingTicket}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {creatingTicket ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>
                        {creatingTicket ? 'Mengirim Tiket...' : 'Mulai Live Chat Helpdesk'}
                      </span>
                    </button>
                  </form>
                ) : (
                  /* TICKET HISTORY LIST */
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Riwayat Tiket Saya ({myTickets.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setFormError(null);
                          setLiveView('new');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tiket Baru</span>
                      </button>
                    </div>

                    {myTickets.length === 0 ? (
                      <div className="py-10 text-center space-y-2">
                        <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                        <p className="text-xs font-semibold text-slate-600">
                          Belum ada tiket bantuan yang Anda kirim.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {myTickets.map((t) => {
                          const meta = getVisitorStatusLabel(t);
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => handleOpenTicket(t)}
                              className="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 hover:border-indigo-200 text-left space-y-1.5 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-mono font-bold text-slate-700">
                                  {t.ticketNumber}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {t.unreadByVisitor > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold">
                                      {t.unreadByVisitor} Baru
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusPillClass(
                                      meta.tone
                                    )}`}
                                  >
                                    {meta.label}
                                  </span>
                                </div>
                              </div>
                              <p className="text-xs text-slate-800 line-clamp-2 font-medium">
                                {t.lastMessagePreview || t.initialMessage}
                              </p>
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span>{t.category}</span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3 h-3" />
                                  {formatShortDate(t.updatedAtMs)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )
              ) : (
                /* EMAIL BANTUAN TAB */
                <div className="p-5 space-y-4">
                  <div className="rounded-2xl bg-indigo-50/70 border border-indigo-100 p-3.5 space-y-1">
                    <p className="text-[11px] font-bold text-indigo-900">
                      Tujuan Email Layanan Resmi
                    </p>
                    <p className="text-sm font-mono font-bold text-indigo-700 select-all">
                      {SUPPORT_EMAIL}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Identitas pengirim dan asal platform ({platformOrigin}) sudah disiapkan otomatis di isi email.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Kategori Pengaduan
                    </label>
                    <select
                      value={emailCategory}
                      onChange={(e) => setEmailCategory(e.target.value as HelpdeskCategory)}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    >
                      {HELPDESK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Subjek Email
                    </label>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Contoh: Kendala sinkronisasi data wilayah"
                      className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-slate-50/70 text-xs sm:text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Isi Pesan / Laporan
                    </label>
                    <textarea
                      rows={4}
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      placeholder="Tuliskan kronologi atau kendala yang Anda temui..."
                      className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50/70 text-xs sm:text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <a
                      href={mailtoHref}
                      className="min-h-[44px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      <span>Kirim Email Bantuan</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmailBody}
                      className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {copiedEmail ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{copiedEmail ? 'Tersalin!' : 'Salin Format Email'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
