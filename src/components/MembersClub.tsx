import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lock,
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
  Award,
  ShieldCheck,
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
import { api, ApiError, getMemberToken, setMemberToken } from '../services/apiClient';
import { compressToSquareWebP1080 } from '../utils/imageCompressor';
import {
  buildInstagramUrl,
  maskPhoneBR,
  buildWhatsAppUrl,
  formatDateTimeBR,
  formatRemaining24h,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { getBrandTheme } from '../utils/brandTheme';
import { PreRegisterModal } from './PreRegisterModal';
import { exportClubContactsExcel } from '../utils/excelExport';
import { WhatsAppGroupNotifyModal } from './WhatsAppGroupNotifyModal';
import { WhatsAppIcon } from './WhatsAppIcon';
import { ClubExcellenceTab } from './ClubExcellenceTab';
import { DEFAULT_EXCELLENCE_SEAL_IMAGE } from '../utils/siteDefaults';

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

type ClubTab = 'vitrine_dia' | 'colegas' | 'eventos' | 'minha_marca' | 'selo_excelencia';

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
  hasExcellenceSeal?: boolean;
  sealImage?: string;
  sealName?: string;
}> = ({ post, theme, isOwn, brandWebsite, hasExcellenceSeal, sealImage, sealName }) => {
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
      className="rounded-3xl border overflow-hidden shadow-lg flex flex-col"
      style={{
        backgroundColor: theme.isDark ? '#1E2521' : '#FFFFFF',
        borderColor: isOwn ? '#25D366' : theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(11,59,36,0.2)',
      }}
    >
      {/* Header — stacked cleanly on mobile so brand name is never crushed */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={post.avatar || '/icon-192.png'}
            alt={post.brandName}
            loading="lazy"
            decoding="async"
            className="w-12 h-12 rounded-2xl object-cover border-2 shrink-0 bg-white shadow-xs"
            style={{ borderColor: '#25D366' }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3
                className="font-serif font-bold text-base sm:text-lg leading-snug line-clamp-1"
                style={{ color: theme.isDark ? '#FFFFFF' : '#0C261A' }}
              >
                {post.brandName}
              </h3>
              {hasExcellenceSeal &&
                (sealImage ? (
                  <div
                    title={sealName || 'Selo Damas de Excelência'}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white p-[2px] shadow-sm ring-2 ring-[#C59B27]/85 flex items-center justify-center shrink-0"
                  >
                    <img
                      src={sealImage}
                      alt={sealName || 'Selo Damas de Excelência'}
                      className="w-full h-full rounded-full object-contain"
                    />
                  </div>
                ) : (
                  <span
                    title={sealName || 'Selo Damas de Excelência'}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#0B3B24] text-[#ECFDF5] border border-[#25D366]/60 text-[9px] font-extrabold uppercase tracking-wider shrink-0"
                  >
                    <ShieldCheck size={10} className="text-[#4ADE80]" />
                    <span>Excelência</span>
                  </span>
                ))}
            </div>
            <p
              className="text-xs sm:text-[13px] leading-snug truncate mt-0.5"
              style={{ color: theme.isDark ? '#C7D6CE' : '#435D50' }}
            >
              {post.ownerName} · {post.categoryName || 'Comunidade'}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 sm:shrink-0 pl-[60px] sm:pl-0">
          {isOwn && (
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-[#25D366]/20 text-[#4ADE80] border border-[#25D366]/40">
              Seu post
            </span>
          )}
          <span
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 shrink-0 border"
            style={{
              backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : '#F4F8F5',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(11,59,36,0.16)',
              color: theme.isDark ? '#D5E3DC' : '#3E594C',
            }}
            title={`Publicado em ${formatDateTimeBR(post.createdAt)} (horário de Brasília)`}
          >
            <Clock size={12} className="text-[#4ADE80] shrink-0" />
            <span>{formatRemaining24h(post.expiresAt)}</span>
          </span>
        </div>
      </div>

      {/* Interactive Photo Carousel (up to 5 photos 1080x1080 WebP) */}
      {images.length > 0 && (
        <div className="relative aspect-square w-full bg-black/20 overflow-hidden select-none">
          <img
            src={images[safeIdx]}
            alt={`${post.brandName} - foto ${safeIdx + 1}`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() => setSlideIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer active:scale-95"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => setSlideIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center backdrop-blur-sm cursor-pointer active:scale-95"
              >
                <ChevronRight size={18} />
              </button>

              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-bold backdrop-blur-sm">
                {safeIdx + 1} / {images.length}
              </div>

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/50 backdrop-blur-sm">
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
      <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
        {post.text && (
          <p
            className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line break-words"
            style={{ color: theme.isDark ? '#F1F5F2' : '#0C261A' }}
          >
            {post.text}
          </p>
        )}

        <div
          className="pt-3.5 border-t flex flex-col gap-3"
          style={{ borderColor: theme.isDark ? 'rgba(255,255,255,0.12)' : 'rgba(11,59,36,0.12)' }}
        >
          <span
            className="text-xs"
            style={{ color: theme.isDark ? '#A9BEB3' : '#5B7367' }}
          >
            {formatDateTimeBR(post.updatedAt || post.createdAt)}
          </span>
          <div
            className={`grid gap-2.5 w-full ${
              actionLinkUrl ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {actionLinkUrl && (
              <a
                href={actionLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 text-center leading-tight shadow-sm transition-all active:scale-95"
                style={{
                  backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#F4F8F5',
                  borderColor: theme.isDark ? 'rgba(255,255,255,0.22)' : 'rgba(11,59,36,0.25)',
                  color: theme.isDark ? '#FFFFFF' : '#0C261A',
                }}
              >
                <ExternalLink size={14} className="text-[#4ADE80] shrink-0" />
                <span className="text-center">Acessar Link</span>
              </a>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 text-center leading-tight shadow-md transition-all active:scale-95 bg-[#25D366] hover:bg-[#1ebe5d] text-white"
            >
              <WhatsAppIcon size={17} className="text-white shrink-0" />
              <span className="text-center">Chamar no WhatsApp</span>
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
  const [myDailyPosts, setMyDailyPosts] = useState<DailyShowcasePost[]>([]);
  const [myBrands, setMyBrands] = useState<BrandProfile[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const selectedBrandIdRef = useRef<string>('');
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [directoryBrands, setDirectoryBrands] = useState<BrandProfile[]>([]);

  // Feed controls & batch pagination (12 posts / 24 colegas por lote)
  const [sortOrder, setSortOrder] = useState<'recent' | 'random'>('recent');
  const [randomSeed, setRandomSeed] = useState<number>(() => Math.random());
  const [visiblePostsLimit, setVisiblePostsLimit] = useState(12);
  const [composerOpen, setComposerOpen] = useState(false);
  const [postText, setPostText] = useState('');
  const [postLinkUrl, setPostLinkUrl] = useState('');
  const [postImages, setPostImages] = useState<string[]>([]);
  const [compressingImgs, setCompressingImgs] = useState(false);
  const [savingPost, setSavingPost] = useState(false);

  // Directory search & detail modal
  const [dirSearch, setDirSearch] = useState('');
  const [dirCatId, setDirCatId] = useState('all');
  const [dirSealOnly, setDirSealOnly] = useState(false);
  const [visibleDirLimit, setVisibleDirLimit] = useState(24);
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
  const [sealImage, setSealImage] = useState<string>(DEFAULT_EXCELLENCE_SEAL_IMAGE);
  const [sealName, setSealName] = useState<string>('Selo Damas de Excelência');

  useEffect(() => {
    let cancelled = false;
    api
      .publicGetVitrineExtras()
      .then((res) => {
        if (cancelled) return;
        setSealImage(res.sealImage || DEFAULT_EXCELLENCE_SEAL_IMAGE);
        setSealName(res.sealName || 'Selo Damas de Excelência');
      })
      .catch(() => {
        // Silent fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeBrand = useMemo(() => {
    if (myBrands.length === 0) return null;
    return myBrands.find((b) => b.id === selectedBrandId) || myBrands[0];
  }, [myBrands, selectedBrandId]);

  const findDailyPostForBrand = useCallback(
    (brandId: string, postsList: DailyShowcasePost[], memberInfo: MemberSessionInfo | null) => {
      if (!brandId) return postsList[0] || null;
      const exact = postsList.find((p) => p.brandId === brandId);
      if (exact) return exact;
      if (memberInfo && brandId === memberInfo.brandId) {
        return postsList.find((p) => p.id === `daily_${memberInfo.memberId}`) || null;
      }
      return null;
    },
    []
  );

  const myDailyPost = useMemo(
    () => findDailyPostForBrand(activeBrand?.id || '', myDailyPosts, session),
    [activeBrand, myDailyPosts, session, findDailyPostForBrand]
  );

  const applyBrandToForms = useCallback(
    (
      brand: BrandProfile | null,
      postsList: DailyShowcasePost[],
      memberInfo: MemberSessionInfo | null
    ) => {
      const post = findDailyPostForBrand(brand?.id || '', postsList, memberInfo);
      if (post) {
        setPostText(post.text || '');
        setPostLinkUrl(post.linkUrl || brand?.website || '');
        setPostImages(post.images || []);
      } else {
        setPostText('');
        setPostLinkUrl(brand?.website || '');
        setPostImages([]);
      }

      if (brand) {
        setBrandForm({
          brandName: brand.brandName || '',
          ownerName: brand.ownerName || memberInfo?.name || '',
          categoryId: brand.categoryId || categories[0]?.id || '',
          servicesSummary: brand.servicesSummary || '',
          keywordsText: (brand.keywords || []).join(', '),
          bio: brand.bio || '',
          city: brand.city || '',
          serviceMode: brand.serviceMode || 'ambos',
          whatsapp: brand.whatsapp || memberInfo?.whatsapp || '',
          instagram: brand.instagram || '',
          website: brand.website || '',
          logo: brand.logo || '/icon-512.png',
        });
      }
    },
    [categories, findDailyPostForBrand]
  );

  const handleSelectBrand = (brandId: string) => {
    selectedBrandIdRef.current = brandId;
    setSelectedBrandId(brandId);
    const nextBrand = myBrands.find((b) => b.id === brandId) || myBrands[0] || null;
    applyBrandToForms(nextBrand, myDailyPosts, session);
  };

  const loadClubFeed = useCallback(async (preferredBrandId?: string) => {
    setLoadingFeed(true);
    try {
      const data = await api.clubFeed();
      const loadedBrands: BrandProfile[] =
        Array.isArray(data.myBrands) && data.myBrands.length > 0
          ? data.myBrands
          : data.myBrand
            ? [data.myBrand]
            : [];
      const loadedMyPosts: DailyShowcasePost[] = Array.isArray(data.myDailyPosts)
        ? data.myDailyPosts
        : data.myDailyPost
          ? [data.myDailyPost]
          : [];

      setSession(data.member);
      setDailyPosts(data.dailyPosts || []);
      setMyDailyPosts(loadedMyPosts);
      setMyBrands(loadedBrands);
      setEvents(data.events || []);
      setDirectoryBrands(data.directoryBrands || []);

      const currentSelected = selectedBrandIdRef.current;
      const targetId =
        preferredBrandId && loadedBrands.some((b) => b.id === preferredBrandId)
          ? preferredBrandId
          : currentSelected && loadedBrands.some((b) => b.id === currentSelected)
            ? currentSelected
            : loadedBrands[0]?.id || '';
      selectedBrandIdRef.current = targetId;
      setSelectedBrandId(targetId);

      const chosenBrand = loadedBrands.find((b) => b.id === targetId) || loadedBrands[0] || null;
      applyBrandToForms(chosenBrand, loadedMyPosts, data.member);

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
  }, [applyBrandToForms]);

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
    const brandLabel = activeBrand?.brandName || session?.name || 'minha marca';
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
      dirSearch.trim() || dirCatId !== 'all' || dirSealOnly ? filteredDirectory : directoryBrands;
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
      await api.clubSaveDailyPost(
        postText.trim(),
        postImages,
        postLinkUrl.trim(),
        activeBrand?.id
      );
      toast.success(
        activeBrand?.brandName
          ? `Vitrine do Dia de "${activeBrand.brandName}" está no ar por 24 horas!`
          : 'Sua Vitrine do Dia está no ar por 24 horas!'
      );
      setComposerOpen(false);
      setJustPublishedPost(true);
      await loadClubFeed(activeBrand?.id);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao publicar na Vitrine do Dia.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeleteDailyPost = async () => {
    setSavingPost(true);
    try {
      await api.clubDeleteDailyPost(activeBrand?.id);
      setPostText('');
      setPostLinkUrl(activeBrand?.website || '');
      setPostImages([]);
      setComposerOpen(false);
      toast.success('Publicação removida da Vitrine do Dia.');
      await loadClubFeed(activeBrand?.id);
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
        brandId: activeBrand?.id || '',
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
      await loadClubFeed(activeBrand?.id);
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

  const certifiedDirectoryCount = useMemo(
    () => directoryBrands.filter((b) => Boolean(b.excellenceSeal)).length,
    [directoryBrands]
  );

  const filteredDirectory = useMemo(() => {
    const q = normalizeSearchText(dirSearch);
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    return directoryBrands.filter((brand) => {
      if (dirCatId !== 'all' && brand.categoryId !== dirCatId) return false;
      if (dirSealOnly && !brand.excellenceSeal) return false;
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
          brand.excellenceSeal ? 'selo damas de excelencia certificada' : '',
          ...(brand.keywords || []),
        ].join(' ')
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [directoryBrands, categories, dirSearch, dirCatId, dirSealOnly]);

  // Reset batch limits when sorting or directory filters change
  useEffect(() => {
    setVisiblePostsLimit(12);
  }, [sortOrder, randomSeed]);

  useEffect(() => {
    setVisibleDirLimit(24);
  }, [dirSearch, dirCatId, dirSealOnly]);

  const visibleOrderedPosts = useMemo(
    () => orderedPosts.slice(0, visiblePostsLimit),
    [orderedPosts, visiblePostsLimit]
  );

  const visibleDirectoryBrands = useMemo(
    () => filteredDirectory.slice(0, visibleDirLimit),
    [filteredDirectory, visibleDirLimit]
  );

  // --- UNAUTHENTICATED LOGIN GATE ---
  if (!session) {
    return (
      <div className="flex-grow flex items-center justify-center p-4 min-h-[80vh]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border backdrop-blur-xl p-5 sm:p-8 shadow-2xl space-y-6"
          style={{
            backgroundColor: theme.isDark ? 'rgba(26, 33, 29, 0.96)' : theme.cardBg,
            borderColor: theme.cardBorder,
          }}
        >
          <div className="text-center space-y-3">
            <div
              className="w-20 h-20 rounded-2xl mx-auto p-1.5 border-2 overflow-hidden shadow-lg bg-white"
              style={{ borderColor: theme.primary }}
            >
              <img
                src={settings.logo || '/icon-512.png'}
                alt={settings.brandName}
                className="w-full h-full object-contain rounded-xl"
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
    <div className="flex-grow flex flex-col w-full pb-20">
      {/* Club Header — scrolls naturally on mobile to keep full viewport readable; sticky on sm+ */}
      <header
        className="relative sm:sticky sm:top-0 z-40 w-full backdrop-blur-xl border-b shadow-md"
        style={{
          backgroundColor: theme.isDark ? 'rgba(26, 32, 29, 0.96)' : theme.headerBg,
          borderColor: theme.primaryBorder,
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-5 pt-4 pb-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={activeBrand?.logo || settings.logo || '/icon-192.png'}
                alt={session.name}
                className="w-[56px] h-[56px] sm:w-[60px] sm:h-[60px] rounded-2xl object-cover border-2 shrink-0 bg-white shadow-md"
                style={{ borderColor: '#25D366' }}
              />
              <div className="min-w-0">
                <p
                  className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em]"
                  style={{ color: '#4ADE80' }}
                >
                  Clube das Membras
                </p>
                <div className="flex items-center gap-2 flex-wrap mt-0.5">
                  <h1
                    className="font-serif font-bold text-xl leading-tight truncate"
                    style={{ color: theme.isDark ? '#FFFFFF' : theme.brandText }}
                  >
                    Olá, {session.name.split(' ')[0]}
                  </h1>
                  {activeBrand?.excellenceSeal &&
                    (sealImage ? (
                      <div
                        title={sealName}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white p-[2.5px] shadow-[0_3px_12px_rgba(0,0,0,0.45)] ring-2 ring-[#C59B27]/95 flex items-center justify-center shrink-0"
                      >
                        <img
                          src={sealImage}
                          alt={sealName}
                          className="w-full h-full rounded-full object-contain"
                        />
                      </div>
                    ) : (
                      <span
                        title={sealName}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#0B3B24] border border-[#C59B27] text-[10px] font-extrabold uppercase tracking-wider shrink-0 shadow-xs"
                      >
                        <ShieldCheck size={12} className="text-[#15803D]" />
                        <span>Selo Excelência</span>
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {/* Mobile logout button aligned cleanly on the first row */}
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="sm:hidden p-2.5 rounded-xl border cursor-pointer shrink-0"
              style={{
                borderColor: theme.isDark ? 'rgba(255,255,255,0.22)' : theme.primaryBorder,
                color: theme.isDark ? '#E2ECE6' : theme.textMuted,
              }}
            >
              <LogOut size={17} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setReferralOpen(true)}
              className="justify-center px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616]"
            >
              <UserPlus size={15} className="shrink-0" />
              <span>Indicar Alguém</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="justify-center px-3.5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer"
              style={{
                borderColor: theme.isDark ? 'rgba(255,255,255,0.25)' : theme.primaryBorder,
                color: theme.isDark ? '#FFFFFF' : theme.text,
                backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'transparent',
              }}
            >
              Vitrine
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="hidden sm:inline-flex p-2.5 rounded-xl border cursor-pointer shrink-0"
              style={{
                borderColor: theme.isDark ? 'rgba(255,255,255,0.22)' : theme.primaryBorder,
                color: theme.isDark ? '#E2ECE6' : theme.textMuted,
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs — clean 2x2 grid on mobile with comfortable spacing & readable text */}
        <div className="max-w-5xl mx-auto px-4 sm:px-5 pb-4 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          {(
            [
              {
                id: 'vitrine_dia',
                label: `Vitrine do Dia (${dailyPosts.length})`,
                icon: null,
                variant: 'solid',
              },
              {
                id: 'colegas',
                label: `Colegas (${directoryBrands.length})`,
                desktopLabel: `Buscar Colegas (${directoryBrands.length})`,
                icon: Search,
                variant: 'outline',
              },
              {
                id: 'eventos',
                label: `Eventos (${events.length})`,
                icon: Calendar,
                variant: 'solid',
              },
              {
                id: 'minha_marca',
                label: 'Minha Marca',
                icon: Store,
                variant: 'outline',
              },
              {
                id: 'selo_excelencia',
                label: 'Selo Excelência',
                icon: ShieldCheck,
                variant: 'solid',
              },
            ] as Array<{
              id: ClubTab;
              label: string;
              desktopLabel?: string;
              icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }> | null;
              variant: 'solid' | 'outline';
            }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const isSolid = tab.variant === 'solid';
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full sm:w-auto min-h-[42px] justify-center sm:justify-start px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  active ? 'ring-2 ring-white shadow-md scale-[1.01]' : 'opacity-90 hover:opacity-100'
                }`}
                style={
                  isSolid
                    ? {
                        backgroundColor: '#25D366',
                        color: '#072616',
                        borderColor: '#25D366',
                      }
                    : {
                        backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : theme.cardBg,
                        color: theme.isDark ? '#FFFFFF' : theme.brandText,
                        borderColor: '#25D366',
                        borderWidth: '1.5px',
                      }
                }
              >
                {Icon && (
                  <Icon
                    size={14}
                    className="shrink-0"
                    style={{ color: isSolid ? '#072616' : '#4ADE80' }}
                  />
                )}
                <span className="sm:hidden leading-tight">{tab.label}</span>
                <span className="hidden sm:inline leading-tight">{tab.desktopLabel || tab.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onNavigate('beneficiosassociadosdamas')}
            className="col-span-2 sm:col-span-1 w-full sm:w-auto min-h-[42px] justify-center sm:justify-start px-3 sm:px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer border hover:opacity-95"
            style={{
              backgroundColor: theme.isDark ? 'rgba(37, 211, 102, 0.16)' : '#EBF9F0',
              color: theme.isDark ? '#86EFAC' : '#0B3B24',
              borderColor: '#25D366',
              borderWidth: '1.5px',
            }}
          >
            <Award size={14} className="shrink-0" style={{ color: '#25D366' }} />
            <span className="leading-tight">Benefícios Associado</span>
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full px-4 pt-6 space-y-6">
        {loadingFeed && (
          <div className="py-12 flex flex-col items-center gap-3">
            <Loader2 size={28} className="animate-spin" style={{ color: theme.primary }} />
            <p className="text-xs" style={{ color: theme.textMuted }}>Atualizando o Clube...</p>
          </div>
        )}

        {/* ==================== TAB 1: VITRINE DO DIA (24H) ==================== */}
        {!loadingFeed && activeTab === 'vitrine_dia' && (
          <div className="space-y-6">
            {/* Event Highlight Card — White card with dark green border matching Buscar Colegas */}
            {featuredEvent && (
              <div className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
                <div className="space-y-2">
                  <div className="space-y-1 text-[#15803D]">
                    <div className="inline-flex items-center gap-1.5">
                      <Calendar size={15} className="shrink-0" />
                      <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] leading-none">
                        Próximo Evento
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] font-bold text-[#0B3B24] leading-snug tabular-nums">
                      {featuredEvent.dateBr}
                      {featuredEvent.timeBr ? ` às ${featuredEvent.timeBr}` : ''}
                    </p>
                  </div>
                  <h2
                    className="font-serif font-bold text-xl sm:text-2xl leading-snug text-[#0C261A]"
                    style={{ color: '#0C261A' }}
                  >
                    {featuredEvent.title}
                  </h2>
                  {featuredEvent.location && (
                    <p className="text-sm leading-relaxed text-[#435D50] flex items-center gap-1.5">
                      <MapPin size={14} className="text-[#15803D] shrink-0" />
                      <span>{featuredEvent.location}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    disabled={togglingEventId === featuredEvent.id}
                    onClick={() => handleToggleEventInterest(featuredEvent.id)}
                    className={`w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer flex items-center gap-2 transition-all shadow-sm ${
                      featuredEvent.userInterested
                        ? 'bg-[#E3F5EA] text-[#15803D] border border-[#15803D]/35 hover:bg-[#D4EEDF]'
                        : 'bg-[#0B3B24] hover:bg-[#115535] text-white'
                    }`}
                  >
                    <CheckCircle2 size={15} className="shrink-0" />
                    <span>{featuredEvent.userInterested ? 'Interesse Registrado' : 'Quero Participar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('eventos')}
                    className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl border border-[#0B3B24]/25 bg-[#F5F9F6] hover:bg-[#E7F1EB] text-[#0C261A] text-xs font-bold cursor-pointer transition-colors"
                  >
                    Ver Detalhes
                  </button>
                </div>
              </div>
            )}

            {/* My Daily Showcase Action Card — White card with dark green border matching Buscar Colegas */}
            <div className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-5 sm:p-6 shadow-md space-y-5">
              {/* Brand Switcher when member has 2+ brands */}
              {myBrands.length > 1 && (
                <div className="rounded-2xl border border-[#0B3B24]/15 bg-[#F4F8F5] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B3B24]">
                      Escolha qual marca vai divulgar hoje (1 post/dia por marca)
                    </span>
                    <span className="text-[11px] font-semibold text-[#3E594C]">
                      {myDailyPosts.length}/{myBrands.length} no ar hoje
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {myBrands.map((b) => {
                      const isSelected = activeBrand?.id === b.id;
                      const hasPost = Boolean(findDailyPostForBrand(b.id, myDailyPosts, session));
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleSelectBrand(b.id)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-[#0B3B24] text-white border-[#0B3B24] shadow-xs'
                              : 'bg-white text-[#0C261A] border-[#0B3B24]/20 hover:bg-[#EAF2ED]'
                          }`}
                        >
                          <img
                            src={b.logo || '/icon-192.png'}
                            alt={b.brandName}
                            className="w-5 h-5 rounded-md object-cover bg-white shrink-0"
                          />
                          <span className="truncate max-w-[170px]">{b.brandName}</span>
                          {hasPost && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                isSelected
                                  ? 'bg-[#25D366] text-[#072616]'
                                  : 'bg-[#E3F5EA] text-[#15803D]'
                              }`}
                            >
                              No ar
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#15803D] block">
                    Vitrine 24 Horas{myBrands.length > 1 && activeBrand ? ` · ${activeBrand.brandName}` : ''}
                  </span>
                  <h2
                    className="font-serif font-bold text-xl sm:text-2xl leading-snug text-[#0C261A]"
                    style={{ color: '#0C261A' }}
                  >
                    {myDailyPost
                      ? myBrands.length > 1 && activeBrand
                        ? `Vitrine de ${activeBrand.brandName} está no ar!`
                        : 'Sua Vitrine do Dia está no ar!'
                      : myBrands.length > 1 && activeBrand
                        ? `Divulgue ${activeBrand.brandName} hoje`
                        : 'Divulgue seu trabalho hoje'}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#435D50] max-w-xl">
                    {myDailyPost
                      ? `${myDailyPost.images.length}/5 fotos · ${formatRemaining24h(myDailyPost.expiresAt)} (some automaticamente após 24h)`
                      : 'Publique até 5 imagens (1080×1080 otimizadas) + texto em um carrossel exclusivo por 24 horas.'}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => openClubWhatsAppNotify()}
                    className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-sm transition-colors bg-[#25D366] hover:bg-[#1ebe5d] text-white"
                  >
                    <WhatsAppIcon size={17} className="text-white" />
                    <span>Avisar no Grupo do Whats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerOpen((v) => !v)}
                    className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-sm transition-colors bg-[#0B3B24] hover:bg-[#115535] text-white"
                  >
                    <ImagePlus size={15} className="shrink-0" />
                    <span>{composerOpen ? 'Fechar Editor' : myDailyPost ? 'Editar Minha Vitrine' : 'Publicar Agora'}</span>
                  </button>
                </div>
              </div>

              {justPublishedPost && !composerOpen && (
                <div className="rounded-2xl border border-[#15803D]/30 bg-[#E6F6EC] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs font-medium text-[#0C261A]">
                    <strong>Novidade publicada!</strong> Avise agora no grupo do WhatsApp para todas verem sua Vitrine do Dia.
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openClubWhatsAppNotify()}
                      className="px-3.5 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow-sm cursor-pointer bg-[#25D366] hover:bg-[#1ebe5d] text-white"
                    >
                      <WhatsAppIcon size={15} className="text-white" />
                      <span>Avisar Agora</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setJustPublishedPost(false)}
                      aria-label="Fechar"
                      className="p-1.5 rounded-lg cursor-pointer text-[#3E594C] hover:bg-[#0C261A]/10"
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
                    className="pt-4 border-t border-[#0C261A]/10 space-y-4 overflow-hidden"
                  >
                    {/* Image Upload Grid (max 5 images 1080x1080 WebP) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#0C261A]">
                          Imagens da Vitrine do Dia ({postImages.length}/5)
                        </label>
                        <span className="text-[11px] text-[#3E594C]">
                          Ajuste automático 1080×1080 WebP leve
                        </span>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                        {postImages.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-square rounded-2xl overflow-hidden border border-[#0C261A]/15 group bg-white"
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
                          <label className="aspect-square rounded-2xl border-2 border-dashed border-[#15803D]/45 bg-white hover:bg-[#EAF2ED] text-[#0B3B24] flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors">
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
                      <label className="block text-xs font-bold mb-1.5 text-[#0C261A]">
                        Texto da sua divulgação de hoje
                      </label>
                      <textarea
                        rows={4}
                        maxLength={1500}
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                        placeholder="Conte sua promoção do dia, horários disponíveis na agenda, novidades ou condições especiais para o grupo..."
                        className="w-full px-4 py-3 rounded-2xl border border-[#0C261A]/15 bg-white text-[#0C261A] placeholder:text-[#5B7367] text-sm outline-none resize-none focus:border-[#15803D] transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5 text-[#0C261A]">
                        Link do botão no rodapé do card (opcional — site, cardápio, catálogo ou Instagram)
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={postLinkUrl}
                        onChange={(e) => setPostLinkUrl(e.target.value)}
                        placeholder="Ex: https://seusite.com.br ou cardapio.vercel.app"
                        className="w-full px-4 py-2.5 rounded-2xl border border-[#0C261A]/15 bg-white text-[#0C261A] placeholder:text-[#5B7367] text-sm outline-none focus:border-[#15803D] transition-colors"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {myDailyPost ? (
                        <button
                          type="button"
                          disabled={savingPost}
                          onClick={handleDeleteDailyPost}
                          className="px-4 py-2.5 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 flex items-center gap-1.5 cursor-pointer transition-colors"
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
                        className="px-6 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-widest shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60 bg-[#0B3B24] hover:bg-[#115535] text-white transition-colors"
                      >
                        {savingPost && <Loader2 size={14} className="animate-spin" />}
                        <span>{myDailyPost ? 'Salvar Alterações' : 'Publicar por 24h'}</span>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Feed Toolbar — high-contrast readable bar on both mobile and desktop */}
            <div className="rounded-2xl bg-[#F5F9F6] border border-[#0B3B24]/20 px-4 py-3.5 sm:px-5 sm:py-4 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2
                className="font-serif font-bold text-lg sm:text-xl text-[#0C261A]"
                style={{ color: '#0C261A' }}
              >
                Vitrine do Dia ({orderedPosts.length})
              </h2>
              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSortOrder('recent')}
                  className={`justify-center px-3.5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    sortOrder === 'recent'
                      ? 'bg-[#0B3B24] text-white border-[#0B3B24]'
                      : 'bg-white text-[#0C261A] border-[#0B3B24]/20 hover:bg-[#EAF2ED]'
                  }`}
                >
                  Mais Recentes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortOrder('random');
                    setRandomSeed(Math.random());
                  }}
                  className={`justify-center px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer transition-colors ${
                    sortOrder === 'random'
                      ? 'bg-[#0B3B24] text-white border-[#0B3B24]'
                      : 'bg-white text-[#0C261A] border-[#0B3B24]/20 hover:bg-[#EAF2ED]'
                  }`}
                >
                  <Shuffle size={13} className="shrink-0" />
                  <span>Embaralhar</span>
                </button>
              </div>
            </div>

            {/* Daily Showcase Cards */}
            {orderedPosts.length === 0 ? (
              <div className="rounded-3xl border border-[#0B3B24]/15 bg-[#F5F9F6] p-8 sm:p-10 text-center space-y-2 shadow-md">
                <p className="font-serif font-bold text-lg text-[#0C261A]" style={{ color: '#0C261A' }}>
                  Nenhuma divulgação ativa nas últimas 24 horas.
                </p>
                <p className="text-sm text-[#3E594C]">
                  Seja a primeira do dia a compartilhar suas novidades e promoções com o grupo!
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {visibleOrderedPosts.map((post) => {
                    const matchedBrand =
                      (post.brandId
                        ? directoryBrands.find((b) => b.id === post.brandId)
                        : undefined) ||
                      directoryBrands.find((b) => b.memberId === post.memberId);
                    return (
                      <DailyPostCard
                        key={post.id}
                        post={post}
                        theme={theme}
                        isOwn={post.memberId === session.memberId}
                        brandWebsite={matchedBrand?.website}
                        hasExcellenceSeal={Boolean(matchedBrand?.excellenceSeal)}
                        sealImage={sealImage}
                        sealName={sealName}
                      />
                    );
                  })}
                </div>

                {orderedPosts.length > visiblePostsLimit && (
                  <div className="flex flex-col items-center gap-2 pt-2">
                    <p className="text-xs font-semibold px-3.5 py-1 rounded-full bg-[#0B3B24]/90 text-white shadow-sm">
                      Exibindo {visibleOrderedPosts.length} de {orderedPosts.length} publicações de hoje
                    </p>
                    <button
                      type="button"
                      onClick={() => setVisiblePostsLimit((prev) => prev + 12)}
                      className="px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer transition-transform active:scale-95 bg-[#25D366] text-[#072616]"
                    >
                      Carregar mais publicações ({orderedPosts.length - visiblePostsLimit} restantes)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ==================== TAB 2: BUSCAR COLEGAS ==================== */}
        {!loadingFeed && activeTab === 'colegas' && (
          <div className="space-y-5">
            <div className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-4 sm:p-6 shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2
                    className="font-serif font-bold text-xl sm:text-2xl text-[#0C261A]"
                    style={{ color: '#0C261A' }}
                  >
                    Quem está no grupo e o que faz
                  </h2>
                  <p className="text-xs sm:text-sm text-[#435D50] leading-relaxed">
                    Busque por nome, marca, palavra-chave, cidade, produto ou serviço e acesse todos os contatos.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleExportClubExcel}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616] shrink-0"
                >
                  <FileSpreadsheet size={16} />
                  <span>Baixar Excel</span>
                </button>
              </div>

              <div className="flex items-center rounded-2xl border-2 border-[#0B3B24] bg-[#F7FAF8] px-3.5 transition-shadow focus-within:shadow-[0_0_0_3px_rgba(37,211,102,0.28)]">
                <Search size={17} className="shrink-0 text-[#15803D]" />
                <input
                  type="text"
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Buscar nome, marca ou serviço..."
                  className="w-full px-3 py-3 text-sm bg-transparent outline-none text-[#0C261A] placeholder:text-[#5B7367]"
                />
                {dirSearch && (
                  <button
                    type="button"
                    onClick={() => setDirSearch('')}
                    aria-label="Limpar busca"
                    className="p-1.5 rounded-full cursor-pointer text-[#435D50] hover:bg-[#E7F0EA]"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Clean wrapped category buttons + Selo Damas de Excelência filter tag */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDirCatId('all');
                    setDirSealOnly(false);
                  }}
                  className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border cursor-pointer transition-all ${
                    dirCatId === 'all' && !dirSealOnly
                      ? 'bg-[#0B3B24] text-white border-[#0B3B24] shadow-xs'
                      : 'bg-[#F5F9F6] text-[#0C261A] border-[#0B3B24]/25 hover:bg-[#E7F1EB]'
                  }`}
                >
                  Todas ({directoryBrands.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDirSealOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold border cursor-pointer transition-all ${
                    dirSealOnly
                      ? 'bg-[#B48A1E] text-white border-[#9A7414] shadow-sm'
                      : 'bg-[#FFFBEB] text-[#78530E] border-[#C59B27]/65 hover:bg-[#FEF3C7]'
                  }`}
                >
                  {sealImage ? (
                    <span className="w-4 h-4 rounded-full bg-white p-[1px] ring-1 ring-[#C59B27]/70 flex items-center justify-center shrink-0">
                      <img
                        src={sealImage}
                        alt=""
                        className="w-full h-full rounded-full object-contain"
                      />
                    </span>
                  ) : (
                    <ShieldCheck size={13} className={dirSealOnly ? 'text-white' : 'text-[#B48A1E]'} />
                  )}
                  <span>
                    {sealName} ({certifiedDirectoryCount})
                  </span>
                </button>
                {categories
                  .filter((c) => c.active !== false)
                  .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setDirCatId(cat.id)}
                      className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold border cursor-pointer transition-all ${
                        dirCatId === cat.id
                          ? 'bg-[#0B3B24] text-white border-[#0B3B24] shadow-xs'
                          : 'bg-[#F5F9F6] text-[#0C261A] border-[#0B3B24]/25 hover:bg-[#E7F1EB]'
                      }`}
                    >
                      {cat.title}
                    </button>
                  ))}
              </div>
            </div>

            {filteredDirectory.length === 0 ? (
              <div className="rounded-3xl border-2 border-[#0B3B24] bg-white p-8 text-center space-y-3 shadow-md">
                <p className="font-serif font-bold text-lg text-[#0C261A]" style={{ color: '#0C261A' }}>
                  Nenhuma colega encontrada com esse filtro.
                </p>
                <p className="text-sm text-[#435D50]">
                  Tente outra palavra-chave, serviço, cidade ou limpe os filtros para ver todas.
                </p>
                {(dirSearch || dirCatId !== 'all' || dirSealOnly) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDirSearch('');
                      setDirCatId('all');
                      setDirSealOnly(false);
                    }}
                    className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider cursor-pointer bg-[#0B3B24] hover:bg-[#115535] text-white"
                  >
                    Limpar Filtros
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {visibleDirectoryBrands.map((brand) => {
                    const waUrl = buildWhatsAppUrl(
                      brand.whatsapp,
                      `Oi ${brand.ownerName}! Sou a ${session.name}, do grupo Damas em movimento, e encontrei seu contato no nosso Clube!`
                    );
                    const instaUrl = buildInstagramUrl(brand.instagram);
                    const siteUrl = sanitizeExternalUrl(brand.website);
                    const contactBtnCount = 1 + (instaUrl ? 1 : 0) + (siteUrl ? 1 : 0);
                    const contactGridCols =
                      contactBtnCount === 3
                        ? 'grid-cols-3'
                        : contactBtnCount === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-1';
                    const hasDistinctBio =
                      Boolean(brand.bio?.trim()) &&
                      brand.bio.trim() !== (brand.servicesSummary || '').trim();

                    return (
                      <article
                        key={brand.id}
                        onClick={() => setSelectedDirectoryBrand(brand)}
                        className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-md hover:shadow-xl transition-all cursor-pointer"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start gap-3">
                            <img
                              src={brand.logo || '/icon-192.png'}
                              alt={brand.brandName}
                              loading="lazy"
                              decoding="async"
                              className="w-16 h-16 rounded-2xl object-cover border-2 border-[#0B3B24]/50 bg-white shrink-0 shadow-xs"
                            />
                            <div className="min-w-0 flex-1 pt-0.5">
                              <h3
                                className="font-playfair font-bold tracking-tight text-lg leading-snug line-clamp-2 text-[#0C261A]"
                                style={{ color: '#0C261A' }}
                              >
                                {brand.brandName}
                              </h3>
                              <p className="text-xs font-bold truncate mt-0.5 text-[#15803D]">
                                {brand.ownerName}
                              </p>
                              <p className="text-[11px] font-medium truncate text-[#435D50]">
                                {brand.categoryName || 'Damas em movimento'}
                              </p>
                            </div>
                            {brand.excellenceSeal &&
                              (sealImage ? (
                                <div
                                  title={sealName}
                                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white p-[2.5px] shadow-md ring-2 ring-[#C59B27]/85 flex items-center justify-center shrink-0"
                                >
                                  <img
                                    src={sealImage}
                                    alt={sealName}
                                    className="w-full h-full rounded-full object-contain"
                                  />
                                </div>
                              ) : (
                                <span
                                  title={sealName}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#0B3B24] text-[#ECFDF5] border border-[#25D366]/60 text-[9px] font-extrabold uppercase tracking-wider shrink-0"
                                >
                                  <ShieldCheck size={11} className="text-[#4ADE80]" />
                                  <span>Excelência</span>
                                </span>
                              ))}
                          </div>

                          {/* City & Service Mode */}
                          <div className="flex flex-wrap gap-1.5 text-[11px] text-[#0C261A]">
                            {brand.city && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0B3B24]/20 bg-[#F4F8F5] font-medium">
                                <MapPin size={11} className="text-[#15803D] shrink-0" />
                                <span>{brand.city}</span>
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0B3B24]/20 bg-[#F4F8F5] font-medium">
                              {SERVICE_MODE_LABELS[brand.serviceMode] || 'Presencial e Online'}
                            </span>
                          </div>

                          {/* Complete Services Summary & Full Bio */}
                          <div className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
                            {brand.servicesSummary && (
                              <p className="font-medium whitespace-pre-line text-[#0C261A]">
                                {brand.servicesSummary}
                              </p>
                            )}
                            {hasDistinctBio && (
                              <p className="whitespace-pre-line line-clamp-4 text-[#435D50]">
                                {brand.bio}
                              </p>
                            )}
                            {!brand.servicesSummary && !brand.bio && (
                              <p className="text-[#5B7367]">Membra ativa do Damas em movimento.</p>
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
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[#15803D]/30 bg-[#ECFDF3] text-[#0B3B24] hover:bg-[#DCFCE7] cursor-pointer transition-colors"
                                >
                                  <Tag size={10} className="text-[#15803D] shrink-0" />
                                  <span>{kw}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Contact Actions in one single row (WhatsApp + Instagram + Site when present) */}
                        <div className="space-y-2.5 pt-3 border-t border-[#0B3B24]/15">
                          <div className={`grid gap-1.5 sm:gap-2 ${contactGridCols}`}>
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 sm:gap-1.5 shadow-sm bg-[#25D366] hover:bg-[#1ebe5d] text-white transition-colors whitespace-nowrap min-w-0"
                            >
                              <WhatsAppIcon size={16} className="text-white" />
                              <span>WhatsApp</span>
                            </a>

                            {instaUrl && (
                              <a
                                href={instaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="py-2.5 px-2 sm:px-3 rounded-xl border border-[#0B3B24]/30 bg-[#F4F8F5] hover:bg-[#E7F1EB] text-[#0C261A] text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 transition-colors whitespace-nowrap"
                              >
                                <Instagram size={13} className="shrink-0 text-[#15803D]" />
                                <span>Instagram</span>
                              </a>
                            )}

                            {siteUrl && (
                              <a
                                href={siteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="py-2.5 px-2 sm:px-3 rounded-xl border border-[#0B3B24]/30 bg-[#F4F8F5] hover:bg-[#E7F1EB] text-[#0C261A] text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 min-w-0 transition-colors whitespace-nowrap"
                              >
                                <Globe size={13} className="shrink-0 text-[#15803D]" />
                                <span>Site</span>
                              </a>
                            )}
                          </div>

                          <div className="text-center pt-0.5">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B3B24] hover:text-[#15803D] hover:underline">
                              + Ver Ficha Completa
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {filteredDirectory.length > visibleDirLimit && (
                  <div className="flex flex-col items-center gap-2 pt-2">
                    <p className="text-xs font-semibold px-3.5 py-1 rounded-full bg-[#0B3B24]/90 text-white shadow-sm">
                      Exibindo {visibleDirectoryBrands.length} de {filteredDirectory.length} colegas
                    </p>
                    <button
                      type="button"
                      onClick={() => setVisibleDirLimit((prev) => prev + 24)}
                      className="px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer transition-transform active:scale-95 bg-[#25D366] text-[#072616]"
                    >
                      Carregar mais colegas ({filteredDirectory.length - visibleDirLimit} restantes)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ==================== TAB 3: EVENTOS ==================== */}
        {!loadingFeed && activeTab === 'eventos' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-[#F5F9F6] border border-[#0B3B24]/20 p-5 sm:p-6 shadow-md">
              <h2
                className="font-serif font-bold text-xl sm:text-2xl text-[#0C261A]"
                style={{ color: '#0C261A' }}
              >
                Eventos da Comunidade
              </h2>
              <p className="text-xs sm:text-sm mt-1 text-[#3E594C] leading-relaxed">
                Manifeste seu interesse em 1 clique — seu nome vai direto para a lista da organização.
              </p>
            </div>

            {events.length === 0 ? (
              <div className="rounded-3xl border border-[#0B3B24]/15 bg-[#F5F9F6] p-8 sm:p-10 text-center space-y-2 shadow-md">
                <p className="font-serif font-bold text-lg text-[#0C261A]" style={{ color: '#0C261A' }}>
                  Nenhum evento aberto no momento.
                </p>
                <p className="text-sm text-[#3E594C]">
                  Assim que a administração anunciar o próximo encontro, ele aparecerá aqui!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] overflow-hidden shadow-md flex flex-col"
                  >
                    {ev.image && (
                      <div className="aspect-square max-h-64 w-full overflow-hidden bg-stone-100">
                        <img
                          src={ev.image}
                          alt={ev.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#15803D]">
                            {ev.dateBr} {ev.timeBr ? `às ${ev.timeBr} (Brasília)` : ''}
                          </span>
                          <span className="text-[11px] font-semibold text-[#435D50]">
                            {ev.interestCount || 0} interessada(s)
                            {ev.maxSpots ? ` · ${ev.maxSpots} vagas` : ''}
                          </span>
                        </div>
                        <h3
                          className="font-serif font-bold text-xl leading-snug text-[#0C261A]"
                          style={{ color: '#0C261A' }}
                        >
                          {ev.title}
                        </h3>
                        {ev.location && (
                          <p className="text-xs sm:text-sm flex items-center gap-1.5 text-[#3E594C]">
                            <MapPin size={14} className="text-[#15803D] shrink-0" />
                            <span>{ev.location}</span>
                          </p>
                        )}
                        {ev.priceInfo && (
                          <p className="text-xs font-bold text-[#15803D]">
                            Investimento: {ev.priceInfo}
                          </p>
                        )}
                        {ev.description && (
                          <p className="text-sm leading-relaxed whitespace-pre-line text-[#435D50]">
                            {ev.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={togglingEventId === ev.id}
                        onClick={() => handleToggleEventInterest(ev.id)}
                        className={`w-full py-3 px-4 rounded-2xl uppercase flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-sm ${
                          ev.userInterested
                            ? 'bg-[#E3F5EA] text-[#15803D] border border-[#15803D]/40 hover:bg-[#D4EEDF]'
                            : 'bg-[#0B3B24] hover:bg-[#115535] text-white'
                        }`}
                      >
                        {togglingEventId === ev.id ? (
                          <Loader2 size={16} className="animate-spin shrink-0" />
                        ) : (
                          <CheckCircle2 size={16} className="shrink-0" />
                        )}
                        <span className="flex flex-col items-center leading-tight text-center">
                          <span className="text-[12px] font-extrabold tracking-wider">
                            {ev.userInterested ? 'Interesse Confirmado' : 'Tenho Interesse'}
                          </span>
                          <span className="text-[10px] font-bold tracking-[0.14em] opacity-85 mt-0.5">
                            {ev.userInterested ? 'Toque para cancelar' : 'Entrar na Lista'}
                          </span>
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
            className="rounded-3xl border p-5 sm:p-8 shadow-xl space-y-6 max-w-3xl mx-auto"
            style={{
              backgroundColor: theme.isDark ? '#1E2521' : '#FFFFFF',
              borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : '#0B3B24',
            }}
          >
            <div className="space-y-3">
              <div>
                <h2 className="font-serif font-bold text-2xl" style={{ color: theme.brandText }}>
                  {myBrands.length > 1
                    ? 'Perfis das Minhas Marcas na Vitrine Pública'
                    : 'Perfil da Minha Marca na Vitrine Pública'}
                </h2>
                <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                  Essas informações aparecem para clientes finais na Vitrine Pública e na busca interna do Clube.
                </p>
              </div>

              {myBrands.length > 1 && (
                <div
                  className="p-3 rounded-2xl border space-y-2"
                  style={{
                    borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(11,59,36,0.2)',
                    backgroundColor: theme.isDark ? 'rgba(255,255,255,0.04)' : '#F4F8F5',
                  }}
                >
                  <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: theme.primary }}>
                    Selecione qual marca deseja editar ({myBrands.length} marcas vinculadas)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {myBrands.map((b, idx) => {
                      const isSelected = activeBrand?.id === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleSelectBrand(b.id)}
                          className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
                          style={
                            isSelected
                              ? {
                                  backgroundColor: '#0B3B24',
                                  color: '#FFFFFF',
                                  borderColor: '#0B3B24',
                                }
                              : {
                                  backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
                                  color: theme.text,
                                  borderColor: theme.inputBorder,
                                }
                          }
                        >
                          <img
                            src={b.logo || '/icon-192.png'}
                            alt={b.brandName}
                            className="w-5 h-5 rounded-md object-cover bg-white shrink-0"
                          />
                          <span>{b.brandName || `Marca ${idx + 1}`}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Brand Logo / Photo Upload 1080x1080 WebP */}
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div
                className="w-28 h-28 rounded-3xl overflow-hidden border-2 bg-white shrink-0"
                style={{ borderColor: theme.primary }}
              >
                <img src={brandForm.logo} alt="Logo da Marca" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-2 text-center sm:text-left">
                <label
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-md"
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
                    style={{ backgroundColor: '#25D366', color: '#071a0f' }}
                  >
                    Atenção
                  </span>
                  <span
                    className="text-xs font-bold leading-snug"
                    style={{ color: theme.isDark ? '#b7ffd1' : '#0b5c2b' }}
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                  style={{ backgroundColor: 'rgba(37, 211, 102, 0.2)', color: theme.isDark ? '#86efac' : '#0b5c2b' }}
                >
                  <Lock size={11} />
                  <span>Visível só para a gestão</span>
                </span>
              </div>

              <div className="space-y-2.5">
                <label
                  className="flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedLivesPodcasts ? '#25D366' : theme.inputBorder,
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
                    className="mt-0.5 w-4 h-4 accent-[#25D366] rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.text }}>
                    Quero participar de lives / podcasts (eventos online)
                  </span>
                </label>

                <div
                  className="rounded-xl border p-3 space-y-3 transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedSupplierAssociado ? '#25D366' : theme.inputBorder,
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
                      className="mt-0.5 w-4 h-4 accent-[#25D366] rounded cursor-pointer shrink-0"
                    />
                    <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.text }}>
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
                    borderColor: opportunitiesForm.interestedInPersonEvents ? '#25D366' : theme.inputBorder,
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
                    className="mt-0.5 w-4 h-4 accent-[#25D366] rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.text }}>
                    Tenho interesse em participar de eventos presenciais
                  </span>
                </label>

                <label
                  className="flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors"
                  style={{
                    borderColor: opportunitiesForm.interestedSponsor ? '#25D366' : theme.inputBorder,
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
                    className="mt-0.5 w-4 h-4 accent-[#25D366] rounded cursor-pointer shrink-0"
                  />
                  <span className="text-xs sm:text-sm font-medium leading-snug" style={{ color: theme.text }}>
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

        {/* ==================== TAB 5: SELO DAMAS DE EXCELÊNCIA ==================== */}
        {!loadingFeed && activeTab === 'selo_excelencia' && (
          <ClubExcellenceTab onSealEarned={() => loadClubFeed(activeBrand?.id)} />
        )}
      </main>

      {/* Compact Square-Proportioned Colleague Complete Profile Modal — crisp white card with dark green border */}
      <AnimatePresence>
        {selectedDirectoryBrand && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDirectoryBrand(null)}
              className="fixed inset-0 bg-[#06180E]/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              className="relative w-full max-w-[520px] rounded-3xl border-2 border-[#0B3B24] bg-white text-[#0C261A] shadow-2xl overflow-hidden my-auto max-h-[88vh] flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedDirectoryBrand(null)}
                aria-label="Fechar"
                className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full border border-[#0B3B24]/20 bg-[#F4F8F5] text-[#0C261A] hover:bg-[#E5EFE9] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              >
                <X size={16} />
              </button>

              <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-[72px] h-[72px] sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-[#0B3B24]/50 bg-white shadow-xs mt-0.5">
                    <img
                      src={selectedDirectoryBrand.logo || '/icon-192.png'}
                      alt={selectedDirectoryBrand.brandName}
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest block truncate text-[#15803D] pr-9">
                      {selectedDirectoryBrand.categoryName || 'Damas em movimento'}
                    </span>
                    <h3
                      className="text-lg sm:text-2xl font-playfair font-bold tracking-tight leading-snug mt-0.5 text-[#0C261A] pr-7 sm:pr-8"
                      style={{ color: '#0C261A', textWrap: 'balance' }}
                    >
                      {selectedDirectoryBrand.brandName}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium mt-1 text-[#435D50]">
                      por <strong className="text-[#0C261A]">{selectedDirectoryBrand.ownerName}</strong>
                    </p>
                  </div>
                </div>

                {selectedDirectoryBrand.excellenceSeal && (
                  <div className="w-full rounded-2xl border border-[#C59B27]/65 bg-gradient-to-r from-[#FFFDF5] via-[#FEF9E7] to-[#F5FAF6] px-3 py-1.5 flex items-center gap-2.5 shadow-xs">
                    {sealImage ? (
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white p-[2px] shadow-sm ring-2 ring-[#C59B27]/85 flex items-center justify-center shrink-0">
                        <img
                          src={sealImage}
                          alt={sealName}
                          title={sealName}
                          className="w-full h-full rounded-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#0B3B24] text-[#4ADE80] flex items-center justify-center shrink-0 shadow-xs">
                        <ShieldCheck size={18} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-serif font-bold text-sm sm:text-[15px] text-[#0B3B24] leading-tight truncate">
                        {sealName}
                      </p>
                      <p className="text-[10.5px] sm:text-[11px] text-[#5B6E64] leading-tight truncate">
                        Atendimento certificado pela comunidade
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 text-xs text-[#0C261A]">
                  {selectedDirectoryBrand.city && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#0B3B24]/20 bg-[#F4F8F5] font-medium">
                      <MapPin size={13} className="text-[#15803D]" />
                      {selectedDirectoryBrand.city}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#0B3B24]/20 bg-[#F4F8F5] font-medium">
                    {SERVICE_MODE_LABELS[selectedDirectoryBrand.serviceMode] || 'Presencial e Online'}
                  </span>
                </div>

                {selectedDirectoryBrand.servicesSummary && (
                  <div className="p-3.5 rounded-2xl border border-[#0B3B24]/15 bg-[#F5F9F6]">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider mb-1 text-[#15803D]">
                      O que oferece
                    </h4>
                    <p className="text-sm leading-relaxed whitespace-pre-line text-[#0C261A]">
                      {selectedDirectoryBrand.servicesSummary}
                    </p>
                  </div>
                )}

                {selectedDirectoryBrand.bio && (
                  <div>
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider mb-1 text-[#15803D]">
                      Sobre a marca
                    </h4>
                    <p className="text-sm leading-relaxed whitespace-pre-line text-[#435D50]">
                      {selectedDirectoryBrand.bio}
                    </p>
                  </div>
                )}

                {selectedDirectoryBrand.keywords && selectedDirectoryBrand.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedDirectoryBrand.keywords.map((kw, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setDirSearch(kw);
                          setSelectedDirectoryBrand(null);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border border-[#15803D]/30 bg-[#ECFDF3] text-[#0B3B24] hover:bg-[#DCFCE7] cursor-pointer"
                      >
                        <Tag size={11} className="text-[#15803D]" />
                        {kw}
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-2.5 flex flex-col gap-2.5 border-t border-[#0B3B24]/15">
                  <a
                    href={buildWhatsAppUrl(
                      selectedDirectoryBrand.whatsapp,
                      `Oi ${selectedDirectoryBrand.ownerName}! Sou a ${session.name}, do grupo Damas em movimento, e encontrei seu contato no nosso Clube!`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-full font-extrabold text-xs uppercase tracking-widest shadow-md flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white transition-colors"
                  >
                    <WhatsAppIcon size={18} className="text-white" />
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
                          className="py-2.5 px-4 rounded-full border border-[#0B3B24]/25 bg-[#F4F8F5] hover:bg-[#E7F1EB] text-[#0C261A] text-xs font-bold flex items-center justify-center gap-1.5 min-w-0 transition-colors whitespace-nowrap"
                        >
                          <Instagram size={14} className="shrink-0 text-[#15803D]" />
                          <span>Instagram</span>
                        </a>
                      )}
                      {sanitizeExternalUrl(selectedDirectoryBrand.website) && (
                        <a
                          href={sanitizeExternalUrl(selectedDirectoryBrand.website)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-4 rounded-full border border-[#0B3B24]/25 bg-[#F4F8F5] hover:bg-[#E7F1EB] text-[#0C261A] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Globe size={14} className="shrink-0 text-[#15803D]" />
                          <span>Site</span>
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
