import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
  Sparkles,
  Search,
  Calendar,
  Store,
  UserPlus,
  LogOut,
  Upload,
  Trash2,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Clock,
  CheckCircle2,
  MapPin,
  Loader2,
  Shuffle,
  ArrowLeft,
  ExternalLink,
  ImagePlus,
  Save,
  X,
  Instagram,
  Globe,
  Tag,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
  DailyShowcasePost,
  MemberOpportunities,
  MemberSessionInfo,
  ServiceMode,
} from '../types';
import { getBrandTheme } from '../utils/brandTheme';
import { api, ApiError, getMemberToken, setMemberToken } from '../services/apiClient';
import { compressToSquareWebP1080 } from '../utils/imageCompressor';
import {
  buildInstagramUrl,
  maskPhoneBR,
  buildWhatsAppUrl,
  formatDateTimeBR,
  formatInstagramHandle,
  formatRemaining24h,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { PreRegisterModal } from './PreRegisterModal';
import { exportClubContactsExcel } from '../utils/excelExport';
import { WhatsAppGroupNotifyModal } from './WhatsAppGroupNotifyModal';

const SERVICE_MODE_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  online: 'Online',
  ambos: 'Presencial e Online',
};

interface MembersClubProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  onNavigate: (route: AppRoute) => void;
}

type ClubTab = 'vitrine_dia' | 'colegas' | 'eventos' | 'minha_marca';

function extractSafeUrlFromText(text?: string): string {
  if (!text) return '';
  const match = text.match(
    /(?:https?:\/\/[^\s<>()]+|\b(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+\b(?:\/[^\s<>()]*)?)/i
  );
  if (!match) return '';
  const cleaned = match[0].replace(/[.,;:!?)]+$/, '');
  return sanitizeExternalUrl(cleaned);
}

const DailyPostCard: React.FC<{
  post: DailyShowcasePost;
  theme: ReturnType<typeof getBrandTheme>;
  isOwn: boolean;
  brandWebsite?: string;
}> = ({ post, theme, isOwn, brandWebsite }) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const images = post.images || [];
  const safeIdx = Math.min(slideIdx, Math.max(0, images.length - 1));

  const waUrl = buildWhatsAppUrl(
    post.whatsapp,
    `Oi ${post.ownerName}! Vi sua divulgação de hoje no Clube Damas em movimento e quero saber mais!`
  );

  const actionLinkUrl =
    sanitizeExternalUrl(post.linkUrl) ||
    sanitizeExternalUrl(brandWebsite) ||
    extractSafeUrlFromText(post.text);

  return (
    <article
      className="rounded-3xl border backdrop-blur-xl overflow-hidden shadow-md flex flex-col"
      style={{ backgroundColor: theme.cardBg, borderColor: isOwn ? theme.primary : theme.cardBorder }}
    >
      {/* Header */}
      <div className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={post.avatar || '/icon-192.png'}
            alt={post.brandName}
            className="w-11 h-11 rounded-full object-cover border shrink-0"
            style={{ borderColor: theme.primary }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-serif font-bold text-base truncate" style={{ color: theme.text }}>
                {post.brandName}
              </h3>
              {isOwn && (
                <span
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase"
                  style={{ backgroundColor: theme.primaryTint18, color: theme.primary }}
                >
                  Seu post
                </span>
              )}
            </div>
            <p className="text-xs truncate" style={{ color: theme.textMuted }}>
              {post.ownerName} · {post.categoryName || 'Comunidade'}
            </p>
          </div>
        </div>

        <span
          className="px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shrink-0 border"
          style={{
            backgroundColor: theme.primaryTint08,
            borderColor: theme.primaryBorder,
            color: theme.textMuted,
          }}
          title={`Publicado em ${formatDateTimeBR(post.createdAt)} (horário de Brasília)`}
        >
          <Clock size={11} style={{ color: theme.primary }} />
          {formatRemaining24h(post.expiresAt)}
        </span>
      </div>

      {/* Interactive Photo Carousel (up to 5 photos 1080x1080 WebP) */}
      {images.length > 0 && (
        <div className="relative aspect-square w-full bg-black/25 overflow-hidden select-none">
          <img
            src={images[safeIdx]}
            alt={`${post.brandName} - foto ${safeIdx + 1}`}
            className="w-full h-full object-cover"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() => setSlideIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer active:scale-95"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => setSlideIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer active:scale-95"
              >
                <ChevronRight size={18} />
              </button>

              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[11px] font-bold backdrop-blur-sm">
                {safeIdx + 1} / {images.length}
              </div>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/45 backdrop-blur-sm">
                {images.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Ir para foto ${i + 1}`}
                    onClick={() => setSlideIdx(i)}
                    className="h-2 rounded-full transition-all cursor-pointer"
                    style={{
                      width: i === safeIdx ? 18 : 8,
                      backgroundColor: i === safeIdx ? '#ffffff' : 'rgba(255,255,255,0.45)',
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Text & WhatsApp CTA */}
      <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
        {post.text && (
          <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.text }}>
            {post.text}
          </p>
        )}

        <div
          className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: theme.primaryBorder }}
        >
          <span className="text-[11px]" style={{ color: theme.textMuted }}>
            {formatDateTimeBR(post.updatedAt || post.createdAt)}
          </span>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {actionLinkUrl && (
              <a
                href={actionLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-transform active:scale-95"
                style={{
                  borderColor: theme.primaryBorderStrong,
                  backgroundColor: theme.primaryTint08,
                  color: theme.text,
                }}
              >
                <ExternalLink size={13} style={{ color: theme.primary }} />
                <span>Acessar Link</span>
              </a>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-transform active:scale-95"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              <MessageCircle size={14} />
              <span>Chamar no WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
};

export const MembersClub: React.FC<MembersClubProps> = ({ settings, categories, onNavigate }) => {
  const theme = getBrandTheme(settings);

  // Login state
  const [whatsappInput, setWhatsappInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [blockedInfo, setBlockedInfo] = useState<{ message: string; invoiceUrl?: string } | null>(null);

  // Session & data
  const [session, setSession] = useState<MemberSessionInfo | null>(null);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [activeTab, setActiveTab] = useState<ClubTab>('vitrine_dia');
  const [dailyPosts, setDailyPosts] = useState<DailyShowcasePost[]>([]);
  const [myDailyPost, setMyDailyPost] = useState<DailyShowcasePost | null>(null);
  const [myBrand, setMyBrand] = useState<BrandProfile | null>(null);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [directoryBrands, setDirectoryBrands] = useState<BrandProfile[]>([]);

  // Feed controls
  const [sortOrder, setSortOrder] = useState<'recent' | 'random'>('recent');
  const [randomSeed, setRandomSeed] = useState<number>(() => Math.random());
  const [composerOpen, setComposerOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postLinkUrl, setPostLinkUrl] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [compressingImgs, setCompressingImgs] = useState(false);
  const [savingPost, setSavingPost] = useState(false);

  // Directory search & detail modal
  const [dirSearch, setDirSearch] = useState('');
  const [dirCatId, setDirCatId] = useState('all');
  const [selectedDirectoryBrand, setSelectedDirectoryBrand] = useState<BrandProfile | null>(null);

  // My Brand form
  const [brandForm, setBrandForm] = useState({
    brandName: '',
    ownerName: '',
    categoryId: categories[0]?.id || '',
    servicesSummary: '',
    keywordsText: '',
    bio: '',
    city: '',
    serviceMode: 'ambos' as ServiceMode,
    whatsapp: '',
    instagram: '',
    website: '',
    logo: '/icon-512.png',
  });
  const [savingBrand, setSavingBrand] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Private opportunities (only visible to Admin)
  const [opportunitiesForm, setOpportunitiesForm] = useState<MemberOpportunities>({
    interestedLivesPodcasts: false,
    interestedSupplierAssociado: false,
    supplierContribution: '',
    interestedInPersonEvents: false,
    interestedSponsor: false,
  });

  // Referral & WhatsApp Group Notify modals
  const [referralOpen, setReferralOpen] = useState(false);
  const [togglingEventId, setTogglingEventId] = useState<string | null>(null);
  const [justPublishedPost, setJustPublishedPost] = useState(false);
  const [waNotifyOpen, setWaNotifyOpen] = useState(false);
  const [waNotifyDefaultMsg, setWaNotifyDefaultMsg] = useState('');

  const loadClubFeed = useCallback(async () => {
    setLoadingFeed(true);
    try {
      const data = await api.clubFeed();
      setSession(data.member);
      setDailyPosts(data.dailyPosts || []);
      setMyDailyPost(data.myDailyPost || null);
      setMyBrand(data.myBrand || null);
      setEvents(data.events || []);
      setDirectoryBrands(data.directoryBrands || []);

      if (data.myDailyPost) {
        setPostText(data.myDailyPost.text || '');
        setPostLinkUrl(data.myDailyPost.linkUrl || data.myBrand?.website || '');
        setPostImages(data.myDailyPost.images || []);
      } else {
        setPostText('');
        setPostLinkUrl(data.myBrand?.website || '');
        setPostImages([]);
      }

      if (data.myBrand) {
        setBrandForm({
          brandName: data.myBrand.brandName || '',
          ownerName: data.myBrand.ownerName || data.member?.name || '',
          categoryId: data.myBrand.categoryId || categories[0]?.id || '',
          servicesSummary: data.myBrand.servicesSummary || '',
          keywordsText: (data.myBrand.keywords || []).join(', '),
          bio: data.myBrand.bio || '',
          city: data.myBrand.city || '',
          serviceMode: data.myBrand.serviceMode || 'ambos',
          whatsapp: data.myBrand.whatsapp || data.member?.whatsapp || '',
          instagram: data.myBrand.instagram || '',
          website: data.myBrand.website || '',
          logo: data.myBrand.logo || '/icon-512.png',
        });
      }

      setOpportunitiesForm({
        interestedLivesPodcasts: Boolean(data.myOpportunities?.interestedLivesPodcasts),
        interestedSupplierAssociado: Boolean(data.myOpportunities?.interestedSupplierAssociado),
        supplierContribution: data.myOpportunities?.supplierContribution || '',
        interestedInPersonEvents: Boolean(data.myOpportunities?.interestedInPersonEvents),
        interestedSponsor: Boolean(data.myOpportunities?.interestedSponsor),
      });
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        setMemberToken(null);
        setSession(null);
      } else {
        toast.error(err?.message || 'Erro ao carregar dados do Clube.');
      }
    } finally {
      setLoadingFeed(false);
    }
  }, [categories]);

  useEffect(() => {
    if (getMemberToken()) {
      loadClubFeed();
    }
  }, [loadClubFeed]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockedInfo(null);
    if (!whatsappInput.trim() || !codeInput.trim()) {
      toast.error('Informe seu WhatsApp com DDD e o código de acesso.');
      return;
    }
    setLoggingIn(true);
    try {
      const res = await api.memberLogin(whatsappInput.trim(), codeInput.trim());
      setMemberToken(res.token);
      setSession(res.member);
      toast.success(`Bem-vinda de volta, ${res.member.name}!`);
      await loadClubFeed();
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 403) {
        setBlockedInfo({
          message: err.message,
          invoiceUrl: err.data?.invoiceUrl || '',
        });
      } else {
        toast.error(err?.message || 'WhatsApp ou código inválidos.');
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setMemberToken(null);
    setSession(null);
    setCodeInput('');
    toast.success('Você saiu do Clube com segurança.');
  };

  const handleSelectDailyPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = 5 - postImages.length;
    if (remainingSlots <= 0) {
      toast.error('Você já atingiu o limite de 5 fotos na Vitrine do Dia.');
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      toast.info(`Apenas ${remainingSlots} foto(s) adicionada(s) para respeitar o limite de 5.`);
    }

    setCompressingImgs(true);
    try {
      const compressedList: string[] = [];
      for (const file of filesToProcess) {
        const res = await compressToSquareWebP1080(file);
        compressedList.push(res.dataUrl);
      }
      setPostImages((prev) => [...prev, ...compressedList].slice(0, 5));
      toast.success(
        `${compressedList.length} ${compressedList.length === 1 ? 'foto otimizada' : 'fotos otimizadas'} em 1080×1080 WebP!`
      );
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao otimizar imagem.');
    } finally {
      setCompressingImgs(false);
    }
  };

  const openClubWhatsAppNotify = (overrideText?: string) => {
    const clubUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/clube` : '/clube';
    const brandLabel = myBrand?.brandName || session?.name || 'minha marca';
    const snippetSource = (overrideText ?? myDailyPost?.text ?? postText ?? '').trim();
    const snippet =
      snippetSource.length > 160 ? `${snippetSource.slice(0, 157)}...` : snippetSource;

    const lines = [
      `✨ Oi meninas! Acabei de postar novidades da *${brandLabel}* lá no Clube *${settings.brandName || 'Damas em movimento'}*!`,
      snippet ? `\n💬 ${snippet}` : '',
      `\n👉 Confira lá na Vitrine do Dia:`,
      clubUrl,
    ].filter(Boolean);

    setWaNotifyDefaultMsg(lines.join('\n'));
    setWaNotifyOpen(true);
  };

  const handleExportClubExcel = () => {
    const listToExport =
      dirSearch.trim() || dirCatId !== 'all' ? filteredDirectory : directoryBrands;
    const count = exportClubContactsExcel(listToExport);
    if (count === 0) {
      toast.error('Nenhum contato encontrado para exportar.');
      return;
    }
    toast.success(
      `Planilha Excel baixada com ${count} ${count === 1 ? 'contato comercial' : 'contatos comerciais'}!`
    );
  };

  const handlePublishDailyPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (postImages.length === 0 && !postText.trim()) {
      toast.error('Adicione pelo menos 1 foto ou escreva um texto para divulgar.');
      return;
    }
    setSavingPost(true);
    try {
      await api.clubSaveDailyPost(postText.trim(), postImages, postLinkUrl.trim());
      toast.success('Sua Vitrine do Dia está no ar por 24 horas!');
      setComposerOpen(false);
      setJustPublishedPost(true);
      await loadClubFeed();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao publicar na Vitrine do Dia.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeleteDailyPost = async () => {
    setSavingPost(true);
    try {
      await api.clubDeleteDailyPost();
      setPostText('');
      setPostLinkUrl(myBrand?.website || '');
      setPostImages([]);
      setComposerOpen(false);
      toast.success('Publicação removida da Vitrine do Dia.');
      await loadClubFeed();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao remover publicação.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleToggleEventInterest = async (eventId: string) => {
    setTogglingEventId(eventId);
    try {
      const res = await api.clubToggleEventInterest(eventId);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? {
                ...ev,
                userInterested: res.interested,
                interestCount: Math.max(0, (ev.interestCount || 0) + (res.interested ? 1 : -1)),
              }
            : ev
        )
      );
      toast.success(
        res.interested
          ? 'Seu nome foi adicionado à lista de interesse do evento!'
          : 'Interesse removido da lista.'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar interesse.');
    } finally {
      setTogglingEventId(null);
    }
  };

  const handleUploadBrandLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const res = await compressToSquareWebP1080(file, 175_000);
      setBrandForm((prev) => ({ ...prev, logo: res.dataUrl }));
      toast.success(`Imagem otimizada em 1080×1080 WebP (${res.sizeKb} KB)!`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao processar imagem.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveMyBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandForm.brandName.trim()) {
      toast.error('Informe o nome da sua marca.');
      return;
    }
    if (
      opportunitiesForm.interestedSupplierAssociado &&
      opportunitiesForm.supplierContribution.trim().length < 8
    ) {
      toast.error(
        'Descreva os benefícios extras ou diferenciais que você pode oferecer como fornecedora do Associado Damas.'
      );
      return;
    }
    setSavingBrand(true);
    try {
      await api.clubSaveMyBrand({
        brandName: brandForm.brandName.trim(),
        ownerName: brandForm.ownerName.trim(),
        categoryId: brandForm.categoryId,
        servicesSummary: brandForm.servicesSummary.trim(),
        keywords: brandForm.keywordsText,
        bio: brandForm.bio.trim(),
        city: brandForm.city.trim(),
        serviceMode: brandForm.serviceMode,
        whatsapp: brandForm.whatsapp.trim(),
        instagram: brandForm.instagram.trim(),
        website: brandForm.website.trim(),
        logo: brandForm.logo,
        opportunities: {
          interestedLivesPodcasts: opportunitiesForm.interestedLivesPodcasts,
          interestedSupplierAssociado: opportunitiesForm.interestedSupplierAssociado,
          supplierContribution: opportunitiesForm.supplierContribution.trim(),
          interestedInPersonEvents: opportunitiesForm.interestedInPersonEvents,
          interestedSponsor: opportunitiesForm.interestedSponsor,
        },
      });
      toast.success('Perfil da sua marca e preferências salvos com sucesso!');
      await loadClubFeed();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar marca.');
    } finally {
      setSavingBrand(false);
    }
  };

  const orderedPosts = useMemo(() => {
    const list = [...dailyPosts];
    if (sortOrder === 'random') {
      // Deterministic shuffle using randomSeed so toggling "Aleatório" gives fair visibility
      return list.sort((a, b) => {
        const ha = Math.sin(a.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) * randomSeed * 1000);
        const hb = Math.sin(b.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) * randomSeed * 1000);
        return ha - hb;
      });
    }
    return list.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  }, [dailyPosts, sortOrder, randomSeed]);

  const filteredDirectory = useMemo(() => {
    const q = normalizeSearchText(dirSearch);
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    return directoryBrands.filter((brand) => {
      if (dirCatId !== 'all' && brand.categoryId !== dirCatId) return false;
      if (terms.length === 0) return true;
      const liveCatTitle = categories.find((c) => c.id === brand.categoryId)?.title || '';
      const serviceModeSearch =
        brand.serviceMode === 'presencial'
          ? 'presencial'
          : brand.serviceMode === 'online'
            ? 'online'
            : 'presencial online ambos';
      const haystack = normalizeSearchText(
        [
          brand.brandName,
          brand.ownerName,
          brand.categoryName || '',
          liveCatTitle,
          brand.servicesSummary || '',
          brand.bio || '',
          brand.city || '',
          serviceModeSearch,
          brand.instagram || '',
          brand.website || '',
          ...(brand.keywords || []),
        ].join(' ')
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [directoryBrands, categories, dirSearch, dirCatId]);

  // --- UNAUTHENTICATED LOGIN GATE ---
  if (!session) {
    return (
      <div className="flex-grow flex items-center justify-center p-4 min-h-[80vh]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border backdrop-blur-xl p-7 sm:p-8 shadow-2xl space-y-6"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
        >
          <div className="text-center space-y-3">
            <div
              className="w-20 h-20 rounded-full mx-auto p-1 border-2 overflow-hidden shadow-lg"
              style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
            >
              <img
                src={settings.logo || '/icon-512.png'}
                alt={settings.brandName}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.primary }}
              >
                Acesso Exclusivo · Membras
              </span>
              <h1 className="text-2xl font-serif font-bold mt-1" style={{ color: theme.brandText }}>
                Clube {settings.brandName || 'Damas em movimento'}
              </h1>
              <p className="text-xs mt-1.5" style={{ color: theme.textMuted }}>
                Entre com seu WhatsApp cadastrado e o código individual recebido da administração.
              </p>
            </div>
          </div>

          {blockedInfo && (
            <div className="p-4 rounded-2xl border border-amber-400/50 bg-amber-500/15 space-y-2.5 text-center">
              <p className="text-xs font-semibold" style={{ color: theme.text }}>
                {blockedInfo.message}
              </p>
              {blockedInfo.invoiceUrl && (
                <a
                  href={blockedInfo.invoiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  <span>Regularizar Mensalidade</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                Seu WhatsApp (com DDD)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={15}
                required
                value={whatsappInput}
                onChange={(e) => setWhatsappInput(maskPhoneBR(e.target.value))}
                placeholder="(11) 99999-9999"
                className="w-full px-4 py-3 rounded-xl border text-sm font-mono outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                Seu Código de Acesso
              </label>
              <input
                type="password"
                required
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Digite seu código individual"
                className="w-full px-4 py-3 rounded-xl border text-sm outline-none tracking-widest"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              {loggingIn ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
              <span>Entrar no Clube</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="w-full py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ borderColor: theme.primaryBorder, color: theme.textMuted }}
          >
            <ArrowLeft size={14} />
            <span>Voltar para a Vitrine Pública</span>
          </button>
        </motion.div>
      </div>
    );
  }

  // --- AUTHENTICATED CLUB PORTAL ---
  const featuredEvent = events[0] || null;

  return (
    <div className="flex-grow flex flex-col w-full pb-24">
      {/* Top Club Header */}
      <header
        className="sticky top-0 z-40 w-full backdrop-blur-xl border-b"
        style={{ backgroundColor: theme.headerBg, borderColor: theme.primaryBorder }}
      >
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={myBrand?.logo || settings.logo || '/icon-192.png'}
              alt={session.name}
              className="w-10 h-10 rounded-full object-cover border shrink-0"
              style={{ borderColor: theme.primary }}
            />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
                Clube das Membras
              </p>
              <h1 className="font-serif font-bold text-base truncate" style={{ color: theme.brandText }}>
                Olá, {session.name.split(' ')[0]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setReferralOpen(true)}
              className="px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              <UserPlus size={14} />
              <span className="hidden sm:inline">Indicar Alguém</span>
              <span className="sm:hidden">Indicar</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="px-3 py-2 rounded-xl text-[11px] font-bold border cursor-pointer"
              style={{ borderColor: theme.primaryBorder, color: theme.text }}
            >
              Vitrine
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-xl border cursor-pointer"
              style={{ borderColor: theme.primaryBorder, color: theme.textMuted }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs — full responsive grid on mobile (no horizontal scrolling) */}
        <div className="max-w-5xl mx-auto px-4 pb-2.5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'vitrine_dia',
                label: `Vitrine do Dia (${dailyPosts.length})`,
                icon: null,
                variant: 'solid' as const,
              },
              {
                id: 'colegas',
                label: `Buscar Colegas (${directoryBrands.length})`,
                icon: Search,
                variant: 'outline' as const,
              },
              {
                id: 'eventos',
                label: `Eventos (${events.length})`,
                icon: Calendar,
                variant: 'solid' as const,
              },
              {
                id: 'minha_marca',
                label: 'Minha Marca',
                icon: Store,
                variant: 'outline' as const,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const isSolid = tab.variant === 'solid';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full sm:w-auto justify-center sm:justify-start px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border-2 ${
                  active ? 'ring-2 ring-white/80 shadow-md scale-[1.01]' : 'opacity-90 hover:opacity-100'
                }`}
                style={
                  isSolid
                    ? {
                        backgroundColor: theme.buttonBg,
                        color: theme.buttonContrast,
                        borderColor: theme.buttonBg,
                      }
                    : {
                        backgroundColor: theme.cardBg,
                        color: theme.brandText,
                        borderColor: '#25D366',
                      }
                }
              >
                {Icon && (
                  <Icon
                    size={14}
                    className="shrink-0"
                    style={!isSolid ? { color: '#25D366' } : undefined}
                  />
                )}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full px-4 pt-6 space-y-6">
        {loadingFeed && (
          <div className="py-12 flex flex-col items-center gap-3">
            <Loader2 size={28} className="animate-spin" style={{ color: theme.primary }} />
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Atualizando o Clube...
            </p>
          </div>
        )}

        {/* ==================== TAB 1: VITRINE DO DIA (24H) ==================== */}
        {!loadingFeed && activeTab === 'vitrine_dia' && (
          <div className="space-y-6">
            {/* Event Highlight Banner when an event is active */}
            {featuredEvent && (
              <div
                className="rounded-3xl border backdrop-blur-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.primary }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.primaryTint18, color: theme.primary }}
                  >
                    <Calendar size={20} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
                      Próximo Evento · {featuredEvent.dateBr} {featuredEvent.timeBr && `às ${featuredEvent.timeBr}`}
                    </span>
                    <h2 className="font-serif font-bold text-base sm:text-lg" style={{ color: theme.text }}>
                      {featuredEvent.title}
                    </h2>
                    {featuredEvent.location && (
                      <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                        {featuredEvent.location}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={togglingEventId === featuredEvent.id}
                    onClick={() => handleToggleEventInterest(featuredEvent.id)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer flex items-center gap-1.5"
                    style={{
                      backgroundColor: featuredEvent.userInterested ? theme.primaryTint18 : theme.buttonBg,
                      color: featuredEvent.userInterested ? theme.primary : theme.buttonContrast,
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>{featuredEvent.userInterested ? 'Interesse Registrado' : 'Quero Participar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('eventos')}
                    className="px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{ borderColor: theme.primaryBorder, color: theme.text }}
                  >
                    Detalhes
                  </button>
                </div>
              </div>
            )}

            {/* My Daily Showcase Action Box */}
            <div
              className="rounded-3xl border backdrop-blur-xl p-5 shadow-md space-y-4"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif font-bold text-lg" style={{ color: theme.brandText }}>
                    {myDailyPost ? 'Sua Vitrine do Dia está no ar!' : 'Divulgue seu trabalho hoje'}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {myDailyPost
                      ? `${myDailyPost.images.length}/5 fotos · ${formatRemaining24h(myDailyPost.expiresAt)} (some automaticamente após 24h)`
                      : 'Publique até 5 imagens (1080×1080 otimizadas) + texto em um carrossel exclusivo por 24 horas.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openClubWhatsAppNotify()}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md transition-opacity hover:opacity-95 border-2 border-emerald-300/60"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    <MessageCircle size={15} />
                    <span>Avisar no Grupo do Whats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerOpen((v) => !v)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-sm"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    <ImagePlus size={15} />
                    <span>{composerOpen ? 'Fechar Editor' : myDailyPost ? 'Editar Minha Vitrine' : 'Publicar Agora'}</span>
                  </button>
                </div>
              </div>

              {justPublishedPost && !composerOpen && (
                <div className="rounded-2xl border-2 border-emerald-400/70 bg-emerald-500/15 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs font-medium" style={{ color: theme.text }}>
                    <strong>Novidade publicada!</strong> Avise agora no grupo do WhatsApp para todas verem sua Vitrine do Dia.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openClubWhatsAppNotify()}
                      className="px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm cursor-pointer"
                      style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                    >
                      <MessageCircle size={14} />
                      <span>Avisar Agora</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setJustPublishedPost(false)}
                      aria-label="Fechar"
                      className="p-1.5 rounded-lg cursor-pointer opacity-70 hover:opacity-100"
                      style={{ color: theme.text }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}

              <AnimatePresence>
                {composerOpen && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handlePublishDailyPost}
                    className="pt-4 border-t space-y-4 overflow-hidden"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    {/* Image Upload Grid (max 5 images 1080x1080 WebP) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold" style={{ color: theme.text }}>
                          Imagens da Vitrine do Dia ({postImages.length}/5)
                        </label>
                        <span className="text-[11px]" style={{ color: theme.textMuted }}>
                          Ajuste automático 1080×1080 WebP leve
                        </span>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                        {postImages.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-square rounded-2xl overflow-hidden border group"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            <img src={img} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setPostImages((prev) => prev.filter((_, i) => i !== idx))}
                              aria-label="Remover foto"
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow cursor-pointer"
                            >
                              <X size={13} />
                            </button>
                            <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-bold">
                              {idx + 1}
                            </span>
                          </div>
                        ))}

                        {postImages.length < 5 && (
                          <label
                            className="aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer transition-opacity hover:opacity-80"
                            style={{ borderColor: theme.primaryBorderStrong, color: theme.primary }}
                          >
                            {compressingImgs ? (
                              <Loader2 size={20} className="animate-spin" />
                            ) : (
                              <>
                                <Upload size={20} />
                                <span className="text-[10px] font-bold uppercase text-center px-1">
                                  Adicionar
                                </span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={compressingImgs}
                              onChange={handleSelectDailyPhotos}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                        Texto da sua divulgação de hoje
                      </label>
                      <textarea
                        rows={4}
                        maxLength={1500}
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                        placeholder="Conte sua promoção do dia, horários disponíveis na agenda, novidades ou condições especiais para o grupo..."
                        className="w-full px-4 py-3 rounded-2xl border text-sm outline-none resize-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.inputText,
                        }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                        Link do botão no rodapé do card (opcional — site, cardápio, catálogo ou Instagram)
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={postLinkUrl}
                        onChange={(e) => setPostLinkUrl(e.target.value)}
                        placeholder="Ex: https://seusite.com.br ou cardapio.vercel.app"
                        className="w-full px-4 py-2.5 rounded-2xl border text-sm outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.inputText,
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {myDailyPost ? (
                        <button
                          type="button"
                          disabled={savingPost}
                          onClick={handleDeleteDailyPost}
                          className="px-4 py-2.5 rounded-xl text-xs font-bold text-red-400 border border-red-400/40 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 size={14} />
                          <span>Apagar Publicação</span>
                        </button>
                      ) : (
                        <span />
                      )}

                      <button
                        type="submit"
                        disabled={savingPost || compressingImgs}
                        className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                        style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                      >
                        {savingPost && <Loader2 size={14} className="animate-spin" />}
                        <span>{myDailyPost ? 'Salvar Alterações' : 'Publicar por 24h'}</span>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Feed Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif font-bold text-xl" style={{ color: theme.brandText }}>
                Vitrine do Dia ({orderedPosts.length})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSortOrder('recent')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer"
                  style={{
                    backgroundColor: sortOrder === 'recent' ? theme.buttonBg : theme.cardBg,
                    color: sortOrder === 'recent' ? theme.buttonContrast : theme.textMuted,
                    borderColor: sortOrder === 'recent' ? theme.buttonBg : theme.primaryBorder,
                  }}
                >
                  Mais Recentes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder('random');
                    setRandomSeed(Math.random());
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: sortOrder === 'random' ? theme.buttonBg : theme.cardBg,
                    color: sortOrder === 'random' ? theme.buttonContrast : theme.textMuted,
                    borderColor: sortOrder === 'random' ? theme.buttonBg : theme.primaryBorder,
                  }}
                >
                  <Shuffle size={13} />
                  <span>Embaralhar</span>
                </button>
              </div>
            </div>

            {/* Daily Showcase Cards */}
            {orderedPosts.length === 0 ? (
              <div
                className="rounded-3xl border backdrop-blur-xl p-10 text-center space-y-2"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.primaryBorder }}
              >
                <p className="font-serif font-bold text-lg" style={{ color: theme.text }}>
                  Nenhuma divulgação ativa nas últimas 24 horas.
                </p>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  Seja a primeira do dia a compartilhar suas novidades e promoções com o grupo!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {orderedPosts.map((post) => {
                  const matchedBrand = directoryBrands.find(
                    (b) => b.id === post.brandId || b.memberId === post.memberId
                  );
                  return (
                    <DailyPostCard
                      key={post.id}
                      post={post}
                      theme={theme}
                      isOwn={post.memberId === session.memberId}
                      brandWebsite={matchedBrand?.website}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: BUSCAR COLEGAS ==================== */}
        {!loadingFeed && activeTab === 'colegas' && (
          <div className="space-y-5">
            <div
              className="rounded-3xl border backdrop-blur-xl p-5 space-y-3.5"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif font-bold text-xl" style={{ color: theme.brandText }}>
                    Quem está no grupo e o que faz
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    Busque por nome, marca, palavra-chave, cidade, produto ou serviço e acesse todos os contatos.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportClubExcel}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer transition-opacity hover:opacity-95 border-2 border-emerald-300/60 shrink-0"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  <FileSpreadsheet size={16} />
                  <span>Baixar Excel</span>
                </button>
              </div>

              <div
                className="flex items-center rounded-2xl border-2 px-3.5 transition-shadow focus-within:shadow-[0_0_0_3px_rgba(37,211,102,0.22)]"
                style={{ backgroundColor: theme.inputBg, borderColor: '#25D366' }}
              >
                <Search size={17} className="shrink-0" style={{ color: '#25D366' }} />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Digite nome, marca, palavra-chave ou serviço (ex: marmitas, recrutamento, estética...)"
                  className="w-full px-3 py-3 text-sm bg-transparent outline-none"
                  style={{ color: theme.inputText }}
                />
                {dirSearch && (
                  <button
                    type="button"
                    onClick={() => setDirSearch('')}
                    aria-label="Limpar busca"
                    className="p-1.5 rounded-full cursor-pointer"
                    style={{ color: theme.textMuted }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Wrapped category filter buttons — zero horizontal scrollbar */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDirCatId('all')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                  style={{
                    backgroundColor: dirCatId === 'all' ? theme.buttonBg : 'transparent',
                    color: dirCatId === 'all' ? theme.buttonContrast : theme.textMuted,
                    borderColor: dirCatId === 'all' ? theme.buttonBg : theme.primaryBorder,
                  }}
                >
                  Todas ({directoryBrands.length})
                </button>
                {categories
                  .filter((c) => c.active !== false)
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setDirCatId(cat.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all"
                      style={{
                        backgroundColor: dirCatId === cat.id ? theme.buttonBg : 'transparent',
                        color: dirCatId === cat.id ? theme.buttonContrast : theme.textMuted,
                        borderColor: dirCatId === cat.id ? theme.buttonBg : theme.primaryBorder,
                      }}
                    >
                      {cat.title}
                    </button>
                  ))}
              </div>
            </div>

            {filteredDirectory.length === 0 ? (
              <div
                className="rounded-3xl border backdrop-blur-xl p-8 text-center space-y-3"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.primaryBorder }}
              >
                <p className="font-serif font-bold text-lg" style={{ color: theme.text }}>
                  Nenhuma colega encontrada com esse filtro.
                </p>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  Tente outra palavra-chave, serviço, cidade ou limpe os filtros para ver todas.
                </p>
                {(dirSearch || dirCatId !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setDirSearch('');
                      setDirCatId('all');
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    Limpar Filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDirectory.map((brand) => {
                  const waUrl = buildWhatsAppUrl(
                    brand.whatsapp,
                    `Oi ${brand.ownerName}! Sou a ${session.name}, do grupo Damas em movimento, e encontrei seu contato no nosso Clube!`
                  );
                  const instaUrl = buildInstagramUrl(brand.instagram);
                  const siteUrl = sanitizeExternalUrl(brand.website);
                  const hasBothSecondary = Boolean(instaUrl && siteUrl);
                  const hasDistinctBio =
                    Boolean(brand.bio?.trim()) &&
                    brand.bio.trim() !== (brand.servicesSummary || '').trim();

                  return (
                    <article
                      key={brand.id}
                      onClick={() => setSelectedDirectoryBrand(brand)}
                      className="rounded-3xl border backdrop-blur-xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-sm hover:shadow-lg transition-all cursor-pointer"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={brand.logo || '/icon-192.png'}
                            alt={brand.brandName}
                            className="w-16 h-16 rounded-2xl object-cover border shrink-0"
                            style={{ borderColor: theme.primaryBorder }}
                          />
                          <div className="min-w-0 flex-1">
                            <h3
                              className="font-playfair font-bold tracking-tight text-lg leading-tight truncate"
                              style={{ color: theme.categoryText }}
                            >
                              {brand.brandName}
                            </h3>
                            <p className="text-xs font-bold truncate mt-0.5" style={{ color: theme.text }}>
                              {brand.ownerName}
                            </p>
                            <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>
                              {brand.categoryName || 'Damas em movimento'}
                            </p>
                          </div>
                        </div>

                        {/* City & Service Mode */}
                        <div className="flex flex-wrap gap-1.5 text-[11px]" style={{ color: theme.textMuted }}>
                          {brand.city && (
                            <span
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border"
                              style={{
                                borderColor: theme.primaryBorder,
                                backgroundColor: theme.primaryTint05,
                              }}
                            >
                              <MapPin size={11} style={{ color: theme.primary }} />
                              {brand.city}
                            </span>
                          )}
                          <span
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border"
                            style={{
                              borderColor: theme.primaryBorder,
                              backgroundColor: theme.primaryTint05,
                            }}
                          >
                            {SERVICE_MODE_LABELS[brand.serviceMode] || 'Presencial e Online'}
                          </span>
                        </div>

                        {/* Complete Services Summary & Full Bio */}
                        <div className="space-y-2 text-xs leading-relaxed">
                          {brand.servicesSummary && (
                            <p className="font-medium whitespace-pre-line" style={{ color: theme.text }}>
                              {brand.servicesSummary}
                            </p>
                          )}
                          {hasDistinctBio && (
                            <p className="whitespace-pre-line" style={{ color: theme.textMuted }}>
                              {brand.bio}
                            </p>
                          )}
                          {!brand.servicesSummary && !brand.bio && (
                            <p style={{ color: theme.textMuted }}>Membra ativa do Damas em movimento.</p>
                          )}
                        </div>

                        {/* Clickable Keywords */}
                        {brand.keywords && brand.keywords.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {brand.keywords.map((kw, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDirSearch(kw);
                                }}
                                title={`Filtrar por "${kw}"`}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border cursor-pointer hover:brightness-110 transition-all"
                                style={{
                                  borderColor: theme.primaryBorder,
                                  backgroundColor: theme.primaryTint08,
                                  color: theme.text,
                                }}
                              >
                                <Tag size={10} style={{ color: theme.primary }} />
                                <span>{kw}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Full Contact Actions (WhatsApp + Instagram + Website + Details) */}
                      <div className="space-y-2 pt-2 border-t" style={{ borderColor: theme.primaryBorder }}>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                        >
                          <MessageCircle size={14} />
                          <span>Falar no WhatsApp</span>
                        </a>

                        {(instaUrl || siteUrl) && (
                          <div className={`grid gap-2 ${hasBothSecondary ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {instaUrl && (
                              <a
                                href={instaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="py-2 px-3 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 min-w-0"
                                style={{
                                  borderColor: theme.primaryBorderStrong,
                                  color: theme.text,
                                  backgroundColor: theme.primaryTint05,
                                }}
                              >
                                <Instagram size={13} className="shrink-0" style={{ color: theme.primary }} />
                                <span className="truncate">{formatInstagramHandle(brand.instagram)}</span>
                              </a>
                            )}
                            {siteUrl && (
                              <a
                                href={siteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="py-2 px-3 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5"
                                style={{
                                  borderColor: theme.primaryBorderStrong,
                                  color: theme.text,
                                  backgroundColor: theme.primaryTint05,
                                }}
                              >
                                <Globe size={13} className="shrink-0" style={{ color: theme.primary }} />
                                <span>Site / Link</span>
                              </a>
                            )}
                          </div>
                        )}

                        <div className="text-center pt-0.5">
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: theme.details }}
                          >
                            + Ver Ficha Completa
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: EVENTOS ==================== */}
        {!loadingFeed && activeTab === 'eventos' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-serif font-bold text-2xl" style={{ color: theme.brandText }}>
                Eventos da Comunidade
              </h2>
              <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                Manifeste seu interesse em 1 clique — seu nome vai direto para a lista da organização.
              </p>
            </div>

            {events.length === 0 ? (
              <div
                className="rounded-3xl border backdrop-blur-xl p-10 text-center space-y-2"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.primaryBorder }}
              >
                <p className="font-serif font-bold text-lg" style={{ color: theme.text }}>
                  Nenhum evento aberto no momento.
                </p>
                <p className="text-xs" style={{ color: theme.textMuted }}>
                  Assim que a administração anunciar o próximo encontro, ele aparecerá aqui!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-3xl border backdrop-blur-xl overflow-hidden shadow-md flex flex-col"
                    style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                  >
                    {ev.image && (
                      <div className="aspect-square max-h-64 w-full overflow-hidden">
                        <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold" style={{ color: theme.primary }}>
                            {ev.dateBr} {ev.timeBr ? `às ${ev.timeBr} (Brasília)` : ''}
                          </span>
                          <span className="text-[11px] font-semibold" style={{ color: theme.textMuted }}>
                            {ev.interestCount || 0} interessada(s)
                            {ev.maxSpots ? ` · ${ev.maxSpots} vagas` : ''}
                          </span>
                        </div>
                        <h3 className="font-serif font-bold text-xl" style={{ color: theme.text }}>
                          {ev.title}
                        </h3>
                        {ev.location && (
                          <p className="text-xs flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                            <MapPin size={13} style={{ color: theme.primary }} />
                            {ev.location}
                          </p>
                        )}
                        {ev.priceInfo && (
                          <p className="text-xs font-semibold" style={{ color: theme.primary }}>
                            Investimento: {ev.priceInfo}
                          </p>
                        )}
                        {ev.description && (
                          <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.textMuted }}>
                            {ev.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={togglingEventId === ev.id}
                        onClick={() => handleToggleEventInterest(ev.id)}
                        className="w-full py-3.5 rounded-2xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer transition-all"
                        style={{
                          backgroundColor: ev.userInterested ? theme.primaryTint18 : theme.buttonBg,
                          color: ev.userInterested ? theme.primary : theme.buttonContrast,
                        }}
                      >
                        {togglingEventId === ev.id ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={15} />
                        )}
                        <span>
                          {ev.userInterested ? 'Interesse Confirmado (Cancelar)' : 'Tenho Interesse · Entrar na Lista'}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 4: MINHA MARCA ==================== */}
        {!loadingFeed && activeTab === 'minha_marca' && (
          <form
            onSubmit={handleSaveMyBrand}
            className="rounded-3xl border backdrop-blur-xl p-6 sm:p-8 shadow-lg space-y-6 max-w-3xl mx-auto"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
          >
            <div>
              <h2 className="font-serif font-bold text-2xl" style={{ color: theme.brandText }}>
                Perfil da Minha Marca na Vitrine Pública
              </h2>
              <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                Essas informações aparecem para clientes finais na Vitrine Pública e na busca interna do Clube.
              </p>
            </div>

            {/* Brand Logo / Photo Upload 1080x1080 WebP */}
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div
                className="w-28 h-28 rounded-3xl overflow-hidden border-2 shrink-0"
                style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
              >
                <img src={brandForm.logo} alt="Logo da Marca" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <label
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {uploadingLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  <span>Enviar Foto / Logo (1080×1080)</span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingLogo}
                    onChange={handleUploadBrandLogo}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] leading-relaxed" style={{ color: theme.textMuted }}>
                  O sistema recorta em 1080×1080 e converte para WebP super leve automaticamente.
                </p>
                <div
                  className="inline-flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl border-2 text-left shadow-sm"
                  style={{
                    borderColor: '#25D366',
                    backgroundColor: 'rgba(37, 211, 102, 0.16)',
                  }}
                >
                  <span
                    className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    Atenção
                  </span>
                  <span
                    className="text-xs font-bold leading-snug"
                    style={{ color: theme.isDark ? '#bbf7d0' : '#065f46' }}
                  >
                    O logo utilizado precisa ter fundo branco ou claro (não utilize fundo escuro).
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Nome da Marca / Negócio *
                </label>
                <input
                  type="text"
                  required
                  value={brandForm.brandName}
                  onChange={(e) => setBrandForm({ ...brandForm, brandName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Seu Nome
                </label>
                <input
                  type="text"
                  value={brandForm.ownerName}
                  onChange={(e) => setBrandForm({ ...brandForm, ownerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Categoria
                </label>
                <select
                  value={brandForm.categoryId}
                  onChange={(e) => setBrandForm({ ...brandForm, categoryId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id} style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Formato de Atendimento
                </label>
                <select
                  value={brandForm.serviceMode}
                  onChange={(e) => setBrandForm({ ...brandForm, serviceMode: e.target.value as ServiceMode })}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                >
                  <option value="ambos" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                    Presencial e Online
                  </option>
                  <option value="presencial" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                    Somente Presencial
                  </option>
                  <option value="online" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                    Somente Online
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                Resumo dos Produtos / Serviços
              </label>
              <input
                type="text"
                value={brandForm.servicesSummary}
                onChange={(e) => setBrandForm({ ...brandForm, servicesSummary: e.target.value })}
                placeholder="Ex: Bolos artesanais sob encomenda, doces finos e mesas de festas."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                Palavras-chave de Busca (separe por vírgula)
              </label>
              <input
                type="text"
                value={brandForm.keywordsText}
                onChange={(e) => setBrandForm({ ...brandForm, keywordsText: e.target.value })}
                placeholder="Ex: bolo de casamento, brigadeiro gourmet, festa infantil, encomenda"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
              <p className="text-[11px] mt-1" style={{ color: theme.textMuted }}>
                Ajuda clientes e colegas a encontrarem você mesmo que não saibam o nome da sua marca.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                Sobre sua Marca / História
              </label>
              <textarea
                rows={4}
                value={brandForm.bio}
                onChange={(e) => setBrandForm({ ...brandForm, bio: e.target.value })}
                placeholder="Conte seus diferenciais, experiência e como as pessoas podem contratar você..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
                style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  WhatsApp Comercial (com DDD)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  value={brandForm.whatsapp}
                  onChange={(e) =>
                    setBrandForm({ ...brandForm, whatsapp: maskPhoneBR(e.target.value) })
                  }
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Cidade / Bairro
                </label>
                <input
                  type="text"
                  value={brandForm.city}
                  onChange={(e) => setBrandForm({ ...brandForm, city: e.target.value })}
                  placeholder="Ex: Campinas - SP"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Instagram
                </label>
                <input
                  type="text"
                  value={brandForm.instagram}
                  onChange={(e) => setBrandForm({ ...brandForm, instagram: e.target.value })}
                  placeholder="@suamarca"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5" style={{ color: theme.text }}>
                  Site / Link Externo (opcional)
                </label>
                <input
                  type="text"
                  value={brandForm.website}
                  onChange={(e) => setBrandForm({ ...brandForm, website: e.target.value })}
                  placeholder="https://suamarca.com.br"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.inputText }}
                />
              </div>
            </div>

            {/* Private Opportunities Section — visible ONLY to Admin */}
            <div
              className="rounded-2xl border-2 p-5 space-y-4"
              style={{
                borderColor: 'rgba(37, 211, 102, 0.45)',
                backgroundColor: 'rgba(37, 211, 102, 0.08)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif font-bold text-lg" style={{ color: theme.brandText }}>
                    Oportunidades na Comunidade
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    Marque abaixo no que você tem interesse de participar conosco.
                  </p>
                </div>
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  <Lock size={11} />
                  <span>Visível só para a gestão</span>
                </span>
              </div>

              <div className="space-y-2.5">
                <label
                  className="flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedLivesPodcasts
                      ? '#25D366'
                      : theme.inputBorder,
                    backgroundColor: opportunitiesForm.interestedLivesPodcasts
                      ? 'rgba(37, 211, 102, 0.14)'
                      : theme.inputBg,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={opportunitiesForm.interestedLivesPodcasts}
                    onChange={(e) =>
                      setOpportunitiesForm((prev) => ({
                        ...prev,
                        interestedLivesPodcasts: e.target.checked,
                      }))
                    }
                    className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.inputText }}>
                    Quero participar de lives / podcasts (eventos online)
                  </span>
                </label>

                <div
                  className="rounded-xl border p-3 space-y-3 transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedSupplierAssociado
                      ? '#25D366'
                      : theme.inputBorder,
                    backgroundColor: opportunitiesForm.interestedSupplierAssociado
                      ? 'rgba(37, 211, 102, 0.14)'
                      : theme.inputBg,
                  }}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={opportunitiesForm.interestedSupplierAssociado}
                      onChange={(e) =>
                        setOpportunitiesForm((prev) => ({
                          ...prev,
                          interestedSupplierAssociado: e.target.checked,
                        }))
                      }
                      className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                    />
                    <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.inputText }}>
                      Sou prestadora de serviços ou vendo produtos e quero fazer parte do{' '}
                      <strong>&ldquo;Associado Damas&rdquo;</strong> como fornecedora
                    </span>
                  </label>

                  {opportunitiesForm.interestedSupplierAssociado && (
                    <div className="pl-7 space-y-1.5">
                      <label className="block text-xs font-bold" style={{ color: theme.text }}>
                        Como você pode contribuir sendo &ldquo;fornecedora&rdquo;? *
                      </label>
                      <p className="text-[11px] leading-relaxed" style={{ color: theme.textMuted }}>
                        Para participar como fornecedora, é necessário oferecer benefícios extras,
                        como descontos maiores ou diferenciais expressivos no atendimento ou venda
                        do produto.
                      </p>
                      <textarea
                        rows={3}
                        required={opportunitiesForm.interestedSupplierAssociado}
                        value={opportunitiesForm.supplierContribution}
                        onChange={(e) =>
                          setOpportunitiesForm((prev) => ({
                            ...prev,
                            supplierContribution: e.target.value,
                          }))
                        }
                        placeholder="Ex: Posso oferecer 20% de desconto exclusivo para associadas, brinde especial, prioridade na agenda..."
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: '#25D366',
                          color: theme.inputText,
                        }}
                      />
                    </div>
                  )}
                </div>

                <label
                  className="flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedInPersonEvents
                      ? '#25D366'
                      : theme.inputBorder,
                    backgroundColor: opportunitiesForm.interestedInPersonEvents
                      ? 'rgba(37, 211, 102, 0.14)'
                      : theme.inputBg,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={opportunitiesForm.interestedInPersonEvents}
                    onChange={(e) =>
                      setOpportunitiesForm((prev) => ({
                        ...prev,
                        interestedInPersonEvents: e.target.checked,
                      }))
                    }
                    className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.inputText }}>
                    Tenho interesse em participar de eventos presenciais
                  </span>
                </label>

                <label
                  className="flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedSponsor
                      ? '#25D366'
                      : theme.inputBorder,
                    backgroundColor: opportunitiesForm.interestedSponsor
                      ? 'rgba(37, 211, 102, 0.14)'
                      : theme.inputBg,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={opportunitiesForm.interestedSponsor}
                    onChange={(e) =>
                      setOpportunitiesForm((prev) => ({
                        ...prev,
                        interestedSponsor: e.target.checked,
                      }))
                    }
                    className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.inputText }}>
                    Tenho interesse em ser apoiadora / patrocinadora do Damas em Movimento
                  </span>
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBrand}
              className="w-full py-3.5 rounded-2xl text-xs font-bold uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              {savingBrand ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span>Salvar Perfil da Minha Marca</span>
            </button>
          </form>
        )}
      </main>

      {/* Colleague Complete Profile Modal (parity with Vitrine Pública) */}
      <AnimatePresence>
        {selectedDirectoryBrand && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDirectoryBrand(null)}
              className="fixed inset-0 bg-black/70 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              className="relative w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden my-auto max-h-[92vh] overflow-y-auto"
              style={{
                backgroundColor: theme.modalBg,
                borderColor: theme.primaryBorder,
                color: theme.text,
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedDirectoryBrand(null)}
                aria-label="Fechar"
                className="absolute top-6 right-6 z-10 w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shadow-lg transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.cardBgSolid,
                  borderColor: theme.primaryBorderStrong,
                  color: theme.text,
                }}
              >
                <X size={18} />
              </button>

              <div className="p-4 sm:p-5 pb-0">
                <div
                  className="w-full aspect-square rounded-2xl overflow-hidden border shadow-inner"
                  style={{ borderColor: theme.primaryBorder, backgroundColor: theme.cardBgSolid }}
                >
                  <img
                    src={selectedDirectoryBrand.logo || '/icon-512.png'}
                    alt={selectedDirectoryBrand.brandName}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                </div>
              </div>

              <div className="p-5 sm:p-6 pt-4 space-y-4">
                <div>
                  <span
                    className="text-[11px] font-bold uppercase tracking-widest"
                    style={{ color: theme.primary }}
                  >
                    {selectedDirectoryBrand.categoryName || 'Damas em movimento'}
                  </span>
                  <h3
                    className="text-2xl font-playfair font-bold tracking-tight mt-0.5"
                    style={{ color: theme.categoryText }}
                  >
                    {selectedDirectoryBrand.brandName}
                  </h3>
                  <p className="text-sm font-medium mt-0.5" style={{ color: theme.textMuted }}>
                    por <strong style={{ color: theme.text }}>{selectedDirectoryBrand.ownerName}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs" style={{ color: theme.textMuted }}>
                  {selectedDirectoryBrand.city && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border"
                      style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                    >
                      <MapPin size={13} style={{ color: theme.primary }} />
                      {selectedDirectoryBrand.city}
                    </span>
                  )}
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border"
                    style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                  >
                    {SERVICE_MODE_LABELS[selectedDirectoryBrand.serviceMode] || 'Presencial e Online'}
                  </span>
                </div>

                {selectedDirectoryBrand.servicesSummary && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: theme.primary }}>
                      O que oferece
                    </h4>
                    <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.text }}>
                      {selectedDirectoryBrand.servicesSummary}
                    </p>
                  </div>
                )}

                {selectedDirectoryBrand.bio && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: theme.primary }}>
                      Sobre a marca
                    </h4>
                    <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.textMuted }}>
                      {selectedDirectoryBrand.bio}
                    </p>
                  </div>
                )}

                {selectedDirectoryBrand.keywords && selectedDirectoryBrand.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedDirectoryBrand.keywords.map((kw, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setDirSearch(kw);
                          setSelectedDirectoryBrand(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border cursor-pointer"
                        style={{
                          backgroundColor: theme.primaryTint08,
                          borderColor: theme.primaryBorder,
                          color: theme.text,
                        }}
                      >
                        <Tag size={11} style={{ color: theme.primary }} />
                        {kw}
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-3 flex flex-col gap-2.5">
                  <a
                    href={buildWhatsAppUrl(
                      selectedDirectoryBrand.whatsapp,
                      `Oi ${selectedDirectoryBrand.ownerName}! Sou a ${session.name}, do grupo Damas em movimento, e encontrei seu contato no nosso Clube!`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-full font-bold text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    <MessageCircle size={16} />
                    <span>Chamar no WhatsApp</span>
                  </a>

                  {(buildInstagramUrl(selectedDirectoryBrand.instagram) ||
                    sanitizeExternalUrl(selectedDirectoryBrand.website)) && (
                    <div
                      className={`grid gap-2.5 ${
                        buildInstagramUrl(selectedDirectoryBrand.instagram) &&
                        sanitizeExternalUrl(selectedDirectoryBrand.website)
                          ? 'grid-cols-2'
                          : 'grid-cols-1'
                      }`}
                    >
                      {buildInstagramUrl(selectedDirectoryBrand.instagram) && (
                        <a
                          href={buildInstagramUrl(selectedDirectoryBrand.instagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 min-w-0"
                          style={{
                            borderColor: theme.primaryBorderStrong,
                            color: theme.text,
                            backgroundColor: theme.primaryTint05,
                          }}
                        >
                          <Instagram size={14} className="shrink-0" style={{ color: theme.primary }} />
                          <span className="truncate">
                            {formatInstagramHandle(selectedDirectoryBrand.instagram)}
                          </span>
                        </a>
                      )}
                      {sanitizeExternalUrl(selectedDirectoryBrand.website) && (
                        <a
                          href={sanitizeExternalUrl(selectedDirectoryBrand.website)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5"
                          style={{
                            borderColor: theme.primaryBorderStrong,
                            color: theme.text,
                            backgroundColor: theme.primaryTint05,
                          }}
                        >
                          <Globe size={14} className="shrink-0" style={{ color: theme.primary }} />
                          <span>Site / Link</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Referral Modal ("Quero indicar alguém") */}
      <PreRegisterModal
        open={referralOpen}
        onClose={() => setReferralOpen(false)}
        mode="indicacao"
        settings={settings}
        categories={categories}
        referrerName={session.name}
      />

      {/* Editable WhatsApp Group Notification Modal */}
      <WhatsAppGroupNotifyModal
        open={waNotifyOpen}
        onClose={() => setWaNotifyOpen(false)}
        title="Avisar Novidade no Grupo do WhatsApp"
        subtitle="Personalize a mensagem como quiser antes de enviar no grupo da comunidade."
        defaultMessage={waNotifyDefaultMsg}
        whatsappGroupUrl={settings.whatsappGroupUrl}
        isAdminView={false}
      />
    </div>
  );
};
