import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Star,
  CheckCircle2,
  Clock,
  Headphones,
  Plus,
  Minimize2,
  MapPin,
  AlertCircle,
  Mail,
  Copy,
  Check,
  ChevronLeft,
} from 'lucide-react';
import {
  getKotaNames,
  getKecamatanByKota,
} from '../data/wilayahIndonesia';
import {
  HELPDESK_CATEGORIES,
  HELPDESK_SUPPORT_EMAIL,
  VISITOR_SESSION_STORAGE_KEY,
  type HelpdeskCategory,
  type HelpdeskMessage,
  type HelpdeskTicket,
  type VisitorChatSession,
} from './types';
import {
  createEmailHelpdeskTicket,
  createHelpdeskTicket,
  getVisitorStatusLabel,
  markTicketRead,
  sendHelpdeskMessage,
  submitTicketCsat,
  subscribeSingleHelpdeskTicket,
  subscribeTicketMessages,
} from './helpdeskService';

export interface WebsiteLiveChatPrefill {
  nama?: string;
  whatsapp?: string;
  kota?: string;
  kecamatan?: string;
}

interface WebsiteLiveChatWidgetProps {
  prefill?: WebsiteLiveChatPrefill;
}

function readStoredVisitorSession(): VisitorChatSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(VISITOR_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VisitorChatSession;
    if (parsed && parsed.ticketId && parsed.sessionToken) return parsed;
    return null;
  } catch {
    return null;
  }
}

function saveStoredVisitorSession(session: VisitorChatSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      localStorage.removeItem(VISITOR_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(VISITOR_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function formatMessageTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const WebsiteLiveChatWidget: React.FC<WebsiteLiveChatWidgetProps> = ({
  prefill,
}) => {
  const kotaList = useMemo(() => getKotaNames(), []);

  const [activePanel, setActivePanel] = useState<'closed' | 'menu' | 'chat' | 'email'>('closed');
  const isChatOpen = activePanel === 'chat';
  const isAnyPanelOpen = activePanel !== 'closed';
  const [session, setSession] = useState<VisitorChatSession | null>(() =>
    readStoredVisitorSession()
  );
  const [ticket, setTicket] = useState<HelpdeskTicket | null>(null);
  const [messages, setMessages] = useState<HelpdeskMessage[]>([]);

  // Pre-chat form state
  const [reporterName, setReporterName] = useState(prefill?.nama || '');
  const [reporterWhatsapp, setReporterWhatsapp] = useState(prefill?.whatsapp || '');
  const [selectedKota, setSelectedKota] = useState(() => {
    if (prefill?.kota && kotaList.includes(prefill.kota)) return prefill.kota;
    return kotaList[0] || 'Jakarta Selatan';
  });
  const kecamatanOptions = useMemo(
    () => getKecamatanByKota(selectedKota),
    [selectedKota]
  );
  const [selectedKecamatan, setSelectedKecamatan] = useState(() => {
    const firstCity = prefill?.kota && kotaList.includes(prefill.kota) ? prefill.kota : kotaList[0] || 'Jakarta Selatan';
    const kecs = getKecamatanByKota(firstCity);
    if (prefill?.kecamatan && kecs.includes(prefill.kecamatan)) return prefill.kecamatan;
    return kecs[0] || '';
  });
  const [category, setCategory] = useState<HelpdeskCategory>('Teknis Aplikasi');
  const [initialMessage, setInitialMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active chat composer state
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  // CSAT state
  const [csatStars, setCsatStars] = useState<number>(0);
  const [csatHover, setCsatHover] = useState<number>(0);
  const [csatComment, setCsatComment] = useState('');
  const [isSubmittingCsat, setIsSubmittingCsat] = useState(false);

  // Email form state
  const [emailName, setEmailName] = useState(prefill?.nama || '');
  const [emailAddress, setEmailAddress] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState<{
    ticketNumber: string;
    senderEmail: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Sync prefill if user profile becomes available and fields are still empty
  useEffect(() => {
    if (!prefill) return;
    if (prefill.nama && !reporterName) setReporterName(prefill.nama);
    if (prefill.nama && !emailName) setEmailName(prefill.nama);
    if (prefill.whatsapp && !reporterWhatsapp) setReporterWhatsapp(prefill.whatsapp);
    if (prefill.kota && kotaList.includes(prefill.kota)) {
      setSelectedKota(prefill.kota);
      const kecs = getKecamatanByKota(prefill.kota);
      if (prefill.kecamatan && kecs.includes(prefill.kecamatan)) {
        setSelectedKecamatan(prefill.kecamatan);
      }
    }
  }, [prefill, kotaList, reporterName, reporterWhatsapp, emailName]);

  // Keep kecamatan synced when kota changes
  useEffect(() => {
    if (kecamatanOptions.length > 0 && !kecamatanOptions.includes(selectedKecamatan)) {
      setSelectedKecamatan(kecamatanOptions[0]);
    }
  }, [kecamatanOptions, selectedKecamatan]);

  // Real-time Firestore subscriptions for active visitor session
  useEffect(() => {
    if (!session?.ticketId) {
      setTicket(null);
      setMessages([]);
      return;
    }

    const unsubTicket = subscribeSingleHelpdeskTicket(session.ticketId, (nextTicket) => {
      if (!nextTicket) {
        // Ticket was deleted or not found
        setTicket(null);
        return;
      }
      setTicket(nextTicket);
    });

    const unsubMessages = subscribeTicketMessages(session.ticketId, (allMsgs) => {
      // STRICT VISITOR FILTER: Never display internal_note messages to Website visitors
      const publicOnly = allMsgs.filter((m) => m.visibility !== 'internal_note');
      setMessages(publicOnly);
    });

    return () => {
      unsubTicket();
      unsubMessages();
    };
  }, [session?.ticketId]);

  // Auto-scroll on new messages & mark read when Live Chat window is open
  useEffect(() => {
    if (isChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      if (ticket && ticket.unreadByVisitor > 0) {
        markTicketRead(ticket.id, 'visitor');
      }
    }
  }, [messages.length, isChatOpen, ticket]);

  const handleStartTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = reporterName.trim();
    const cleanWa = reporterWhatsapp.trim();
    const cleanMsg = initialMessage.trim();

    if (cleanName.length < 2) {
      setFormError('Mohon masukkan Nama Lengkap minimal 2 karakter.');
      return;
    }
    if (cleanWa.replace(/\D/g, '').length < 8) {
      setFormError('Mohon masukkan Nomor WhatsApp yang valid.');
      return;
    }
    if (!selectedKota || !selectedKecamatan) {
      setFormError('Mohon pilih Kota dan Kecamatan.');
      return;
    }
    if (!cleanMsg) {
      setFormError('Mohon tuliskan pesan atau kendala Anda.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createHelpdeskTicket({
        reporterName: cleanName,
        reporterWhatsapp: cleanWa,
        kota: selectedKota,
        kecamatan: selectedKecamatan,
        category,
        initialMessage: cleanMsg,
      });

      const nextSession: VisitorChatSession = {
        ticketId: created.id,
        ticketNumber: created.ticketNumber,
        sessionToken: created.sessionToken,
        reporterName: created.reporterName,
        reporterWhatsapp: created.reporterWhatsapp,
        kota: created.kota,
        kecamatan: created.kecamatan,
      };
      saveStoredVisitorSession(nextSession);
      setSession(nextSession);
      setTicket(created);
      setInitialMessage('');
    } catch (err) {
      console.error('[WebsiteLiveChat] Failed creating ticket:', err);
      setFormError('Gagal memulai sesi chat. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !session || ticket.status === 'RESOLVED') return;
    const trimmed = replyText.trim();
    if (!trimmed || isSendingReply) return;

    setIsSendingReply(true);
    try {
      await sendHelpdeskMessage({
        ticket,
        senderType: 'visitor',
        senderId: session.sessionToken,
        senderName: session.reporterName,
        visibility: 'public',
        text: trimmed,
      });
      setReplyText('');
    } catch (err) {
      console.error('[WebsiteLiveChat] Failed sending reply:', err);
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleSubmitCsat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || csatStars < 1 || isSubmittingCsat) return;
    setIsSubmittingCsat(true);
    try {
      await submitTicketCsat(ticket, csatStars, csatComment);
    } catch (err) {
      console.error('[WebsiteLiveChat] Failed submitting CSAT:', err);
    } finally {
      setIsSubmittingCsat(false);
    }
  };

  const handleCreateNewTicket = () => {
    saveStoredVisitorSession(null);
    setSession(null);
    setTicket(null);
    setMessages([]);
    setCsatStars(0);
    setCsatHover(0);
    setCsatComment('');
    setReplyText('');
    setFormError(null);
  };

  const handleCopySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(HELPDESK_SUPPORT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = HELPDESK_SUPPORT_EMAIL;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2500);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleSubmitEmailTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    const cleanName = emailName.trim();
    const cleanEmail = emailAddress.trim().toLowerCase();
    const cleanSubject = emailSubject.trim();
    const cleanMsg = emailMessage.trim();

    if (cleanName.length < 2) {
      setEmailError('Mohon masukkan Nama Lengkap minimal 2 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailError('Mohon masukkan alamat Email yang valid.');
      return;
    }
    if (cleanSubject.length < 3) {
      setEmailError('Mohon masukkan Subjek pesan minimal 3 karakter.');
      return;
    }
    if (cleanMsg.length < 5) {
      setEmailError('Mohon tuliskan isi pesan Anda.');
      return;
    }

    setIsSubmittingEmail(true);
    try {
      const created = await createEmailHelpdeskTicket({
        senderName: cleanName,
        senderEmail: cleanEmail,
        subject: cleanSubject,
        message: cleanMsg,
      });
      setEmailSuccess({
        ticketNumber: created.ticketNumber,
        senderEmail: cleanEmail,
      });
      setEmailSubject('');
      setEmailMessage('');
    } catch (err) {
      console.error('[WebsiteEmailForm] Failed submitting email ticket:', err);
      setEmailError('Gagal mengirim pesan email. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  const handleResetEmailForm = () => {
    setEmailSuccess(null);
    setEmailError(null);
    setEmailSubject('');
    setEmailMessage('');
  };

  const unreadCount = !isChatOpen && ticket ? ticket.unreadByVisitor || 0 : 0;
  const statusInfo = ticket ? getVisitorStatusLabel(ticket) : null;

  const statusTextColor =
    statusInfo?.tone === 'emerald'
      ? 'text-emerald-700'
      : statusInfo?.tone === 'teal'
      ? 'text-teal-700'
      : statusInfo?.tone === 'indigo'
      ? 'text-indigo-700'
      : statusInfo?.tone === 'rose'
      ? 'text-rose-700'
      : 'text-amber-700';

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end font-sans">
      {/* Multi-Channel Launcher Menu ("Hubungi Kami") */}
      {activePanel === 'menu' && (
        <div
          role="menu"
          aria-label="Pilihan kanal Hubungi Kami SWARAKU"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[310px] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl overflow-hidden"
        >
          <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 leading-tight">
                Hubungi Kami
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih kanal bantuan resmi SWARAKU
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePanel('closed')}
              aria-label="Tutup menu Hubungi Kami"
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-2.5 space-y-2">
            <button
              type="button"
              role="menuitem"
              onClick={() => setActivePanel('chat')}
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-teal-300 hover:bg-teal-50/50 text-left flex items-center gap-3 transition-colors cursor-pointer group"
            >
              <span className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-teal-800">
                    Live Chat
                  </span>
                  {unreadCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold font-mono tabular-nums flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  Chat langsung dengan Agent Helpdesk
                </p>
              </div>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setEmailError(null);
                setActivePanel('email');
              }}
              className="w-full p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-left flex items-center gap-3 transition-colors cursor-pointer group"
            >
              <span className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-800 block">
                  Kirim Email
                </span>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {HELPDESK_SUPPORT_EMAIL}
                </p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Compact Kirim Email Modal Panel (Clean Light Mode) */}
      {activePanel === 'email' && (
        <div
          role="dialog"
          aria-label="Kirim Email ke Helpdesk SWARAKU"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[min(640px,calc(100vh-6rem))] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActivePanel('menu')}
                aria-label="Kembali ke pilihan kanal"
                className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                  Kirim Email Helpdesk
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  Balasan dikirim langsung ke email Anda
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActivePanel('closed')}
              aria-label="Tutup form Kirim Email"
              className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Direct Email Copy Strip */}
          <div className="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-indigo-700 block leading-tight">
                Alamat Email Langsung
              </span>
              <span className="text-xs font-mono font-semibold text-indigo-950 truncate block">
                {HELPDESK_SUPPORT_EMAIL}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopySupportEmail}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-100/70 border border-indigo-200 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </>
              )}
            </button>
          </div>

          {/* Body: Success Notification OR Email Form */}
          {emailSuccess ? (
            <div className="p-5 bg-slate-50/50 space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-slate-900">
                  Pesan Email Berhasil Dikirim
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Pesan Anda telah masuk ke tim Helpdesk SWARAKU dengan nomor tiket{' '}
                  <span className="font-mono font-bold text-slate-900">
                    {emailSuccess.ticketNumber}
                  </span>
                  . Balasan dari agen akan dikirim langsung ke email{' '}
                  <span className="font-semibold text-indigo-700 break-all">
                    {emailSuccess.senderEmail}
                  </span>
                  .
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResetEmailForm}
                  className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Kirim Email Lain
                </button>
                <button
                  type="button"
                  onClick={() => setActivePanel('closed')}
                  className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitEmailTicket}
              className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/60"
            >
              {emailError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{emailError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nama <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={emailName}
                  onChange={(e) => setEmailName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Email Pengirim <span className="text-rose-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Subjek <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Judul singkat pertanyaan atau laporan Anda"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Pesan <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  maxLength={2000}
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  placeholder="Tuliskan pesan atau kendala Anda secara lengkap..."
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingEmail}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmittingEmail ? 'Mengirim Email...' : 'Kirim Email'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Expanded Live Chat Window (Clean Light Mode) */}
      {isChatOpen && (
        <div
          role="dialog"
          aria-label="Live Chat Helpdesk SWARAKU"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[min(620px,calc(100vh-6rem))] bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActivePanel('menu')}
                aria-label="Kembali ke pilihan kanal"
                className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                  Helpdesk Live Chat
                </h3>
                {ticket && statusInfo ? (
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    <span className="font-mono tabular-nums font-semibold text-slate-700">
                      {ticket.ticketNumber}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-semibold ${statusTextColor}`}>
                      {statusInfo.label}
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    Layanan Bantuan Resmi SWARAKU
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActivePanel('closed')}
              aria-label="Tutup jendela Live Chat"
              className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Body: Pre-Chat Form OR Active Ticket Chat */}
          {!session || !ticket ? (
            <form
              onSubmit={handleStartTicket}
              className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/60"
            >
              <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 leading-relaxed">
                Sampaikan kendala aplikasi, pendaftaran akun, atau pertanyaan Anda. Sistem akan menerbitkan nomor tiket otomatis dan menghubungkan Anda dengan Agent wilayah.
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Lengkap <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp <span className="text-rose-600">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={30}
                  value={reporterWhatsapp}
                  onChange={(e) => setReporterWhatsapp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Kota / Kab. <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={selectedKota}
                    onChange={(e) => setSelectedKota(e.target.value)}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {kotaList.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Kecamatan <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={selectedKecamatan}
                    onChange={(e) => setSelectedKecamatan(e.target.value)}
                    className="w-full px-2.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {kecamatanOptions.map((kc) => (
                      <option key={kc} value={kc}>
                        {kc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Kategori Kendala <span className="text-rose-600">*</span>
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HelpdeskCategory)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {HELPDESK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Pesan Awal <span className="text-rose-600">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={2000}
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  placeholder="Jelaskan kendala atau pertanyaan Anda secara singkat..."
                  className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Membuat Tiket...' : 'Mulai Live Chat'}</span>
              </button>
            </form>
          ) : (
            <>
              {/* Compact Ticket Info Strip */}
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {ticket.kecamatan}, {ticket.kota}
                  </span>
                </div>
                <span className="text-slate-500 shrink-0">{ticket.category}</span>
              </div>

              {/* Real-Time Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                {messages.map((msg) => {
                  if (msg.visibility === 'system' || msg.senderType === 'system') {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-[90%] px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-600 text-center leading-relaxed">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  const isVisitor = msg.senderType === 'visitor';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[11px] text-slate-500 mb-1 px-1">
                        {isVisitor ? 'Anda' : msg.senderName} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatMessageTime(msg.createdAtMs)}
                        </span>
                      </span>
                      <div
                        className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isVisitor
                            ? 'bg-teal-700 text-white rounded-br-sm'
                            : 'bg-white text-slate-900 border border-slate-200 rounded-bl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}

                {/* CSAT Rating Card when Ticket is RESOLVED */}
                {ticket.status === 'RESOLVED' && (
                  <div className="mt-4 p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                    {ticket.csatRating ? (
                      <div className="text-center space-y-1.5">
                        <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <p className="text-sm font-bold text-slate-900">
                          Terima kasih atas penilaian Anda
                        </p>
                        <div className="flex items-center justify-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= (ticket.csatRating || 0)
                                  ? 'text-amber-500 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                        {ticket.csatComment && (
                          <p className="text-xs text-slate-600 italic">
                            &ldquo;{ticket.csatComment}&rdquo;
                          </p>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleSubmitCsat} className="space-y-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            Bagaimana pelayanan Agent kami?
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Beri penilaian 1 sampai 5 bintang untuk tiket{' '}
                            <span className="font-mono tabular-nums">{ticket.ticketNumber}</span>.
                          </p>
                        </div>

                        <div className="flex items-center justify-center gap-2 py-1">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= (csatHover || csatStars);
                            return (
                              <button
                                key={star}
                                type="button"
                                onMouseEnter={() => setCsatHover(star)}
                                onMouseLeave={() => setCsatHover(0)}
                                onClick={() => setCsatStars(star)}
                                aria-label={`Beri ${star} bintang`}
                                className="p-1.5 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <Star
                                  className={`w-7 h-7 transition-colors ${
                                    active
                                      ? 'text-amber-500 fill-amber-400'
                                      : 'text-slate-300'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>

                        <textarea
                          rows={2}
                          maxLength={600}
                          value={csatComment}
                          onChange={(e) => setCsatComment(e.target.value)}
                          placeholder="Tulis komentar atau saran (opsional)..."
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600 resize-none"
                        />

                        <button
                          type="submit"
                          disabled={csatStars < 1 || isSubmittingCsat}
                          className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {isSubmittingCsat ? 'Mengirim Penilaian...' : 'Kirim Penilaian'}
                        </button>
                      </form>
                    )}

                    <button
                      type="button"
                      onClick={handleCreateNewTicket}
                      className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Buat Tiket Baru</span>
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Footer Composer (Locked when RESOLVED) */}
              {ticket.status === 'RESOLVED' ? (
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-500 shrink-0">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    Tiket ini telah selesai dan ditutup.
                  </span>
                  <button
                    type="button"
                    onClick={handleCreateNewTicket}
                    className="text-teal-700 hover:text-teal-800 font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Tiket Baru
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSendReply}
                  className="p-3 bg-white border-t border-slate-200 flex items-end gap-2 shrink-0"
                >
                  <input
                    type="text"
                    maxLength={2000}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Ketik balasan Anda..."
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || isSendingReply}
                    aria-label="Kirim pesan"
                    className="min-h-[42px] min-w-[42px] px-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* Clean Light Mode Multi-Channel Floating Action Button ("Hubungi Kami") */}
      <button
        type="button"
        onClick={() => setActivePanel((prev) => (prev === 'closed' ? 'menu' : 'closed'))}
        aria-label={isAnyPanelOpen ? 'Tutup Hubungi Kami' : 'Buka menu Hubungi Kami'}
        className="relative min-h-[52px] px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 shadow-lg hover:shadow-xl flex items-center gap-2.5 transition-all cursor-pointer"
      >
        <span className="w-8 h-8 rounded-full bg-teal-700 text-white flex items-center justify-center shrink-0">
          {isAnyPanelOpen ? <X className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
        </span>
        <span className="text-sm font-semibold text-slate-900 whitespace-nowrap pr-1">
          {isAnyPanelOpen ? 'Tutup' : 'Hubungi Kami'}
        </span>
        {unreadCount > 0 && (
          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-bold font-mono tabular-nums flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
};
