import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  MapPin,
  Instagram,
  Globe,
  MessageCircle,
  Sparkles,
  Menu as MenuIcon,
  ChevronDown,
  X,
  Tag,
  Calendar,
  Clock,
  CheckCircle2,
  Star,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
} from '../types';
import { api } from '../services/apiClient';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { PwaInstallBanner } from './PwaInstallBanner';
import { PreRegisterModal } from './PreRegisterModal';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  DEFAULT_EXCELLENCE_SEAL_CONTENT,
  DEFAULT_EXCELLENCE_SEAL_IMAGE,
} from '../utils/siteDefaults';

interface PublicVitrineSponsor {
  id: string;
  slotNumber: number;
  name: string;
  image: string;
  url: string;
  active: boolean;
}

function getOrCreateVisitorRateKey(): string {
  try {
    const key = 'damas_visitor_rate_key';
    const existing = window.localStorage.getItem(key);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(key, generated);
    return generated;
  } catch {
    return `vis_${Date.now().toString(36)}`;
  }
}

function loadSavedUserRatings(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem('damas_user_brand_ratings');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function formatStarAvgBr(avg: number): string {
  return avg.toFixed(1).replace('.', ',');
}

interface PublicShowcaseProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  brands: BrandProfile[];
  events?: CommunityEvent[];
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
  onIntroVisibilityChange?: (visible: boolean) => void;
}

const SERVICE_MODE_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  online: 'Online',
  ambos: 'Presencial e Online',
};

const FOREST_GRADIENT = 'linear-gradient(155deg, #0D472B 0%, #072A19 100%)';

export const PublicShowcase: React.FC<PublicShowcaseProps> = ({
  settings,
  categories,
  brands,
  events = [],
  loading,
  onNavigate,
  onIntroVisibilityChange,
}) => {
  const [introDismissed, setIntroDismissed] = useState<boolean>(false);
  const showingIntro = Boolean(settings.introEnabled && !introDismissed);

  useEffect(() => {
    onIntroVisibilityChange?.(showingIntro);
    return () => onIntroVisibilityChange?.(false);
  }, [showingIntro, onIntroVisibilityChange]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<BrandProfile | null>(null);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [preRegOpen, setPreRegOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(24);
  const categoryMenuRef = useRef<HTMLDivElement>(null);

  // Etapa 2: 6 Patrocinadores da Vitrine + Selo Damas de Excelência + Avaliações 5 estrelas
  const [vitrineSponsors, setVitrineSponsors] = useState<PublicVitrineSponsor[]>([]);
  const [showEmptySponsorSlots, setShowEmptySponsorSlots] = useState<boolean>(true);
  const [sealImage, setSealImage] = useState<string>(DEFAULT_EXCELLENCE_SEAL_IMAGE);
  const [sealName, setSealName] = useState<string>('Selo Damas de Excelência');
  const [userRatings, setUserRatings] = useState<Record<string, number>>(() => loadSavedUserRatings());
  const [liveRatingAvgs, setLiveRatingAvgs] = useState<Record<string, number>>({});
  const [hoverRating, setHoverRating] = useState<{ brandId: string; star: number } | null>(null);
  const [ratingBusyBrandId, setRatingBusyBrandId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .publicGetVitrineExtras()
      .then((res) => {
        if (cancelled) return;
        setVitrineSponsors(Array.isArray(res.sponsors) ? res.sponsors.slice(0, 6) : []);
        setShowEmptySponsorSlots(res.showEmptySlots !== false);
        setSealImage(res.sealImage || DEFAULT_EXCELLENCE_SEAL_IMAGE);
        setSealName(res.sealName || 'Selo Damas de Excelência');
      })
      .catch(() => {
        // Silent fallback so Vitrine stays resilient even if extras fail
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRateBrand = async (brand: BrandProfile, stars: number) => {
    if (ratingBusyBrandId === brand.id) return;
    if ((userRatings[brand.id] || 0) > 0) {
      toast.info('Você já avaliou esta marca neste dispositivo.');
      return;
    }
    setRatingBusyBrandId(brand.id);

    try {
      const visitorKey = getOrCreateVisitorRateKey();
      const res = await api.publicRateBrand(brand.id, stars, visitorKey);
      const nextUserRatings = { ...userRatings, [brand.id]: stars };
      setUserRatings(nextUserRatings);
      try {
        window.localStorage.setItem('damas_user_brand_ratings', JSON.stringify(nextUserRatings));
      } catch {
        // Ignore storage quota errors
      }
      if (typeof res.ratingAvg === 'number' && res.ratingAvg > 0) {
        setLiveRatingAvgs((prev) => ({ ...prev, [brand.id]: res.ratingAvg }));
      }
      toast.success(`Avaliação de ${stars} ${stars === 1 ? 'estrela' : 'estrelas'} registrada!`);
    } catch (err: any) {
      const errData = err?.data;
      if (err?.status === 409 && errData?.alreadyRated) {
        const lockedScore = Number(errData.userRating) || stars;
        const nextUserRatings = { ...userRatings, [brand.id]: lockedScore };
        setUserRatings(nextUserRatings);
        try {
          window.localStorage.setItem('damas_user_brand_ratings', JSON.stringify(nextUserRatings));
        } catch {
          // Ignore storage quota errors
        }
        if (typeof errData.ratingAvg === 'number' && errData.ratingAvg > 0) {
          setLiveRatingAvgs((prev) => ({ ...prev, [brand.id]: errData.ratingAvg }));
        }
        toast.info('Este dispositivo já avaliou esta marca.');
      } else {
        toast.error(err?.message || 'Não foi possível enviar sua avaliação agora.');
      }
    } finally {
      setRatingBusyBrandId(null);
    }
  };

  useEffect(() => {
    setVisibleLimit(24);
  }, [searchQuery, selectedCategoryId]);

  const activeEvents = useMemo(() => events.filter((e) => e.active !== false), [events]);

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCategoryMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [categoryMenuOpen]);

  // 5 rapid taps on circular logo open Admin Panel discreetly
  const logoTapsRef = useRef<{ count: number; lastTap: number }>({ count: 0, lastTap: 0 });
  const handleLogoTap = () => {
    const now = Date.now();
    if (now - logoTapsRef.current.lastTap > 1400) {
      logoTapsRef.current = { count: 1, lastTap: now };
    } else {
      logoTapsRef.current = { count: logoTapsRef.current.count + 1, lastTap: now };
    }
    if (logoTapsRef.current.count >= 5) {
      logoTapsRef.current = { count: 0, lastTap: 0 };
      onNavigate('admin');
    }
  };

  const activeCategories = useMemo(() => {
    return categories
      .filter((c) => c.active !== false)
      .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  }, [categories]);

  const filteredBrands = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    return brands.filter((brand) => {
      if (selectedCategoryId !== 'all' && brand.categoryId !== selectedCategoryId) {
        return false;
      }
      if (terms.length === 0) return true;

      const liveCatTitle = categories.find((c) => c.id === brand.categoryId)?.title || '';
      const haystack = normalizeSearchText(
        [
          brand.brandName,
          brand.ownerName,
          brand.categoryName || '',
          liveCatTitle,
          brand.servicesSummary || '',
          brand.bio || '',
          brand.city || '',
          ...(brand.keywords || []),
        ].join(' ')
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [brands, categories, searchQuery, selectedCategoryId]);

  const { groupedByCategory, totalGroupedBrands, remainingBrandsCount } = useMemo(() => {
    const groups = new Map<string, { id: string; title: string; items: BrandProfile[] }>();
    for (const brand of filteredBrands) {
      const cat = categories.find((c) => c.id === brand.categoryId);
      const title = cat?.title || brand.categoryName || 'Outras Áreas';
      const id = cat?.id || title;
      if (!groups.has(id)) {
        groups.set(id, { id, title, items: [] });
      }
      groups.get(id)!.items.push(brand);
    }
    const sortedGroups = Array.from(groups.values()).sort((a, b) =>
      a.title.localeCompare(b.title, 'pt-BR')
    );

    const visibleGroups: Array<{ id: string; title: string; items: BrandProfile[] }> = [];
    let count = 0;
    for (const grp of sortedGroups) {
      if (count >= visibleLimit) break;
      const room = visibleLimit - count;
      const slice = grp.items.slice(0, room);
      if (slice.length > 0) {
        visibleGroups.push({ id: grp.id, title: grp.title, items: slice });
        count += slice.length;
      }
    }

    const total = filteredBrands.length;
    return {
      groupedByCategory: visibleGroups,
      totalGroupedBrands: total,
      remainingBrandsCount: Math.max(0, total - count),
    };
  }, [filteredBrands, categories, visibleLimit]);

  // --- OPTIONAL WELCOME INTRO SCREEN (DARK FOREST GREEN CARD OVER SEAMLESS FULL-SCREEN BACKDROP) ---
  if (showingIntro) {
    return (
      <div
        className={`flex-grow min-h-[100svh] flex flex-col items-center justify-center gap-3.5 px-4 py-4 select-none ${
          onIntroVisibilityChange ? '' : 'bg-[#061E12]/42'
        }`}
      >
        {/* PWA Install Banner positioned cleanly at the top of the welcome screen */}
        <PwaInstallBanner settings={settings} maxWidthClass="max-w-md" />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="w-full max-w-md rounded-[2.25rem] border border-[#4ADE80]/25 shadow-2xl px-7 py-6 sm:px-8 sm:py-7 flex flex-col items-center text-center space-y-4 text-white"
          style={{ background: FOREST_GRADIENT }}
        >
          <div
            onClick={handleLogoTap}
            className="w-[122px] h-[122px] sm:w-[132px] sm:h-[132px] rounded-full p-1.5 shadow-xl flex items-center justify-center overflow-hidden border-2 border-[#4ADE80]/80 bg-white cursor-default"
          >
            <img
              src={settings.logo || '/icon-512.png'}
              alt={settings.brandName || 'Damas em movimento'}
              className="w-full h-full object-cover rounded-full pointer-events-none"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="space-y-2.5">
            <h1 className="text-[1.8rem] sm:text-3xl font-serif font-bold tracking-tight leading-tight text-white">
              {settings.introTitle || settings.brandName || 'Damas em movimento'}
            </h1>

            <div className="flex items-center justify-center gap-3 py-0.5">
              <div className="h-[1px] w-11 bg-[#4ADE80]/55" />
              <div className="w-2.5 h-2.5 rounded-full bg-[#4ADE80]" />
              <div className="h-[1px] w-11 bg-[#4ADE80]/55" />
            </div>

            <p className="text-[1.75rem] sm:text-3xl font-script font-normal leading-tight text-[#ECFDF5]">
              {settings.introSubtitle || 'Conectadas para crescer'}
            </p>

            <p className="text-sm max-w-xs font-medium italic leading-relaxed mx-auto text-[#D1E7DB]">
              {settings.introDescription ||
                'Explore nossa vitrine de marcas femininas, conheça empreendedoras de confiança e fale direto pelo WhatsApp.'}
            </p>
          </div>

          <div className="w-full pt-1.5 space-y-2.5">
            <button
              type="button"
              onClick={() => setIntroDismissed(true)}
              className="w-full min-h-[50px] py-3.5 px-6 rounded-full font-extrabold text-sm tracking-widest uppercase shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616]"
            >
              {settings.introButtonText || 'EXPLORAR VITRINE'}
            </button>

            <p className="text-[10px] font-mono font-bold tracking-widest uppercase pt-0.5 text-[#9CC5B0]">
              {settings.introBottomText || 'DAMAS EM MOVIMENTO · VITRINE DE MARCAS'}
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  const categoryHeadingColor = (settings.categoryTextColor || '').trim() || '#0C261A';

  // --- MAIN EDITORIAL VITRINE (COHESIVE WITH /site) ---
  return (
    <div className="flex-grow flex flex-col items-center pb-20 relative w-full text-[#0C261A]">
      {/* Full-screen transparent backdrop so tapping anywhere outside closes the Áreas menu immediately */}
      {categoryMenuOpen && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setCategoryMenuOpen(false)}
          onTouchEnd={() => setCategoryMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sticky Forest-Green Navigation Bar */}
      <div className="sticky top-0 z-40 w-full bg-[#0B3B24]/95 backdrop-blur-md border-b border-white/10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
          {/* Left: Segmentos Dropdown */}
          <div ref={categoryMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setCategoryMenuOpen((v) => !v)}
              className="min-h-[38px] px-4 py-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/18 text-white shadow-xs flex items-center gap-2 text-xs font-bold tracking-wide transition-all cursor-pointer active:scale-95"
            >
              <MenuIcon size={15} strokeWidth={2.3} className="text-[#4ADE80]" />
              <span>Segmentos</span>
              <ChevronDown
                size={13}
                className={`transition-transform duration-200 ${categoryMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {categoryMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  className="absolute left-0 mt-2 w-64 max-h-[65vh] overflow-y-auto rounded-2xl border border-[#0C261A]/12 bg-white shadow-2xl py-1.5 z-50"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId('all');
                      setCategoryMenuOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer flex items-center justify-between ${
                      selectedCategoryId === 'all'
                        ? 'bg-[#0B3B24] text-white'
                        : 'text-[#0C261A] hover:bg-[#F4F7F5]'
                    }`}
                  >
                    <span>Todos os Segmentos</span>
                    <span className="text-[10px] opacity-75">{brands.length}</span>
                  </button>
                  {activeCategories.map((cat) => {
                    const count = brands.filter((b) => b.categoryId === cat.id).length;
                    const isSelected = selectedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategoryId(cat.id);
                          setCategoryMenuOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer border-t border-[#0C261A]/8 flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#0B3B24] text-white'
                            : 'text-[#0C261A] hover:bg-[#F4F7F5]'
                        }`}
                      >
                        <span className="truncate">{cat.title}</span>
                        {count > 0 && <span className="text-[10px] opacity-75">{count}</span>}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Próximos Eventos Button */}
          <button
            type="button"
            onClick={() => {
              setSelectedEvent(null);
              setEventsModalOpen(true);
            }}
            className="min-h-[38px] px-4 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616] shadow-sm flex items-center gap-2 text-xs font-extrabold tracking-wide transition-all cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <Calendar size={14} strokeWidth={2.4} />
            <span>Próximos Eventos</span>
            {activeEvents.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none bg-[#072616]/15 text-[#072616]">
                {activeEvents.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Editorial Deep Forest-Green Hero Band */}
      <header
        className="w-full text-white rounded-b-[2rem] sm:rounded-b-[2.75rem] shadow-xl px-4 pt-7 pb-8 sm:pt-9 sm:pb-10 mb-7"
        style={{ background: FOREST_GRADIENT }}
      >
        <div className="max-w-2xl mx-auto flex flex-col items-center text-center">
          {/* Circular Brand Logo (5 rapid taps open Admin Panel) */}
          <div className="mb-4 relative">
            <div
              onClick={handleLogoTap}
              className="w-[136px] h-[136px] sm:w-[152px] sm:h-[152px] rounded-full p-1.5 shadow-xl flex items-center justify-center overflow-hidden border-2 border-[#4ADE80]/60 bg-white cursor-default select-none"
            >
              <img
                src={settings.logo || '/icon-512.png'}
                alt={settings.brandName || 'Damas em movimento'}
                className="w-full h-full object-cover rounded-full pointer-events-none"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#4ADE80] mb-1.5">
            Vitrine Oficial da Comunidade
          </span>

          <h1 className="text-3xl sm:text-4xl font-serif font-bold mb-2.5 tracking-tight text-white">
            {settings.brandName || 'Damas em movimento'}
          </h1>

          {(settings.showcaseSubtitle || settings.slogan) && (
            <p className="font-normal mb-6 whitespace-pre-wrap max-w-md mx-auto text-sm leading-relaxed text-[#D1E7DB]">
              {settings.showcaseSubtitle || settings.slogan}
            </p>
          )}

          {/* Crisp White Search Bar inside Hero */}
          <div className="w-full max-w-xl mx-auto space-y-2.5">
            <div className="relative flex items-center rounded-full border-2 border-[#25D366] bg-white shadow-lg overflow-hidden transition-shadow focus-within:shadow-[0_0_0_4px_rgba(37,211,102,0.28)]">
              <Search size={17} className="ml-4 shrink-0 text-[#0B3B24]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por marca, nome, produto ou serviço..."
                className="w-full px-3.5 py-3 text-sm bg-transparent outline-none font-medium text-[#0C261A] placeholder:text-[#5B7367]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  className="mr-3 p-1.5 rounded-full cursor-pointer text-[#4B6357] hover:bg-[#F4F7F5]"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {selectedCategoryId !== 'all' && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-[#4ADE80]/50 bg-white/12 text-white flex items-center gap-1.5 cursor-pointer hover:bg-white/20 transition-colors"
                >
                  <span>
                    Segmento: {categories.find((c) => c.id === selectedCategoryId)?.title || 'Selecionado'}
                  </span>
                  <X size={12} />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="w-full max-w-3xl mx-auto px-4 space-y-10">
        {/* Show PWA Install Banner here only when the welcome intro screen is disabled */}
        {!settings.introEnabled && <PwaInstallBanner settings={settings} />}

        {loading ? (
          <div className="py-14 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#0B3B24] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-[#435D50] font-medium">Carregando marcas...</p>
          </div>
        ) : filteredBrands.length === 0 ? (
          <div className="rounded-3xl border border-[#0C261A]/10 bg-white shadow-sm p-8 text-center space-y-3">
            <p className="text-lg font-serif font-bold text-[#0C261A]">
              {brands.length === 0
                ? 'Ainda não há marcas cadastradas na vitrine'
                : searchQuery.trim()
                  ? `Nenhuma marca encontrada para "${searchQuery.trim()}".`
                  : 'Nenhuma marca cadastrada neste segmento ainda.'}
            </p>
            <p className="text-xs text-[#435D50]">
              {brands.length === 0
                ? 'Assim que as empreendedoras forem cadastradas ou aprovadas no Painel Admin, a busca e os filtros exibirão os resultados aqui automaticamente.'
                : 'Tente buscar por outro serviço, produto, cidade ou limpe o filtro.'}
            </p>
            {(searchQuery || selectedCategoryId !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategoryId('all');
                }}
                className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer bg-[#0B3B24] text-white hover:bg-[#115535]"
              >
                Ver todas as marcas
              </button>
            )}
          </div>
        ) : (
          groupedByCategory.map((group) => (
            <section key={group.id} id={`area-${group.id}`} className="space-y-4 scroll-mt-20">
              <div className="flex flex-col items-center text-center space-y-1.5">
                <h2
                  className="text-2xl sm:text-[26px] font-serif font-bold tracking-tight"
                  style={{ color: categoryHeadingColor }}
                >
                  {group.title}
                </h2>
                <div className="h-[2px] w-14 rounded-full bg-[#15803D]/55" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-5">
                {group.items.map((brand) => {
                  const waLink = buildWhatsAppUrl(
                    brand.whatsapp,
                    `Olá ${brand.ownerName}! Te encontrei na vitrine da comunidade Damas em movimento e gostaria de saber mais sobre a ${brand.brandName}.`
                  );
                  const displayAvg =
                    liveRatingAvgs[brand.id] !== undefined
                      ? liveRatingAvgs[brand.id]
                      : Number(brand.ratingAvg) || 0;
                  const myStar = userRatings[brand.id] || 0;
                  const hoveredStar = hoverRating?.brandId === brand.id ? hoverRating.star : 0;
                  const activeStarLevel = hoveredStar || myStar;

                  return (
                    <motion.article
                      key={brand.id}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => setSelectedBrand(brand)}
                      className="min-w-0 overflow-hidden rounded-3xl border-2 border-dashed border-[#15803D]/35 hover:border-[#15803D]/65 bg-white p-2.5 sm:p-3.5 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between"
                    >
                      <div className="min-w-0">
                        {/* Clean White Top Space (Stars on Left) + 1:1 Logo Box + Gently Overlapping Top-Right Seal */}
                        <div className="relative mb-2.5">
                          <div className="h-7 sm:h-8 mb-1 px-0.5 flex items-center justify-start">
                            {displayAvg > 0 && (
                              <span
                                title={`Nota média ${formatStarAvgBr(displayAvg)} de 5`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#F59E0B]/55 text-[#92400E] text-[10.5px] sm:text-[11px] font-extrabold tabular-nums shadow-2xs"
                              >
                                <Star size={11} className="fill-[#F59E0B] text-[#F59E0B] shrink-0" />
                                <span>{formatStarAvgBr(displayAvg)}</span>
                              </span>
                            )}
                          </div>

                          <div className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-[#0B3B24]/45 bg-white shadow-xs">
                            <img
                              src={brand.logo || '/icon-512.png'}
                              alt={brand.brandName}
                              className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                              loading="lazy"
                              decoding="async"
                            />
                          </div>

                          {/* Selo Damas de Excelência — Same size medallion anchored in top strip, kissing only the top-right corner of the logo */}
                          {brand.excellenceSeal &&
                            (sealImage ? (
                              <div
                                title={sealName}
                                className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 z-10 w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white p-[2.5px] shadow-[0_6px_16px_rgba(11,59,36,0.28)] ring-2 ring-[#C59B27]/85 flex items-center justify-center pointer-events-none"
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
                                className="absolute top-1 right-1 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0B3B24]/95 text-[#ECFDF5] border border-[#25D366]/70 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider shadow-sm"
                              >
                                <ShieldCheck size={11} className="text-[#4ADE80] shrink-0" />
                                <span>Excelência</span>
                              </span>
                            ))}
                        </div>

                        <div className="px-0.5 space-y-1 text-center min-w-0">
                          <div className="flex flex-col items-center text-center space-y-1 pt-0.5 min-w-0">
                            <h3 className="w-full text-[14px] sm:text-lg font-playfair font-bold tracking-tight leading-tight line-clamp-2 break-words text-center text-[#0C261A]">
                              {brand.brandName}
                            </h3>
                            <div className="h-[1px] w-10 bg-[#15803D]/35" />
                          </div>
                          <p className="text-xs font-bold truncate text-center text-[#15803D]">
                            {brand.ownerName}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 mt-1.5 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Falar com ${brand.brandName} no WhatsApp`}
                            title="Falar no WhatsApp"
                            className="h-10 px-3 rounded-full flex items-center justify-center shadow-xs transition-all active:scale-95 bg-[#25D366] hover:bg-[#1ebe5d] text-white"
                          >
                            <WhatsAppIcon size={20} className="text-white" />
                          </a>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBrand(brand);
                            }}
                            className="h-10 px-3 rounded-full border-2 border-[#0B3B24]/30 bg-[#F4F8F5] hover:bg-[#E7F2EB] hover:border-[#0B3B24]/50 text-[#0B3B24] text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                          >
                            Ver +
                          </button>
                        </div>

                        {/* Interactive 5-Star Rating Row (1 rating per device per brand) */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          onMouseLeave={() =>
                            setHoverRating((prev) => (prev?.brandId === brand.id ? null : prev))
                          }
                          className="pt-2 border-t border-[#0B3B24]/10 flex flex-col items-center gap-0.5"
                        >
                          <div
                            className="flex items-center justify-center gap-0.5 sm:gap-1"
                            role="radiogroup"
                            aria-label={`Avaliar ${brand.brandName}`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => {
                              const alreadyRated = myStar > 0;
                              const filled = star <= (alreadyRated ? myStar : activeStarLevel);
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  disabled={ratingBusyBrandId === brand.id}
                                  onMouseEnter={() => {
                                    if (!alreadyRated) setHoverRating({ brandId: brand.id, star });
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRateBrand(brand, star);
                                  }}
                                  aria-label={
                                    alreadyRated
                                      ? `Você já avaliou ${brand.brandName} com ${myStar} estrelas`
                                      : `Dar ${star} ${star === 1 ? 'estrela' : 'estrelas'} para ${brand.brandName}`
                                  }
                                  className={`p-0.5 transition-transform disabled:opacity-50 ${
                                    alreadyRated
                                      ? 'cursor-default'
                                      : 'cursor-pointer hover:scale-115 active:scale-95'
                                  }`}
                                >
                                  <Star
                                    size={15}
                                    className={
                                      filled
                                        ? 'fill-[#F59E0B] text-[#F59E0B]'
                                        : alreadyRated
                                          ? 'text-[#CBD7D0]'
                                          : 'text-[#9BB0A5] hover:text-[#F59E0B]'
                                    }
                                  />
                                </button>
                              );
                            })}
                          </div>
                          <span className="text-[10px] font-semibold text-[#5B7367] leading-none">
                            {myStar > 0 ? `Avaliação enviada (${myStar}/5)` : 'Avalie esta marca'}
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </section>
          ))
        )}

        {/* Batch Pagination Button for High-Volume Catalogs (100-300+ Brands) */}
        {!loading && remainingBrandsCount > 0 && (
          <div className="flex flex-col items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 24)}
              className="px-7 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-widest shadow-md cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] bg-[#0B3B24] hover:bg-[#115535] text-white"
            >
              Carregar mais marcas ({remainingBrandsCount} restantes)
            </button>
            <p className="text-[11px] text-[#5B7367]">
              Exibindo {totalGroupedBrands - remainingBrandsCount} de {totalGroupedBrands} marcas
            </p>
          </div>
        )}

        {/* Selo Damas de Excelência — Explanatory Trust Block on the Vitrine */}
        <section className="rounded-3xl border-2 border-[#0B3B24]/25 bg-white/95 p-5 sm:p-6 shadow-md">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-2xl border border-[#0B3B24]/15 bg-[#FAFDFB] p-2 flex items-center justify-center shadow-xs">
              <img
                src={sealImage || DEFAULT_EXCELLENCE_SEAL_IMAGE}
                alt={sealName || DEFAULT_EXCELLENCE_SEAL_CONTENT.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex-1 text-center sm:text-left space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
                <ShieldCheck size={13} />
                <span>{DEFAULT_EXCELLENCE_SEAL_CONTENT.kicker}</span>
              </span>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0C261A] leading-tight">
                {sealName || DEFAULT_EXCELLENCE_SEAL_CONTENT.title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#435D50]">
                {DEFAULT_EXCELLENCE_SEAL_CONTENT.shortSummary} Você também pode avaliar cada marca com até 5 estrelas direto no card!
              </p>
            </div>
          </div>
        </section>

        {/* 6 Patrocinadores Oficiais — Highlight Card directly above the Green CTA Box */}
        {(() => {
          const liveCount = vitrineSponsors.filter((s) => s.active && s.image).length;
          if (liveCount === 0 && !showEmptySponsorSlots) return null;
          const displaySlots: PublicVitrineSponsor[] = Array.from({ length: 6 }, (_, idx) => {
            const found = vitrineSponsors[idx];
            return (
              found || {
                id: `vit_spon_${idx + 1}`,
                slotNumber: idx + 1,
                name: '',
                image: '',
                url: '',
                active: false,
              }
            );
          });
          const adminWa = buildWhatsAppUrl(
            settings.adminWhatsapp || settings.joinQuestionnaireWhatsapp || '',
            'Olá! Tenho interesse em patrocinar um espaço na Vitrine Oficial do Damas em movimento.'
          );

          return (
            <section className="rounded-3xl border-2 border-[#0B3B24]/25 bg-white/95 p-5 sm:p-6 shadow-md space-y-4">
              <div className="text-center space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#15803D] block">
                  Apoio Oficial da Vitrine
                </span>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0C261A] tracking-tight">
                  Patrocinadores em Destaque
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {displaySlots.map((slot) => {
                  const isLive = Boolean(slot.active && slot.image);
                  const safeUrl = sanitizeExternalUrl(slot.url);

                  if (isLive) {
                    const cardInner = (
                      <div className="aspect-[16/10] w-full rounded-2xl border-2 border-[#0B3B24]/18 hover:border-[#25D366] bg-white overflow-hidden shadow-xs hover:shadow-md transition-all flex items-center justify-center p-1.5">
                        <img
                          src={slot.image}
                          alt={slot.name || `Patrocinador ${slot.slotNumber}`}
                          className="w-full h-full object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.03]"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    );

                    return safeUrl ? (
                      <a
                        key={slot.id}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={slot.name || `Patrocinador ${slot.slotNumber}`}
                        className="group block cursor-pointer"
                      >
                        {cardInner}
                      </a>
                    ) : (
                      <div key={slot.id} className="group">
                        {cardInner}
                      </div>
                    );
                  }

                  if (!showEmptySponsorSlots) return null;

                  return (
                    <a
                      key={slot.id}
                      href={adminWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aspect-[16/10] w-full rounded-2xl border-2 border-dashed border-[#15803D]/35 hover:border-[#15803D]/70 bg-[#F6FAF7] hover:bg-[#EDF6F0] transition-colors flex flex-col items-center justify-center text-center px-2 py-2 gap-0.5 cursor-pointer"
                    >
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B3B24]">
                        Sua marca aqui
                      </span>
                      <span className="text-[10px] font-medium text-[#435D50]">
                        Espaço patrocinador
                      </span>
                    </a>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Pre-Registration CTA Card ("Você é mulher empreendedora?") — matching /site green CTA block */}
        <section
          className="rounded-3xl p-7 sm:p-9 text-center space-y-3.5 shadow-xl text-white"
          style={{ background: FOREST_GRADIENT }}
        >
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#4ADE80]">
            <CheckCircle2 size={14} />
            <span>Curadoria & Seleção Prévia</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
            Você é mulher empreendedora?
          </h2>
          <p className="text-xs sm:text-sm max-w-md mx-auto leading-relaxed text-[#D1E7DB]">
            Nossa comunidade é fechada e selecionada previamente para manter a qualidade, a ética e a força das conexões.
          </p>
          <div className="pt-2 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPreRegOpen(true)}
              className="px-7 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-widest shadow-lg cursor-pointer transition-all hover:scale-[1.02] active:scale-[0.98] bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616] inline-flex items-center gap-2"
            >
              <Sparkles size={15} />
              <span>{settings.showcaseJoinLabel || 'Quero fazer parte do grupo'}</span>
            </button>
            <p className="text-[11px] text-[#9CC5B0]/90 tracking-wide">
              Participação mediante assinatura mensal / curadoria
            </p>
          </div>
        </section>
      </div>

      {/* Compact Square-Proportioned Brand Detail Modal (matching /site) */}
      <AnimatePresence>
        {selectedBrand && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBrand(null)}
              className="fixed inset-0 bg-[#06180E]/65 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              className="relative w-full max-w-[520px] rounded-3xl border border-[#0C261A]/12 bg-white text-[#0C261A] shadow-2xl overflow-hidden my-auto max-h-[88vh] flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedBrand(null)}
                aria-label="Fechar"
                className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full border border-[#0C261A]/12 bg-[#F4F7F5] text-[#0C261A] hover:bg-[#E7EFEA] flex items-center justify-center cursor-pointer transition-transform active:scale-95"
              >
                <X size={16} />
              </button>

              <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
                {/* Compact Header: Square Logo beside Brand Info with full-width balanced wrapping */}
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-[72px] h-[72px] sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-[#0B3B24]/50 bg-white shadow-xs mt-0.5">
                    <img
                      src={selectedBrand.logo || '/icon-512.png'}
                      alt={selectedBrand.brandName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#15803D] block truncate pr-9">
                      {selectedBrand.categoryName || 'Damas em movimento'}
                    </span>
                    <h3
                      className="text-lg sm:text-2xl font-playfair font-bold tracking-tight text-[#0C261A] leading-snug mt-0.5 pr-7 sm:pr-8"
                      style={{ textWrap: 'balance' }}
                    >
                      {selectedBrand.brandName}
                    </h3>
                    <div className="flex items-center flex-wrap gap-2 mt-1">
                      <p className="text-xs sm:text-sm font-medium text-[#435D50]">
                        por <strong className="text-[#0C261A]">{selectedBrand.ownerName}</strong>
                      </p>
                      {(() => {
                        const avg =
                          liveRatingAvgs[selectedBrand.id] !== undefined
                            ? liveRatingAvgs[selectedBrand.id]
                            : Number(selectedBrand.ratingAvg) || 0;
                        if (avg <= 0) return null;
                        return (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#F59E0B]/50 text-[#92400E] text-xs font-extrabold tabular-nums shadow-2xs">
                            <Star size={12} className="fill-[#F59E0B] text-[#F59E0B]" />
                            <span>{formatStarAvgBr(avg)}</span>
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Compact Half-Height Selo Damas de Excelência Strip inside opened modal */}
                {selectedBrand.excellenceSeal && (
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

                <div className="flex flex-wrap gap-2 text-xs text-[#435D50]">
                  {selectedBrand.city && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#0C261A]/10 bg-[#F4F7F5]">
                      <MapPin size={13} className="text-[#15803D]" />
                      {selectedBrand.city}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#0C261A]/10 bg-[#F4F7F5]">
                    {SERVICE_MODE_LABELS[selectedBrand.serviceMode] || 'Presencial e Online'}
                  </span>
                </div>

                {selectedBrand.servicesSummary && (
                  <div className="p-3.5 rounded-2xl bg-[#F7FAF8] border border-[#0C261A]/8">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider mb-1 text-[#15803D]">
                      O que oferece
                    </h4>
                    <p className="text-sm leading-relaxed text-[#0C261A]">
                      {selectedBrand.servicesSummary}
                    </p>
                  </div>
                )}

                {selectedBrand.bio && (
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-wider mb-1 text-[#15803D]">
                      Sobre a marca
                    </h4>
                    <p className="text-sm leading-relaxed whitespace-pre-line text-[#435D50]">
                      {selectedBrand.bio}
                    </p>
                  </div>
                )}

                {selectedBrand.keywords && selectedBrand.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {selectedBrand.keywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border border-[#0C261A]/10 bg-[#F4F7F5] text-[#0C261A]"
                      >
                        <Tag size={11} className="text-[#15803D]" />
                        {kw}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex flex-col gap-2.5 border-t border-[#0C261A]/10">
                  <a
                    href={buildWhatsAppUrl(
                      selectedBrand.whatsapp,
                      `Olá ${selectedBrand.ownerName}! Te encontrei na vitrine da comunidade Damas em movimento e gostaria de saber mais sobre a ${selectedBrand.brandName}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-full font-extrabold text-xs uppercase tracking-widest shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99] bg-[#25D366] hover:bg-[#1ebe5d] text-white"
                  >
                    <WhatsAppIcon size={18} className="text-white" />
                    <span>Chamar no WhatsApp</span>
                  </a>

                  {(buildInstagramUrl(selectedBrand.instagram) || sanitizeExternalUrl(selectedBrand.website)) && (
                    <div
                      className={`grid gap-2.5 ${
                        buildInstagramUrl(selectedBrand.instagram) && sanitizeExternalUrl(selectedBrand.website)
                          ? 'grid-cols-2'
                          : 'grid-cols-1'
                      }`}
                    >
                      {buildInstagramUrl(selectedBrand.instagram) && (
                        <a
                          href={buildInstagramUrl(selectedBrand.instagram)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-4 rounded-full border border-[#0C261A]/15 bg-[#F7FAF8] hover:bg-[#EDF4EF] text-[#0C261A] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Instagram size={14} className="text-[#15803D] shrink-0" />
                          <span>Instagram</span>
                        </a>
                      )}
                      {sanitizeExternalUrl(selectedBrand.website) && (
                        <a
                          href={sanitizeExternalUrl(selectedBrand.website)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2.5 px-4 rounded-full border border-[#0C261A]/15 bg-[#F7FAF8] hover:bg-[#EDF4EF] text-[#0C261A] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Globe size={14} className="text-[#15803D] shrink-0" />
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

      {/* Próximos Eventos Modal */}
      <AnimatePresence>
        {eventsModalOpen && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setEventsModalOpen(false);
                setSelectedEvent(null);
              }}
              className="fixed inset-0 bg-[#06180E]/65 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              className="relative w-full max-w-lg rounded-3xl border border-[#0C261A]/12 bg-white text-[#0C261A] shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#0B3B24] text-white shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar size={18} className="text-[#4ADE80] shrink-0" />
                  <h3 className="font-serif font-bold text-lg truncate text-white">
                    {selectedEvent ? selectedEvent.title : 'Próximos Eventos'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedEvent) {
                      setSelectedEvent(null);
                    } else {
                      setEventsModalOpen(false);
                    }
                  }}
                  aria-label="Fechar"
                  className="w-8 h-8 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                {selectedEvent ? (
                  <div className="space-y-4">
                    {selectedEvent.image && (
                      <div className="w-full max-h-72 rounded-2xl overflow-hidden border border-[#0C261A]/10 bg-[#F4F7F5]">
                        <img
                          src={selectedEvent.image}
                          alt={selectedEvent.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#0B3B24] text-white">
                        <Calendar size={13} className="text-[#4ADE80]" />
                        <span>{selectedEvent.dateBr}</span>
                      </span>
                      {selectedEvent.timeBr && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border border-[#0C261A]/12 bg-[#F4F7F5] text-[#0C261A]">
                          <Clock size={12} className="text-[#15803D]" />
                          <span>{selectedEvent.timeBr}</span>
                        </span>
                      )}
                    </div>

                    {selectedEvent.location && (
                      <p className="text-xs sm:text-sm flex items-center gap-1.5 text-[#435D50]">
                        <MapPin size={14} className="text-[#15803D] shrink-0" />
                        <span>{selectedEvent.location}</span>
                      </p>
                    )}

                    {(selectedEvent.priceInfo || selectedEvent.maxSpots) && (
                      <div className="p-3.5 rounded-2xl border border-[#0C261A]/10 bg-[#F7FAF8] flex flex-wrap gap-4 text-xs text-[#0C261A]">
                        {selectedEvent.priceInfo && (
                          <span>
                            <strong>Investimento:</strong> {selectedEvent.priceInfo}
                          </span>
                        )}
                        {selectedEvent.maxSpots ? (
                          <span>
                            <strong>Vagas:</strong> {selectedEvent.maxSpots}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {selectedEvent.description && (
                      <p className="text-sm leading-relaxed whitespace-pre-line text-[#435D50]">
                        {selectedEvent.description}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(null)}
                        className="px-4 py-3 rounded-full border border-[#0C261A]/15 text-xs font-bold cursor-pointer text-[#0C261A] hover:bg-[#F4F7F5]"
                      >
                        Voltar para lista
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEvent(null);
                          setEventsModalOpen(false);
                          setPreRegOpen(true);
                        }}
                        className="flex-1 py-3 px-5 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer bg-[#25D366] hover:bg-[#1ebe5d] text-[#072616]"
                      >
                        Quero Participar da Comunidade
                      </button>
                    </div>
                  </div>
                ) : activeEvents.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="font-serif font-bold text-base text-[#0C261A]">
                      Nenhum evento agendado no momento.
                    </p>
                    <p className="text-xs text-[#435D50]">
                      Em breve divulgaremos nossos próximos encontros, cafés de negócios e feiras!
                    </p>
                  </div>
                ) : (
                  activeEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
                      className="rounded-2xl border border-[#0C261A]/10 bg-[#F7FAF8] hover:bg-[#EFF5F1] overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col sm:flex-row shadow-xs"
                    >
                      {ev.image && (
                        <div className="sm:w-32 h-36 sm:h-auto shrink-0 overflow-hidden bg-white">
                          <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                        <div className="space-y-1">
                          <span className="text-[11px] font-extrabold text-[#15803D]">
                            {ev.dateBr} {ev.timeBr ? `· ${ev.timeBr}` : ''}
                          </span>
                          <h4 className="font-serif font-bold text-base leading-snug text-[#0C261A]">
                            {ev.title}
                          </h4>
                          {ev.location && (
                            <p className="text-[11px] flex items-center gap-1 text-[#435D50]">
                              <MapPin size={11} className="text-[#15803D]" /> {ev.location}
                            </p>
                          )}
                          {ev.description && (
                            <p className="text-xs line-clamp-2 text-[#435D50]">
                              {ev.description}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-[#0B3B24]">
                          Ver detalhes completos →
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Pre-Registration Modal */}
      <PreRegisterModal
        open={preRegOpen}
        onClose={() => setPreRegOpen(false)}
        mode="externo"
        settings={settings}
        categories={categories}
      />
    </div>
  );
};
