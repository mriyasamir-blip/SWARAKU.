import React, { useState, useRef, useMemo, useEffect } from 'react';
import type { User } from 'firebase/auth';
import {
  Home,
  Users,
  Shield,
  User as UserIcon,
  LogOut,
  Building2,
  UserCheck,
  Sliders,
  MapPin,
  Calendar,
  Camera,
  RefreshCw,
  CheckCircle2,
  Trash2,
  Mail,
  Phone,
  Briefcase,
  Award,
  Compass,
  Radio,
  Database,
  MessageSquare,
  Menu,
  X,
  ChevronRight,
  AlertTriangle,
  Navigation,
  UserPlus,
  QrCode,
  Gift,
  CreditCard,
  Pencil,
  Lock,
  Save,
  Headphones,
  FlaskConical,
  Megaphone,
  MessageSquareText,
  Newspaper,
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import type {
  AccountStatus,
  AspirasiItem,
  DptVoterRecord,
  ElectabilitySurveySubmission,
  FormB1Upload,
  FormC1Upload,
  InvitedFriendRecord,
  UserAccount,
  UserRole,
  VoterOcrRecord,
  VoterProfile,
  WhatsAppBlaztItem,
} from '../../types/vore';
import type { TimSuksesWilayahRecord } from '../../data/petaSuaraData';
import type { CalegInfoDoc, CampaignEventDoc, RewardDoc } from '../../types/swaraku';
import { UserRoleManagementView } from '../admin/UserRoleManagementView';
import { MonitoringMapView } from '../MonitoringMapView';
import { SuperadminView } from './SuperadminView';
import { EventLocationMap } from '../maps/EventLocationMap';
import { RealtimeClockBanner } from '../common/RealtimeClockBanner';
import { isSuperAdminEmail } from '../../services/swarakuFirestore';
import { AspirasiEstafetView } from '../aspirasi/AspirasiEstafetView';
import {
  filterAspirasiForRole,
  subscribeAspirasiEstafet,
  type AspirasiRecord,
} from '../../services/aspirasiService';
import { MonitoringPetaSuaraScreen } from '../mobile/screens/MonitoringPetaSuaraScreen';
import { DatabaseVotersView } from '../timsukses/DatabaseVotersView';
import { CommandCenterView } from '../command/CommandCenterView';
import { GroundOperationsView } from '../ground/GroundOperationsView';
import { OperasiLapanganHierarchyMonitor } from '../admin/OperasiLapanganHierarchyMonitor';
import { CommandRegistView } from '../registration/CommandRegistView';
import { FormC1UploadModal } from '../common/FormC1UploadModal';
import { FormB1UploadModal } from '../common/FormB1UploadModal';
import { QuickCountModal } from '../common/QuickCountModal';
import { WhatsAppBlaztModal } from '../common/WhatsAppBlaztModal';
import { TambahNikUndangTemanModal } from '../common/TambahNikUndangTemanModal';
import { PendaftaranVoterOcrModal } from '../kader/PendaftaranVoterOcrModal';
import { QuickCountOcrModal } from '../kader/QuickCountOcrModal';
import { ElectabilitySurveyModal } from '../common/ElectabilitySurveyModal';
import { CekTpsAiModal } from '../common/CekTpsAiModal';
import { AutoCekNikModal } from '../common/AutoCekNikModal';
import { FieldRoleDashboard } from './FieldRoleDashboard';
import { RelawanAgendaRewardView } from '../relawan/RelawanAgendaRewardView';
import { formatWilayahLabel } from '../../data/wilayahIndonesia';
import type { LocationTrackerHookResult } from '../../hooks/useLocationTracker';
import {
  canAccessMonitoringRelawan,
  filterManagedAccountsForUser,
  filterScopedVotersForUser,
  resolveAreaProvinsi,
  resolveVoterCreatorHierarchy,
  resolveUserSupervisors,
  formatWilayahPenugasan,
  formatJabatanDivisi,
  isSuperAdminRole,
} from '../../utils/hierarchyAccess';

import { AdminHelpdeskManagerView } from '../../agent/AdminHelpdeskManagerView';
import { DummySimulationPanel } from '../admin/DummySimulationPanel';
import {
  CmsInformasiManager,
  isAllowedCmsRole,
} from '../admin/CmsInformasiManager';
import {
  InAppHelpdesk,
  type HelpdeskPlatformOrigin,
} from '../helpdesk/InAppHelpdesk';
import { KomunikasiTim } from '../chat/KomunikasiTim';
import {
  getTotalInternalUnread,
  subscribeUserInternalChats,
  type InternalChatThread,
} from '../../services/internalChatService';
import { NotificationCenter } from '../common/NotificationCenter';
import { DashboardExecutiveOverview } from '../dashboard/DashboardExecutiveOverview';

export type StaffTab =
  | 'beranda'
  | 'registrasi'
  | 'agenda_reward'
  | 'peta_suara'
  | 'database_voters'
  | 'kelola_relawan'
  | 'kelola_korcam_relawan'
  | 'operasi_lapangan'
  | 'aspirasi'
  | 'monitoring_kader'
  | 'kelola_voters'
  | 'command_center'
  | 'kelola_akun'
  | 'kelola_helpdesk'
  | 'simulasi_dummy'
  | 'cms_informasi'
  | 'komunikasi_tim'
  | 'profil';

interface StaffPortalAppProps {
  staffUser: UserAccount;
  platformOrigin?: HelpdeskPlatformOrigin;
  userAccounts: UserAccount[];
  authUser: User | null;
  events: CampaignEventDoc[];
  rewards: RewardDoc[];
  calegInfoList: CalegInfoDoc[];
  voterOcrRecords: VoterOcrRecord[];
  timSuksesList: TimSuksesWilayahRecord[];
  c1Records: FormC1Upload[];
  b1Records: FormB1Upload[];
  aspirasiList: AspirasiItem[];
  dptList: DptVoterRecord[];
  surveyList: ElectabilitySurveySubmission[];
  blaztLogs: WhatsAppBlaztItem[];
  invitedList: InvitedFriendRecord[];
  kaderPoints: number;
  sudahMencoblos: boolean;
  isSyncingCloud: boolean;
  onLogout: () => void;
  onRefreshProfile: () => Promise<void>;
  onUploadPhoto: (dataUrl: string) => Promise<boolean>;
  onAddUser: (user: UserAccount) => Promise<boolean | void>;
  onUpdateUser: (user: UserAccount) => Promise<boolean | void>;
  onDeleteUser: (userId: string) => Promise<boolean | void>;
  onToggleUserStatus: (userId: string) => Promise<boolean | void>;
  onChangeUserStatus: (userId: string, nextStatus: AccountStatus) => Promise<boolean | void>;
  onRefreshUsers: () => Promise<void>;
  onConnectGoogleAdmin: () => Promise<void>;
  onAwardPoints: (delta: number) => Promise<void> | void;
  onSyncStaffPoints: (newPoints: number) => void;
  onNotify: (msg: string) => void;
  onSaveVoter: (voter: VoterOcrRecord) => void;
  onSaveTimSukses: (ts: TimSuksesWilayahRecord) => void;
  onSubmitC1: (form: Partial<FormC1Upload>) => void;
  onSubmitB1: (form: Partial<FormB1Upload>) => void;
  onSubmitAspirasi: (item: Omit<AspirasiItem, 'id' | 'tanggal' | 'status' | 'upvotes'>) => void;
  onUpdateAspirasiStatus: (
    id: string,
    status: 'Masuk' | 'Diproses' | 'Selesai',
    tanggapan: string,
    progresPersen: number
  ) => void;
  onUpvoteAspirasi: (id: string) => void;
  onSubmitSurvey: (survey: ElectabilitySurveySubmission, points: number) => void;
  onSaveDptVoter: (voter: DptVoterRecord) => void;
  onTriggerBlazt: (campaign: { target: string; totalTarget: number; pesan: string }) => void;
  onRegisterVoterField: (voterData: {
    nama: string;
    nik: string;
    noHp: string;
    tps: string;
    rtRw: string;
    isuPrioritas: string;
  }) => void;
  onAddInvitedFriend: (friend: InvitedFriendRecord) => void;
  onCheckinCoblos: (photoUrl?: string) => void;
  onResetDataToZero: () => void;
  onTriggerCloudSync: () => Promise<void>;
  locationTracker?: LocationTrackerHookResult;
}

const ROLE_META: Record<
  UserRole,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  super_admin: {
    label: 'SuperAdmin',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: <Shield className="w-4 h-4" />,
  },
  admin: {
    label: 'Admin',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    icon: <Sliders className="w-4 h-4" />,
  },
  tim_sukses: {
    label: 'Korwil',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    icon: <Building2 className="w-4 h-4" />,
  },
  kader: {
    label: 'Korcam',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: <UserCheck className="w-4 h-4" />,
  },
  relawan: {
    label: 'Relawan',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: <Users className="w-4 h-4" />,
  },
};

function getInitials(name: string): string {
  const parts = (name || 'SW').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxSize = 360;
        let width = img.width;
        let height = img.height;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const StaffPortalApp: React.FC<StaffPortalAppProps> = ({
  staffUser,
  platformOrigin,
  userAccounts,
  authUser,
  events,
  rewards,
  calegInfoList,
  voterOcrRecords,
  timSuksesList,
  c1Records,
  b1Records,
  aspirasiList,
  dptList,
  surveyList,
  blaztLogs,
  invitedList,
  kaderPoints,
  sudahMencoblos,
  isSyncingCloud,
  onLogout,
  onRefreshProfile,
  onUploadPhoto,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onToggleUserStatus,
  onChangeUserStatus,
  onRefreshUsers,
  onConnectGoogleAdmin,
  onAwardPoints,
  onSyncStaffPoints,
  onNotify,
  onSaveVoter,
  onSaveTimSukses,
  onSubmitC1,
  onSubmitB1,
  onSubmitAspirasi,
  onUpdateAspirasiStatus,
  onUpvoteAspirasi,
  onSubmitSurvey,
  onSaveDptVoter,
  onTriggerBlazt,
  onRegisterVoterField,
  onAddInvitedFriend,
  onResetDataToZero,
  onTriggerCloudSync,
  locationTracker,
}) => {
  const [activeTab, setActiveTab] = useState<StaffTab>('beranda');
  const [operasiLapanganTab, setOperasiLapanganTab] = useState<'hierarchy' | 'existing'>(
    'hierarchy'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isSyncingProfile, setIsSyncingProfile] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileEditError, setProfileEditError] = useState<string | null>(null);
  const [editNama, setEditNama] = useState(staffUser.nama || '');
  const [editNik, setEditNik] = useState(staffUser.nik || '');
  const [editEmail, setEditEmail] = useState(staffUser.email || '');
  const [editNoHp, setEditNoHp] = useState(staffUser.noHp || '');
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [aspirasiEstafetRecords, setAspirasiEstafetRecords] = useState<AspirasiRecord[]>([]);
  const [isLoadingAspirasiEstafet, setIsLoadingAspirasiEstafet] = useState(true);
  const [aspirasiEstafetError, setAspirasiEstafetError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoadingAspirasiEstafet(true);
    const unsub = subscribeAspirasiEstafet(
      (records) => {
        setAspirasiEstafetRecords(records);
        setAspirasiEstafetError(null);
        setIsLoadingAspirasiEstafet(false);
      },
      (errMsg) => {
        setAspirasiEstafetError(errMsg);
        setIsLoadingAspirasiEstafet(false);
      }
    );
    return () => unsub();
  }, []);

  const aspirasiScoped = useMemo(
    () => filterAspirasiForRole(aspirasiEstafetRecords, staffUser, userAccounts),
    [aspirasiEstafetRecords, staffUser, userAccounts]
  );

  // Isolated internal team chat threads & unread counter
  const [internalChatThreads, setInternalChatThreads] = useState<InternalChatThread[]>([]);
  useEffect(() => {
    const unsub = subscribeUserInternalChats(staffUser, (threads) => {
      setInternalChatThreads(threads);
    });
    return () => unsub();
  }, [staffUser.id, staffUser.email, staffUser.role]);

  const internalUnreadCount = useMemo(
    () => getTotalInternalUnread(staffUser.id, internalChatThreads, staffUser.email),
    [staffUser.id, staffUser.email, internalChatThreads]
  );

  // Supporting Staff & Field Modals
  const [showC1Modal, setShowC1Modal] = useState(false);
  const [showB1Modal, setShowB1Modal] = useState(false);
  const [showQuickCountModal, setShowQuickCountModal] = useState(false);
  const [showQuickCountOcrModal, setShowQuickCountOcrModal] = useState(false);
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [showCekTpsAiModal, setShowCekTpsAiModal] = useState(false);
  const [showAutoCekNikModal, setShowAutoCekNikModal] = useState(false);
  const [showBlaztModal, setShowBlaztModal] = useState(false);
  const [showTambahNikModal, setShowTambahNikModal] = useState(false);
  const [showVoterOcrModal, setShowVoterOcrModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const roleMeta = ROLE_META[staffUser.role] || ROLE_META.relawan;
  const isSuperAdminOnly = isSuperAdminRole(staffUser.role);
  const isAdminOrSuper = isSuperAdminOnly || staffUser.role === 'admin';
  const isKorwil = staffUser.role === 'tim_sukses';
  const isKorcam = staffUser.role === 'kader';
  const isRelawan = staffUser.role === 'relawan';

  // Strict Role Access Matrix (Global Territorial Hierarchy)
  const canAccessPetaSuara = true; // Semua role dapat mengakses Peta Suara sesuai cakupan hierarki masing-masing
  const canAccessMonitoringMenu = canAccessMonitoringRelawan(staffUser.role);
  const canAccessCampaignPanel = isAdminOrSuper || isKorwil || isKorcam;
  const canAccessFieldOps = isAdminOrSuper || isKorwil || isKorcam;
  const canManageCms =
    platformOrigin !== 'Kelola Operasi Lapangan' && isAllowedCmsRole(staffUser.role);
  const hasGoogleSuperAdmin = Boolean(authUser && isSuperAdminEmail(authUser.email));
  const resolvedSupervisors = useMemo(
    () => resolveUserSupervisors(staffUser, userAccounts),
    [staffUser, userAccounts]
  );
  const korwilSupervisor =
    staffUser.timSuksesNama ||
    staffUser.didaftarkanOlehTimSukses ||
    (resolvedSupervisors.korwilName !== '-' ? resolvedSupervisors.korwilName : '');
  const staffWilayahDetail = useMemo(
    () => formatWilayahPenugasan(staffUser),
    [staffUser]
  );
  const staffJabatanDivisi = useMemo(
    () => formatJabatanDivisi(staffUser),
    [staffUser]
  );

  const handleOpenEditProfile = () => {
    setEditNama(staffUser.nama || '');
    setEditNik(staffUser.nik || '');
    setEditEmail(staffUser.email || '');
    setEditNoHp(staffUser.noHp || '');
    setProfileEditError(null);
    setIsEditingProfile(true);
  };

  const handleCancelEditProfile = () => {
    setIsEditingProfile(false);
    setProfileEditError(null);
  };

  const handleSaveEditProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNama = editNama.trim();
    const cleanNik = editNik.trim();
    const cleanEmail = editEmail.trim();
    const cleanNoHp = editNoHp.trim();

    if (cleanNama.length < 2 || cleanNama.length > 120) {
      setProfileEditError('Nama Lengkap wajib diisi (2–120 karakter).');
      return;
    }
    if (cleanNik.length > 32) {
      setProfileEditError('NIK maksimal 32 karakter.');
      return;
    }
    if (cleanEmail && (!cleanEmail.includes('@') || cleanEmail.length > 150)) {
      setProfileEditError('Format email tidak valid (maksimal 150 karakter).');
      return;
    }
    if (cleanNoHp.length > 30) {
      setProfileEditError('Nomor Telepon / WhatsApp maksimal 30 karakter.');
      return;
    }

    setProfileEditError(null);
    setIsSavingProfile(true);
    try {
      // Strictly preserve role, jabatan, divisi, and wilayah fields (immutable by user)
      const updatedAccount: UserAccount = {
        ...staffUser,
        nama: cleanNama,
        nik: cleanNik,
        email: cleanEmail,
        noHp: cleanNoHp,
        role: staffUser.role,
        jabatan: staffUser.jabatan,
        divisi: staffUser.divisi,
        wilayah: staffUser.wilayah,
        provinsi: staffUser.provinsi,
        kota: staffUser.kota,
        kecamatan: staffUser.kecamatan,
        kelurahan: staffUser.kelurahan,
      };
      const result = await onUpdateUser(updatedAccount);
      if (result === false) {
        setProfileEditError('Gagal menyimpan perubahan profil. Silakan coba lagi.');
        return;
      }
      setIsEditingProfile(false);
    } catch {
      setProfileEditError('Terjadi kesalahan saat menyimpan perubahan profil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Proteksi rute: Relawan dilarang mengakses Monitoring Relawan; Non-SuperAdmin dilarang mengakses Simulasi Dummy; hanya Superadmin/Admin Pusat yang dapat mengakses CMS Informasi
  useEffect(() => {
    if (activeTab === 'monitoring_kader' && !canAccessMonitoringMenu) {
      setActiveTab('beranda');
    }
    if (activeTab === 'simulasi_dummy' && !isSuperAdminOnly) {
      setActiveTab('beranda');
    }
    if (activeTab === 'cms_informasi' && !canManageCms) {
      setActiveTab('beranda');
    }
  }, [activeTab, canAccessMonitoringMenu, isSuperAdminOnly, canManageCms]);

  // Global Role & Territorial Data Scoping (Berlaku pada Dashboard, Database, & Peta Suara)
  const scopedVoters = useMemo(
    () => filterScopedVotersForUser(staffUser, voterOcrRecords, userAccounts),
    [staffUser, voterOcrRecords, userAccounts]
  );

  const scopedManagedAccounts = useMemo(
    () => filterManagedAccountsForUser(staffUser, userAccounts),
    [staffUser, userAccounts]
  );

  const scopedPetaSuaraCount = scopedVoters.length;

  const relawanCount = useMemo(
    () => userAccounts.filter((u) => u.role === 'relawan').length,
    [userAccounts]
  );

  const myRelawanCount = useMemo(() => {
    if (isAdminOrSuper) return relawanCount;
    return scopedManagedAccounts.filter((u) => u.role === 'relawan').length;
  }, [isAdminOrSuper, relawanCount, scopedManagedAccounts]);

  const myKorcamCount = useMemo(
    () => scopedManagedAccounts.filter((u) => u.role === 'kader').length,
    [scopedManagedAccounts]
  );

  const myPendingTeamCount = useMemo(
    () => scopedManagedAccounts.filter((u) => u.status === 'Pending').length,
    [scopedManagedAccounts]
  );

  const wilayahDisplay =
    formatWilayahLabel({
      kota: staffUser.kota || '',
      kecamatan: staffUser.kecamatan || '',
      kelurahan: staffUser.kelurahan || '',
    }) ||
    staffUser.wilayah ||
    '-';

  const handleSaveVoterWithRole = (voter: VoterOcrRecord) => {
    const roleTag: VoterOcrRecord['diinputOlehRole'] =
      staffUser.role === 'tim_sukses'
        ? 'tim_sukses'
        : staffUser.role === 'kader'
        ? 'kader'
        : staffUser.role === 'relawan'
        ? 'relawan'
        : 'admin';
    const hierarchyMeta = resolveVoterCreatorHierarchy(staffUser, userAccounts);
    const resolvedProvinsi =
      resolveAreaProvinsi(voter.provinsi, voter.kabupatenKota || staffUser.kota) ||
      voter.provinsi ||
      '';
    onSaveVoter({
      ...voter,
      provinsi: resolvedProvinsi,
      diinputOlehRole: voter.diinputOlehRole || roleTag,
      diinputOlehNama: voter.diinputOlehNama || staffUser.nama,
      terdaftarOleh: voter.terdaftarOleh || staffUser.nama,
      createdById: voter.createdById || hierarchyMeta.createdById,
      korcamId: voter.korcamId || hierarchyMeta.korcamId,
      korwilId: voter.korwilId || hierarchyMeta.korwilId,
    });
  };

  // Derived profile for TambahNikUndangTemanModal
  const staffVoterProfile = useMemo<VoterProfile>(
    () => ({
      nama: staffUser.nama,
      username: staffUser.username,
      nikMasked: staffUser.nik || '3174 •••• •••• 0001',
      noHpMasked: staffUser.noHp || '-',
      dapil: wilayahDisplay,
      tps: staffUser.kelurahan || 'Kelurahan Aktif',
      kelurahan: staffUser.kelurahan || 'Cilandak Barat',
      kecamatan: staffUser.kecamatan || 'Cilandak',
      kota: staffUser.kota || 'Jakarta Selatan',
      poinSuara: kaderPoints,
      tier: 'Gold',
      poinNextTier: 1000,
      tierMaxPoin: 1500,
      totalRujukan: invitedList.length,
      aktifBulanIni: voterOcrRecords.length,
      bergabungMingguIni: voterOcrRecords.length,
      sudahMencoblos,
      lencana: [],
      referralCode: `SW-${(staffUser.username || 'TIM').toUpperCase()}`,
    }),
    [staffUser, wilayahDisplay, kaderPoints, invitedList.length, voterOcrRecords.length, sudahMencoblos]
  );

  // Exact Role-Based Navigation Menu with SaaS Category Groups & Thousand-Separated Badges
  type NavGroupKey = 'UTAMA' | 'OPERASIONAL' | 'MANAJEMEN' | 'AKUN';

  const formatSidebarBadge = (value: string | number): string =>
    typeof value === 'number' ? value.toLocaleString('id-ID') : value;

  const navItems: {
    id: StaffTab;
    label: string;
    shortLabel: string;
    group: NavGroupKey;
    icon: React.ReactNode;
    badge?: string | number;
    badgeAlert?: boolean;
  }[] = useMemo(() => {
    const items: {
      id: StaffTab;
      label: string;
      shortLabel: string;
      group: NavGroupKey;
      icon: React.ReactNode;
      badge?: string | number;
      badgeAlert?: boolean;
    }[] = [
      {
        id: 'beranda',
        label: 'Beranda',
        shortLabel: 'Beranda',
        group: 'UTAMA',
        icon: <Home className="w-[17px] h-[17px]" />,
      },
      {
        id: 'registrasi',
        label: 'Menu Registrasi',
        shortLabel: 'Registrasi',
        group: 'UTAMA',
        icon: <QrCode className="w-[17px] h-[17px]" />,
      },
    ];

    if (isRelawan) {
      items.push({
        id: 'agenda_reward',
        label: 'Agenda & Reward',
        shortLabel: 'Agenda',
        group: 'UTAMA',
        icon: <Gift className="w-[17px] h-[17px]" />,
        badge: events.length > 0 ? events.length : undefined,
      });
    }

    if (canAccessPetaSuara) {
      items.push({
        id: 'peta_suara',
        label: 'Peta Suara',
        shortLabel: 'Peta Suara',
        group: 'UTAMA',
        icon: <Compass className="w-[17px] h-[17px]" />,
        badge: scopedPetaSuaraCount > 0 ? scopedPetaSuaraCount : undefined,
      });
    }

    items.push({
      id: 'database_voters',
      label: isRelawan ? 'Database Voter' : 'Database',
      shortLabel: 'Database',
      group: 'UTAMA',
      icon: <Database className="w-[17px] h-[17px]" />,
      badge: scopedVoters.length,
    });

    if (isRelawan) {
      items.push({
        id: 'aspirasi',
        label: 'Sampaikan Aspirasi',
        shortLabel: 'Aspirasi',
        group: 'UTAMA',
        icon: <Megaphone className="w-[17px] h-[17px]" />,
        badge:
          aspirasiScoped.mySubmitted.length > 0
            ? aspirasiScoped.mySubmitted.length
            : undefined,
      });
    }

    if (isKorcam) {
      items.push({
        id: 'kelola_relawan',
        label: 'Kelola Relawan',
        shortLabel: 'Relawan',
        group: 'OPERASIONAL',
        icon: <UserPlus className="w-[17px] h-[17px]" />,
        badge:
          myPendingTeamCount > 0
            ? `${myPendingTeamCount.toLocaleString('id-ID')} Baru`
            : myRelawanCount,
      });
    }

    if (isKorwil) {
      items.push({
        id: 'kelola_korcam_relawan',
        label: 'Kelola Tim Wilayah',
        shortLabel: 'Kelola Tim',
        group: 'OPERASIONAL',
        icon: <Users className="w-[17px] h-[17px]" />,
        badge:
          myPendingTeamCount > 0
            ? `${myPendingTeamCount.toLocaleString('id-ID')} Baru`
            : myKorcamCount + myRelawanCount,
      });
    }

    if (canAccessFieldOps) {
      items.push(
        {
          id: 'operasi_lapangan',
          label: 'Operasi Lapangan',
          shortLabel: 'Lapangan',
          group: 'OPERASIONAL',
          icon: <UserCheck className="w-[17px] h-[17px]" />,
        },
        {
          id: 'aspirasi',
          label: 'Aspirasi Warga',
          shortLabel: 'Aspirasi',
          group: 'OPERASIONAL',
          icon: <MessageSquare className="w-[17px] h-[17px]" />,
          badge:
            aspirasiScoped.pendingCount > 0
              ? aspirasiScoped.pendingCount
              : undefined,
          badgeAlert: aspirasiScoped.pendingCount > 0,
        }
      );
    }

    if (canAccessMonitoringMenu) {
      items.push({
        id: 'monitoring_kader',
        label: 'Monitoring Relawan',
        shortLabel: 'Monitoring',
        group: 'OPERASIONAL',
        icon: <Navigation className="w-[17px] h-[17px]" />,
      });
    }

    if (canAccessCampaignPanel) {
      items.push({
        id: 'kelola_voters',
        label: 'Manajemen Kampanye',
        shortLabel: 'Kampanye',
        group: 'MANAJEMEN',
        icon: <Shield className="w-[17px] h-[17px]" />,
      });
    }

    if (isAdminOrSuper) {
      items.push(
        {
          id: 'command_center',
          label: 'Dashboard Center',
          shortLabel: 'Dashboard',
          group: 'MANAJEMEN',
          icon: <Radio className="w-[17px] h-[17px]" />,
        },
        {
          id: 'kelola_akun',
          label: 'Role & User',
          shortLabel: 'Kelola User',
          group: 'MANAJEMEN',
          icon: <Users className="w-[17px] h-[17px]" />,
          badge: userAccounts.length > 0 ? userAccounts.length : undefined,
        },
        {
          id: 'kelola_helpdesk',
          label: 'Agent & Helpdesk',
          shortLabel: 'Helpdesk',
          group: 'MANAJEMEN',
          icon: <Headphones className="w-[17px] h-[17px]" />,
        }
      );
    }

    if (isSuperAdminOnly) {
      const dummyCount = voterOcrRecords.filter((v) => v.isDummy === true).length;
      items.push({
        id: 'simulasi_dummy',
        label: 'Simulasi Data Dummy',
        shortLabel: 'Simulasi',
        group: 'MANAJEMEN',
        icon: <FlaskConical className="w-[17px] h-[17px]" />,
        badge: dummyCount > 0 ? dummyCount : '1.000',
      });
    }

    if (canManageCms) {
      items.push({
        id: 'cms_informasi',
        label: 'Kelola Berita & Artikel',
        shortLabel: 'CMS',
        group: 'MANAJEMEN',
        icon: <Newspaper className="w-[17px] h-[17px]" />,
      });
    }

    items.push({
      id: 'komunikasi_tim',
      label: 'Komunikasi Tim',
      shortLabel: 'Tim Chat',
      group: 'AKUN',
      icon: <MessageSquareText className="w-[17px] h-[17px]" />,
      badge: internalUnreadCount > 0 ? internalUnreadCount : undefined,
      badgeAlert: internalUnreadCount > 0,
    });

    items.push({
      id: 'profil',
      label: 'Profil Saya',
      shortLabel: 'Profil',
      group: 'AKUN',
      icon: <UserIcon className="w-[17px] h-[17px]" />,
    });

    return items;
  }, [
    canAccessPetaSuara,
    canAccessMonitoringMenu,
    canAccessFieldOps,
    canAccessCampaignPanel,
    isAdminOrSuper,
    isKorwil,
    isKorcam,
    isRelawan,
    scopedPetaSuaraCount,
    scopedVoters.length,
    events.length,
    myRelawanCount,
    myKorcamCount,
    myPendingTeamCount,
    aspirasiScoped.pendingCount,
    aspirasiScoped.mySubmitted.length,
    userAccounts.length,
    isSuperAdminOnly,
    canManageCms,
    voterOcrRecords,
    internalUnreadCount,
  ]);

  const groupedNavSections = useMemo(() => {
    const order: NavGroupKey[] = ['UTAMA', 'OPERASIONAL', 'MANAJEMEN', 'AKUN'];
    return order
      .map((group) => ({
        group,
        items: navItems.filter((item) => item.group === group),
      }))
      .filter((section) => section.items.length > 0);
  }, [navItems]);

  const activeNavLabel = useMemo(
    () => navItems.find((item) => item.id === activeTab)?.label || 'Beranda',
    [navItems, activeTab]
  );

  const handleSelectTab = (tab: StaffTab) => {
    if (tab === 'monitoring_kader' && !canAccessMonitoringMenu) {
      setActiveTab('beranda');
      setMobileMenuOpen(false);
      return;
    }
    if (tab === 'simulasi_dummy' && !isSuperAdminOnly) {
      setActiveTab('beranda');
      setMobileMenuOpen(false);
      return;
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const ok = await onUploadPhoto(dataUrl);
      if (ok) {
        onNotify('Foto profil berhasil disimpan dan diperbarui di semua perangkat.');
      } else {
        onNotify('Gagal mengunggah foto profil. Silakan coba lagi.');
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setIsUploadingPhoto(true);
    try {
      const ok = await onUploadPhoto('');
      if (ok) onNotify('Foto profil dihapus.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleRefresh = async () => {
    setIsSyncingProfile(true);
    try {
      await onRefreshProfile();
      onNotify('Data profil terbaru berhasil dimuat.');
    } finally {
      setIsSyncingProfile(false);
    }
  };

  const renderAvatar = (sizeClass: string, textClass: string) =>
    staffUser.fotoUrl ? (
      <img
        src={staffUser.fotoUrl}
        alt={`Foto ${staffUser.nama}`}
        className={`${sizeClass} rounded-2xl object-cover border border-slate-200 bg-white shrink-0`}
      />
    ) : (
      <div
        className={`${sizeClass} rounded-2xl bg-slate-900 text-white font-extrabold flex items-center justify-center shrink-0 ${textClass}`}
      >
        {getInitials(staffUser.nama)}
      </div>
    );

  // Mobile bottom navigation displays 4 primary field shortcuts (Beranda, Registrasi, Peta Suara, Monitoring/Profil)
  const mobileBottomItems: StaffTab[] = isAdminOrSuper
    ? ['beranda', 'registrasi', 'peta_suara', 'monitoring_kader']
    : isKorwil
    ? ['beranda', 'registrasi', 'peta_suara', 'monitoring_kader']
    : isKorcam
    ? canAccessPetaSuara
      ? ['beranda', 'registrasi', 'peta_suara', 'monitoring_kader']
      : ['beranda', 'registrasi', 'monitoring_kader', 'profil']
    : canAccessPetaSuara
    ? ['beranda', 'registrasi', 'peta_suara', 'profil']
    : ['beranda', 'registrasi', 'database_voters', 'profil'];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar — Enterprise SaaS Clean Architecture */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[272px] lg:fixed lg:inset-y-0 bg-white border-r border-[#E2E8F0] z-30">
        {/* Brand Header (Matches 56px Top-Bar Height) */}
        <div className="h-14 px-5 border-b border-[#E2E8F0] flex items-center gap-3 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 p-1.5 flex items-center justify-center shrink-0">
            <img src="/icon.svg" alt="Swaraku" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-bold tracking-tight text-slate-900 leading-none">
              Swaraku
            </p>
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 leading-none">
              {isRelawan
                ? 'Portal Relawan'
                : isKorwil || isKorcam
                ? 'Tim Support'
                : 'Portal Tim Support'}
            </p>
          </div>
        </div>

        {/* Mode Live Patroli (Korcam & Relawan — Screen Wake Lock API) */}
        {locationTracker?.isTrackedUser && (
          <div className="px-3.5 pt-3.5">
            <div
              className={`p-3 rounded-xl border transition-colors space-y-2 ${
                locationTracker.livePatroliEnabled
                  ? 'bg-emerald-50/80 border-emerald-200'
                  : 'bg-[#F8FAFC] border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-800 leading-tight">
                  Mode Live Tracking
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={locationTracker.livePatroliEnabled}
                  onClick={() => locationTracker.toggleLivePatroli()}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    locationTracker.livePatroliEnabled ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      locationTracker.livePatroliEnabled ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              {locationTracker.livePatroliEnabled ? (
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-800">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                  </span>
                  <span>Live GPS Aktif · Layar Menyala</span>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 leading-snug">
                  GPS otomatis terkirim saat bertugas. Nyalakan agar layar tetap aktif.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Categorized Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {groupedNavSections.map((section) => (
            <div key={section.group} className="space-y-1">
              <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-slate-400 uppercase select-none">
                {section.group}
              </p>
              {section.items.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full min-h-[38px] px-3 py-2 rounded-lg text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                        : 'text-slate-600 font-medium hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <span className={active ? 'text-white' : 'text-slate-400'}>{item.icon}</span>
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`text-[11px] font-mono tabular-nums font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.badgeAlert
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 border border-[#E2E8F0]'
                        }`}
                      >
                        {formatSidebarBadge(item.badge)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Compact Sidebar Account Footer (No Duplicated Badges) */}
        <div className="p-3 border-t border-[#E2E8F0] bg-[#F8FAFC]/60 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelectTab('profil')}
            className="w-full p-2 rounded-xl hover:bg-white border border-transparent hover:border-[#E2E8F0] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
          >
            {renderAvatar('w-8 h-8 rounded-lg', 'text-xs')}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate leading-snug">
                {staffUser.nama}
              </p>
              <p className="text-[11px] text-slate-500 truncate leading-snug">
                @{staffUser.username}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[36px] px-3 py-1.5 rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200/70 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Top Bar (Max 56px: Hamburger | Logo + Swaraku | Sinkronkan Icon) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 max-h-[56px] w-full bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="h-full px-2.5 sm:px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              aria-label={`Buka menu navigasi ${roleMeta.label}`}
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 p-1 flex items-center justify-center shrink-0">
                <img src="/icon.svg" alt="Swaraku" className="w-full h-full object-contain" />
              </div>
              <span className="font-bold text-[15px] tracking-tight text-slate-900 truncate">
                Swaraku
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {locationTracker?.isTrackedUser && locationTracker.livePatroliEnabled && (
              <button
                type="button"
                onClick={() => locationTracker.toggleLivePatroli()}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold cursor-pointer"
                title="Mode Live Tracking Aktif"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                </span>
                <span>GPS</span>
              </button>
            )}
            <NotificationCenter
              userId={staffUser.id}
              userName={staffUser.nama}
              userRole={roleMeta.label}
              userWilayah={staffUser.wilayah || staffUser.kota || staffUser.provinsi}
              audience={platformOrigin === 'Kelola Partai' || isAdminOrSuper ? 'pusat' : 'apps'}
              canPublish={isAdminOrSuper}
              internalUnreadCount={internalUnreadCount}
              aspirasiPendingCount={aspirasiScoped.pendingCount}
              onJumpToTab={handleSelectTab}
              onNotify={onNotify}
              enableDeviceSync={false}
            />
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isSyncingProfile}
              aria-label="Sinkronkan data"
              title="Sinkronkan"
              className="min-h-[44px] min-w-[44px] rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-60 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-5 h-5 ${isSyncingProfile ? 'animate-spin text-blue-600' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-In Drawer Menu (Left) */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex">
          <div className="w-[280px] max-w-[84vw] bg-white h-full flex flex-col shadow-2xl border-r border-[#E2E8F0]">
            <div className="h-14 px-4 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 p-1.5 flex items-center justify-center shrink-0">
                  <img src="/icon.svg" alt="Swaraku" className="w-full h-full object-contain" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate leading-tight">
                    Swaraku
                  </p>
                  <p className="text-[11px] text-slate-500 truncate leading-tight">
                    @{staffUser.username}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl text-slate-600 hover:bg-slate-100 active:bg-slate-200 flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
              {groupedNavSections.map((section) => (
                <div key={section.group} className="space-y-1">
                  <p className="px-3 mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-slate-400 uppercase">
                    {section.group}
                  </p>
                  {section.items.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-900 text-white font-semibold'
                            : 'text-slate-700 font-medium hover:bg-slate-100 active:bg-slate-200/70'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 whitespace-nowrap">
                          <span className={active ? 'text-white' : 'text-slate-500'}>
                            {item.icon}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`text-[11px] font-mono tabular-nums font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                              active
                                ? 'bg-white/20 text-white'
                                : item.badgeAlert
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-slate-100 text-slate-700 border border-[#E2E8F0]'
                            }`}
                          >
                            {formatSidebarBadge(item.badge)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="p-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC]/70 shrink-0">
              <button
                type="button"
                onClick={onLogout}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-full overflow-x-clip lg:pl-[272px] pb-24 lg:pb-12 flex flex-col min-w-0">
        {/* Slim Desktop Workspace Top-Bar (Breadcrumb + Live Date/WIB Clock + Optional AI Shortcut) */}
        <header className="hidden lg:flex sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-8 items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="font-medium text-slate-400">Swaraku</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span className="font-semibold text-slate-900 whitespace-nowrap">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <NotificationCenter
              userId={staffUser.id}
              userName={staffUser.nama}
              userRole={roleMeta.label}
              userWilayah={staffUser.wilayah || staffUser.kota || staffUser.provinsi}
              audience={platformOrigin === 'Kelola Partai' || isAdminOrSuper ? 'pusat' : 'apps'}
              canPublish={isAdminOrSuper}
              internalUnreadCount={internalUnreadCount}
              aspirasiPendingCount={aspirasiScoped.pendingCount}
              onJumpToTab={handleSelectTab}
              onNotify={onNotify}
              enableDeviceSync={true}
            />
            <RealtimeClockBanner variant="topbar" />
          </div>
        </header>

        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 space-y-5 sm:space-y-7">
          {/* 1. BERANDA */}
          {activeTab === 'beranda' && (
            <div className="space-y-5 sm:space-y-7">
              {/* Identity Hero Banner — Stacked & Thumb-Ergonomic on Mobile, Horizontal on Desktop */}
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-6 lg:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 min-w-0">
                  {/* Mobile Compact 1-Line Date & Time above Greeting */}
                  <div className="lg:hidden">
                    <RealtimeClockBanner variant="mobile-inline" />
                  </div>

                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-5 min-w-0">
                    {renderAvatar('w-12 h-12 sm:w-16 sm:h-16 rounded-2xl', 'text-base sm:text-lg')}
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border font-semibold ${roleMeta.badgeClass}`}
                        >
                          {roleMeta.icon}
                          <span>{roleMeta.label}</span>
                        </span>
                        {staffUser.kelurahan && (
                          <span className="text-slate-600 font-medium">
                            &middot; Kel. {staffUser.kelurahan}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-amber-700 font-mono tabular-nums font-semibold">
                          <span aria-hidden="true" className="text-slate-300 font-sans">&middot;</span>
                          <Award className="w-3.5 h-3.5 text-amber-500" />
                          <span>{kaderPoints.toLocaleString('id-ID')} Poin</span>
                        </span>
                      </div>

                      <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 leading-snug break-words">
                        {staffUser.nama}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed break-words">
                        {staffUser.jabatan} &middot; {wilayahDisplay}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5 shrink-0 w-full md:w-auto pt-1 md:pt-0">
                  <button
                    type="button"
                    onClick={() => handleSelectTab('registrasi')}
                    className="w-full md:w-auto min-h-[46px] md:min-h-[40px] px-4 py-2.5 md:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm md:text-[13px] font-semibold shadow-[0_1px_2px_rgba(37,99,235,0.25)] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Menu Registrasi</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={isSyncingProfile}
                    className="hidden md:inline-flex min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#E2E8F0] hover:border-slate-300 text-[13px] font-semibold transition-colors items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 text-slate-500 ${isSyncingProfile ? 'animate-spin' : ''}`} />
                    <span>{isSyncingProfile ? 'Menyinkronkan...' : 'Sinkronkan'}</span>
                  </button>
                </div>
              </div>

              {/* Mode "Live Patroli" (Screen Wake Lock API) Banner untuk Korcam & Relawan */}
              {locationTracker?.isTrackedUser && (
                <div
                  className={`rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    locationTracker.livePatroliEnabled
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-white border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        locationTracker.livePatroliEnabled
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-[#E2E8F0] text-slate-600'
                      }`}
                    >
                      <Navigation className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          Mode Live Patroli &amp; Share Live Location
                        </h3>
                        {locationTracker.livePatroliEnabled ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-semibold">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                            </span>
                            Live GPS Aktif
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-500">
                            &middot; GPS Otomatis ({locationTracker.gpsState === 'online' ? 'Terhubung' : 'Standby'})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {locationTracker.livePatroliEnabled
                          ? 'Layar dijaga tetap menyala (Screen Wake Lock) agar titik koordinat GPS Anda terkirim stabil ke Dashboard Monitoring Relawan tanpa terputus.'
                          : 'Aktifkan Mode Live Tracking saat patroli di lapangan agar layar HP tidak otomatis mati/sleep dan posisi GPS terus tersinkronisasi.'}
                      </p>
                      {locationTracker.lastCoords && (
                        <p className="text-[11px] font-mono tabular-nums text-slate-500">
                          Koordinat terkini: {locationTracker.lastCoords.latitude.toFixed(5)},{' '}
                          {locationTracker.lastCoords.longitude.toFixed(5)}
                          {locationTracker.accuracy ? ` (±${locationTracker.accuracy}m)` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => locationTracker.toggleLivePatroli()}
                    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors ${
                      locationTracker.livePatroliEnabled
                        ? 'bg-white hover:bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    }`}
                  >
                    <Radio className="w-4 h-4" />
                    <span>
                      {locationTracker.livePatroliEnabled
                        ? 'Matikan Mode Live Tracking'
                        : 'Aktifkan Mode Live Tracking'}
                    </span>
                  </button>
                </div>
              )}

              {/* Executive Overview: Hasil Utama, 4 Ringkasan Eksekutif, Data Wilayah & 4 Donat Demografi */}
              <DashboardExecutiveOverview
                staffUser={staffUser}
                scopedVoters={scopedVoters}
                scopedUsers={scopedManagedAccounts}
                allUsers={userAccounts}
                c1Records={c1Records}
                isAdminOrSuper={isAdminOrSuper}
                isSuperAdminOnly={isSuperAdminOnly}
                isKorwil={isKorwil}
                isKorcam={isKorcam}
                isRelawan={isRelawan}
                onNotify={onNotify}
              />

              {/* Admin / SuperAdmin Overview KPI & Uniform Quick Access Cards */}
              {isAdminOrSuper && (
                <>
                  {/* 4 Equal-Height KPI Cards: Compact 2x2 Grid on Mobile, 4 Columns on Desktop */}
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-5 items-stretch">
                    <div className="h-full flex flex-col justify-between p-3.5 sm:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between gap-2 sm:gap-3.5">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-snug pt-0.5">
                          Total Voter / Konstituen
                        </span>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                          <Database className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-3 sm:mt-4">
                        <p className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-slate-900 font-mono tabular-nums leading-none">
                          {voterOcrRecords.length.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 sm:mt-2 leading-snug">
                          Tersinkron ke Kelurahan &amp; Peta Suara
                        </p>
                      </div>
                    </div>

                    <div className="h-full flex flex-col justify-between p-3.5 sm:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between gap-2 sm:gap-3.5">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-snug pt-0.5">
                          Akun Relawan Aktif
                        </span>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-3 sm:mt-4">
                        <p className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-slate-900 font-mono tabular-nums leading-none">
                          {relawanCount.toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 sm:mt-2 leading-snug">
                          Terhubung ke Monitoring Relawan
                        </p>
                      </div>
                    </div>

                    <div className="h-full flex flex-col justify-between p-3.5 sm:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between gap-2 sm:gap-3.5">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-snug pt-0.5">
                          Korwil Terpetakan
                        </span>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center shrink-0">
                          <Compass className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-3 sm:mt-4">
                        <p className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-slate-900 font-mono tabular-nums leading-none">
                          {Math.max(
                            timSuksesList.length,
                            userAccounts.filter((u) => u.role === 'tim_sukses').length
                          ).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 sm:mt-2 leading-snug">
                          Koordinator Wilayah Aktif
                        </p>
                      </div>
                    </div>

                    <div className="h-full flex flex-col justify-between p-3.5 sm:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between gap-2 sm:gap-3.5">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-600 leading-snug pt-0.5">
                          Quick Count &amp; Aspirasi
                        </span>
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                          <MessageSquare className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="mt-3 sm:mt-4">
                        <p className="text-xl sm:text-2xl lg:text-[28px] font-bold tracking-tight text-slate-900 font-mono tabular-nums leading-none">
                          {(c1Records.length + b1Records.length + aspirasiList.length).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[11px] sm:text-xs text-slate-600 mt-1.5 sm:mt-2 leading-snug tabular-nums">
                          {(c1Records.length + b1Records.length).toLocaleString('id-ID')} Quick Count &middot;{' '}
                          {aspirasiList.length.toLocaleString('id-ID')} Aspirasi
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Module Cards — 1-Column Slim Horizontal List on Mobile (<768px), 2-3 Cols on Tablet/Desktop */}
                  <section className="space-y-3.5 sm:space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
                        Menu Modul Utama {roleMeta.label}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Akses cepat modul operasional dan administrasi
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-4 lg:gap-5 items-stretch">
                      <button
                        type="button"
                        onClick={() => handleSelectTab('registrasi')}
                        className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-blue-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center md:items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                            <QrCode className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                              Menu Registrasi (Command Regist)
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                              Daftar Korwil &amp; Korcam (+50), Relawan (+25), dan Voter (+10 Poin).
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectTab('peta_suara')}
                        className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-teal-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center md:items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-teal-50 border border-teal-100 text-teal-600 flex items-center justify-center shrink-0">
                            <Compass className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 group-hover:text-teal-700 transition-colors leading-snug">
                              Peta Suara (Google Maps)
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                              Sebaran titik Voter per Kelurahan, Kecamatan, &amp; Kota secara otomatis.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-teal-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectTab('database_voters')}
                        className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-sky-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center md:items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                            <Database className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 group-hover:text-sky-700 transition-colors leading-snug">
                              Database Wilayah
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                              Daftar Voter, Daftar Relawan, Laporan per Kelurahan, &amp; Quick Count.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectTab('monitoring_kader')}
                        className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-indigo-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center md:items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                            <Navigation className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug">
                              Monitoring Relawan &amp; Tim
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                              Pantau lokasi GPS real-time Korwil, Korcam, dan Relawan lintas perangkat.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectTab('kelola_voters')}
                        className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-emerald-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center md:items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                            <Shield className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                              Manajemen Kampanye
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                              Acara &amp; Peta, Reward &amp; Klaim, Info Caleg, Data Voters, &amp; Log Aspirasi.
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectTab('kelola_akun')}
                        className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-violet-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center md:items-start gap-3.5 min-w-0">
                          <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-violet-50 border border-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                            <Users className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-slate-900 group-hover:text-violet-700 transition-colors leading-snug">
                              Kelola Role &amp; User
                            </h4>
                            <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                              CRUD penuh akun Korwil, Korcam, Relawan, dan Admin (Whitelist).
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-violet-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                      </button>

                      {isSuperAdminOnly && (
                        <button
                          type="button"
                          onClick={() => handleSelectTab('simulasi_dummy')}
                          className="h-full min-h-[68px] p-4 md:p-5 bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_20px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 hover:border-purple-300 active:scale-[0.99] active:bg-slate-50 transition-all duration-150 text-left flex items-center md:items-start justify-between gap-3.5 md:gap-4 cursor-pointer group"
                        >
                          <div className="flex items-center md:items-start gap-3.5 min-w-0">
                            <div className="w-11 h-11 md:w-10 md:h-10 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                              <FlaskConical className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-semibold text-slate-900 group-hover:text-purple-700 transition-colors leading-snug">
                                Simulasi &amp; Uji Coba Data Dummy
                              </h4>
                              <p className="text-xs text-slate-600 mt-1 md:mt-1.5 leading-relaxed line-clamp-2">
                                Buat 100–1.000 data warga dummy &amp; 19 akun uji coba lintas wilayah, atau hapus sekali klik.
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 md:w-4 md:h-4 text-slate-400 md:text-slate-300 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all shrink-0 md:mt-0.5" />
                        </button>
                      )}
                    </div>
                  </section>
                </>
              )}

              {/* Field Operational Dashboard for Korwil, Korcam, & Relawan */}
              {(isKorwil || isKorcam || isRelawan) && (
                <FieldRoleDashboard
                  staffUser={staffUser}
                  voterCount={scopedVoters.length}
                  relawanCount={myRelawanCount}
                  korcamCount={myKorcamCount}
                  pendingTeamCount={myPendingTeamCount}
                  c1Records={c1Records}
                  b1Records={b1Records}
                  surveyCount={surveyList.length}
                  invitedCount={invitedList.length}
                  aspirasiCount={aspirasiList.length}
                  kaderPoints={kaderPoints}
                  sudahMencoblos={sudahMencoblos}
                  timSuksesSupervisor={korwilSupervisor}
                  onOpenDaftarVoterOcr={() => setShowVoterOcrModal(true)}
                  onOpenQuickCountOcr={() => setShowQuickCountOcrModal(true)}
                  onOpenUploadC1={() => setShowC1Modal(true)}
                  onOpenRekapPaslon={() => setShowQuickCountModal(true)}
                  onOpenSurvey={() => setShowSurveyModal(true)}
                  onOpenCekTpsAi={() => setShowCekTpsAiModal(true)}
                  onOpenAutoCekNik={() => setShowAutoCekNikModal(true)}
                  onOpenTambahNik={() => setShowTambahNikModal(true)}
                  onOpenWhatsAppBlazt={() => setShowBlaztModal(true)}
                  onNavigateTab={handleSelectTab}
                />
              )}

              {/* Shared Info Caleg Daerah */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Informasi Partai &amp; Caleg Daerah
                  </h3>
                </div>
                {calegInfoList.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    Belum ada informasi Caleg Daerah yang dipublikasikan.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {calegInfoList.map((caleg) => (
                      <div
                        key={caleg.id}
                        className="rounded-xl border border-[#E2E8F0] p-4 bg-[#F8FAFC] space-y-1.5"
                      >
                        <p className="text-[11px] font-bold text-blue-600 uppercase tracking-wide">
                          {caleg.partyName}
                        </p>
                        <p className="text-sm sm:text-base font-bold text-slate-900">
                          {caleg.calegName}
                        </p>
                        <p className="text-xs font-medium text-slate-600">{caleg.region}</p>
                        {caleg.description && (
                          <p className="text-xs text-slate-500 leading-relaxed pt-1">
                            {caleg.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Shared Kalender Acara Kampanye */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Kalender Acara Kampanye ({events.length.toLocaleString('id-ID')})
                  </h3>
                </div>
                {events.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    Belum ada jadwal kegiatan kampanye yang ditambahkan.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {events.map((ev) => {
                      const isExpanded = expandedEventId === ev.id;
                      return (
                        <div
                          key={ev.id}
                          className="rounded-xl border border-[#E2E8F0] p-4 space-y-3 bg-[#F8FAFC]"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">{ev.title}</h4>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {ev.eventDate} &middot; {ev.partyName} &middot; {ev.region}
                              </p>
                              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                <span>{ev.address}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedEventId(isExpanded ? null : ev.id)}
                              className="min-h-[38px] px-3.5 py-2 rounded-lg bg-white border border-[#E2E8F0] hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-700 shrink-0 transition-colors cursor-pointer"
                            >
                              {isExpanded ? 'Tutup Peta' : 'Lihat Peta Lokasi'}
                            </button>
                          </div>
                          {isExpanded && (
                            <EventLocationMap
                              lat={ev.lat}
                              lng={ev.lng}
                              title={ev.title}
                              address={ev.address}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 2. MENU REGISTRASI (COMMAND REGIST) — ALL ROLES WITH STRICT PERMISSION MATRIX */}
          {activeTab === 'registrasi' && (
            <CommandRegistView
              currentUser={staffUser}
              userAccounts={userAccounts}
              voterOcrRecords={voterOcrRecords}
              onSaveVoter={handleSaveVoterWithRole}
              onAddUser={onAddUser}
              onSaveTimSukses={onSaveTimSukses}
              onAwardPoints={onAwardPoints}
              onNotify={onNotify}
            />
          )}

          {/* 2b. MENU AGENDA & REWARD (KHUSUS RELAWAN) */}
          {activeTab === 'agenda_reward' && isRelawan && (
            <RelawanAgendaRewardView
              currentUser={staffUser}
              currentPoints={kaderPoints}
              events={events}
              rewards={rewards}
              onPointsUpdated={onSyncStaffPoints}
              onNavigateToRegistrasi={() => handleSelectTab('registrasi')}
              onNotify={onNotify}
            />
          )}

          {/* 3. PETA SUARA (MURNI KONSTITUEN / VOTERS SESUAI HAK AKSES HIERARKI WILAYAH) */}
          {activeTab === 'peta_suara' && canAccessPetaSuara && (
            <div className="-mx-1 md:mx-0 bg-white rounded-2xl md:rounded-3xl p-3 md:p-6 border border-slate-200 shadow-xs space-y-4 overflow-x-clip">
              <MonitoringPetaSuaraScreen
                voterList={voterOcrRecords}
                userAccounts={userAccounts}
                currentUser={staffUser}
                onNavigateTab={(tab) => handleSelectTab(tab as StaffTab)}
              />
            </div>
          )}

          {/* 4. DATABASE (Sesuai Pembatasan Akses Wilayah / Inputan Sendiri untuk Relawan) */}
          {activeTab === 'database_voters' && (
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs space-y-4">
              <DatabaseVotersView
                voterList={scopedVoters}
                userAccounts={isAdminOrSuper ? userAccounts : scopedManagedAccounts}
                currentUser={staffUser}
                c1Records={c1Records}
                b1Records={b1Records}
                canAddRelawan={isAdminOrSuper || isKorwil || isKorcam}
                onOpenDaftarVoterModal={() => setShowVoterOcrModal(true)}
                onOpenCommandRegist={() => handleSelectTab('registrasi')}
                onTriggerCloudSync={onTriggerCloudSync}
                isSyncingCloud={isSyncingCloud}
              />
            </div>
          )}

          {/* 5. KELOLA RELAWAN (KHUSUS KORCAM — KECAMATAN PENUGASAN) */}
          {activeTab === 'kelola_relawan' && isKorcam && (
            <UserRoleManagementView
              mode="korcam_relawan"
              userAccounts={userAccounts}
              currentUser={staffUser}
              onAddUser={onAddUser}
              onUpdateUser={onUpdateUser}
              onDeleteUser={onDeleteUser}
              onToggleUserStatus={onToggleUserStatus}
              onChangeUserStatus={onChangeUserStatus}
              onRefreshUsers={onRefreshUsers}
              onAwardPoints={onAwardPoints}
            />
          )}

          {/* 5b. KELOLA KORCAM DAN RELAWAN (KHUSUS KORWIL — KOTA / WILAYAH PENUGASAN) */}
          {activeTab === 'kelola_korcam_relawan' && isKorwil && (
            <UserRoleManagementView
              mode="korwil_team"
              userAccounts={userAccounts}
              currentUser={staffUser}
              onAddUser={onAddUser}
              onUpdateUser={onUpdateUser}
              onDeleteUser={onDeleteUser}
              onToggleUserStatus={onToggleUserStatus}
              onChangeUserStatus={onChangeUserStatus}
              onRefreshUsers={onRefreshUsers}
              onAwardPoints={onAwardPoints}
            />
          )}

          {/* 6. MONITORING RELAWAN (LIVE MAP & DAFTAR REAL-TIME FIRESTORE — DIPROTEKSI UNTUK RELAWAN) */}
          {activeTab === 'monitoring_kader' && canAccessMonitoringMenu && (
            <MonitoringMapView
              currentUser={staffUser}
              userAccounts={userAccounts}
            />
          )}

          {/* 7. COMMAND CENTER (ADMIN & SUPERADMIN) */}
          {activeTab === 'command_center' && isAdminOrSuper && (
            <div className="space-y-5 sm:space-y-6">
              <DashboardExecutiveOverview
                staffUser={staffUser}
                scopedVoters={scopedVoters}
                scopedUsers={scopedManagedAccounts}
                allUsers={userAccounts}
                c1Records={c1Records}
                isAdminOrSuper={isAdminOrSuper}
                isSuperAdminOnly={isSuperAdminOnly}
                isKorwil={isKorwil}
                isKorcam={isKorcam}
                isRelawan={isRelawan}
                onNotify={onNotify}
              />
              <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs space-y-4">
                <CommandCenterView
                  aspirasiList={aspirasiList}
                  c1Records={c1Records}
                  b1Records={b1Records}
                  voterList={voterOcrRecords}
                  onUpdateAspirasiStatus={onUpdateAspirasiStatus}
                  surveyList={surveyList}
                  dptList={dptList}
                  onAddDptVoter={onSaveDptVoter}
                  blaztLogs={blaztLogs}
                  onTriggerBlazt={onTriggerBlazt}
                  onSubmitC1={onSubmitC1}
                  onSubmitB1={onSubmitB1}
                  onSubmitSurvey={onSubmitSurvey}
                  timSuksesList={timSuksesList}
                  userAccounts={userAccounts}
                  onSaveTimSukses={onSaveTimSukses}
                  onSaveVoter={onSaveVoter}
                  onResetDataToZero={onResetDataToZero}
                />
              </div>
            </div>
          )}

          {/* 8. ASPIRASI ESTAFET BERJENJANG (Relawan -> Korwil -> Korcam -> Admin -> Superadmin) */}
          {activeTab === 'aspirasi' && (
            <AspirasiEstafetView
              staffUser={staffUser}
              scopedData={aspirasiScoped}
              isLoading={isLoadingAspirasiEstafet}
              errorMessage={aspirasiEstafetError}
              onNotify={onNotify}
            />
          )}

          {/* 8b. KOMUNIKASI TIM INTERNAL BERJENJANG */}
          {activeTab === 'komunikasi_tim' && (
            <KomunikasiTim
              currentUser={staffUser}
              allUsers={userAccounts}
              threads={internalChatThreads}
              onNotify={onNotify}
            />
          )}

          {/* 9. OPERASI LAPANGAN */}
          {activeTab === 'operasi_lapangan' && canAccessFieldOps && (() => {
            const normalizedStaffRole = String(staffUser.role || '')
              .trim()
              .toLowerCase()
              .replace(/[\s_-]+/g, '');
            const showKelolaPartaiHierarchy =
              platformOrigin === 'Kelola Partai' &&
              (isAdminOrSuper ||
                normalizedStaffRole === 'adminpusat' ||
                normalizedStaffRole === 'admindaerah' ||
                normalizedStaffRole === 'superadmin' ||
                normalizedStaffRole === 'zuperadmin');

            if (!showKelolaPartaiHierarchy) {
              return (
                <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs space-y-4">
                  <GroundOperationsView
                    onRegisterVoter={onRegisterVoterField}
                    kaderPoints={kaderPoints}
                  />
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {/* 2-Tab Navigation khusus Kelola Partai (?mode=pusat) */}
                <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-xs flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOperasiLapanganTab('hierarchy')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      operasiLapanganTab === 'hierarchy'
                        ? 'bg-[#0B1E4A] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    Hirarki &amp; Aktivitas Konstituen
                  </button>
                  <button
                    type="button"
                    onClick={() => setOperasiLapanganTab('existing')}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      operasiLapanganTab === 'existing'
                        ? 'bg-[#0B1E4A] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    Peta / Monitoring Lapangan Existing
                  </button>
                </div>

                {operasiLapanganTab === 'hierarchy' ? (
                  <OperasiLapanganHierarchyMonitor
                    staffUser={staffUser}
                    initialUsers={userAccounts}
                    initialVoters={voterOcrRecords}
                  />
                ) : (
                  <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200 shadow-xs space-y-4">
                    <GroundOperationsView
                      onRegisterVoter={onRegisterVoterField}
                      kaderPoints={kaderPoints}
                    />
                  </div>
                )}
              </div>
            );
          })()}

          {/* 10. PANEL MANAJEMEN KAMPANYE (Korwil, Korcam, Admin, SuperAdmin) */}
          {activeTab === 'kelola_voters' && canAccessCampaignPanel && (
            <SuperadminView
              events={events}
              rewards={rewards}
              calegInfoList={calegInfoList}
              onNotify={onNotify}
              hasGoogleSuperAdmin={hasGoogleSuperAdmin}
              onConnectGoogleAdmin={onConnectGoogleAdmin}
              panelTitle="Panel Manajemen Kampanye"
              isSuperAdmin={staffUser.role === 'super_admin'}
              currentUser={staffUser}
            />
          )}

          {/* 11. KELOLA ROLE & USER (Admin & SuperAdmin Full CRUD) */}
          {activeTab === 'kelola_akun' && isAdminOrSuper && (
            <UserRoleManagementView
              mode="full"
              userAccounts={userAccounts}
              currentUser={staffUser}
              onAddUser={onAddUser}
              onUpdateUser={onUpdateUser}
              onDeleteUser={onDeleteUser}
              onToggleUserStatus={onToggleUserStatus}
              onChangeUserStatus={onChangeUserStatus}
              onSaveTimSukses={onSaveTimSukses}
              onRefreshUsers={onRefreshUsers}
              onAwardPoints={onAwardPoints}
            />
          )}

          {/* 11b. KELOLA AGENT & HELPDESK (Admin & SuperAdmin Isolated Helpdesk Manager) */}
          {activeTab === 'kelola_helpdesk' && isAdminOrSuper && (
            <AdminHelpdeskManagerView
              adminUser={{
                id: staffUser.id,
                nama: staffUser.nama,
                role: staffUser.role,
              }}
              onNotify={onNotify}
            />
          )}

          {/* 11c. SIMULASI & UJI COBA DATA DUMMY (STRICTLY SUPER ADMIN / ZUPER ADMIN ONLY) */}
          {activeTab === 'simulasi_dummy' && isSuperAdminOnly && (
            <DummySimulationPanel
              currentUser={staffUser}
              voterOcrRecords={voterOcrRecords}
              userAccounts={userAccounts}
              onRefreshUsers={onRefreshUsers}
              onNotify={onNotify}
            />
          )}

          {/* 11d. CMS KELOLA BERITA & ARTIKEL WEBSITE (SUPERADMIN / ADMIN PUSAT ONLY) */}
          {activeTab === 'cms_informasi' && canManageCms && (
            <CmsInformasiManager
              db={db}
              auth={auth}
              currentUser={{
                id: staffUser.id,
                name: staffUser.nama,
                email: staffUser.email,
                role: staffUser.role,
              }}
            />
          )}

          {/* 12. PROFIL SAYA */}
          {activeTab === 'profil' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
                  {renderAvatar('w-20 h-20', 'text-2xl')}
                  <div className="space-y-2 flex-1 min-w-0">
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-900 truncate">
                        {staffUser.nama}
                      </h2>
                      <p className="text-xs text-slate-500 font-mono">@{staffUser.username}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isUploadingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>
                          {isUploadingPhoto
                            ? 'Mengunggah Foto...'
                            : staffUser.fotoUrl
                            ? 'Ganti Foto Profil'
                            : 'Unggah Foto Profil'}
                        </span>
                      </button>

                      {staffUser.fotoUrl && (
                        <button
                          type="button"
                          disabled={isUploadingPhoto}
                          onClick={handleRemovePhoto}
                          className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Foto</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Identity Details — Informasi Data Pribadi Lengkap */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Informasi Data Pribadi &amp; Penugasan
                    </h3>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${roleMeta.badgeClass}`}
                      >
                        {roleMeta.icon}
                        <span>{roleMeta.label}</span>
                      </span>
                      {!isEditingProfile && (
                        <button
                          type="button"
                          onClick={handleOpenEditProfile}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit Profil</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditingProfile ? (
                    <form
                      onSubmit={handleSaveEditProfile}
                      className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-teal-200 space-y-4 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                        <div>
                          <p className="text-sm font-extrabold text-slate-900">Edit Data Profil</p>
                          <p className="text-[11px] text-slate-500">
                            Anda dapat memperbarui data pribadi. Role Akses, Jabatan/Divisi, dan Wilayah Penugasan bersifat terkunci.
                          </p>
                        </div>
                      </div>

                      {profileEditError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>{profileEditError}</span>
                        </div>
                      )}

                      {/* Editable Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1">
                          <label className="text-slate-700 font-bold flex items-center gap-1.5">
                            <UserIcon className="w-3.5 h-3.5 text-teal-700" />
                            <span>Nama Lengkap *</span>
                          </label>
                          <input
                            type="text"
                            value={editNama}
                            onChange={(e) => setEditNama(e.target.value)}
                            maxLength={120}
                            required
                            placeholder="Masukkan nama lengkap"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-700 font-bold flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-teal-700" />
                            <span>NIK</span>
                          </label>
                          <input
                            type="text"
                            value={editNik}
                            onChange={(e) => setEditNik(e.target.value)}
                            maxLength={32}
                            placeholder="Masukkan 16 digit NIK"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-700 font-bold flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-teal-700" />
                            <span>Email</span>
                          </label>
                          <input
                            type="email"
                            value={editEmail}
                            onChange={(e) => setEditEmail(e.target.value)}
                            maxLength={150}
                            placeholder="nama@email.com"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-slate-700 font-bold flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-teal-700" />
                            <span>Nomor Telepon / WhatsApp</span>
                          </label>
                          <input
                            type="tel"
                            value={editNoHp}
                            onChange={(e) => setEditNoHp(e.target.value)}
                            maxLength={30}
                            placeholder="08xxxxxxxxxx"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </div>
                      </div>

                      {/* Locked / Read-Only Fields: Role, Jabatan/Divisi, Wilayah */}
                      <div className="pt-2 border-t border-slate-200 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                          <Lock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Data Terkunci (Hanya dapat diubah oleh Admin / Koordinator)</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 space-y-0.5 opacity-90">
                            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Role Akses
                            </span>
                            <p className="text-xs font-extrabold text-slate-700">{roleMeta.label}</p>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 space-y-0.5 opacity-90">
                            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Jabatan / Divisi
                            </span>
                            <p className="text-xs font-bold text-slate-700 truncate" title={staffJabatanDivisi}>
                              {staffJabatanDivisi}
                            </p>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 space-y-0.5 opacity-90">
                            <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Wilayah Penugasan
                            </span>
                            <p className="text-xs font-bold text-slate-700 truncate" title={staffWilayahDetail.sequence}>
                              {staffWilayahDetail.sequence}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={handleCancelEditProfile}
                          disabled={isSavingProfile}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingProfile}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isSavingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="text-slate-500 flex items-center gap-1.5 font-semibold">
                          <UserIcon className="w-3.5 h-3.5" /> Nama Lengkap
                        </span>
                        <p className="text-sm font-extrabold text-slate-900">
                          {staffUser.nama || '-'}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          @{staffUser.username || '-'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="text-slate-500 flex items-center gap-1.5 font-semibold">
                          <CreditCard className="w-3.5 h-3.5" /> NIK
                        </span>
                        <p className="text-sm font-extrabold font-mono text-slate-900 tracking-wide">
                          {staffUser.nik && staffUser.nik.trim() ? staffUser.nik : '-'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Nomor Induk Kependudukan
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="text-slate-500 flex items-center gap-1.5 font-semibold">
                          <Mail className="w-3.5 h-3.5" /> Email &amp; Nomor Telepon / WhatsApp
                        </span>
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {staffUser.email || '-'}
                        </p>
                        <p className="text-[11px] font-mono font-semibold text-slate-700 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-teal-600 shrink-0" />
                          <span>{staffUser.noHp || '-'}</span>
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="text-slate-500 flex items-center gap-1.5 font-semibold">
                          <MapPin className="w-3.5 h-3.5" /> Wilayah Penugasan (Kota / Kec / Kel)
                        </span>
                        <p className="text-sm font-bold text-slate-900">
                          {staffWilayahDetail.sequence}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Kota: <span className="font-semibold text-slate-700">{staffWilayahDetail.kota}</span> · Kec:{' '}
                          <span className="font-semibold text-slate-700">{staffWilayahDetail.kecamatan}</span> · Kel:{' '}
                          <span className="font-semibold text-slate-700">{staffWilayahDetail.kelurahan}</span>
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="text-slate-500 flex items-center gap-1.5 font-semibold">
                          <Briefcase className="w-3.5 h-3.5" /> Jabatan / Divisi
                        </span>
                        <p className="text-sm font-bold text-slate-900">
                          {staffJabatanDivisi}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Jabatan: {staffUser.jabatan || '-'} · Divisi: {staffUser.divisi || '-'}
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                        <span className="text-slate-500 flex items-center gap-1.5 font-semibold">
                          <Shield className="w-3.5 h-3.5" /> Role Akses
                        </span>
                        <div className="pt-0.5 flex items-center gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${roleMeta.badgeClass}`}
                          >
                            {roleMeta.label}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-amber-700">
                            {kaderPoints.toLocaleString('id-ID')} Poin
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Hirarki Penanggung Jawab: Khusus Korcam */}
                {isKorcam && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                        Nama Korwil (Atasan Wilayah)
                      </p>
                      <p className="text-sm font-extrabold text-slate-900 truncate">
                        {resolvedSupervisors.korwilName}
                      </p>
                    </div>
                  </div>
                )}

                {/* Hirarki Penanggung Jawab: Khusus Relawan */}
                {isRelawan && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                    <div className="flex items-center gap-2 text-amber-900">
                      <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0" />
                      <span className="text-[11px] font-extrabold uppercase tracking-wide">
                        Hirarki Koordinator Pembina
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-white/80 border border-amber-200/80 space-y-0.5">
                        <span className="text-[11px] font-bold text-slate-500 block">
                          Nama Korcam
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 block truncate">
                          {resolvedSupervisors.korcamName}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-white/80 border border-amber-200/80 space-y-0.5">
                        <span className="text-[11px] font-bold text-slate-500 block">
                          Nama Korwil
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 block truncate">
                          {resolvedSupervisors.korwilName}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={isSyncingProfile}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncingProfile ? 'animate-spin' : ''}`} />
                    <span>Muat Ulang Data Profil</span>
                  </button>

                  <button
                    type="button"
                    onClick={onLogout}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar Akun</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar — Fixed 4-Tab Native Ergonomics */}
      <nav
        aria-label="Navigasi Portal Swaraku"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] shadow-[0_-4px_16px_-6px_rgba(15,23,42,0.08)]"
      >
        <div className="grid grid-cols-4 items-center h-16 px-1">
          {mobileBottomItems.map((tabId) => {
            const item = navItems.find((n) => n.id === tabId);
            if (!item) return null;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`relative min-h-[48px] w-full px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-600'
                    : 'text-slate-500 hover:text-slate-900 active:text-slate-900'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 w-7 h-0.5 rounded-full bg-blue-600"
                  />
                )}
                <span className="[&>svg]:w-5 [&>svg]:h-5">{item.icon}</span>
                <span className="text-[11px] font-semibold tracking-tight leading-none truncate max-w-full">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Confirm Reset Modal for Peta Suara */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">
                  Reset Data Peta Suara ke 0?
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Tindakan ini mengosongkan tampilan daftar voter &amp; wilayah kerja di layar aktif Anda.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDataToZero();
                  setConfirmResetOpen(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                Ya, Kosongkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supporting Operational Modals */}
      <FormC1UploadModal
        isOpen={showC1Modal}
        onClose={() => setShowC1Modal(false)}
        defaultTps={staffUser.kelurahan || 'Kel. Cilandak Barat'}
        defaultSaksiNama={staffUser.nama}
        onSubmitC1={onSubmitC1}
      />

      <FormB1UploadModal
        isOpen={showB1Modal}
        onClose={() => setShowB1Modal(false)}
        defaultKoordinator={staffUser.nama}
        onSubmitB1={onSubmitB1}
      />

      <QuickCountModal
        isOpen={showQuickCountModal}
        onClose={() => setShowQuickCountModal(false)}
        c1Records={c1Records}
        b1Records={b1Records}
        onOpenUploadC1={() => {
          setShowQuickCountModal(false);
          setShowC1Modal(true);
        }}
        onOpenUploadB1={() => {
          setShowQuickCountModal(false);
          setShowB1Modal(true);
        }}
      />

      <WhatsAppBlaztModal
        isOpen={showBlaztModal}
        onClose={() => setShowBlaztModal(false)}
        blaztLogs={blaztLogs}
        onTriggerBlazt={onTriggerBlazt}
      />

      <TambahNikUndangTemanModal
        isOpen={showTambahNikModal}
        onClose={() => setShowTambahNikModal(false)}
        profile={staffVoterProfile}
        invitedList={invitedList}
        onAddInvitedFriend={onAddInvitedFriend}
      />

      <PendaftaranVoterOcrModal
        isOpen={showVoterOcrModal}
        onClose={() => setShowVoterOcrModal(false)}
        onSaveVoter={handleSaveVoterWithRole}
        defaultTps={staffUser.kelurahan || 'Cilandak Barat'}
        kaderNama={staffUser.nama}
      />

      <QuickCountOcrModal
        isOpen={showQuickCountOcrModal}
        onClose={() => setShowQuickCountOcrModal(false)}
        onApproveC1={(data) => onSubmitC1(data)}
        onApproveB1={(data) => onSubmitB1(data)}
        defaultTps={staffUser.kelurahan || 'Cilandak Barat'}
        saksiNama={staffUser.nama}
      />

      <ElectabilitySurveyModal
        isOpen={showSurveyModal}
        onClose={() => setShowSurveyModal(false)}
        surveyList={surveyList}
        onSubmitSurvey={onSubmitSurvey}
      />

      <CekTpsAiModal
        isOpen={showCekTpsAiModal}
        onClose={() => setShowCekTpsAiModal(false)}
        onSaveVoter={onSaveDptVoter}
      />

      <AutoCekNikModal
        isOpen={showAutoCekNikModal}
        onClose={() => setShowAutoCekNikModal(false)}
        onSaveVoter={onSaveDptVoter}
      />

      <InAppHelpdesk
        staffUser={staffUser}
        platformOrigin={
          platformOrigin ||
          (isAdminOrSuper ? 'Kelola Partai' : 'Kelola Operasi Lapangan')
        }
      />
    </div>
  );
};
