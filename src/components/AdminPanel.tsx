import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Users,
  UserPlus,
  Sparkles,
  Calendar,
  CreditCard,
  Tags,
  Settings as SettingsIcon,
  QrCode,
  LogOut,
  Plus,
  Edit3,
  Trash2,
  Copy,
  RefreshCw,
  CheckCircle2,
  Check,
  MessageCircle,
  Download,
  ExternalLink,
  Search,
  Upload,
  Loader2,
  ArrowLeft,
  ShieldCheck,
  Save,
  Clock,
  X,
  Wallet,
  FileSignature,
  FileSpreadsheet,
  ClipboardList,
  Lock,
  Newspaper,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toast } from 'sonner';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
  DailyShowcasePost,
  EventInterest,
  FinancialPayment,
  MemberRecord,
  MemberStatus,
  PageBackgroundMode,
  PageThemeOverride,
  PreRegistration,
  ServiceMode,
  SubscriptionStatus,
} from '../types';
import { getAdminCardTheme, getBrandTheme, normalizeHexForPicker } from '../utils/brandTheme';
import { api, ApiError, getAdminToken, setAdminToken } from '../services/apiClient';
import { compressToSquareWebP1080, compressToWebPFit } from '../utils/imageCompressor';
import {
  buildWhatsAppUrl,
  formatDateTimeBR,
  formatRemaining24h,
  isValidDateBR,
  maskCurrencyBRL,
  maskPhoneBR,
  maskTime24h,
  normalizeSearchText,
} from '../utils/brDate';
import { BrazilianDatePicker } from './BrazilianDatePicker';
import { LiveThemePreview } from './LiveThemePreview';
import { FinancialCommissionTab } from './FinancialCommissionTab';
import { ContractsTab } from './ContractsTab';
import { exportAdminContactsExcel } from '../utils/excelExport';
import { WhatsAppGroupNotifyModal } from './WhatsAppGroupNotifyModal';
import { QuestionnaireTab } from './QuestionnaireTab';
import { SiteContentAdminTab } from './SiteContentAdminTab';

interface AdminPanelProps {
  settings: CommunitySettings;
  themeSettings?: CommunitySettings;
  onSettingsUpdated: (next: CommunitySettings) => void;
  onNavigate: (route: AppRoute) => void;
}

type AdminTab =
  | 'members'
  | 'prereg'
  | 'questionnaire'
  | 'site_content'
  | 'moderation'
  | 'events'
  | 'contracts'
  | 'asaas'
  | 'financial'
  | 'categories'
  | 'appearance'
  | 'links';

const PAGE_VISUAL_TABS: Array<{ id: 'global' | AppRoute; label: string; pathHint: string }> = [
  { id: 'global', label: 'Padrão (Todas)', pathHint: 'Base geral de todo o sistema' },
  { id: 'vitrine', label: 'Vitrine Pública', pathHint: 'Página principal dos clientes (/)' },
  { id: 'site', label: 'Site Institucional', pathHint: 'Página oficial da comunidade (/site)' },
  { id: 'clube', label: 'Clube das Membras', pathHint: 'Área exclusiva das membras (/clube)' },
  { id: 'admin', label: 'Painel Admin', pathHint: 'Área administrativa (/admin)' },
];

interface ColorHexFieldProps {
  label: string;
  value: string;
  fallback: string;
  onChange: (next: string) => void;
  borderColor: string;
}

const ColorHexField: React.FC<ColorHexFieldProps> = ({
  label,
  value,
  fallback,
  onChange,
  borderColor,
}) => {
  const pickerHex = normalizeHexForPicker(value, fallback);
  return (
    <div className="space-y-1">
      <label className="block text-xs font-bold truncate">{label}</label>
      <div
        className="flex items-center gap-1.5 p-1 rounded-xl border"
        style={{ borderColor }}
      >
        <input
          type="color"
          value={pickerHex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-10 h-9 rounded-lg cursor-pointer shrink-0 border-0 bg-transparent p-0"
          title={`Selecionar ${label}`}
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => {
            let v = e.target.value.trim();
            if (v && !v.startsWith('#') && /^[0-9a-fA-F]{1,6}$/.test(v)) {
              v = `#${v}`;
            }
            onChange(v.toUpperCase());
          }}
          placeholder={fallback.toUpperCase()}
          maxLength={9}
          spellCheck={false}
          className="w-full min-w-0 px-2 py-1.5 text-xs font-mono font-bold uppercase bg-transparent border-0 outline-none"
        />
      </div>
    </div>
  );
};

const SUB_LABELS: Record<SubscriptionStatus, { label: string; color: string }> = {
  em_dia: { label: 'Em dia', color: '#10b981' },
  pendente: { label: 'Pendente', color: '#f59e0b' },
  inadimplente: { label: 'Inadimplente', color: '#ef4444' },
  isenta: { label: 'Isenta', color: '#6366f1' },
};

const STATUS_LABELS: Record<MemberStatus, { label: string; color: string }> = {
  ativo: { label: 'Ativa', color: '#10b981' },
  pausado: { label: 'Pausada', color: '#6b7280' },
  inadimplente: { label: 'Bloqueada (Mensalidade)', color: '#ef4444' },
};

export const AdminPanel: React.FC<AdminPanelProps> = ({
  settings,
  themeSettings,
  onSettingsUpdated,
  onNavigate,
}) => {
  const activeVisual = themeSettings || settings;
  const sidebarTheme = getBrandTheme(activeVisual);
  const theme = getAdminCardTheme(sidebarTheme);

  // Auth states
  const [authStatus, setAuthStatus] = useState<'loading' | 'unclaimed' | 'login' | 'authed'>('loading');
  const [authError, setAuthError] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Dashboard data
  const [activeTab, setActiveTab] = useState<AdminTab>('members');
  const [loadingData, setLoadingData] = useState(false);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [preRegs, setPreRegs] = useState<PreRegistration[]>([]);
  const [dailyPosts, setDailyPosts] = useState<DailyShowcasePost[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [eventInterests, setEventInterests] = useState<EventInterest[]>([]);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [payments, setPayments] = useState<FinancialPayment[]>([]);
  const [asaasConfigured, setAsaasConfigured] = useState(false);

  // Edit Daily Post (Vitrine 24h) modal state
  const [editingDailyPost, setEditingDailyPost] = useState<DailyShowcasePost | null>(null);
  const [editDailyText, setEditDailyText] = useState('');
  const [editDailyLinkUrl, setEditDailyLinkUrl] = useState('');
  const [editDailyImages, setEditDailyImages] = useState<string[]>([]);
  const [uploadingDailyEditImg, setUploadingDailyEditImg] = useState(false);
  const [savingDailyEdit, setSavingDailyEdit] = useState(false);
  const [confirmDeleteDailyPostId, setConfirmDeleteDailyPostId] = useState<string | null>(null);

  // Member search & modal
  const [memberSearch, setMemberSearch] = useState('');
  const [opportunityFilter, setOpportunityFilter] = useState<
    'all' | 'lives' | 'supplier' | 'events' | 'sponsor'
  >('all');
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [savingMember, setSavingMember] = useState(false);
  const [uploadingMemberLogo, setUploadingMemberLogo] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    whatsapp: '',
    email: '',
    address: '',
    brandName: '',
    categoryId: '',
    servicesSummary: '',
    keywordsText: '',
    bio: '',
    city: '',
    serviceMode: 'ambos' as ServiceMode,
    instagram: '',
    website: '',
    logo: '/icon-512.png',
    accessCode: '',
    status: 'ativo' as MemberStatus,
    subscriptionStatus: 'em_dia' as SubscriptionStatus,
    asaasInvoiceUrl: '',
    featured: false,
    notes: '',
  });
  const [extraBrandModal, setExtraBrandModal] = useState<{
    member: MemberRecord;
    editingBrand: BrandProfile | null;
  } | null>(null);
  const [savingExtraBrand, setSavingExtraBrand] = useState(false);
  const [uploadingExtraBrandLogo, setUploadingExtraBrandLogo] = useState(false);
  const [deletingExtraBrandId, setDeletingExtraBrandId] = useState<string | null>(null);
  const [extraBrandForm, setExtraBrandForm] = useState({
    brandName: '',
    ownerName: '',
    categoryId: '',
    servicesSummary: '',
    keywordsText: '',
    bio: '',
    city: '',
    serviceMode: 'ambos' as ServiceMode,
    whatsapp: '',
    instagram: '',
    website: '',
    logo: '/icon-512.png',
    featured: false,
  });

  // Pre-reg filter
  const [preRegFilter, setPreRegFilter] = useState<'all' | 'externo' | 'indicacao'>('all');

  // Event form
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    dateBr: '',
    timeBr: '19:00',
    location: '',
    priceInfo: '',
    maxSpots: '',
    image: '',
    active: true,
  });
  const [savingEvent, setSavingEvent] = useState(false);
  const [uploadingEventImg, setUploadingEventImg] = useState(false);
  const [selectedInterestEventId, setSelectedInterestEventId] = useState<string>('all');
  const [lastSavedEventForNotify, setLastSavedEventForNotify] = useState<Partial<CommunityEvent> | null>(null);
  const [waNotifyModal, setWaNotifyModal] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    defaultMessage: string;
  }>({ open: false, title: '', subtitle: '', defaultMessage: '' });

  // Category / Area form
  const [newCategoryTitle, setNewCategoryTitle] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryTitle, setEditingCategoryTitle] = useState('');
  const [savingEditCategory, setSavingEditCategory] = useState(false);
  const [quickAreaOpen, setQuickAreaOpen] = useState(false);
  const [quickAreaTitle, setQuickAreaTitle] = useState('');
  const [savingQuickArea, setSavingQuickArea] = useState(false);

  // Appearance, Configuracoes & site form
  const [settingsForm, setSettingsForm] = useState<CommunitySettings>(settings);
  const [visualScope, setVisualScope] = useState<'global' | AppRoute>('global');
  const [previewRoute, setPreviewRoute] = useState<AppRoute>('vitrine');
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingSettingAsset, setUploadingSettingAsset] = useState<string | null>(null);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const updatePageTheme = (routeKey: AppRoute, patch: Partial<PageThemeOverride>) => {
    setSettingsForm((prev) => {
      const current = prev.pageThemes?.[routeKey] || {};
      const nextEnabled = patch.enabled !== undefined ? patch.enabled : true;
      return {
        ...prev,
        pageThemes: {
          ...(prev.pageThemes || {}),
          [routeKey]: {
            ...current,
            ...patch,
            enabled: nextEnabled,
          },
        },
      };
    });
  };

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await api.adminDashboard();
      setMembers(data.members || []);
      setBrands(data.brands || []);
      setPreRegs(data.preRegistrations || []);
      setDailyPosts(data.dailyPosts || []);
      setEvents(data.events || []);
      setEventInterests(data.eventInterests || []);
      setCategories(data.categories || []);
      setPayments(data.payments || []);
      setAsaasConfigured(Boolean(data.asaasConfigured));
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        setAdminToken(null);
        setAuthStatus('login');
      } else {
        toast.error(err?.message || 'Erro ao carregar o painel.');
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (getAdminToken()) {
        setAuthStatus('authed');
        await loadDashboard();
        return;
      }
      try {
        const res = await api.adminAuthStatus();
        if (!active) return;
        setAuthStatus(res.configured ? 'login' : 'unclaimed');
      } catch (err: any) {
        if (!active) return;
        setAuthError(err?.message || 'Erro ao conectar ao servidor.');
        setAuthStatus('login');
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim().length < 4) {
      toast.error('Crie uma senha com pelo menos 4 caracteres.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      toast.error('As senhas não conferem.');
      return;
    }
    setAuthError('');
    setSubmittingAuth(true);
    try {
      const res = await api.adminClaim(passwordInput.trim());
      setAdminToken(res.token);
      setAuthStatus('authed');
      setPasswordInput('');
      setConfirmPasswordInput('');
      toast.success('Senha administrativa configurada com sucesso!');
      await loadDashboard();
    } catch (err: any) {
      const msg = err?.message || 'Erro ao criar senha administrativa.';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLoginAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim()) return;
    setAuthError('');
    setSubmittingAuth(true);
    try {
      const res = await api.adminLogin(passwordInput.trim());
      setAdminToken(res.token);
      setAuthStatus('authed');
      setPasswordInput('');
      await loadDashboard();
    } catch (err: any) {
      const msg = err?.message || 'Senha incorreta.';
      setAuthError(msg);
      toast.error(msg);
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogoutAdmin = () => {
    setAdminToken(null);
    setAuthStatus('login');
    toast.success('Sessão administrativa encerrada.');
  };

  // --- Member CRUD helpers ---
  const brandsByMemberId = useMemo(() => {
    const primaryByMember = new Map<string, string>();
    for (const m of members) {
      if (m.brandId) primaryByMember.set(m.id, m.brandId);
    }
    const map = new Map<string, BrandProfile[]>();
    for (const b of brands) {
      const list = map.get(b.memberId) || [];
      list.push(b);
      map.set(b.memberId, list);
    }
    for (const [mId, list] of map.entries()) {
      const primaryId = primaryByMember.get(mId);
      list.sort((a, b) => {
        if (primaryId && a.id === primaryId) return -1;
        if (primaryId && b.id === primaryId) return 1;
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
    }
    return map;
  }, [brands, members]);

  const brandByMemberId = useMemo(() => {
    const map = new Map<string, BrandProfile>();
    for (const [mId, list] of brandsByMemberId.entries()) {
      if (list[0]) map.set(mId, list[0]);
    }
    return map;
  }, [brandsByMemberId]);

  const openAddExtraBrandModal = (member: MemberRecord) => {
    setExtraBrandForm({
      brandName: '',
      ownerName: member.name || '',
      categoryId: categories[0]?.id || '',
      servicesSummary: '',
      keywordsText: '',
      bio: '',
      city: brandByMemberId.get(member.id)?.city || '',
      serviceMode: 'ambos',
      whatsapp: member.whatsapp ? maskPhoneBR(member.whatsapp) : '',
      instagram: '',
      website: '',
      logo: '/icon-512.png',
      featured: false,
    });
    setExtraBrandModal({ member, editingBrand: null });
  };

  const openEditExtraBrandModal = (member: MemberRecord, brand: BrandProfile) => {
    setExtraBrandForm({
      brandName: brand.brandName || '',
      ownerName: brand.ownerName || member.name || '',
      categoryId: brand.categoryId || categories[0]?.id || '',
      servicesSummary: brand.servicesSummary || '',
      keywordsText: (brand.keywords || []).join(', '),
      bio: brand.bio || '',
      city: brand.city || '',
      serviceMode: brand.serviceMode || 'ambos',
      whatsapp: brand.whatsapp ? maskPhoneBR(brand.whatsapp) : member.whatsapp ? maskPhoneBR(member.whatsapp) : '',
      instagram: brand.instagram || '',
      website: brand.website || '',
      logo: brand.logo || '/icon-512.png',
      featured: Boolean(brand.featured),
    });
    setExtraBrandModal({ member, editingBrand: brand });
  };

  const handleSaveExtraBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraBrandModal) return;
    if (!extraBrandForm.brandName.trim()) {
      toast.error('Informe o nome da marca.');
      return;
    }
    setSavingExtraBrand(true);
    try {
      const payload = {
        brandName: extraBrandForm.brandName.trim(),
        ownerName: extraBrandForm.ownerName.trim() || extraBrandModal.member.name,
        categoryId: extraBrandForm.categoryId,
        servicesSummary: extraBrandForm.servicesSummary.trim(),
        keywords: extraBrandForm.keywordsText,
        bio: extraBrandForm.bio.trim(),
        city: extraBrandForm.city.trim(),
        serviceMode: extraBrandForm.serviceMode,
        whatsapp: extraBrandForm.whatsapp.trim() || extraBrandModal.member.whatsapp,
        instagram: extraBrandForm.instagram.trim(),
        website: extraBrandForm.website.trim(),
        logo: extraBrandForm.logo,
        featured: extraBrandForm.featured,
      };
      if (extraBrandModal.editingBrand) {
        await api.adminUpdateMemberBrand(
          extraBrandModal.member.id,
          extraBrandModal.editingBrand.id,
          payload
        );
        toast.success('Marca adicional atualizada!');
      } else {
        await api.adminCreateMemberBrand(extraBrandModal.member.id, payload);
        toast.success('Nova marca vinculada a esta membra! Ela já aparece na Vitrine e no Clube.');
      }
      setExtraBrandModal(null);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar marca adicional.');
    } finally {
      setSavingExtraBrand(false);
    }
  };

  const handleDeleteExtraBrand = async (member: MemberRecord, brand: BrandProfile) => {
    setDeletingExtraBrandId(brand.id);
    try {
      await api.adminDeleteMemberBrand(member.id, brand.id);
      toast.success(`Marca "${brand.brandName}" removida.`);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao remover marca adicional.');
    } finally {
      setDeletingExtraBrandId(null);
    }
  };

  const openNewMemberModal = () => {
    setEditingMemberId(null);
    setMemberForm({
      name: '',
      whatsapp: '',
      email: '',
      address: '',
      brandName: '',
      categoryId: categories[0]?.id || '',
      servicesSummary: '',
      keywordsText: '',
      bio: '',
      city: '',
      serviceMode: 'ambos',
      instagram: '',
      website: '',
      logo: '/icon-512.png',
      accessCode: '',
      status: 'ativo',
      subscriptionStatus: 'em_dia',
      asaasInvoiceUrl: '',
      featured: false,
      notes: '',
    });
    setMemberModalOpen(true);
  };

  const openEditMemberModal = (member: MemberRecord) => {
    const brand = brandByMemberId.get(member.id);
    setEditingMemberId(member.id);
    setMemberForm({
      name: member.name || '',
      whatsapp: member.whatsapp ? maskPhoneBR(member.whatsapp) : '',
      email: member.email || '',
      address: member.address || '',
      brandName: brand?.brandName || member.brandName || '',
      categoryId: brand?.categoryId || categories[0]?.id || '',
      servicesSummary: brand?.servicesSummary || '',
      keywordsText: (brand?.keywords || []).join(', '),
      bio: brand?.bio || '',
      city: brand?.city || '',
      serviceMode: brand?.serviceMode || 'ambos',
      instagram: brand?.instagram || '',
      website: brand?.website || '',
      logo: brand?.logo || '/icon-512.png',
      accessCode: member.accessCode || '',
      status: member.status || 'ativo',
      subscriptionStatus: member.subscriptionStatus || 'em_dia',
      asaasInvoiceUrl: member.asaasInvoiceUrl || '',
      featured: Boolean(brand?.featured),
      notes: member.notes || '',
    });
    setMemberModalOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.name.trim() || !memberForm.whatsapp.trim()) {
      toast.error('Informe o nome e o WhatsApp com DDD.');
      return;
    }
    setSavingMember(true);
    try {
      const payload = {
        name: memberForm.name.trim(),
        whatsapp: memberForm.whatsapp.trim(),
        email: memberForm.email.trim(),
        address: memberForm.address.trim(),
        brandName: memberForm.brandName.trim() || memberForm.name.trim(),
        categoryId: memberForm.categoryId,
        servicesSummary: memberForm.servicesSummary.trim(),
        keywords: memberForm.keywordsText,
        bio: memberForm.bio.trim(),
        city: memberForm.city.trim(),
        serviceMode: memberForm.serviceMode,
        instagram: memberForm.instagram.trim(),
        website: memberForm.website.trim(),
        logo: memberForm.logo,
        accessCode: memberForm.accessCode.trim(),
        status: memberForm.status,
        subscriptionStatus: memberForm.subscriptionStatus,
        asaasInvoiceUrl: memberForm.asaasInvoiceUrl.trim(),
        featured: memberForm.featured,
        notes: memberForm.notes.trim(),
      };

      if (editingMemberId) {
        await api.adminUpdateMember(editingMemberId, payload);
        toast.success('Cadastro da membra e marca atualizado!');
      } else {
        const res = await api.adminCreateMember(payload);
        toast.success(`Membra cadastrada! Código de acesso: ${res.member.accessCode}`);
      }
      setMemberModalOpen(false);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar membra.');
    } finally {
      setSavingMember(false);
    }
  };

  const handleExportAdminExcel = () => {
    const count = exportAdminContactsExcel(members, brands);
    if (count === 0) {
      toast.error('Ainda não há cadastros para exportar.');
      return;
    }
    toast.success(`Planilha Excel baixada com ${count} ${count === 1 ? 'contato' : 'contatos'}!`);
  };

  const openEventWhatsAppNotify = (ev: Partial<CommunityEvent>) => {
    const clubUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/clube` : '/clube';
    const lines = [
      `✨ *NOVO EVENTO NO CLUBE ${(settings.brandName || 'DAMAS EM MOVIMENTO').toUpperCase()}!* ✨`,
      '',
      `📌 *${ev.title || 'Novo Evento'}*`,
      ev.dateBr ? `📅 Data: ${ev.dateBr}${ev.timeBr ? ` às ${ev.timeBr}` : ''}` : '',
      ev.location ? `📍 Local: ${ev.location}` : '',
      ev.priceInfo ? `💛 Investimento: ${ev.priceInfo}` : '',
      ev.description ? `\n${ev.description.trim()}` : '',
      '',
      `👉 Acesse o Clube para ver os detalhes e confirmar sua participação:`,
      clubUrl,
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

    setWaNotifyModal({
      open: true,
      title: 'Avisar Evento no Grupo do WhatsApp',
      subtitle: 'Edite o texto livremente se quiser personalizar antes de enviar para o grupo.',
      defaultMessage: lines.join('\n'),
    });
  };

  const handleDeleteMember = async (member: MemberRecord) => {
    try {
      await api.adminDeleteMember(member.id);
      toast.success(`${member.name} e sua marca foram removidas.`);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao remover membra.');
    }
  };

  const handleRegenerateCode = async (member: MemberRecord) => {
    try {
      const res = await api.adminUpdateMember(member.id, { regenerateCode: true });
      toast.success(`Novo código gerado para ${member.name}: ${res.member.accessCode}`);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao gerar novo código.');
    }
  };

  const handleQuickSubscriptionUpdate = async (
    member: MemberRecord,
    subscriptionStatus: SubscriptionStatus,
    status: MemberStatus
  ) => {
    try {
      await api.adminUpdateMember(member.id, { subscriptionStatus, status });
      toast.success(`Status de ${member.name} atualizado!`);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar status.');
    }
  };

  const handleApprovePreReg = async (item: PreRegistration) => {
    try {
      const res = await api.adminApprovePreReg(item.id);
      toast.success(
        `${item.name} aprovada! Código de acesso gerado: ${res.member.accessCode}`,
        { duration: 7000 }
      );
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao aprovar pré-cadastro.');
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const dateBr = eventForm.dateBr.trim();
    if (!eventForm.title.trim() || !isValidDateBR(dateBr)) {
      toast.error('Informe o título e uma data válida no formato DD/MM/AAAA.');
      return;
    }
    setSavingEvent(true);
    try {
      const payload = {
        title: eventForm.title.trim(),
        description: eventForm.description.trim(),
        dateBr,
        timeBr: eventForm.timeBr.trim(),
        location: eventForm.location.trim(),
        priceInfo: eventForm.priceInfo.trim(),
        maxSpots: eventForm.maxSpots ? Number(eventForm.maxSpots) : undefined,
        image: eventForm.image,
        active: eventForm.active,
      };
      if (editingEventId) {
        await api.adminUpdateEvent(editingEventId, payload);
        toast.success('Evento atualizado!');
      } else {
        await api.adminCreateEvent(payload);
        toast.success('Evento publicado no Clube das Membras!');
      }
      setLastSavedEventForNotify(payload);
      setEditingEventId(null);
      setEventForm({
        title: '',
        description: '',
        dateBr: '',
        timeBr: '19:00',
        location: '',
        priceInfo: '',
        maxSpots: '',
        image: '',
        active: true,
      });
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar evento.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleExportInterestsCsv = () => {
    const filtered =
      selectedInterestEventId === 'all'
        ? eventInterests
        : eventInterests.filter((i) => i.eventId === selectedInterestEventId);
    if (filtered.length === 0) {
      toast.info('Nenhuma interessada para exportar.');
      return;
    }
    const header = ['Evento', 'Nome', 'Marca', 'WhatsApp', 'Data Registro (Brasília)'];
    const rows = filtered.map((i) => [
      i.eventTitle,
      i.memberName,
      i.brandName,
      i.whatsapp,
      formatDateTimeBR(i.createdAt),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lista-interesse-eventos-damas.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Lista de interesse exportada (CSV)!');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryTitle.trim()) return;
    setSavingCategory(true);
    try {
      await api.adminSaveCategory({
        title: newCategoryTitle.trim(),
        order: categories.length + 1,
        active: true,
      });
      setNewCategoryTitle('');
      toast.success('Nova área de atuação adicionada!');
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao adicionar área.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleUpdateCategory = async (cat: BusinessCategory) => {
    const trimmed = editingCategoryTitle.trim();
    if (!trimmed) {
      toast.error('Informe o nome da área.');
      return;
    }
    setSavingEditCategory(true);
    try {
      await api.adminSaveCategory({
        id: cat.id,
        title: trimmed,
        order: cat.order,
        active: cat.active !== false,
      });
      setEditingCategoryId(null);
      setEditingCategoryTitle('');
      toast.success('Área de atuação atualizada!');
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar área.');
    } finally {
      setSavingEditCategory(false);
    }
  };

  const handleQuickCreateArea = async () => {
    const trimmed = quickAreaTitle.trim();
    if (!trimmed) {
      toast.error('Digite o nome da nova área.');
      return;
    }
    setSavingQuickArea(true);
    try {
      const res = await api.adminSaveCategory({
        title: trimmed,
        order: categories.length + 1,
        active: true,
      });
      const created = res.category as BusinessCategory;
      setCategories((prev) => [...prev, created]);
      setMemberForm((prev) => ({ ...prev, categoryId: created.id }));
      setQuickAreaTitle('');
      setQuickAreaOpen(false);
      toast.success(`Área "${created.title}" criada e selecionada!`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao criar nova área.');
    } finally {
      setSavingQuickArea(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.adminSaveSettings(settingsForm as unknown as Record<string, unknown>);
      onSettingsUpdated({ ...settings, ...res.settings });
      toast.success('Configurações salvas com sucesso!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar configurações.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveQuestionnaireSettings = async (patch: Partial<CommunitySettings>) => {
    const merged: CommunitySettings = { ...settingsForm, ...patch };
    const res = await api.adminSaveSettings(merged as unknown as Record<string, unknown>);
    const saved: CommunitySettings = { ...settings, ...merged, ...(res.settings || {}) };
    setSettingsForm(saved);
    onSettingsUpdated(saved);
  };

  const handleDownloadQrPng = (canvasId: string, filename: string) => {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;
    if (!canvas) {
      toast.error('QR Code ainda não carregou.');
      return;
    }
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success('QR Code PNG baixado!');
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success(`${label} copiado!`))
      .catch(() => toast.error('Não foi possível copiar.'));
  };

  const opportunityCounts = useMemo(() => {
    let lives = 0;
    let supplier = 0;
    let events = 0;
    let sponsor = 0;
    for (const m of members) {
      if (m.opportunities?.interestedLivesPodcasts) lives += 1;
      if (m.opportunities?.interestedSupplierAssociado) supplier += 1;
      if (m.opportunities?.interestedInPersonEvents) events += 1;
      if (m.opportunities?.interestedSponsor) sponsor += 1;
    }
    return { lives, supplier, events, sponsor };
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = normalizeSearchText(memberSearch);
    return members.filter((m) => {
      if (opportunityFilter === 'lives' && !m.opportunities?.interestedLivesPodcasts) return false;
      if (opportunityFilter === 'supplier' && !m.opportunities?.interestedSupplierAssociado) return false;
      if (opportunityFilter === 'events' && !m.opportunities?.interestedInPersonEvents) return false;
      if (opportunityFilter === 'sponsor' && !m.opportunities?.interestedSponsor) return false;

      if (!q) return true;
      const memberBrands = brandsByMemberId.get(m.id) || [];
      const hay = normalizeSearchText(
        [
          m.name,
          m.brandName || '',
          m.whatsapp,
          m.accessCode,
          ...memberBrands.map((b) => `${b.brandName} ${b.categoryName || ''}`),
          m.opportunities?.supplierContribution || '',
        ].join(' ')
      );
      return hay.includes(q);
    });
  }, [members, memberSearch, opportunityFilter, brandsByMemberId]);

  const filteredPreRegs = useMemo(() => {
    if (preRegFilter === 'all') return preRegs;
    return preRegs.filter((p) => p.origin === preRegFilter);
  }, [preRegs, preRegFilter]);

  const pendingPreRegsCount = useMemo(
    () => preRegs.filter((p) => p.status === 'pendente').length,
    [preRegs]
  );

  // --- AUTH GATES ---
  if (authStatus === 'loading') {
    return (
      <div className="flex-grow flex items-center justify-center min-h-[80vh]">
        <Loader2 size={30} className="animate-spin" style={{ color: sidebarTheme.primary }} />
      </div>
    );
  }

  if (authStatus === 'unclaimed' || authStatus === 'login') {
    const isClaim = authStatus === 'unclaimed';
    return (
      <div className="flex-grow flex items-center justify-center p-4 min-h-[80vh]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border backdrop-blur-xl p-7 sm:p-8 shadow-2xl space-y-6"
          style={{ backgroundColor: sidebarTheme.cardBg, borderColor: sidebarTheme.cardBorder }}
        >
          <div className="text-center space-y-3">
            <div
              className="w-20 h-20 rounded-full mx-auto p-1 border-2 overflow-hidden shadow-lg"
              style={{ borderColor: sidebarTheme.primary, backgroundColor: sidebarTheme.cardBgSolid }}
            >
              <img
                src={settings.logo || '/icon-512.png'}
                alt="Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: sidebarTheme.primary }}>
                Gestão Exclusiva
              </span>
              <h1 className="text-2xl font-serif font-bold mt-1" style={{ color: sidebarTheme.brandText }}>
                {isClaim ? 'Criar Senha do Painel Admin' : `Painel Admin · ${settings.brandName}`}
              </h1>
              <p className="text-xs mt-1.5" style={{ color: sidebarTheme.textMuted }}>
                {isClaim
                  ? 'Primeiro acesso detectado. Defina sua senha segura para proteger o Painel Administrativo.'
                  : 'Área restrita à administração da comunidade.'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl border border-red-400/50 bg-red-500/15 text-xs text-center" style={{ color: sidebarTheme.text }}>
              {authError}
            </div>
          )}

          <form onSubmit={isClaim ? handleClaimAdmin : handleLoginAdmin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: sidebarTheme.text }}>
                {isClaim ? 'Nova senha administrativa (mín. 4 caracteres)' : 'Senha de acesso'}
              </label>
              <input
                type="password"
                required
                minLength={isClaim ? 4 : 1}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (authError) setAuthError('');
                }}
                placeholder="Digite sua senha"
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: sidebarTheme.inputBg, borderColor: sidebarTheme.inputBorder, color: sidebarTheme.inputText }}
              />
            </div>

            {isClaim && (
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: sidebarTheme.text }}>
                  Confirmar nova senha
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Repita a senha"
                  className="w-full px-4 py-3 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: sidebarTheme.inputBg, borderColor: sidebarTheme.inputBorder, color: sidebarTheme.inputText }}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full py-3.5 rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: sidebarTheme.buttonBg, color: sidebarTheme.buttonContrast }}
            >
              {submittingAuth ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
              <span>{isClaim ? 'Salvar Senha e Entrar' : 'Entrar no Painel'}</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="w-full py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ borderColor: sidebarTheme.primaryBorder, color: sidebarTheme.textMuted }}
          >
            <ArrowLeft size={14} />
            <span>Voltar para a Vitrine Pública</span>
          </button>
        </motion.div>
      </div>
    );
  }

  // --- AUTHENTICATED ADMIN DASHBOARD ---
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const qrScreens = [
    {
      id: 'qr-vitrine',
      title: 'Vitrine Pública (Principal)',
      subtitle: 'Link principal para clientes finais buscarem marcas e serviços das membras.',
      url: `${origin}/`,
      route: 'vitrine' as AppRoute,
      filename: 'qrcode-vitrine-damas-em-movimento',
    },
    {
      id: 'qr-site',
      title: 'Site Institucional Oficial',
      subtitle: 'Página de apresentação da comunidade com história, pilares e pré-cadastro.',
      url: `${origin}/site`,
      route: 'site' as AppRoute,
      filename: 'qrcode-site-damas-em-movimento',
    },
    {
      id: 'qr-clube',
      title: 'Clube Exclusivo das Membras',
      subtitle: 'Vitrine do Dia (24h), busca entre colegas, eventos, indicações e Minha Marca.',
      url: `${origin}/clube`,
      route: 'clube' as AppRoute,
      filename: 'qrcode-clube-damas-em-movimento',
    },
    {
      id: 'qr-links',
      title: 'Mini-Site Link da Bio (Instagram)',
      subtitle: 'Página enxuta com botões pontuais e identidade do Damas para usar na bio do Instagram.',
      url: `${origin}/links`,
      route: 'links' as AppRoute,
      filename: 'qrcode-links-bio-damas-em-movimento',
    },
    {
      id: 'qr-querofazerparte',
      title: 'Página de Vendas · Quero Fazer Parte',
      subtitle: 'Apresentação do projeto, planos da comunidade, Associado Damas e espaços para anúncios.',
      url: `${origin}/querofazerparte`,
      route: 'querofazerparte' as AppRoute,
      filename: 'qrcode-querofazerparte-damas-em-movimento',
    },
    {
      id: 'qr-admin',
      title: 'Painel Administrativo',
      subtitle: 'Acesso exclusivo da gestão (protegido por senha).',
      url: `${origin}/admin`,
      route: 'admin' as AppRoute,
      filename: 'qrcode-admin-damas-em-movimento',
    },
  ];

  const navItems: Array<{ id: AdminTab; label: string; icon: any; badge?: number }> = [
    { id: 'members', label: 'Membras & Marcas', icon: Users, badge: members.length },
    { id: 'prereg', label: 'Pré-cadastros & Indicações', icon: UserPlus, badge: pendingPreRegsCount },
    { id: 'questionnaire', label: 'Questionário', icon: ClipboardList },
    { id: 'site_content', label: 'Site: Blog & Anúncios', icon: Newspaper },
    { id: 'moderation', label: 'Vitrine do Dia (24h)', icon: Sparkles, badge: dailyPosts.length },
    { id: 'events', label: 'Eventos & Interessadas', icon: Calendar, badge: eventInterests.length },
    { id: 'contracts', label: 'Contratos', icon: FileSignature },
    { id: 'asaas', label: 'Assinaturas & Asaas', icon: CreditCard },
    { id: 'financial', label: 'Financeiro & Comissões', icon: Wallet, badge: payments.length },
    { id: 'categories', label: 'Áreas de Atuação', icon: Tags, badge: categories.length },
    { id: 'appearance', label: 'Configurações', icon: SettingsIcon },
    { id: 'links', label: 'Links & QR Codes', icon: QrCode },
  ];

  return (
    <div
      className={`flex-grow flex flex-col md:flex-row md:min-h-screen w-full ${
        activeVisual.darkMode ? 'admin-dark-mode text-white' : 'text-gray-900'
      }`}
    >
      {/* Sidebar */}
      <aside className="w-full md:w-[270px] md:shrink-0 glass border-b md:border-b-0 md:border-r p-4 md:p-5 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={settings.logo || '/icon-192.png'}
              alt="Logo"
              className="w-11 h-11 rounded-full object-cover border shrink-0 bg-white"
              style={{ borderColor: sidebarTheme.primary }}
            />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: sidebarTheme.primary }}>
                Painel Admin
              </p>
              <span className="font-serif font-bold text-base truncate block" style={{ color: sidebarTheme.text }}>
                {settings.brandName || 'Damas em movimento'}
              </span>
            </div>
          </div>
        </div>

        <nav className="grid grid-cols-2 sm:grid-cols-4 md:flex md:flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex items-center justify-between gap-1.5 md:gap-2.5 px-2.5 md:px-3.5 py-2.5 rounded-xl text-[11px] md:text-xs font-bold leading-tight text-left transition-all cursor-pointer border md:border-0"
                style={
                  active
                    ? {
                        backgroundColor: sidebarTheme.buttonBg,
                        color: sidebarTheme.buttonContrast,
                        borderColor: sidebarTheme.buttonBg,
                      }
                    : { color: sidebarTheme.text, borderColor: sidebarTheme.primaryBorder }
                }
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon size={15} className="shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className="px-1.5 md:px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                    style={{
                      backgroundColor: active ? 'rgba(255,255,255,0.22)' : sidebarTheme.primaryTint18,
                      color: active ? sidebarTheme.buttonContrast : sidebarTheme.primary,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex flex-col gap-2 mt-auto pt-4 border-t" style={{ borderColor: sidebarTheme.primaryBorder }}>
          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="w-full py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            style={{ borderColor: sidebarTheme.primaryBorder, color: sidebarTheme.text }}
          >
            <ExternalLink size={14} />
            <span>Ver Vitrine Pública</span>
          </button>
          <button
            type="button"
            onClick={handleLogoutAdmin}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-red-400 flex items-center justify-center gap-2 cursor-pointer hover:bg-red-500/10"
          >
            <LogOut size={14} />
            <span>Sair do Painel</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-light-cards flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-serif font-bold" style={{ color: sidebarTheme.brandText }}>
              {navItems.find((n) => n.id === activeTab)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loadingData}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: sidebarTheme.primaryBorder, color: sidebarTheme.text }}
            >
              <RefreshCw size={13} className={loadingData ? 'animate-spin' : ''} />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={handleLogoutAdmin}
              className="md:hidden px-3 py-2 rounded-xl border text-xs font-bold text-red-400 cursor-pointer"
              style={{ borderColor: sidebarTheme.primaryBorder }}
            >
              Sair
            </button>
          </div>
        </div>

        {/* ==================== TAB 1: MEMBRAS & MARCAS ==================== */}
        {activeTab === 'members' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div
                className="flex items-center rounded-2xl border px-3.5 flex-1 max-w-md glass"
                style={{ borderColor: theme.primaryBorder }}
              >
                <Search size={16} style={{ color: theme.primary }} />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Buscar por nome, marca, WhatsApp ou código..."
                  className="w-full px-3 py-2.5 text-sm bg-transparent outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportAdminExcel}
                  className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer transition-opacity hover:opacity-95 border-2 border-emerald-400/60"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  <FileSpreadsheet size={16} />
                  <span>Baixar Excel</span>
                </button>

                <button
                  type="button"
                  onClick={openNewMemberModal}
                  className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  <Plus size={16} />
                  <span>Cadastrar Nova Membra</span>
                </button>
              </div>
            </div>

            {/* Filtros privados de interesses da comunidade (só Admin) */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider opacity-75 mr-1">
                <Lock size={12} style={{ color: '#25D366' }} />
                Interesses (só Admin):
              </span>
              {(
                [
                  { id: 'all', label: `Todas (${members.length})` },
                  { id: 'lives', label: `Lives / Podcasts (${opportunityCounts.lives})` },
                  { id: 'supplier', label: `Fornecedora Associado Damas (${opportunityCounts.supplier})` },
                  { id: 'events', label: `Eventos Presenciais (${opportunityCounts.events})` },
                  { id: 'sponsor', label: `Apoiadora / Patrocinadora (${opportunityCounts.sponsor})` },
                ] as const
              ).map((f) => {
                const active = opportunityFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOpportunityFilter(f.id)}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer"
                    style={
                      active
                        ? { backgroundColor: '#25D366', color: '#0b1c12', borderColor: '#25D366' }
                        : { borderColor: sidebarTheme.primaryBorder }
                    }
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {filteredMembers.length === 0 ? (
              <div className="glass rounded-3xl p-10 text-center space-y-2">
                <p className="font-serif font-bold text-lg">
                  {opportunityFilter !== 'all' || memberSearch.trim()
                    ? 'Nenhuma membra encontrada com esse filtro.'
                    : 'Nenhuma membra cadastrada ainda.'}
                </p>
                <p className="text-xs opacity-75">
                  {opportunityFilter !== 'all' || memberSearch.trim()
                    ? 'Limpe o filtro acima para visualizar todas as membras cadastradas.'
                    : 'Cadastre manualmente acima ou aprove uma solicitação na aba Pré-cadastros & Indicações.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredMembers.map((member) => {
                  const memberBrands = brandsByMemberId.get(member.id) || [];
                  const brand = memberBrands[0];
                  const extraBrands = memberBrands.slice(1);
                  const clubLink = `${origin}/clube`;
                  const inviteMsg = `Olá ${member.name}! Seu acesso ao Clube Damas em movimento foi liberado!\n\nAcesse: ${clubLink}\nWhatsApp: ${member.whatsapp}\nSeu código individual: ${member.accessCode}\n\n*IMPORTANTE:* Este link e seu código de acesso são pessoais e intransferíveis. *Não compartilhe este acesso com ninguém.*\n\nPor lá você pode atualizar o perfil da sua marca na Vitrine Pública e divulgar até 5 fotos por dia na Vitrine do Dia!`;
                  const waInviteUrl = buildWhatsAppUrl(member.whatsapp, inviteMsg);

                  return (
                    <div key={member.id} className="glass rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={brand?.logo || '/icon-192.png'}
                            alt={member.name}
                            className="w-14 h-14 rounded-2xl object-cover border shrink-0 bg-white"
                            style={{ borderColor: theme.primaryBorder }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-serif font-bold text-base truncate">{member.name}</h3>
                              {memberBrands.length > 1 && (
                                <span
                                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                                  style={{ backgroundColor: 'rgba(11, 59, 36, 0.12)', color: '#0B3B24' }}
                                >
                                  {memberBrands.length} marcas
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold truncate" style={{ color: theme.primary }}>
                              {brand?.brandName || member.brandName || 'Sem marca definida'}
                            </p>
                            <p className="text-[11px] opacity-75 truncate">
                              {brand?.categoryName || 'Sem categoria'} · {member.whatsapp}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: STATUS_LABELS[member.status]?.color || '#6b7280' }}
                          >
                            {STATUS_LABELS[member.status]?.label || member.status}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                            style={{
                              borderColor: SUB_LABELS[member.subscriptionStatus]?.color || '#6b7280',
                              color: SUB_LABELS[member.subscriptionStatus]?.color || '#6b7280',
                            }}
                          >
                            {SUB_LABELS[member.subscriptionStatus]?.label || member.subscriptionStatus}
                          </span>
                        </div>
                      </div>

                      {/* Additional Brands linked to the same WhatsApp / login */}
                      {extraBrands.length > 0 && (
                        <div
                          className="p-2.5 rounded-2xl border space-y-2"
                          style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase font-extrabold tracking-wider opacity-75">
                              Marcas Adicionais (mesmo acesso)
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {extraBrands.map((eb) => (
                              <div
                                key={eb.id}
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/85 border border-black/8"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <img
                                    src={eb.logo || '/icon-192.png'}
                                    alt={eb.brandName}
                                    className="w-7 h-7 rounded-lg object-cover border bg-white shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold truncate leading-tight">
                                      {eb.brandName}
                                    </p>
                                    <p className="text-[10px] opacity-70 truncate">
                                      {eb.categoryName || 'Sem categoria'}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditExtraBrandModal(member, eb)}
                                    className="p-1.5 rounded-lg border text-xs cursor-pointer hover:bg-black/5"
                                    style={{ borderColor: theme.primaryBorder }}
                                    title="Editar marca adicional"
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={deletingExtraBrandId === eb.id}
                                    onClick={() => handleDeleteExtraBrand(member, eb)}
                                    className="p-1.5 rounded-lg border border-red-400/40 text-red-600 text-xs cursor-pointer hover:bg-red-50 disabled:opacity-50"
                                    title="Remover marca adicional"
                                  >
                                    {deletingExtraBrandId === eb.id ? (
                                      <Loader2 size={12} className="animate-spin" />
                                    ) : (
                                      <Trash2 size={12} />
                                    )}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Access Code Bar */}
                      <div
                        className="p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2"
                        style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
                      >
                        <div>
                          <span className="text-[10px] uppercase font-bold opacity-75 block">
                            Código de Acesso (Clube)
                          </span>
                          <span className="font-mono font-bold text-base tracking-widest">
                            {member.accessCode}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyToClipboard(member.accessCode, 'Código')}
                            className="p-2 rounded-lg border text-xs cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                            title="Copiar código"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRegenerateCode(member)}
                            className="p-2 rounded-lg border text-xs cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                            title="Gerar novo código"
                          >
                            <RefreshCw size={13} />
                          </button>
                          <a
                            href={waInviteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-lg text-[11px] font-bold flex items-center gap-1"
                            style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                          >
                            <MessageCircle size={13} />
                            <span>Enviar Acesso</span>
                          </a>
                        </div>
                      </div>

                      {/* Interesses privados da comunidade (visível só para Admin) */}
                      {member.opportunities &&
                        (member.opportunities.interestedLivesPodcasts ||
                          member.opportunities.interestedSupplierAssociado ||
                          member.opportunities.interestedInPersonEvents ||
                          member.opportunities.interestedSponsor ||
                          member.opportunities.supplierContribution) && (
                          <div
                            className="p-3 rounded-2xl border space-y-2"
                            style={{
                              borderColor: 'rgba(37, 211, 102, 0.4)',
                              backgroundColor: 'rgba(37, 211, 102, 0.08)',
                            }}
                          >
                            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                              <Lock size={11} />
                              <span>Interesses Privados (só Admin)</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {member.opportunities.interestedLivesPodcasts && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                                  Lives / Podcasts
                                </span>
                              )}
                              {member.opportunities.interestedSupplierAssociado && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-[#0b1c12]">
                                  Fornecedora Associado Damas
                                </span>
                              )}
                              {member.opportunities.interestedInPersonEvents && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                                  Eventos Presenciais
                                </span>
                              )}
                              {member.opportunities.interestedSponsor && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                                  Apoiadora / Patrocinadora
                                </span>
                              )}
                            </div>
                            {member.opportunities.supplierContribution && (
                              <p className="text-[11px] leading-relaxed opacity-90 pt-0.5">
                                <strong className="text-emerald-300">Benefício / diferencial como fornecedora:</strong>{' '}
                                {member.opportunities.supplierContribution}
                              </p>
                            )}
                          </div>
                        )}

                      {/* Actions */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] opacity-65">
                          {member.referredBy ? `Indicada por ${member.referredBy}` : `Desde ${formatDateTimeBR(member.joinedAt)}`}
                        </span>
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <button
                            type="button"
                            onClick={() => openAddExtraBrandModal(member)}
                            className="px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                            style={{
                              borderColor: '#15803D',
                              color: '#0B3B24',
                              backgroundColor: 'rgba(37, 211, 102, 0.12)',
                            }}
                            title="Cadastrar outra marca para esta membra no mesmo WhatsApp"
                          >
                            <Plus size={13} />
                            <span>+ Marca</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditMemberModal(member)}
                            className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            <Edit3 size={13} />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMember(member)}
                            className="px-3 py-1.5 rounded-xl border border-red-400/40 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: PRÉ-CADASTROS & INDICAÇÕES ==================== */}
        {activeTab === 'prereg' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: `Todos (${preRegs.length})` },
                  {
                    id: 'externo',
                    label: `Externos (${preRegs.filter((p) => p.origin === 'externo').length})`,
                  },
                  {
                    id: 'indicacao',
                    label: `Indicações de Membras (${preRegs.filter((p) => p.origin === 'indicacao').length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPreRegFilter(f.id)}
                  className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                  style={
                    preRegFilter === f.id
                      ? { backgroundColor: sidebarTheme.buttonBg, color: sidebarTheme.buttonContrast, borderColor: sidebarTheme.buttonBg }
                      : { borderColor: sidebarTheme.primaryBorder }
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredPreRegs.length === 0 ? (
              <div className="glass rounded-3xl p-10 text-center space-y-2">
                <p className="font-serif font-bold text-lg">Nenhuma solicitação nesta lista.</p>
                <p className="text-xs opacity-75">
                  Pré-cadastros vindos da Vitrine/Site e indicações feitas pelas membras aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredPreRegs.map((item) => (
                  <div key={item.id} className="glass rounded-3xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase"
                            style={{
                              backgroundColor: item.origin === 'indicacao' ? '#8b5cf6' : theme.primary,
                              color: '#ffffff',
                            }}
                          >
                            {item.origin === 'indicacao' ? 'Indicação Interna' : 'Pré-Cadastro Externo'}
                          </span>
                          <span className="text-[11px] opacity-70">{formatDateTimeBR(item.createdAt)}</span>
                        </div>
                        <h3 className="font-serif font-bold text-lg">{item.name}</h3>
                        <p className="text-xs font-semibold" style={{ color: theme.primary }}>
                          {item.brandName} · {item.categoryName}
                        </p>
                      </div>

                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase text-white"
                        style={{
                          backgroundColor:
                            item.status === 'aprovado'
                              ? '#10b981'
                              : item.status === 'arquivado'
                                ? '#6b7280'
                                : '#f59e0b',
                        }}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.referredByName && (
                      <div
                        className="px-3 py-2 rounded-xl text-xs font-semibold border"
                        style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint12 }}
                      >
                        Indicada por: <strong>{item.referredByName}</strong>
                      </div>
                    )}

                    <div className="text-xs space-y-1 opacity-85">
                      <p>
                        <strong>WhatsApp:</strong> {item.whatsapp}
                        {item.instagram ? ` · Instagram: ${item.instagram}` : ''}
                      </p>
                      {item.website && (
                        <p className="truncate">
                          <strong>Site:</strong> {item.website}
                        </p>
                      )}
                      {item.city && (
                        <p>
                          <strong>Cidade:</strong> {item.city}
                        </p>
                      )}
                      {item.services && (
                        <p>
                          <strong>Produtos/Serviços:</strong> {item.services}
                        </p>
                      )}
                      {item.message && (
                        <p className="italic pt-1 opacity-80">&ldquo;{item.message}&rdquo;</p>
                      )}
                    </div>

                    {item.questionnaireAnswers && item.questionnaireAnswers.length > 0 && (
                      <div
                        className="p-3 rounded-2xl border space-y-1.5 text-xs"
                        style={{
                          borderColor: 'rgba(37, 211, 102, 0.35)',
                          backgroundColor: 'rgba(37, 211, 102, 0.07)',
                        }}
                      >
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                          Respostas do Questionário
                        </p>
                        {item.questionnaireAnswers.map((qa, idx) => (
                          <div key={`${qa.questionId}-${idx}`} className="leading-snug">
                            <span className="font-bold opacity-85">{qa.label}:</span>{' '}
                            <span className="opacity-95">{qa.answer}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t flex flex-wrap items-center gap-2" style={{ borderColor: theme.primaryBorder }}>
                      {item.status === 'pendente' && (
                        <button
                          type="button"
                          onClick={() => handleApprovePreReg(item)}
                          className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                        >
                          <CheckCircle2 size={14} />
                          <span>Aprovar e Gerar Código</span>
                        </button>
                      )}
                      <a
                        href={buildWhatsAppUrl(
                          item.whatsapp,
                          `Olá ${item.name}! Recebemos seu pré-cadastro para a comunidade Damas em movimento e gostaríamos de conversar com você!`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        <MessageCircle size={13} />
                        <span>WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminDeletePreReg(item.id);
                          toast.success('Registro removido.');
                          await loadDashboard();
                        }}
                        className="px-3 py-2 rounded-xl border border-red-400/40 text-red-400 text-xs font-bold ml-auto cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: MODERAÇÃO VITRINE DO DIA ==================== */}
        {activeTab === 'moderation' && (
          <div className="space-y-4">
            <p className="text-xs opacity-75">
              Todas as divulgações abaixo expiram automaticamente 24 horas após o horário de publicação (horário de Brasília). Remova qualquer post fora das regras da comunidade.
            </p>

            {dailyPosts.length === 0 ? (
              <div className="glass rounded-3xl p-10 text-center">
                <p className="font-serif font-bold text-lg">Nenhuma divulgação ativa no momento.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dailyPosts.map((post) => (
                  <div key={post.id} className="glass rounded-3xl overflow-hidden flex flex-col">
                    {post.images?.[0] && (
                      <div className="relative aspect-square w-full bg-black/20">
                        <img src={post.images[0]} alt={post.brandName} className="w-full h-full object-cover" />
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-bold">
                          {post.images.length} foto(s)
                        </span>
                      </div>
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-serif font-bold text-base truncate">{post.brandName}</h3>
                          <span className="text-[10px] font-bold flex items-center gap-1 opacity-75 shrink-0">
                            <Clock size={11} /> {formatRemaining24h(post.expiresAt)}
                          </span>
                        </div>
                        <p className="text-xs opacity-75">
                          {post.ownerName} · {formatDateTimeBR(post.createdAt)}
                        </p>
                        <p className="text-xs line-clamp-4 whitespace-pre-line">{post.text}</p>
                      </div>

                      {confirmDeleteDailyPostId === post.id ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.adminDeleteDailyPost(post.id);
                              setConfirmDeleteDailyPostId(null);
                              toast.success('Publicação removida da Vitrine do Dia.');
                              await loadDashboard();
                            }}
                            className="w-full py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 size={14} />
                            <span>Confirmar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDailyPostId(null)}
                            className="w-full py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDailyPost(post);
                              setEditDailyText(post.text || '');
                              setEditDailyLinkUrl(post.linkUrl || '');
                              setEditDailyImages(Array.isArray(post.images) ? [...post.images] : []);
                            }}
                            className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                          >
                            <Edit3 size={14} />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDailyPostId(post.id)}
                            className="w-full py-2.5 rounded-xl border border-red-400/50 text-red-400 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-red-500/10"
                          >
                            <Trash2 size={14} />
                            <span>Remover</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 4: EVENTOS & LISTA DE INTERESSE ==================== */}
        {activeTab === 'events' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left: Create/Edit Event + Events list */}
            <div className="xl:col-span-6 space-y-5">
              <form onSubmit={handleSaveEvent} className="glass rounded-3xl p-5 space-y-4">
                <h3 className="font-serif font-bold text-lg">
                  {editingEventId ? 'Editar Evento' : 'Anunciar Novo Evento'}
                </h3>

                <div>
                  <label className="block text-xs font-bold mb-1">Título do Evento *</label>
                  <input
                    type="text"
                    required
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                    placeholder="Ex: Café de Negócios Damas em Movimento"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Data (DD/MM/AAAA) *</label>
                    <BrazilianDatePicker
                      value={eventForm.dateBr}
                      onChange={(nextDate) => setEventForm({ ...eventForm, dateBr: nextDate })}
                      theme={theme}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Horário (Brasília · 24h)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={eventForm.timeBr}
                      onChange={(e) =>
                        setEventForm({ ...eventForm, timeBr: maskTime24h(e.target.value) })
                      }
                      placeholder="19:00"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Local</label>
                    <input
                      type="text"
                      value={eventForm.location}
                      onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                      placeholder="Endereço ou Online"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold">Valor / Investimento</label>
                      <button
                        type="button"
                        onClick={() => setEventForm({ ...eventForm, priceInfo: 'Gratuito' })}
                        className="text-[10px] font-bold uppercase tracking-wider cursor-pointer hover:underline"
                        style={{ color: theme.primary }}
                      >
                        Marcar Gratuito
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={eventForm.priceInfo}
                      onChange={(e) =>
                        setEventForm({
                          ...eventForm,
                          priceInfo: maskCurrencyBRL(e.target.value),
                        })
                      }
                      placeholder="R$ 0,00 (opcional)"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Descrição</label>
                  <textarea
                    rows={3}
                    value={eventForm.description}
                    onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                    placeholder="Programação, o que está incluso e orientações..."
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer">
                    {uploadingEventImg ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    <span>{eventForm.image ? 'Trocar Arte (1080×1080)' : 'Enviar Arte (1080×1080)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingEventImg(true);
                        try {
                          const res = await compressToSquareWebP1080(file, 175_000);
                          setEventForm((prev) => ({ ...prev, image: res.dataUrl }));
                          toast.success(`Arte otimizada (${res.sizeKb} KB WebP)!`);
                        } catch (err: any) {
                          toast.error(err?.message || 'Erro ao otimizar imagem.');
                        } finally {
                          setUploadingEventImg(false);
                        }
                      }}
                    />
                  </label>

                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={eventForm.active}
                      onChange={(e) => setEventForm({ ...eventForm, active: e.target.checked })}
                    />
                    <span>Evento visível no Clube</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingEvent}
                    className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    {savingEvent && <Loader2 size={14} className="animate-spin" />}
                    <span>{editingEventId ? 'Salvar Evento' : 'Publicar Evento'}</span>
                  </button>
                  {editingEventId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEventId(null);
                        setEventForm({
                          title: '',
                          description: '',
                          dateBr: '',
                          timeBr: '19:00',
                          location: '',
                          priceInfo: '',
                          maxSpots: '',
                          image: '',
                          active: true,
                        });
                      }}
                      className="px-4 py-3 rounded-2xl border text-xs font-bold cursor-pointer"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>

              {lastSavedEventForNotify && (
                <div className="rounded-3xl border-2 border-emerald-400/70 bg-emerald-500/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Evento pronto para divulgação!
                    </p>
                    <p className="text-sm font-serif font-bold">
                      {lastSavedEventForNotify.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEventWhatsAppNotify(lastSavedEventForNotify)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer transition-opacity hover:opacity-95"
                      style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                    >
                      <MessageCircle size={15} />
                      <span>Avisar no Grupo do Whats</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLastSavedEventForNotify(null)}
                      aria-label="Fechar aviso"
                      className="p-2 rounded-xl border cursor-pointer opacity-75 hover:opacity-100"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {events.map((ev) => (
                  <div key={ev.id} className="glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold" style={{ color: theme.primary }}>
                        {ev.dateBr} {ev.timeBr ? `às ${ev.timeBr}` : ''} · {ev.active ? 'Ativo' : 'Oculto'}
                      </span>
                      <h4 className="font-serif font-bold text-base truncate">{ev.title}</h4>
                      <p className="text-xs opacity-75 truncate">{ev.location}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEventWhatsAppNotify(ev)}
                        className="px-3 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm cursor-pointer transition-opacity hover:opacity-95"
                        style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                      >
                        <MessageCircle size={13} />
                        <span>Avisar no Grupo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEventId(ev.id);
                          setEventForm({
                            title: ev.title,
                            description: ev.description || '',
                            dateBr: ev.dateBr || '',
                            timeBr: ev.timeBr || '19:00',
                            location: ev.location || '',
                            priceInfo: ev.priceInfo || '',
                            maxSpots: ev.maxSpots ? String(ev.maxSpots) : '',
                            image: ev.image || '',
                            active: ev.active,
                          });
                        }}
                        className="p-2 rounded-xl border cursor-pointer"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminDeleteEvent(ev.id);
                          toast.success('Evento excluído.');
                          await loadDashboard();
                        }}
                        className="p-2 rounded-xl border border-red-400/40 text-red-400 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Lista de Interesse nos Eventos */}
            <div className="xl:col-span-6 glass rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif font-bold text-lg">Lista de Interesse nos Eventos</h3>
                  <p className="text-xs opacity-75">Membras que clicaram em &quot;Tenho Interesse&quot; no Clube.</p>
                </div>
                <button
                  type="button"
                  onClick={handleExportInterestsCsv}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  <Download size={14} />
                  <span>Exportar CSV</span>
                </button>
              </div>

              <select
                value={selectedInterestEventId}
                onChange={(e) => setSelectedInterestEventId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              >
                <option value="all">Todos os eventos ({eventInterests.length})</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.dateBr}) — {eventInterests.filter((i) => i.eventId === ev.id).length} interessadas
                  </option>
                ))}
              </select>

              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {eventInterests
                  .filter((i) => selectedInterestEventId === 'all' || i.eventId === selectedInterestEventId)
                  .map((interest) => (
                    <div
                      key={interest.id}
                      className="p-3.5 rounded-2xl border flex items-center justify-between gap-3"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{interest.memberName}</p>
                        <p className="text-xs opacity-75 truncate">
                          {interest.brandName} · {interest.eventTitle}
                        </p>
                        <p className="text-[11px] opacity-65">{formatDateTimeBR(interest.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={buildWhatsAppUrl(
                            interest.whatsapp,
                            `Olá ${interest.memberName}! Vi seu interesse no evento "${interest.eventTitle}" da comunidade Damas em movimento!`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                        >
                          <MessageCircle size={13} />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.adminDeleteInterest(interest.id);
                            toast.success('Removida da lista.');
                            await loadDashboard();
                          }}
                          className="p-2 rounded-xl border border-red-400/40 text-red-400 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: ASSINATURAS & ASAAS ==================== */}
        {activeTab === 'asaas' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {(['em_dia', 'pendente', 'inadimplente', 'isenta'] as SubscriptionStatus[]).map((st) => {
                const count = members.filter((m) => m.subscriptionStatus === st).length;
                return (
                  <div key={st} className="glass rounded-2xl p-4 space-y-1">
                    <span className="text-xs font-bold uppercase opacity-75">{SUB_LABELS[st].label}</span>
                    <p className="text-3xl font-serif font-bold" style={{ color: SUB_LABELS[st].color }}>
                      {count}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Phase 2 Readiness Banner */}
            <div className="glass rounded-3xl p-5 border space-y-2.5" style={{ borderColor: theme.primary }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif font-bold text-lg">
                  Integração Asaas — {asaasConfigured ? 'Conectada' : 'Pronta para Ativar (Fase 2)'}
                </h3>
                <span
                  className="px-3 py-1 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: asaasConfigured ? '#10b981' : theme.buttonBg,
                    color: asaasConfigured ? '#ffffff' : theme.buttonContrast,
                  }}
                >
                  {asaasConfigured ? 'Webhook Ativo' : 'Controle Manual Ativo'}
                </span>
              </div>
              <p className="text-xs opacity-80 leading-relaxed">
                A estrutura de assinaturas e o endpoint de Webhook automático já estão prontos no servidor.
                Enquanto não conectamos sua chave da API do Asaas, você pode controlar o status de cada membra abaixo (ao marcar como Inadimplente ou Pausada, o acesso ao Clube é bloqueado automaticamente).
              </p>
              <div className="p-3 rounded-xl border text-xs font-mono flex items-center justify-between gap-2" style={{ borderColor: theme.primaryBorder }}>
                <span className="truncate">Webhook URL: {origin}/api/webhooks/asaas</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(`${origin}/api/webhooks/asaas`, 'URL do Webhook')}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-sans font-bold cursor-pointer shrink-0"
                >
                  Copiar
                </button>
              </div>
            </div>

            {/* Member Subscription Quick List */}
            <div className="glass rounded-3xl p-5 space-y-3">
              <h3 className="font-serif font-bold text-lg">Controle de Mensalidades por Membra</h3>
              <div className="space-y-2.5">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    <div>
                      <p className="font-bold text-sm">{m.name}</p>
                      <p className="text-xs opacity-75">
                        {m.brandName} · {m.whatsapp}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={m.subscriptionStatus}
                        onChange={(e) => {
                          const nextSub = e.target.value as SubscriptionStatus;
                          const nextStatus: MemberStatus =
                            nextSub === 'inadimplente' ? 'inadimplente' : 'ativo';
                          handleQuickSubscriptionUpdate(m, nextSub, nextStatus);
                        }}
                        className="px-3 py-2 rounded-xl border text-xs font-bold outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.inputText,
                        }}
                      >
                        <option value="em_dia" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                          Mensalidade: Em dia
                        </option>
                        <option value="pendente" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                          Mensalidade: Pendente
                        </option>
                        <option value="inadimplente" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                          Mensalidade: Inadimplente (Bloqueia)
                        </option>
                        <option value="isenta" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                          Mensalidade: Isenta
                        </option>
                      </select>
                      <button
                        type="button"
                        onClick={() => openEditMemberModal(m)}
                        className="px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                        style={{ borderColor: theme.primaryBorderStrong }}
                      >
                        Link Fatura / Editar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5B: FINANCEIRO & COMISSÕES ==================== */}
        {activeTab === 'financial' && (
          <FinancialCommissionTab
            theme={theme}
            settings={settingsForm}
            members={members}
            payments={payments}
            onRefresh={loadDashboard}
            onUpdateSettingsLocal={(patch) => {
              const merged = { ...settingsForm, ...patch };
              setSettingsForm(merged);
              onSettingsUpdated(merged);
            }}
            onNotify={(type, text) => {
              if (type === 'success') toast.success(text);
              else toast.error(text);
            }}
          />
        )}

        {/* ==================== TAB 5C: CONTRATOS ==================== */}
        {activeTab === 'contracts' && (
          <ContractsTab
            theme={theme}
            settings={settingsForm}
            members={members}
            brands={brands}
            preRegs={preRegs}
            onNotify={(type, text) => {
              if (type === 'success') toast.success(text);
              else toast.error(text);
            }}
          />
        )}

        {/* ==================== TAB 2B: QUESTIONÁRIO DE ADESÃO ==================== */}
        {activeTab === 'questionnaire' && (
          <QuestionnaireTab
            settings={settingsForm}
            preRegistrations={preRegs}
            onSaveQuestionnaireSettings={handleSaveQuestionnaireSettings}
          />
        )}

        {/* ==================== TAB 2C: SITE (BLOG, ANÚNCIOS & ASSOCIADO DAMAS) ==================== */}
        {activeTab === 'site_content' && (
          <SiteContentAdminTab
            settings={settingsForm}
            brands={brands}
            onSaveSettingsPatch={handleSaveQuestionnaireSettings}
          />
        )}

        {/* ==================== TAB 6: ÁREAS DE ATUAÇÃO ==================== */}
        {activeTab === 'categories' && (
          <div className="max-w-2xl space-y-5">
            <div className="glass rounded-3xl p-5 space-y-3">
              <div>
                <h3 className="font-serif font-bold text-lg">Adicionar Nova Área</h3>
                <p className="text-xs opacity-75 mt-0.5">
                  As áreas cadastradas aqui aparecem no botão &ldquo;Áreas&rdquo; da Vitrine Pública, no Clube das Membras e no cadastro de cada empreendedora.
                </p>
              </div>
              <form onSubmit={handleSaveCategory} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  required
                  value={newCategoryTitle}
                  onChange={(e) => setNewCategoryTitle(e.target.value)}
                  placeholder="Nova área de atuação (ex: Arquitetura & Interiores)"
                  className="flex-1 px-4 py-2.5 rounded-xl border text-sm outline-none"
                />
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {savingCategory ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                  <span>Adicionar Área</span>
                </button>
              </form>
            </div>

            <div className="space-y-2.5">
              {categories.map((cat) => {
                const isEditing = editingCategoryId === cat.id;
                const brandCount = brands.filter((b) => b.categoryId === cat.id).length;
                return (
                  <div
                    key={cat.id}
                    className="glass rounded-2xl px-4 py-3 flex items-center justify-between gap-2.5"
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editingCategoryTitle}
                          onChange={(e) => setEditingCategoryTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleUpdateCategory(cat);
                            } else if (e.key === 'Escape') {
                              setEditingCategoryId(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 px-3 py-1.5 rounded-xl border text-sm outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingEditCategory}
                          onClick={() => handleUpdateCategory(cat)}
                          className="p-2 rounded-xl cursor-pointer"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                          title="Salvar nome"
                        >
                          {savingEditCategory ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="p-2 rounded-xl border cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                          title="Cancelar"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <span className="font-bold text-sm block truncate">{cat.title}</span>
                          <span className="text-[11px] opacity-65">
                            {brandCount} {brandCount === 1 ? 'marca vinculada' : 'marcas vinculadas'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(cat.id);
                              setEditingCategoryTitle(cat.title);
                            }}
                            className="p-2 rounded-xl border cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                            title="Renomear área"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.adminDeleteCategory(cat.id);
                              toast.success('Área removida.');
                              await loadDashboard();
                            }}
                            className="p-2 rounded-xl border border-red-400/40 text-red-400 cursor-pointer"
                            title="Excluir área"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== TAB 7: CONFIGURAÇÕES COMPLETAS ==================== */}
        {activeTab === 'appearance' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-6 space-y-6 min-w-0">
              <form onSubmit={handleSaveSettings} className="space-y-6">
              {/* Bloco 1: Identidade Visual, Logo, Fundo e Cores (Geral + Por Página) */}
              <div className="glass rounded-3xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif font-bold text-xl">Identidade Visual, Logo &amp; Cores</h3>
                    <p className="text-xs opacity-75 mt-0.5">
                      Configure o visual padrão ou clique em qualquer página para personalizar fundo e cores separadamente com pré-visualização ao vivo.
                    </p>
                  </div>
                </div>

                {/* Seletor de escopo: Padrão (Todas) vs Vitrine vs Site vs Clube vs Painel Admin */}
                <div className="flex flex-wrap gap-2">
                  {PAGE_VISUAL_TABS.map((tab) => {
                    const isSelected = visualScope === tab.id;
                    const isCustomized =
                      tab.id !== 'global' && Boolean(settingsForm.pageThemes?.[tab.id]?.enabled);
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setVisualScope(tab.id);
                          if (tab.id !== 'global') {
                            setPreviewRoute(tab.id);
                          }
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer"
                        style={
                          isSelected
                            ? {
                                backgroundColor: theme.buttonBg,
                                color: theme.buttonContrast,
                                borderColor: theme.buttonBg,
                              }
                            : { borderColor: theme.primaryBorder }
                        }
                      >
                        <span>{tab.label}</span>
                        {isCustomized && (
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: isSelected ? theme.buttonContrast : '#10b981',
                            }}
                            title="Página com visual personalizado"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {visualScope === 'global' ? (
                  <div className="space-y-5 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs opacity-80">
                        <strong>Padrão Geral:</strong> aplicado em todas as páginas que não tiverem personalização própria.
                      </p>
                      <label
                        className="flex items-center gap-2 text-xs font-bold cursor-pointer px-3.5 py-2 rounded-xl border"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(settingsForm.darkMode)}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, darkMode: e.target.checked })
                          }
                        />
                        <span>Modo Dark Luxo</span>
                      </label>
                    </div>

                    {/* Logo + Global Wallpaper uploads */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div
                        className="p-4 rounded-2xl border flex items-center gap-4"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        <img
                          src={settingsForm.logo || '/icon-512.png'}
                          alt="Logo"
                          className="w-16 h-16 rounded-full object-cover border-2 bg-white shrink-0"
                          style={{ borderColor: settingsForm.primaryColor }}
                        />
                        <div className="space-y-1.5 min-w-0">
                          <p className="text-xs font-bold">Logo Principal (1080×1080)</p>
                          <label
                            className="inline-flex px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider cursor-pointer items-center gap-1.5"
                            style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                          >
                            {uploadingSettingAsset === 'logo' ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Upload size={13} />
                            )}
                            <span>Trocar Logo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (!f) return;
                                setUploadingSettingAsset('logo');
                                try {
                                  const res = await compressToSquareWebP1080(f, 130_000);
                                  setSettingsForm((prev) => ({ ...prev, logo: res.dataUrl }));
                                  toast.success(
                                    `Logo otimizada (${res.sizeKb} KB)! Clique em Salvar Configurações.`
                                  );
                                } catch (err: any) {
                                  toast.error(err?.message || 'Erro ao otimizar logo.');
                                } finally {
                                  setUploadingSettingAsset(null);
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      <div
                        className="p-4 rounded-2xl border flex items-center gap-4"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        {settingsForm.backgroundImage ? (
                          <img
                            src={settingsForm.backgroundImage}
                            alt="Fundo"
                            className="w-16 h-16 rounded-2xl object-cover border shrink-0"
                            style={{ borderColor: theme.primaryBorder }}
                          />
                        ) : (
                          <div
                            className="w-16 h-16 rounded-2xl border border-dashed flex items-center justify-center text-[10px] opacity-60 shrink-0 text-center px-1"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            Sem fundo
                          </div>
                        )}
                        <div className="space-y-1.5 min-w-0">
                          <p className="text-xs font-bold">Imagem de Fundo Padrão</p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <label
                              className="inline-flex px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider cursor-pointer items-center gap-1.5"
                              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                            >
                              {uploadingSettingAsset === 'bg' ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Upload size={13} />
                              )}
                              <span>Enviar Fundo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!f) return;
                                  setUploadingSettingAsset('bg');
                                  try {
                                    const res = await compressToWebPFit(f, 1280, 1440, 145_000);
                                    setSettingsForm((prev) => ({
                                      ...prev,
                                      backgroundImage: res.dataUrl,
                                    }));
                                    toast.success(
                                      `Fundo otimizado (${res.sizeKb} KB)! Clique em Salvar Configurações.`
                                    );
                                  } catch (err: any) {
                                    toast.error(err?.message || 'Erro ao otimizar imagem de fundo.');
                                  } finally {
                                    setUploadingSettingAsset(null);
                                  }
                                }}
                              />
                            </label>
                            {settingsForm.backgroundImage && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSettingsForm((prev) => ({ ...prev, backgroundImage: '' }))
                                }
                                className="px-2.5 py-2 rounded-xl border border-red-400/40 text-red-400 text-[11px] font-bold cursor-pointer"
                              >
                                Remover
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Paleta Completa de 7 Cores (Seletor + Código HEX) */}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider opacity-75 mb-2.5">
                        Paleta de Cores Padrão (selecione ou digite o código HEX)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        <ColorHexField
                          label="Cor Principal"
                          value={settingsForm.primaryColor || '#B07D4F'}
                          fallback="#b07d4f"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, primaryColor: val }))
                          }
                        />
                        <ColorHexField
                          label="Cor dos Botões"
                          value={settingsForm.buttonColor || '#9C6B43'}
                          fallback="#9c6b43"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, buttonColor: val }))
                          }
                        />
                        <ColorHexField
                          label="Base dos Cards (Vidro)"
                          value={settingsForm.glassColor || '#161210'}
                          fallback="#161210"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, glassColor: val }))
                          }
                        />
                        <ColorHexField
                          label="Cor do Texto Geral"
                          value={settingsForm.textColor || '#F5F0EA'}
                          fallback="#f5f0ea"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, textColor: val }))
                          }
                        />
                        <ColorHexField
                          label="Cor do Nome / Título"
                          value={
                            settingsForm.brandTextColor || settingsForm.textColor || '#F5F0EA'
                          }
                          fallback="#f5f0ea"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, brandTextColor: val }))
                          }
                        />
                        <ColorHexField
                          label="Cor da Categoria"
                          value={
                            settingsForm.categoryTextColor ||
                            settingsForm.primaryColor ||
                            '#E6C79C'
                          }
                          fallback="#e6c79c"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, categoryTextColor: val }))
                          }
                        />
                        <ColorHexField
                          label="Cor de Detalhes / Destaques"
                          value={
                            settingsForm.detailsColor || settingsForm.primaryColor || '#D4A373'
                          }
                          fallback="#d4a373"
                          borderColor={theme.primaryBorder}
                          onChange={(val) =>
                            setSettingsForm((prev) => ({ ...prev, detailsColor: val }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  (() => {
                    const pageKey = visualScope;
                    const pageMeta = PAGE_VISUAL_TABS.find((t) => t.id === pageKey)!;
                    const override: PageThemeOverride = settingsForm.pageThemes?.[pageKey] || {};
                    const isCustomEnabled = Boolean(override.enabled);
                    const bgMode: PageBackgroundMode = override.backgroundMode || 'inherit';

                    return (
                      <div
                        className="p-4 sm:p-5 rounded-2xl border space-y-5"
                        style={{
                          borderColor: theme.primaryBorder,
                          backgroundColor: theme.primaryTint05,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-serif font-bold text-lg">{pageMeta.label}</h4>
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                                style={{
                                  backgroundColor: isCustomEnabled
                                    ? 'rgba(16,185,129,0.16)'
                                    : theme.primaryTint18,
                                  color: isCustomEnabled ? '#047857' : theme.primary,
                                }}
                              >
                                {isCustomEnabled ? 'Personalizada' : 'Usando Padrão'}
                              </span>
                            </div>
                            <p className="text-xs opacity-75">
                              {pageMeta.pathHint} · Edite o fundo ou qualquer cor abaixo para personalizar só esta tela.
                            </p>
                          </div>

                          {isCustomEnabled && (
                            <button
                              type="button"
                              onClick={() => {
                                updatePageTheme(pageKey, { enabled: false });
                                toast.success(
                                  `${pageMeta.label} voltou a seguir o Padrão Geral.`
                                );
                              }}
                              className="px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer"
                              style={{ borderColor: theme.primaryBorder }}
                            >
                              Voltar ao Padrão Geral
                            </button>
                          )}
                        </div>

                        {/* Fundo específico desta página — SEMPRE VISÍVEL */}
                        <div className="space-y-3">
                          <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                            Imagem de Fundo — {pageMeta.label}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {(
                              [
                                { id: 'inherit', label: 'Usar fundo padrão' },
                                { id: 'none', label: 'Sem imagem de fundo (liso)' },
                                { id: 'custom', label: 'Enviar outra imagem' },
                              ] as Array<{ id: PageBackgroundMode; label: string }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  updatePageTheme(pageKey, {
                                    enabled: true,
                                    backgroundMode: opt.id,
                                  })
                                }
                                className="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                                style={
                                  bgMode === opt.id
                                    ? {
                                        backgroundColor: theme.buttonBg,
                                        color: theme.buttonContrast,
                                        borderColor: theme.buttonBg,
                                      }
                                    : { borderColor: theme.primaryBorder }
                                }
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>

                          <div
                            className="p-4 rounded-2xl border flex items-center gap-4"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            {bgMode === 'custom' && override.backgroundImage ? (
                              <img
                                src={override.backgroundImage}
                                alt={`Fundo ${pageMeta.label}`}
                                className="w-16 h-16 rounded-2xl object-cover border shrink-0"
                                style={{ borderColor: theme.primaryBorder }}
                              />
                            ) : bgMode === 'inherit' && settingsForm.backgroundImage ? (
                              <img
                                src={settingsForm.backgroundImage}
                                alt="Fundo padrão"
                                className="w-16 h-16 rounded-2xl object-cover border shrink-0 opacity-75"
                                style={{ borderColor: theme.primaryBorder }}
                              />
                            ) : (
                              <div
                                className="w-16 h-16 rounded-2xl border border-dashed flex items-center justify-center text-[10px] opacity-60 shrink-0 text-center px-1"
                                style={{ borderColor: theme.primaryBorder }}
                              >
                                {bgMode === 'none' ? 'Fundo liso' : 'Sem foto'}
                              </div>
                            )}
                            <div className="space-y-1.5 min-w-0">
                              <p className="text-xs font-bold">
                                Foto de fundo exclusiva — {pageMeta.label}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <label
                                  className="inline-flex px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider cursor-pointer items-center gap-1.5"
                                  style={{
                                    backgroundColor: theme.buttonBg,
                                    color: theme.buttonContrast,
                                  }}
                                >
                                  {uploadingSettingAsset === `bg-${pageKey}` ? (
                                    <Loader2 size={13} className="animate-spin" />
                                  ) : (
                                    <Upload size={13} />
                                  )}
                                  <span>Enviar Fundo desta Página</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0];
                                      e.target.value = '';
                                      if (!f) return;
                                      setUploadingSettingAsset(`bg-${pageKey}`);
                                      try {
                                        const res = await compressToWebPFit(
                                          f,
                                          1280,
                                          1440,
                                          130_000
                                        );
                                        updatePageTheme(pageKey, {
                                          enabled: true,
                                          backgroundMode: 'custom',
                                          backgroundImage: res.dataUrl,
                                        });
                                        toast.success(
                                          `Fundo de ${pageMeta.label} atualizado na prévia (${res.sizeKb} KB)! Clique em Salvar.`
                                        );
                                      } catch (err: any) {
                                        toast.error(err?.message || 'Erro ao otimizar imagem.');
                                      } finally {
                                        setUploadingSettingAsset(null);
                                      }
                                    }}
                                  />
                                </label>
                                {override.backgroundImage && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePageTheme(pageKey, {
                                        enabled: true,
                                        backgroundMode: 'none',
                                        backgroundImage: '',
                                      })
                                    }
                                    className="px-2.5 py-2 rounded-xl border border-red-400/40 text-red-400 text-[11px] font-bold cursor-pointer"
                                  >
                                    Remover
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Modo dark + Cores próprias da página — SEMPRE VISÍVEL */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider opacity-75">
                            Cores exclusivas — {pageMeta.label}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              className="flex items-center gap-2 text-xs font-bold cursor-pointer px-3 py-1.5 rounded-xl border"
                              style={{ borderColor: theme.primaryBorder }}
                            >
                              <input
                                type="checkbox"
                                checked={
                                  typeof override.darkMode === 'boolean'
                                    ? override.darkMode
                                    : Boolean(settingsForm.darkMode)
                                }
                                onChange={(e) =>
                                  updatePageTheme(pageKey, {
                                    enabled: true,
                                    darkMode: e.target.checked,
                                  })
                                }
                              />
                              <span>Modo Dark Luxo</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                updatePageTheme(pageKey, {
                                  enabled: true,
                                  darkMode: Boolean(settingsForm.darkMode),
                                  primaryColor: settingsForm.primaryColor,
                                  buttonColor: settingsForm.buttonColor,
                                  glassColor: settingsForm.glassColor,
                                  textColor: settingsForm.textColor,
                                  brandTextColor: settingsForm.brandTextColor,
                                  categoryTextColor: settingsForm.categoryTextColor,
                                  detailsColor: settingsForm.detailsColor,
                                });
                                toast.success('Cores copiadas do Padrão Geral!');
                              }}
                              className="px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer"
                              style={{ borderColor: theme.primaryBorder }}
                            >
                              Copiar cores do Padrão
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          <ColorHexField
                            label="Cor Principal"
                            value={
                              override.primaryColor ?? settingsForm.primaryColor ?? '#B07D4F'
                            }
                            fallback="#b07d4f"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, primaryColor: val })
                            }
                          />
                          <ColorHexField
                            label="Cor dos Botões"
                            value={
                              override.buttonColor ?? settingsForm.buttonColor ?? '#9C6B43'
                            }
                            fallback="#9c6b43"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, buttonColor: val })
                            }
                          />
                          <ColorHexField
                            label="Base dos Cards (Vidro)"
                            value={override.glassColor ?? settingsForm.glassColor ?? '#161210'}
                            fallback="#161210"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, glassColor: val })
                            }
                          />
                          <ColorHexField
                            label="Cor do Texto Geral"
                            value={override.textColor ?? settingsForm.textColor ?? '#F5F0EA'}
                            fallback="#f5f0ea"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, textColor: val })
                            }
                          />
                          <ColorHexField
                            label="Cor do Nome / Título"
                            value={
                              override.brandTextColor ??
                              settingsForm.brandTextColor ??
                              settingsForm.textColor ??
                              '#F5F0EA'
                            }
                            fallback="#f5f0ea"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, brandTextColor: val })
                            }
                          />
                          <ColorHexField
                            label="Cor da Categoria"
                            value={
                              override.categoryTextColor ??
                              settingsForm.categoryTextColor ??
                              settingsForm.primaryColor ??
                              '#E6C79C'
                            }
                            fallback="#e6c79c"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, categoryTextColor: val })
                            }
                          />
                          <ColorHexField
                            label="Cor de Detalhes / Destaques"
                            value={
                              override.detailsColor ??
                              settingsForm.detailsColor ??
                              settingsForm.primaryColor ??
                              '#D4A373'
                            }
                            fallback="#d4a373"
                            borderColor={theme.primaryBorder}
                            onChange={(val) =>
                              updatePageTheme(pageKey, { enabled: true, detailsColor: val })
                            }
                          />
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Bloco 2: Textos da Vitrine Pública & Contatos */}
              <div className="glass rounded-3xl p-6 space-y-4">
                <h3 className="font-serif font-bold text-xl">Vitrine Pública (Link do Cliente) &amp; Contatos</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Nome da Comunidade</label>
                    <input
                      type="text"
                      value={settingsForm.brandName || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Slogan / Subtítulo da Vitrine</label>
                    <input
                      type="text"
                      value={settingsForm.showcaseSubtitle || settingsForm.slogan || ''}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          showcaseSubtitle: e.target.value,
                          slogan: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Texto Botão Pré-Cadastro</label>
                    <input
                      type="text"
                      value={settingsForm.showcaseJoinLabel || ''}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, showcaseJoinLabel: e.target.value })
                      }
                      placeholder="Quero fazer parte do grupo"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">WhatsApp da Gestão</label>
                    <input
                      type="tel"
                      value={settingsForm.adminWhatsapp || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, adminWhatsapp: e.target.value })}
                      placeholder="(11) 99999-9999"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Instagram da Comunidade</label>
                    <input
                      type="text"
                      value={settingsForm.instagramUrl || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                      placeholder="@damasemmovimento"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">
                      Link do Grupo do WhatsApp (usado nos avisos do Clube e Eventos)
                    </label>
                    <input
                      type="url"
                      value={settingsForm.whatsappGroupUrl || ''}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, whatsappGroupUrl: e.target.value })
                      }
                      placeholder="https://chat.whatsapp.com/..."
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                    <p className="text-[11px] opacity-75 mt-1">
                      Cole aqui o link de convite do grupo oficial. Ele aparece automaticamente no botão de aviso no Clube e na aba Eventos.
                    </p>
                  </div>
                </div>
              </div>

              {/* Bloco 3: Tela de Boas-Vindas (Intro estilo #order) */}
              <div className="glass rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif font-bold text-xl">Tela de Boas-Vindas da Vitrine</h3>
                    <p className="text-xs opacity-75">
                      Opcional: exibe uma capa elegante de abertura antes do cliente entrar na Vitrine.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer px-3.5 py-2 rounded-xl border" style={{ borderColor: theme.primaryBorder }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm.introEnabled)}
                      onChange={(e) => setSettingsForm({ ...settingsForm, introEnabled: e.target.checked })}
                    />
                    <span>Ativar Tela de Boas-Vindas</span>
                  </label>
                </div>

                {settingsForm.introEnabled && (
                  <div className="space-y-3.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">Título da Capa</label>
                        <input
                          type="text"
                          value={settingsForm.introTitle || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, introTitle: e.target.value })}
                          placeholder="Damas em movimento"
                          className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Subtítulo Cursivo</label>
                        <input
                          type="text"
                          value={settingsForm.introSubtitle || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, introSubtitle: e.target.value })
                          }
                          placeholder="Vitrine Oficial da Comunidade"
                          className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Descrição da Capa</label>
                      <textarea
                        rows={2}
                        value={settingsForm.introDescription || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, introDescription: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">Texto do Botão Principal</label>
                        <input
                          type="text"
                          value={settingsForm.introButtonText || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, introButtonText: e.target.value })
                          }
                          placeholder="EXPLORAR VITRINE"
                          className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Frase de Rodapé da Capa</label>
                        <input
                          type="text"
                          value={settingsForm.introBottomText || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, introBottomText: e.target.value })
                          }
                          placeholder="Conectadas para crescer"
                          className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bloco 4: Textos do Site Institucional (/site) */}
              <div className="glass rounded-3xl p-6 space-y-4">
                <h3 className="font-serif font-bold text-xl">Textos do Site Institucional (/site)</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Selo Superior do Hero</label>
                    <input
                      type="text"
                      value={settingsForm.siteHeroBadge || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, siteHeroBadge: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Destaque de Membras</label>
                    <input
                      type="text"
                      value={settingsForm.siteMembersCountLabel || ''}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, siteMembersCountLabel: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Título Principal do Site</label>
                  <input
                    type="text"
                    value={settingsForm.siteHeroTitle || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, siteHeroTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Subtítulo do Site</label>
                  <textarea
                    rows={2}
                    value={settingsForm.siteHeroSubtitle || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, siteHeroSubtitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Título &quot;Sobre a Comunidade&quot;</label>
                  <input
                    type="text"
                    value={settingsForm.siteAboutTitle || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, siteAboutTitle: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">Texto &quot;Sobre a Comunidade&quot;</label>
                  <textarea
                    rows={3}
                    value={settingsForm.siteAboutText || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, siteAboutText: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1">Título da Chamada Final (CTA)</label>
                    <input
                      type="text"
                      value={settingsForm.siteCtaTitle || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, siteCtaTitle: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Texto da Chamada Final (CTA)</label>
                    <input
                      type="text"
                      value={settingsForm.siteCtaText || ''}
                      onChange={(e) => setSettingsForm({ ...settingsForm, siteCtaText: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Bloco 5: Botões Promocionais / Informativos do Rodapé */}
              <div className="glass rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif font-bold text-xl">Botões do Rodapé</h3>
                    <p className="text-xs opacity-75">
                      Exiba botões opcionais no rodapé que abrem um banner/arte (ex: Eventos, Mentoria, Avisos).
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer px-3.5 py-2 rounded-xl border" style={{ borderColor: theme.primaryBorder }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm.footerButtonsEnabled)}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, footerButtonsEnabled: e.target.checked })
                      }
                    />
                    <span>Ativar Botões no Rodapé</span>
                  </label>
                </div>

                {settingsForm.footerButtonsEnabled && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {/* Botão 1 */}
                    <div className="p-4 rounded-2xl border space-y-3" style={{ borderColor: theme.primaryBorder }}>
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(settingsForm.footerBtn1Enabled)}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, footerBtn1Enabled: e.target.checked })
                          }
                        />
                        <span>Exibir Botão 1</span>
                      </label>
                      <input
                        type="text"
                        value={settingsForm.footerBtn1Label || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, footerBtn1Label: e.target.value })
                        }
                        placeholder="Ex: EVENTOS"
                        className="w-full px-3 py-2 rounded-xl border text-sm"
                      />
                      <div className="flex items-center gap-2">
                        <label
                          className="px-3 py-2 rounded-xl text-[11px] font-bold uppercase cursor-pointer inline-flex items-center gap-1.5"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                        >
                          {uploadingSettingAsset === 'btn1' ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Upload size={13} />
                          )}
                          <span>Imagem do Botão 1</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              setUploadingSettingAsset('btn1');
                              try {
                                const res = await compressToWebPFit(f, 1080, 1350, 115_000);
                                setSettingsForm((prev) => ({ ...prev, footerBtn1Image: res.dataUrl }));
                                toast.success(`Imagem otimizada (${res.sizeKb} KB)!`);
                              } catch (err: any) {
                                toast.error(err?.message || 'Erro ao otimizar imagem.');
                              } finally {
                                setUploadingSettingAsset(null);
                              }
                            }}
                          />
                        </label>
                        {settingsForm.footerBtn1Image && (
                          <button
                            type="button"
                            onClick={() => setSettingsForm((prev) => ({ ...prev, footerBtn1Image: '' }))}
                            className="px-2.5 py-2 rounded-xl border border-red-400/40 text-red-400 text-[11px] font-bold cursor-pointer"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                      {settingsForm.footerBtn1Image && (
                        <img
                          src={settingsForm.footerBtn1Image}
                          alt="Preview Botão 1"
                          className="w-24 h-30 rounded-xl object-cover border"
                          style={{ borderColor: theme.primaryBorder }}
                        />
                      )}
                    </div>

                    {/* Botão 2 */}
                    <div className="p-4 rounded-2xl border space-y-3" style={{ borderColor: theme.primaryBorder }}>
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(settingsForm.footerBtn2Enabled)}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, footerBtn2Enabled: e.target.checked })
                          }
                        />
                        <span>Exibir Botão 2</span>
                      </label>
                      <input
                        type="text"
                        value={settingsForm.footerBtn2Label || ''}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, footerBtn2Label: e.target.value })
                        }
                        placeholder="Ex: MENTORIA"
                        className="w-full px-3 py-2 rounded-xl border text-sm"
                      />
                      <div className="flex items-center gap-2">
                        <label
                          className="px-3 py-2 rounded-xl text-[11px] font-bold uppercase cursor-pointer inline-flex items-center gap-1.5"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                        >
                          {uploadingSettingAsset === 'btn2' ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Upload size={13} />
                          )}
                          <span>Imagem do Botão 2</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (!f) return;
                              setUploadingSettingAsset('btn2');
                              try {
                                const res = await compressToWebPFit(f, 1080, 1350, 115_000);
                                setSettingsForm((prev) => ({ ...prev, footerBtn2Image: res.dataUrl }));
                                toast.success(`Imagem otimizada (${res.sizeKb} KB)!`);
                              } catch (err: any) {
                                toast.error(err?.message || 'Erro ao otimizar imagem.');
                              } finally {
                                setUploadingSettingAsset(null);
                              }
                            }}
                          />
                        </label>
                        {settingsForm.footerBtn2Image && (
                          <button
                            type="button"
                            onClick={() => setSettingsForm((prev) => ({ ...prev, footerBtn2Image: '' }))}
                            className="px-2.5 py-2 rounded-xl border border-red-400/40 text-red-400 text-[11px] font-bold cursor-pointer"
                          >
                            Remover
                          </button>
                        )}
                      </div>
                      {settingsForm.footerBtn2Image && (
                        <img
                          src={settingsForm.footerBtn2Image}
                          alt="Preview Botão 2"
                          className="w-24 h-30 rounded-xl object-cover border"
                          style={{ borderColor: theme.primaryBorder }}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-7 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-widest flex items-center gap-2 shadow-lg cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {savingSettings ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  <span>Salvar Todas as Configurações</span>
                </button>
              </div>
            </form>

            {/* Change Admin Password */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (newAdminPassword.trim().length < 4) {
                  toast.error('A nova senha precisa ter no mínimo 4 caracteres.');
                  return;
                }
                setChangingPass(true);
                try {
                  await api.adminChangePassword(newAdminPassword.trim());
                  setNewAdminPassword('');
                  toast.success('Senha administrativa atualizada!');
                } catch (err: any) {
                  toast.error(err?.message || 'Erro ao alterar senha.');
                } finally {
                  setChangingPass(false);
                }
              }}
              className="glass rounded-3xl p-6 space-y-3"
            >
              <h3 className="font-serif font-bold text-lg">Alterar Senha do Painel Admin</h3>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="password"
                  minLength={4}
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                  placeholder="Nova senha (mín. 4 caracteres)"
                  className="flex-1 px-4 py-2.5 rounded-xl border text-sm outline-none"
                />
                <button
                  type="submit"
                  disabled={changingPass}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  Atualizar Senha
                </button>
              </div>
            </form>
            </div>

            {/* Coluna Direita Fixa: Pré-visualização Real ao Vivo */}
            <div className="xl:col-span-6 xl:sticky xl:top-6">
              <LiveThemePreview
                settings={settingsForm}
                previewRoute={previewRoute}
                onSelectPreviewRoute={(nextRoute) => {
                  setPreviewRoute(nextRoute);
                  if (visualScope !== 'global') {
                    setVisualScope(nextRoute);
                  }
                }}
                brands={brands}
                categories={categories}
                dailyPosts={dailyPosts}
                events={events}
              />
            </div>
          </div>
        )}

        {/* ==================== TAB 8: LINKS & QR CODES ==================== */}
        {activeTab === 'links' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {qrScreens.map((screen) => (
                <div key={screen.id} className="glass rounded-3xl p-6 flex flex-col items-center text-center space-y-4">
                  <div>
                    <h3 className="font-serif font-bold text-xl">{screen.title}</h3>
                    <p className="text-xs opacity-75 mt-1 max-w-sm">{screen.subtitle}</p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white shadow-md">
                    <QRCodeCanvas
                      id={screen.id}
                      value={screen.url}
                      size={196}
                      level="H"
                      includeMargin
                      fgColor="#161210"
                      bgColor="#ffffff"
                    />
                  </div>

                  <div
                    className="w-full px-3 py-2 rounded-xl border text-xs font-mono truncate"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    {screen.url}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(screen.url, 'Link')}
                      className="px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      <Copy size={14} />
                      <span>Copiar Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadQrPng(screen.id, screen.filename)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                    >
                      <Download size={14} />
                      <span>Baixar QR PNG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(screen.route)}
                      className="px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      <ExternalLink size={14} />
                      <span>Abrir</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 6 Patrocinadores do /links (3 por linha) */}
            <div className="glass rounded-3xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-serif font-bold text-xl">
                    Patrocinadores do Link da Bio (/links)
                  </h3>
                  <p className="text-xs opacity-75 mt-1">
                    Envie até 6 logos (exibidos em 2 linhas de 3 cards no final do /links). Recomendado: imagem quadrada (1:1).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={async () => {
                    setSavingSettings(true);
                    try {
                      const res = await api.adminSaveSettings(
                        settingsForm as unknown as Record<string, unknown>
                      );
                      onSettingsUpdated({ ...settings, ...res.settings });
                      toast.success('Patrocinadores do /links salvos com sucesso!');
                    } catch (err: any) {
                      toast.error(err?.message || 'Erro ao salvar patrocinadores.');
                    } finally {
                      setSavingSettings(false);
                    }
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {savingSettings ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  <span>Salvar Patrocinadores</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }, (_, idx) => {
                  const currentList = Array.from({ length: 6 }, (__, i) => {
                    const existing = settingsForm.bioSponsors?.[i];
                    return {
                      id: existing?.id || `sponsor_${i + 1}`,
                      name: existing?.name || '',
                      logo: existing?.logo || '',
                      url: existing?.url || '',
                    };
                  });
                  const slot = currentList[idx];

                  const updateSlot = (patch: Partial<{ name: string; logo: string; url: string }>) => {
                    const nextList = currentList.map((item, i) =>
                      i === idx ? { ...item, ...patch } : item
                    );
                    setSettingsForm((prev) => ({ ...prev, bioSponsors: nextList }));
                  };

                  return (
                    <div
                      key={slot.id}
                      className="rounded-2xl border p-4 space-y-3"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider opacity-80">
                          Patrocinador 0{idx + 1}
                        </span>
                        {slot.logo && (
                          <button
                            type="button"
                            onClick={() => updateSlot({ logo: '' })}
                            className="text-[11px] font-bold text-red-500 hover:underline cursor-pointer"
                          >
                            Remover logo
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <div
                          className="w-16 h-16 rounded-xl bg-white border-2 flex items-center justify-center overflow-hidden shrink-0 p-1"
                          style={{ borderColor: theme.primaryBorder }}
                        >
                          {slot.logo ? (
                            <img
                              src={slot.logo}
                              alt={slot.name || `Patrocinador ${idx + 1}`}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[10px] font-bold text-stone-400">Sem logo</span>
                          )}
                        </div>
                        <label
                          className="flex-1 px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-85 transition-opacity"
                          style={{ borderColor: theme.primaryBorder }}
                        >
                          <Upload size={13} />
                          <span>{slot.logo ? 'Trocar Logo' : 'Enviar Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              try {
                                const res = await compressToWebPFit(file, 480, 480, 55_000);
                                updateSlot({ logo: res.dataUrl });
                                toast.success(`Logo do Patrocinador 0${idx + 1} carregado!`);
                              } catch {
                                toast.error('Não foi possível processar essa imagem.');
                              }
                            }}
                          />
                        </label>
                      </div>

                      <input
                        type="text"
                        value={slot.name}
                        onChange={(e) => updateSlot({ name: e.target.value })}
                        placeholder="Nome do patrocinador (opcional)"
                        className="w-full px-3 py-2 rounded-xl border text-xs bg-white text-[#111827] placeholder:text-slate-500 outline-none focus:border-[#0B3B24]"
                        style={{
                          backgroundColor: '#ffffff',
                          borderColor: theme.inputBorder,
                          color: '#111827',
                        }}
                      />

                      <input
                        type="url"
                        value={slot.url}
                        onChange={(e) => updateSlot({ url: e.target.value })}
                        placeholder="Link do site ou Instagram (opcional)"
                        className="w-full px-3 py-2 rounded-xl border text-xs bg-white text-[#111827] placeholder:text-slate-500 outline-none focus:border-[#0B3B24]"
                        style={{
                          backgroundColor: '#ffffff',
                          borderColor: theme.inputBorder,
                          color: '#111827',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ==================== MODAL: CADASTRAR / EDITAR MEMBRA E MARCA ==================== */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={() => setMemberModalOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-md"
          />
          <form
            onSubmit={handleSaveMember}
            className="admin-light-modal relative w-full max-w-2xl rounded-3xl border shadow-2xl p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto"
            style={{ backgroundColor: theme.modalBg, borderColor: theme.primaryBorder, color: theme.text }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif font-bold text-xl">
                {editingMemberId ? 'Editar Membra & Perfil da Marca' : 'Cadastrar Nova Membra'}
              </h3>
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={memberForm.logo}
                alt="Logo"
                className="w-20 h-20 rounded-2xl object-cover border bg-white shrink-0"
              />
              <div className="space-y-1.5">
                <label
                  className="inline-flex px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer items-center gap-2"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {uploadingMemberLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  <span>Foto / Logo (1080×1080 WebP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      setUploadingMemberLogo(true);
                      try {
                        const res = await compressToSquareWebP1080(f, 175_000);
                        setMemberForm((prev) => ({ ...prev, logo: res.dataUrl }));
                        toast.success(`Foto otimizada (${res.sizeKb} KB)!`);
                      } catch (err: any) {
                        toast.error(err?.message || 'Erro ao otimizar foto.');
                      } finally {
                        setUploadingMemberLogo(false);
                      }
                    }}
                  />
                </label>
                <div
                  className="inline-flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-bold leading-snug"
                  style={{
                    backgroundColor: 'rgba(37, 211, 102, 0.16)',
                    borderColor: '#25D366',
                    color: '#a7f3d0',
                  }}
                >
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    Atenção
                  </span>
                  <span>
                    O logo utilizado precisa ter <strong className="text-amber-900 underline">fundo branco ou claro</strong> (não utilize fundo escuro).
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Nome da Membra *</label>
                <input
                  type="text"
                  required
                  value={memberForm.name}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">WhatsApp com DDD *</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  required
                  value={memberForm.whatsapp}
                  onChange={(e) =>
                    setMemberForm({ ...memberForm, whatsapp: maskPhoneBR(e.target.value) })
                  }
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">E-mail (para planilha e contratos)</label>
                <input
                  type="email"
                  value={memberForm.email}
                  onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                  placeholder="contato@empresa.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Endereço completo (privado — só Admin)</label>
                <input
                  type="text"
                  value={memberForm.address}
                  onChange={(e) => setMemberForm({ ...memberForm, address: e.target.value })}
                  placeholder="Rua, número, bairro, CEP"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Nome da Marca / Negócio</label>
                <input
                  type="text"
                  value={memberForm.brandName}
                  onChange={(e) => setMemberForm({ ...memberForm, brandName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold">Área de Atuação</label>
                  <button
                    type="button"
                    onClick={() => setQuickAreaOpen((prev) => !prev)}
                    className="text-[11px] font-bold flex items-center gap-0.5 cursor-pointer hover:underline"
                    style={{ color: theme.primary }}
                  >
                    <Plus size={12} />
                    <span>{quickAreaOpen ? 'Cancelar' : 'Nova Área'}</span>
                  </button>
                </div>
                <select
                  value={memberForm.categoryId}
                  onChange={(e) => setMemberForm({ ...memberForm, categoryId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                      {cat.title}
                    </option>
                  ))}
                </select>
                {quickAreaOpen && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <input
                      type="text"
                      value={quickAreaTitle}
                      onChange={(e) => setQuickAreaTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickCreateArea();
                        }
                      }}
                      placeholder="Nome da nova área..."
                      className="flex-1 px-3 py-2 rounded-xl border text-xs outline-none"
                      style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                    />
                    <button
                      type="button"
                      disabled={savingQuickArea}
                      onClick={handleQuickCreateArea}
                      className="px-3 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                      style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                    >
                      {savingQuickArea ? <Loader2 size={13} className="animate-spin" /> : 'Criar'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Código de Acesso (vazio = auto)</label>
                <input
                  type="text"
                  value={memberForm.accessCode}
                  onChange={(e) => setMemberForm({ ...memberForm, accessCode: e.target.value })}
                  placeholder="Ex: 482910"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Status de Acesso</label>
                <select
                  value={memberForm.status}
                  onChange={(e) => setMemberForm({ ...memberForm, status: e.target.value as MemberStatus })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  <option value="ativo" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Ativa</option>
                  <option value="pausado" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Pausada</option>
                  <option value="inadimplente" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Bloqueada (Mensalidade)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Mensalidade</label>
                <select
                  value={memberForm.subscriptionStatus}
                  onChange={(e) =>
                    setMemberForm({ ...memberForm, subscriptionStatus: e.target.value as SubscriptionStatus })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  <option value="em_dia" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Em dia</option>
                  <option value="pendente" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Pendente</option>
                  <option value="inadimplente" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Inadimplente</option>
                  <option value="isenta" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Isenta</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Resumo dos Serviços / Produtos</label>
              <input
                type="text"
                value={memberForm.servicesSummary}
                onChange={(e) => setMemberForm({ ...memberForm, servicesSummary: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Palavras-chave de Busca (separadas por vírgula)</label>
              <input
                type="text"
                value={memberForm.keywordsText}
                onChange={(e) => setMemberForm({ ...memberForm, keywordsText: e.target.value })}
                placeholder="Ex: fotografia, ensaio feminino, eventos"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Instagram</label>
                <input
                  type="text"
                  value={memberForm.instagram}
                  onChange={(e) => setMemberForm({ ...memberForm, instagram: e.target.value })}
                  placeholder="@marca"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Site / Link (opcional)</label>
                <input
                  type="text"
                  value={memberForm.website}
                  onChange={(e) => setMemberForm({ ...memberForm, website: e.target.value })}
                  placeholder="https://seusite.com.br"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Cidade</label>
                <input
                  type="text"
                  value={memberForm.city}
                  onChange={(e) => setMemberForm({ ...memberForm, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Atendimento</label>
                <select
                  value={memberForm.serviceMode}
                  onChange={(e) => setMemberForm({ ...memberForm, serviceMode: e.target.value as ServiceMode })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  <option value="ambos" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Presencial e Online</option>
                  <option value="presencial" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Presencial</option>
                  <option value="online" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Online</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Link da Fatura Asaas (opcional — exibido se bloqueada)</label>
              <input
                type="url"
                value={memberForm.asaasInvoiceUrl}
                onChange={(e) => setMemberForm({ ...memberForm, asaasInvoiceUrl: e.target.value })}
                placeholder="https://www.asaas.com/i/..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={memberForm.featured}
                onChange={(e) => setMemberForm({ ...memberForm, featured: e.target.checked })}
              />
              <span>Destacar marca na página inicial do Site Institucional</span>
            </label>

            {editingMemberId && (() => {
              const currentMember = members.find((m) => m.id === editingMemberId);
              if (!currentMember) return null;
              const extras = (brandsByMemberId.get(editingMemberId) || []).slice(1);
              return (
                <div className="rounded-2xl border border-[#0B3B24]/20 bg-[#F4F8F5] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#0C261A]">
                        Marcas adicionais vinculadas a esta membra ({extras.length})
                      </p>
                      <p className="text-[11px] text-[#4B6357]">
                        Todas usam o mesmo WhatsApp e código de acesso, com Vitrine Pública independente e 1 post/dia por marca no Clube.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMemberModalOpen(false);
                        openAddExtraBrandModal(currentMember);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer bg-[#0B3B24] text-white"
                    >
                      <Plus size={13} />
                      <span>Adicionar outra marca</span>
                    </button>
                  </div>
                  {extras.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {extras.map((eb) => (
                        <button
                          key={eb.id}
                          type="button"
                          onClick={() => {
                            setMemberModalOpen(false);
                            openEditExtraBrandModal(currentMember, eb);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-[#0B3B24]/20 text-xs font-semibold text-[#0C261A] cursor-pointer hover:bg-[#EAF2ED]"
                        >
                          <img src={eb.logo || '/icon-192.png'} alt={eb.brandName} className="w-4 h-4 rounded object-cover" />
                          <span>{eb.brandName}</span>
                          <Edit3 size={11} className="opacity-60" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMemberModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingMember}
                className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                {savingMember && <Loader2 size={14} className="animate-spin" />}
                <span>Salvar</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: ADICIONAR / EDITAR MARCA ADICIONAL ==================== */}
      {extraBrandModal && (
        <div className="fixed inset-0 z-[96] flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={() => setExtraBrandModal(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-md"
          />
          <form
            onSubmit={handleSaveExtraBrand}
            className="admin-light-modal relative w-full max-w-2xl rounded-3xl border shadow-2xl p-6 space-y-4 my-auto max-h-[92vh] overflow-y-auto"
            style={{ backgroundColor: theme.modalBg, borderColor: theme.primaryBorder, color: theme.text }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-serif font-bold text-xl">
                  {extraBrandModal.editingBrand ? 'Editar Marca Adicional' : 'Adicionar Outra Marca'}
                </h3>
                <p className="text-xs opacity-75 mt-0.5">
                  Vinculada à membra <strong>{extraBrandModal.member.name}</strong> ({extraBrandModal.member.whatsapp}) · mesmo código de acesso no Clube.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExtraBrandModal(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={extraBrandForm.logo}
                alt="Logo da marca adicional"
                className="w-20 h-20 rounded-2xl object-cover border bg-white shrink-0"
              />
              <div className="space-y-1.5">
                <label
                  className="inline-flex px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer items-center gap-2"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {uploadingExtraBrandLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  <span>Foto / Logo (1080×1080 WebP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      setUploadingExtraBrandLogo(true);
                      try {
                        const res = await compressToSquareWebP1080(f, 175_000);
                        setExtraBrandForm((prev) => ({ ...prev, logo: res.dataUrl }));
                        toast.success(`Foto otimizada (${res.sizeKb} KB)!`);
                      } catch (err: any) {
                        toast.error(err?.message || 'Erro ao otimizar foto.');
                      } finally {
                        setUploadingExtraBrandLogo(false);
                      }
                    }}
                  />
                </label>
                <p className="text-[11px] opacity-75">
                  Prefira logo com fundo branco ou claro (1080×1080).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Nome da Nova Marca / Negócio *</label>
                <input
                  type="text"
                  required
                  value={extraBrandForm.brandName}
                  onChange={(e) => setExtraBrandForm({ ...extraBrandForm, brandName: e.target.value })}
                  placeholder="Ex.: Ateliê Segunda Marca"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Área de Atuação</label>
                <select
                  value={extraBrandForm.categoryId}
                  onChange={(e) => setExtraBrandForm({ ...extraBrandForm, categoryId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">WhatsApp Comercial da Marca</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  value={extraBrandForm.whatsapp}
                  onChange={(e) =>
                    setExtraBrandForm({ ...extraBrandForm, whatsapp: maskPhoneBR(e.target.value) })
                  }
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Cidade</label>
                <input
                  type="text"
                  value={extraBrandForm.city}
                  onChange={(e) => setExtraBrandForm({ ...extraBrandForm, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Resumo dos Serviços / Produtos</label>
              <input
                type="text"
                value={extraBrandForm.servicesSummary}
                onChange={(e) => setExtraBrandForm({ ...extraBrandForm, servicesSummary: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Palavras-chave de Busca (separadas por vírgula)</label>
              <input
                type="text"
                value={extraBrandForm.keywordsText}
                onChange={(e) => setExtraBrandForm({ ...extraBrandForm, keywordsText: e.target.value })}
                placeholder="Ex.: consultoria, mentoria, decoração"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Sobre a Marca / Bio</label>
              <textarea
                rows={3}
                value={extraBrandForm.bio}
                onChange={(e) => setExtraBrandForm({ ...extraBrandForm, bio: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold mb-1">Instagram</label>
                <input
                  type="text"
                  value={extraBrandForm.instagram}
                  onChange={(e) => setExtraBrandForm({ ...extraBrandForm, instagram: e.target.value })}
                  placeholder="@marca"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Site / Link (opcional)</label>
                <input
                  type="text"
                  value={extraBrandForm.website}
                  onChange={(e) => setExtraBrandForm({ ...extraBrandForm, website: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Atendimento</label>
                <select
                  value={extraBrandForm.serviceMode}
                  onChange={(e) =>
                    setExtraBrandForm({ ...extraBrandForm, serviceMode: e.target.value as ServiceMode })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  <option value="ambos" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Presencial e Online</option>
                  <option value="presencial" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Presencial</option>
                  <option value="online" style={{ color: '#111827', backgroundColor: '#ffffff' }}>Online</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={extraBrandForm.featured}
                onChange={(e) => setExtraBrandForm({ ...extraBrandForm, featured: e.target.checked })}
              />
              <span>Destacar marca na página inicial do Site Institucional</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtraBrandModal(null)}
                className="px-5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingExtraBrand}
                className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                {savingExtraBrand && <Loader2 size={14} className="animate-spin" />}
                <span>{extraBrandModal.editingBrand ? 'Salvar Marca' : 'Adicionar Marca'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EDITAR PUBLICAÇÃO VITRINE DO DIA (24H) ==================== */}
      {editingDailyPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setEditingDailyPost(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editDailyText.trim() && editDailyImages.length === 0) {
                toast.error('Mantenha pelo menos 1 foto ou um texto na publicação.');
                return;
              }
              setSavingDailyEdit(true);
              try {
                await api.adminUpdateDailyPost(
                  editingDailyPost.id,
                  editDailyText.trim(),
                  editDailyImages,
                  editDailyLinkUrl.trim()
                );
                toast.success('Publicação da Vitrine do Dia atualizada!');
                setEditingDailyPost(null);
                await loadDashboard();
              } catch (err: any) {
                toast.error(err?.message || 'Erro ao editar publicação.');
              } finally {
                setSavingDailyEdit(false);
              }
            }}
            className="admin-light-modal w-full max-w-xl rounded-3xl border p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: theme.cardBgSolid,
              borderColor: theme.primaryBorderStrong,
              color: theme.text,
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif font-bold text-xl">Editar Publicação (24h)</h3>
                <p className="text-xs opacity-75">
                  {editingDailyPost.brandName} · {editingDailyPost.ownerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDailyPost(null)}
                className="p-2 rounded-full border cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold">
                  Fotos da Publicação ({editDailyImages.length}/5)
                </label>
                <span className="text-[11px] opacity-70">Otimização automática 1080×1080 WebP</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {editDailyImages.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square rounded-2xl overflow-hidden border"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    <img src={img} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setEditDailyImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                      title="Remover foto"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {editDailyImages.length < 5 && (
                  <label
                    className="aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1 text-[10px] font-bold uppercase cursor-pointer"
                    style={{ borderColor: theme.primaryBorderStrong, color: theme.primary }}
                  >
                    {uploadingDailyEditImg ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <>
                        <Upload size={16} />
                        <span>Adicionar</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingDailyEditImg}
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        const slots = Math.max(0, 5 - editDailyImages.length);
                        const selected = files.slice(0, slots);
                        setUploadingDailyEditImg(true);
                        try {
                          const compressed: string[] = [];
                          for (const file of selected) {
                            const res = await compressToSquareWebP1080(file, 165_000);
                            compressed.push(res.dataUrl);
                          }
                          setEditDailyImages((prev) => [...prev, ...compressed].slice(0, 5));
                        } catch {
                          toast.error('Erro ao processar uma das imagens.');
                        } finally {
                          setUploadingDailyEditImg(false);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Texto da Divulgação</label>
              <textarea
                rows={5}
                maxLength={1500}
                value={editDailyText}
                onChange={(e) => setEditDailyText(e.target.value)}
                placeholder="Texto da publicação..."
                className="w-full px-4 py-3 rounded-2xl border text-sm outline-none resize-y"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Link do botão no rodapé (opcional)
              </label>
              <input
                type="text"
                maxLength={300}
                value={editDailyLinkUrl}
                onChange={(e) => setEditDailyLinkUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-2.5 rounded-2xl border text-sm outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDailyPost(null)}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingDailyEdit || uploadingDailyEditImg}
                className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                {savingDailyEdit ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                <span>Salvar Alterações</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal de Aviso Editável para Grupo do WhatsApp */}
      <WhatsAppGroupNotifyModal
        open={waNotifyModal.open}
        onClose={() => setWaNotifyModal((prev) => ({ ...prev, open: false }))}
        title={waNotifyModal.title}
        subtitle={waNotifyModal.subtitle}
        defaultMessage={waNotifyModal.defaultMessage}
        whatsappGroupUrl={settingsForm.whatsappGroupUrl || settings.whatsappGroupUrl}
        isAdminView={true}
      />
    </div>
  );
};
