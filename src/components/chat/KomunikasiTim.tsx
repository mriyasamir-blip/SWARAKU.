import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Loader2,
  MapPin,
  MessageSquareText,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { UserAccount } from '../../types/vore';
import {
  buildInternalChatId,
  formatChatWilayah,
  getAllowedContactsForUser,
  getChatRoleLabel,
  getChatRoleTier,
  getChatUserId,
  getPeerIdFromThread,
  markInternalChatRead,
  normalizeChatEmail,
  sendInternalChatMessage,
  subscribeInternalChatMessages,
  type ChatRoleTier,
  type InternalChatMessage,
  type InternalChatThread,
} from '../../services/internalChatService';

interface KomunikasiTimProps {
  currentUser: UserAccount;
  allUsers: UserAccount[];
  threads: InternalChatThread[];
  onNotify?: (msg: string) => void;
}

interface UnifiedContactItem {
  targetId: string;
  email?: string;
  nama: string;
  role: string;
  roleLabel: string;
  roleTier: ChatRoleTier;
  wilayahLabel: string;
  thread: InternalChatThread | null;
  chatId: string;
  unreadCount: number;
  lastMessageText: string;
  lastMessageAtMs: number;
  isInboxOnlyFromSuperadmin: boolean;
}

function roleBadgeClass(tier: ChatRoleTier): string {
  switch (tier) {
    case 'superadmin':
      return 'bg-[#0B1E4A] text-amber-200 border-[#0B1E4A]';
    case 'admin':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'tim_support':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'korwil':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'korcam':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'relawan':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

function formatMessageTime(ms: number): string {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatThreadTime(ms: number): string {
  if (!ms) return '';
  try {
    const d = new Date(ms);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
  } catch {
    return '';
  }
}

function getHierarchyScopeHint(roleTier: ChatRoleTier): string {
  switch (roleTier) {
    case 'relawan':
      return 'Jalur komunikasi: hanya dengan Korcam di kecamatan Anda.';
    case 'korcam':
      return 'Jalur komunikasi: Korwil wilayah Anda & seluruh Relawan kecamatan Anda.';
    case 'korwil':
      return 'Jalur komunikasi: Admin, Superadmin, dan seluruh Korcam wilayah Anda.';
    case 'tim_support':
      return 'Jalur komunikasi: koordinasi langsung dengan seluruh kontak tim Anda.';
    case 'admin':
      return 'Jalur komunikasi: Korwil, sesama Admin, dan Superadmin.';
    case 'superadmin':
      return 'Jalur komunikasi: Admin, Korwil, dan Korcam (tanpa akses langsung ke Relawan).';
    default:
      return 'Komunikasi internal berjenjang SWARAKU.';
  }
}

function getInitials(name: string): string {
  const parts = String(name || 'T').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const KomunikasiTim: React.FC<KomunikasiTimProps> = ({
  currentUser,
  allUsers,
  threads,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [messages, setMessages] = useState<InternalChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUserId = useMemo(() => getChatUserId(currentUser), [currentUser]);
  const currentUserEmail = useMemo(
    () => normalizeChatEmail(currentUser.email),
    [currentUser.email]
  );

  const currentTier = useMemo(
    () => getChatRoleTier(currentUser.role),
    [currentUser.role]
  );

  // Merge strictly-allowed directory contacts + ALL valid active inbox threads containing currentUser
  const unifiedContacts = useMemo<UnifiedContactItem[]>(() => {
    const allowedUsers = getAllowedContactsForUser(currentUser, allUsers);
    const map = new Map<string, UnifiedContactItem>();

    // Index existing threads by peer ID AND peer email
    const threadByPeer = new Map<string, InternalChatThread>();
    const threadByEmail = new Map<string, InternalChatThread>();
    threads.forEach((t) => {
      const peerId = getPeerIdFromThread(t, currentUserId, currentUserEmail);
      if (peerId) {
        threadByPeer.set(peerId, t);
      }
      if (Array.isArray(t.participantEmails)) {
        t.participantEmails.forEach((em) => {
          const clean = normalizeChatEmail(em);
          if (clean && clean !== currentUserEmail) {
            threadByEmail.set(clean, t);
          }
        });
      }
    });

    const getUnreadForMe = (t: InternalChatThread | null): number => {
      if (!t) return 0;
      const direct = Number(t.unreadCounts?.[currentUserId]) || 0;
      if (direct > 0) return direct;
      if (currentUserEmail && Array.isArray(t.participantEmails)) {
        const ids = Array.isArray(t.participants) && t.participants.length === 2
          ? t.participants
          : t.participantIds;
        const myIdx = t.participantEmails.findIndex(
          (em) => normalizeChatEmail(em) === currentUserEmail
        );
        if (myIdx !== -1 && ids[myIdx] && ids[myIdx] !== currentUserId) {
          return Number(t.unreadCounts?.[ids[myIdx]]) || 0;
        }
      }
      return 0;
    };

    const matchedThreadIds = new Set<string>();

    // 1. Add strictly allowed contacts (Admin, Superadmin, Korcam for Korwil, etc.)
    allowedUsers.forEach((u) => {
      const uId = getChatUserId(u);
      const uEmail = normalizeChatEmail(u.email);
      const thread =
        threadByPeer.get(uId) || (uEmail ? threadByEmail.get(uEmail) : undefined) || null;
      if (thread) matchedThreadIds.add(thread.id);

      const tier = getChatRoleTier(u.role);
      map.set(uId, {
        targetId: uId,
        email: u.email,
        nama: u.nama || u.username || 'Pengguna',
        role: u.role,
        roleLabel: getChatRoleLabel(u.role),
        roleTier: tier,
        wilayahLabel: formatChatWilayah(u),
        thread,
        chatId: thread?.id || buildInternalChatId(currentUserId, uId),
        unreadCount: getUnreadForMe(thread),
        lastMessageText: thread?.lastMessageText || '',
        lastMessageAtMs: Number(thread?.lastMessageAtMs || thread?.updatedAtMs || 0),
        isInboxOnlyFromSuperadmin: false,
      });
    });

    // 2. Always include ANY incoming Firestore thread containing currentUser so Admin/Superadmin messages are NEVER hidden
    threads.forEach((t) => {
      if (matchedThreadIds.has(t.id)) return;
      const peerId = getPeerIdFromThread(t, currentUserId, currentUserEmail);
      if (!peerId || map.has(peerId)) return;

      const peerEmail = Array.isArray(t.participantEmails)
        ? t.participantEmails.find((em) => normalizeChatEmail(em) !== currentUserEmail)
        : undefined;
      const matchedUser =
        allUsers.find((u) => getChatUserId(u) === peerId) ||
        (peerEmail
          ? allUsers.find((u) => normalizeChatEmail(u.email) === normalizeChatEmail(peerEmail))
          : undefined);

      const peerRole = matchedUser?.role || t.participantRoles?.[peerId] || '';
      const peerTier = getChatRoleTier(peerRole);

      // Keep hard block against direct Superadmin/Admin/Korwil <-> Relawan
      if (
        ((currentTier === 'superadmin' || currentTier === 'admin' || currentTier === 'korwil') &&
          peerTier === 'relawan') ||
        (currentTier === 'relawan' &&
          (peerTier === 'superadmin' || peerTier === 'admin' || peerTier === 'korwil'))
      ) {
        return;
      }

      const isSuperadminToKorcamInbox =
        currentTier === 'korcam' &&
        peerTier === 'superadmin' &&
        t.initiatedByUid === peerId;

      map.set(peerId, {
        targetId: peerId,
        email: matchedUser?.email || peerEmail,
        nama: matchedUser?.nama || t.participantNames?.[peerId] || 'Tim SWARAKU',
        role: peerRole,
        roleLabel: getChatRoleLabel(peerRole),
        roleTier: peerTier,
        wilayahLabel: matchedUser
          ? formatChatWilayah(matchedUser)
          : t.participantWilayah?.[peerId] || 'Nasional',
        thread: t,
        chatId: t.id,
        unreadCount: getUnreadForMe(t),
        lastMessageText: t.lastMessageText || '',
        lastMessageAtMs: Number(t.lastMessageAtMs || t.updatedAtMs || 0),
        isInboxOnlyFromSuperadmin: isSuperadminToKorcamInbox,
      });
    });

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
      if (b.unreadCount > 0 && a.unreadCount === 0) return 1;
      if (a.lastMessageAtMs !== b.lastMessageAtMs) {
        return b.lastMessageAtMs - a.lastMessageAtMs;
      }
      return a.nama.localeCompare(b.nama);
    });
    return list;
  }, [currentUser, currentUserId, currentUserEmail, allUsers, threads, currentTier]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return unifiedContacts;
    return unifiedContacts.filter(
      (c) =>
        c.nama.toLowerCase().includes(q) ||
        c.roleLabel.toLowerCase().includes(q) ||
        c.wilayahLabel.toLowerCase().includes(q)
    );
  }, [unifiedContacts, searchQuery]);

  const selectedContact = useMemo(
    () => unifiedContacts.find((c) => c.targetId === selectedTargetId) || null,
    [unifiedContacts, selectedTargetId]
  );

  const selectedThreadId = selectedContact?.thread?.id || '';

  // Subscribe messages ONLY when the parent internal_chats document exists
  // (avoids Firestore permission-denied when firestore.rules checks exists(internal_chats/{chatId}))
  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeInternalChatMessages(
      selectedThreadId,
      (list) => {
        setMessages(list);
      },
      (errMsg) => {
        onNotify?.(errMsg);
      }
    );
    return () => unsub();
  }, [selectedThreadId]);

  // Clear unread count whenever the active thread has unread messages for current user
  const activeThreadUnreadForMe = useMemo(() => {
    const t = selectedContact?.thread;
    if (!t) return 0;
    const ids =
      Array.isArray(t.participants) && t.participants.length === 2
        ? t.participants
        : t.participantIds;
    const myKey = ids.includes(currentUserId)
      ? currentUserId
      : (() => {
          if (!currentUserEmail || !Array.isArray(t.participantEmails)) return currentUserId;
          const idx = t.participantEmails.findIndex(
            (em) => normalizeChatEmail(em) === currentUserEmail
          );
          return idx !== -1 && ids[idx] ? ids[idx] : currentUserId;
        })();
    return Number(t.unreadCounts?.[myKey]) || 0;
  }, [selectedContact?.thread, currentUserId, currentUserEmail]);

  useEffect(() => {
    if (!selectedContact?.thread || activeThreadUnreadForMe <= 0) return;
    const t = selectedContact.thread;
    const ids =
      Array.isArray(t.participants) && t.participants.length === 2
        ? t.participants
        : t.participantIds;
    const myKey = ids.includes(currentUserId)
      ? currentUserId
      : (() => {
          if (!currentUserEmail || !Array.isArray(t.participantEmails)) return currentUserId;
          const idx = t.participantEmails.findIndex(
            (em) => normalizeChatEmail(em) === currentUserEmail
          );
          return idx !== -1 && ids[idx] ? ids[idx] : currentUserId;
        })();

    markInternalChatRead(t.id, myKey, t.unreadCounts).catch(() => {});
  }, [
    selectedContact?.thread?.id,
    selectedContact?.thread?.lastMessageAtMs,
    activeThreadUnreadForMe,
    currentUserId,
    currentUserEmail,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedTargetId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContact || !draft.trim() || sending) return;
    setSending(true);
    try {
      await sendInternalChatMessage({
        sender: currentUser,
        target: {
          id: selectedContact.targetId,
          email: selectedContact.email,
          nama: selectedContact.nama,
          role: selectedContact.role,
          wilayahLabel: selectedContact.wilayahLabel,
        },
        existingThread: selectedContact.thread,
        text: draft.trim(),
      });
      setDraft('');
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'Gagal mengirim pesan internal.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
            <MessageSquareText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
              Komunikasi Tim
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {getHierarchyScopeHint(currentTier)}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 self-start sm:self-center shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{unifiedContacts.length} Kontak Terverifikasi</span>
        </span>
      </div>

      {/* 2-Panel Responsive Messenger (Desktop split, Mobile list -> room with Back) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex h-[calc(100vh-230px)] min-h-[500px] max-h-[760px]">
        {/* Left Panel: Contacts & Conversations */}
        <aside
          className={`w-full md:w-[330px] lg:w-[360px] shrink-0 border-r border-slate-200 flex flex-col bg-white ${
            selectedContact ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-3.5 border-b border-slate-100 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, role, atau wilayah..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredContacts.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-600">
                  Tidak ada kontak yang sesuai dengan pencarian atau hierarki akun Anda.
                </p>
              </div>
            ) : (
              filteredContacts.map((contact) => {
                const isSelected = contact.targetId === selectedTargetId;
                return (
                  <button
                    key={contact.targetId}
                    type="button"
                    onClick={() => {
                      setSelectedTargetId(contact.targetId);
                      const t = contact.thread;
                      if (t && contact.unreadCount > 0) {
                        const ids =
                          Array.isArray(t.participants) && t.participants.length === 2
                            ? t.participants
                            : t.participantIds;
                        const myKey = ids.includes(currentUserId)
                          ? currentUserId
                          : (() => {
                              if (!currentUserEmail || !Array.isArray(t.participantEmails)) {
                                return currentUserId;
                              }
                              const idx = t.participantEmails.findIndex(
                                (em) => normalizeChatEmail(em) === currentUserEmail
                              );
                              return idx !== -1 && ids[idx] ? ids[idx] : currentUserId;
                            })();
                        markInternalChatRead(t.id, myKey, t.unreadCounts).catch(() => {});
                      }
                    }}
                    className={`w-full px-3.5 py-3 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/90 border-l-[3px] border-l-sky-600'
                        : 'hover:bg-slate-50 border-l-[3px] border-l-transparent'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        contact.roleTier === 'superadmin'
                          ? 'bg-[#0B1E4A] text-amber-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {getInitials(contact.nama)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs sm:text-[13px] font-bold text-slate-900 truncate">
                          {contact.nama}
                        </p>
                        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                          {formatThreadTime(contact.lastMessageAtMs)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-bold leading-none ${roleBadgeClass(
                            contact.roleTier
                          )}`}
                        >
                          {contact.roleLabel}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-500 truncate max-w-[160px]">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{contact.wilayahLabel}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`text-[11px] truncate ${
                            contact.unreadCount > 0
                              ? 'font-bold text-slate-900'
                              : 'text-slate-500'
                          }`}
                        >
                          {contact.lastMessageText ||
                            (contact.isInboxOnlyFromSuperadmin
                              ? 'Pesan masuk dari Superadmin'
                              : 'Belum ada percakapan')}
                        </p>
                        {contact.unreadCount > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold font-mono tabular-nums flex items-center justify-center shrink-0">
                            {contact.unreadCount > 99 ? '99+' : contact.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Panel: Real-time Chat Room */}
        <section
          className={`flex-1 flex flex-col bg-slate-50/70 min-w-0 ${
            selectedContact ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!selectedContact ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2.5">
              <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-sky-600 shadow-xs">
                <MessageSquareText className="w-7 h-7" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-800">
                Pilih Kontak untuk Memulai Obrolan
              </h3>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                Percakapan tersimpan terpisah dan real-time sesuai jalur koordinasi berjenjang SWARAKU.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Room Header */}
              <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedTargetId(null)}
                  className="md:hidden inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Kembali</span>
                </button>

                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                    selectedContact.roleTier === 'superadmin'
                      ? 'bg-[#0B1E4A] text-amber-200'
                      : 'bg-sky-50 text-sky-700 border border-sky-200'
                  }`}
                >
                  {getInitials(selectedContact.nama)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 truncate">
                      {selectedContact.nama}
                    </h3>
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${roleBadgeClass(
                        selectedContact.roleTier
                      )}`}
                    >
                      {selectedContact.roleLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {selectedContact.wilayahLabel}
                    {selectedContact.isInboxOnlyFromSuperadmin
                      ? ' • Pesan masuk dari pimpinan pusat'
                      : ''}
                  </p>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-8 space-y-1.5">
                    <p className="text-xs font-bold text-slate-600">
                      Belum ada pesan dengan {selectedContact.nama}.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Kirim pesan pertama untuk memulai koordinasi tim.
                    </p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine =
                      msg.senderId === currentUserId ||
                      msg.senderId === currentUser.id ||
                      (Boolean(currentUserEmail) &&
                        normalizeChatEmail(msg.senderId) === currentUserEmail);
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                            isMine
                              ? 'bg-sky-600 text-white rounded-br-sm'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                          }`}
                        >
                          {!isMine && (
                            <p className="text-[10px] font-bold text-sky-700 mb-0.5">
                              {msg.senderName}
                            </p>
                          )}
                          <p>{msg.text}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1 tabular-nums">
                          {formatMessageTime(msg.createdAtMs)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3 sm:p-3.5 bg-white border-t border-slate-200 flex items-center gap-2.5 shrink-0"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder={`Tulis pesan ke ${selectedContact.nama}...`}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Kirim pesan"
                  className="min-w-[44px] h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
