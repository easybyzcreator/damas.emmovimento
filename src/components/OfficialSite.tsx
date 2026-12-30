import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  Sparkles,
  Calendar,
  Store,
  ArrowRight,
  ArrowUpRight,
  MapPin,
  HeartHandshake,
  Newspaper,
  ExternalLink,
  X,
  BookOpen,
  Megaphone,
  Handshake,
  Award,
  Users,
  MessageCircle,
  Instagram,
  Globe,
  Tag,
  Clock,
  Plus,
  Quote,
  Volume2,
  VolumeX,
  CheckCircle2,
  Search,
  Mail,
  Youtube,
  Linkedin,
  Facebook,
  Share2,
  Menu,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
  SiteAd,
  SiteArticle,
  SiteTestimonial,
} from '../types';
import { getBrandTheme } from '../utils/brandTheme';
import { api } from '../services/apiClient';
import {
  buildInstagramUrl,
  buildTiktokUrl,
  buildWhatsAppUrl,
  formatInstagramHandle,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { resolveAmbientAudioUrl, useAmbientMusic } from '../utils/ambientAudio';
import {
  DEFAULT_EXCELLENCE_SEAL_CONTENT,
  DEFAULT_EXCELLENCE_SEAL_IMAGE,
  DEFAULT_FOUNDER_CONTENT,
  DEFAULT_PARTNER_CONTENT,
  DEFAULT_SITE_FAQ_ITEMS,
  DEFAULT_SITE_TESTIMONIALS,
} from '../utils/siteDefaults';
import { PreRegisterModal } from './PreRegisterModal';
import { OfficialSiteHero } from './OfficialSiteHero';
import { WhatsAppIcon } from './WhatsAppIcon';
import { TikTokIcon } from './TikTokIcon';

const SERVICE_MODE_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  online: 'Online',
  ambos: 'Presencial e Online',
};

const RIBBON_PHRASES = [
  'Damas em movimento',
  'Conexões reais',
  'Negócios liderados por mulheres',
  'Vitrine Pública de Marcas',
  'Indicações qualificadas',
  'Encontros presenciais',
  'Empreendedorismo feminino',
];

const JOURNEY_STEPS = [
  {
    num: '01',
    title: 'Pré-cadastro & Curadoria',
    desc: 'Você preenche o breve questionário aqui no site e nossa gestão conhece sua marca para manter a ética e a qualidade do grupo.',
    tone: 'light' as const,
  },
  {
    num: '02',
    title: 'Sua Marca na Vitrine',
    desc: 'Seu negócio entra oficialmente na Vitrine Pública, com busca por nome, categoria, cidade e botão direto para o seu WhatsApp.',
    tone: 'white' as const,
  },
  {
    num: '03',
    title: 'Clube & Vitrine do Dia',
    desc: 'Você ganha acesso ao Clube exclusivo para divulgar ofertas na Vitrine do Dia 24h e encontrar colegas para indicar e contratar.',
    tone: 'emerald' as const,
  },
  {
    num: '04',
    title: 'Encontros & Crescimento',
    desc: 'Participe de cafés de negócios, eventos presenciais, lives e do Projeto Associado Damas para ampliar sua rede o ano inteiro.',
    tone: 'deep' as const,
  },
];

interface OfficialSiteProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  brands: BrandProfile[];
  events: CommunityEvent[];
  onNavigate: (route: AppRoute) => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const OfficialSite: React.FC<OfficialSiteProps> = ({
  settings,
  brands,
  categories,
  events,
  onNavigate,
}) => {
  const theme = getBrandTheme(settings);
  const prefersReducedMotion = useReducedMotion();

  const [preRegOpen, setPreRegOpen] = useState(false);
  const [articles, setArticles] = useState<SiteArticle[]>([]);
  const [ads, setAds] = useState<SiteAd[]>([]);
  const [testimonials, setTestimonials] = useState<SiteTestimonial[]>([]);
  const [readingArticle, setReadingArticle] = useState<SiteArticle | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<BrandProfile | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [selectedAd, setSelectedAd] = useState<SiteAd | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(DEFAULT_SITE_FAQ_ITEMS[0].id);

  // In-page Vitrine Modal state (ONLY for the "Ver todas na Vitrine" button in the brands section)
  const [showcaseModalOpen, setShowcaseModalOpen] = useState(false);
  const [showcaseSearch, setShowcaseSearch] = useState('');
  const [showcaseCategory, setShowcaseCategory] = useState<string>('todas');
  const [showcaseMenuOpen, setShowcaseMenuOpen] = useState(false);

  const sortedModalCategories = useMemo(
    () =>
      [...categories].sort((a, b) =>
        a.title.localeCompare(b.title, 'pt-BR', { sensitivity: 'base' })
      ),
    [categories]
  );

  const brandCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const b of brands) {
      if (b.categoryId) {
        map[b.categoryId] = (map[b.categoryId] || 0) + 1;
      }
    }
    return map;
  }, [brands]);

  const activeShowcaseCategoryTitle = useMemo(() => {
    if (showcaseCategory === 'todas') return '';
    return categories.find((c) => c.id === showcaseCategory)?.title || '';
  }, [categories, showcaseCategory]);

  // Scroll-driven subtle parallax refs
  const manifestoRef = useRef<HTMLElement>(null);
  const { scrollYProgress: manifestoProgress } = useScroll({
    target: manifestoRef,
    offset: ['start end', 'end start'],
  });
  const floatLeftY = useTransform(manifestoProgress, [0, 1], [26, -26]);
  const floatRightY = useTransform(manifestoProgress, [0, 1], [-22, 24]);

  // Trigger rising-from-bottom animation & subtle scroll glide whenever the footer enters the viewport
  const footerRef = useRef<HTMLElement>(null);
  const [footerLogoInView, setFooterLogoInView] = useState(false);
  const { scrollYProgress: footerScrollProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  });
  const footerWordmarkX = useTransform(footerScrollProgress, [0, 1], [-14, 14]);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setFooterLogoInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        setFooterLogoInView(entry.isIntersecting);
      },
      { threshold: 0.14 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Split full brand name into words & globally indexed letters so the wave ripples smoothly across "DAMAS EM MOVIMENTO"
  const footerWordmarkWords = useMemo(() => {
    const raw = (settings.brandName || 'Damas em movimento').trim();
    let globalIdx = 0;
    return raw.split(/\s+/).map((word) => {
      const chars = Array.from(word).map((char) => ({
        char,
        idx: globalIdx++,
      }));
      globalIdx++; // space rhythm pause between words
      return { word, chars };
    });
  }, [settings.brandName]);

  // Ambient audio player (enabled by default with community Google Drive track unless muted in Admin)
  const musicUrl = useMemo(() => resolveAmbientAudioUrl(settings), [settings]);
  const { musicPlaying, toggleMusic } = useAmbientMusic(musicUrl);

  useEffect(() => {
    let mounted = true;
    api
      .publicSiteContent()
      .then((res) => {
        if (!mounted) return;
        setArticles(res.articles || []);
        setAds(res.ads || []);
        setTestimonials(res.testimonials || []);
      })
      .catch(() => {
        // Non-blocking: site renders cleanly even if no editorial/ads/testimonials exist yet
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Up to 12 brands for manifesto floating fallbacks and avatar strip
  const showcaseGridBrands = useMemo(() => {
    const featured = brands.filter((b) => b.featured);
    const others = brands.filter((b) => !b.featured);
    return [...featured, ...others].slice(0, 12);
  }, [brands]);

  // 12 exact commercialized Logo Highlight slots (2 rows x 6 cols) managed in Admin -> Site: Blog & Anúncios -> 12 Anúncios
  const siteLogoHighlightSlots = useMemo(() => {
    const saved = Array.isArray(settings.bioSponsors) ? settings.bioSponsors : [];
    const brandsById = new Map(brands.map((b) => [b.id, b]));
    return Array.from({ length: 12 }, (_, idx) => {
      const slot = saved[idx];
      const matchedBrand = slot?.brandId ? brandsById.get(slot.brandId) : undefined;
      const logo = (slot?.logo || matchedBrand?.logo || '').trim();
      const name = (slot?.name || matchedBrand?.brandName || '').trim();
      const url = slot?.url ? sanitizeExternalUrl(slot.url) : '';
      return {
        id: slot?.id || `sponsor_${idx + 1}`,
        index: idx + 1,
        labelIndex: String(idx + 1).padStart(2, '0'),
        logo,
        name,
        url,
        matchedBrand,
        isFilled: Boolean(logo || name),
      };
    });
  }, [settings.bioSponsors, brands]);

  // Configurable floating brand cards in Manifesto section (admin-selectable or smart fallback)
  const leftFloatingBrand = useMemo(() => {
    if (settings.siteManifestoLeftBrandId) {
      const found = brands.find((b) => b.id === settings.siteManifestoLeftBrandId);
      if (found) return found;
    }
    return showcaseGridBrands[0] || null;
  }, [brands, settings.siteManifestoLeftBrandId, showcaseGridBrands]);

  const rightFloatingBrand = useMemo(() => {
    if (settings.siteManifestoRightBrandId) {
      const found = brands.find((b) => b.id === settings.siteManifestoRightBrandId);
      if (found) return found;
    }
    return (
      showcaseGridBrands.find((b) => b.id !== leftFloatingBrand?.id) ||
      showcaseGridBrands[1] ||
      null
    );
  }, [brands, settings.siteManifestoRightBrandId, showcaseGridBrands, leftFloatingBrand]);

  // Filtered brands for the in-page Vitrine modal
  const filteredModalBrands = useMemo(() => {
    const q = showcaseSearch.trim().toLowerCase();
    return brands.filter((b) => {
      const matchesCat =
        showcaseCategory === 'todas' ||
        b.categoryId === showcaseCategory ||
        (b.categoryName || '').toLowerCase() === showcaseCategory.toLowerCase();
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [
        b.brandName,
        b.ownerName,
        b.categoryName,
        b.city,
        b.servicesSummary,
        b.bio,
        ...(b.keywords || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [brands, showcaseCategory, showcaseSearch]);

  const activeEvents = events.filter((e) => e.active).slice(0, 3);

  const sortedArticles = useMemo(
    () =>
      [...articles].sort(
        (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0)
      ),
    [articles]
  );

  const largeAds = ads.filter((a) => a.size === 'grande');
  const mediumAds = ads.filter((a) => a.size === 'medio');
  const smallAds = ads.filter((a) => a.size === 'pequeno');

  const emptyMediumSlots = Math.max(0, 2 - mediumAds.length);
  const emptySmallSlots = Math.max(0, 3 - smallAds.length);

  const adContactWhatsapp = settings.joinQuestionnaireWhatsapp || settings.adminWhatsapp || '';
  const buildAdvertiseUrl = (sizeLabel: string) => {
    if (!adContactWhatsapp) return '';
    return buildWhatsAppUrl(
      adContactWhatsapp,
      `Olá! Vi o espaço publicitário ${sizeLabel} disponível no site ${settings.brandName || 'Damas em movimento'} e gostaria de saber como anunciar minha marca.`
    );
  };

  const showAssociado = settings.associadoEnabled !== false;
  const associadoCtaUrl = sanitizeExternalUrl(settings.associadoCtaUrl || '');

  // Founder (Jaqueline Neves Porfirio) — falls back cleanly to updated name & photo
  const showFounder = settings.founderEnabled !== false;
  const founderKicker = settings.founderKicker || DEFAULT_FOUNDER_CONTENT.kicker;
  const founderName =
    !settings.founderName || settings.founderName.trim() === 'Jaqueline'
      ? DEFAULT_FOUNDER_CONTENT.name
      : settings.founderName;
  const founderRole = settings.founderRole || DEFAULT_FOUNDER_CONTENT.role;
  const founderBio = settings.founderBio || DEFAULT_FOUNDER_CONTENT.bio;
  const founderQuote =
    settings.founderQuote !== undefined ? settings.founderQuote : DEFAULT_FOUNDER_CONTENT.quote;
  const founderImage = settings.founderImage || DEFAULT_FOUNDER_CONTENT.image;
  const founderInstagramUrl = buildInstagramUrl(settings.founderInstagram || '');
  const founderWhatsappUrl = settings.founderWhatsapp
    ? buildWhatsAppUrl(
        settings.founderWhatsapp,
        `Olá ${founderName}! Vim pelo site oficial do Damas em movimento e gostaria de falar com você.`
      )
    : '';

  // Partner (Pati - Easy Byz Creator) — falls back cleanly to updated name & photo
  const showPartner = settings.partnerEnabled !== false;
  const partnerLabel = settings.partnerLabel || DEFAULT_PARTNER_CONTENT.label;
  const partnerName =
    !settings.partnerName || settings.partnerName.trim() === 'Easy Byz Creator'
      ? DEFAULT_PARTNER_CONTENT.name
      : settings.partnerName;
  const partnerText = settings.partnerText || DEFAULT_PARTNER_CONTENT.text;
  const rawPartnerLogo = (settings.partnerLogo || '').trim();
  const partnerLogo =
    !rawPartnerLogo || rawPartnerLogo.includes('pati%20ebc.png')
      ? DEFAULT_PARTNER_CONTENT.logo
      : rawPartnerLogo;
  const partnerUrl = sanitizeExternalUrl(settings.partnerUrl || 'https://easybyzcreator.com');
  const partnerCtaLabel = settings.partnerCtaLabel || DEFAULT_PARTNER_CONTENT.ctaLabel;

  const displayTestimonials =
    testimonials.length > 0 ? testimonials : DEFAULT_SITE_TESTIMONIALS;

  const showFaq = settings.siteFaqEnabled !== false;
  const faqItems =
    settings.siteFaqItems && settings.siteFaqItems.length > 0
      ? settings.siteFaqItems.filter((item) => item.active !== false)
      : DEFAULT_SITE_FAQ_ITEMS;

  // Footer links & social channels
  const footerInstagramUrl = buildInstagramUrl(settings.instagramUrl || '');
  const footerWhatsappUrl = adContactWhatsapp
    ? buildWhatsAppUrl(
        adContactWhatsapp,
        `Olá! Vim pelo site oficial do ${settings.brandName || 'Damas em movimento'} e gostaria de saber mais.`
      )
    : '';
  const footerFacebookUrl = sanitizeExternalUrl(settings.siteFooterFacebookUrl || '');
  const footerYoutubeUrl = sanitizeExternalUrl(settings.siteFooterYoutubeUrl || '');
  const footerLinkedinUrl = sanitizeExternalUrl(settings.siteFooterLinkedinUrl || '');
  const footerTiktokUrl = buildTiktokUrl(settings.siteFooterTiktokUrl || '');
  const footerEmail = (settings.siteFooterEmail || '').trim();
  const footerCity = (settings.siteFooterCity || 'Cabreúva · SP & Região').trim();
  const footerDescription =
    (settings.siteFooterDescription || '').trim() ||
    'Comunidade feminina de negócios que conecta empreendedoras por meio da Vitrine Pública de Marcas, do Clube exclusivo e de encontros presenciais.';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const pillars = [
    {
      num: '01',
      icon: Store,
      title: 'Vitrine Pública de Marcas',
      desc: 'Cada participante tem sua marca apresentada com busca por nome, área e serviços, gerando novos clientes fora do grupo.',
    },
    {
      num: '02',
      icon: Sparkles,
      title: 'Divulgação Organizada',
      desc: 'Espaço exclusivo para que as empreendedoras da comunidade apresentem suas ofertas, novidades e diferenciais todos os dias.',
    },
    {
      num: '03',
      icon: HeartHandshake,
      title: 'Conexões & Indicações Reais',
      desc: 'Encontre em segundos quem faz o que você precisa dentro da comunidade e fortaleça negócios liderados por mulheres.',
    },
    {
      num: '04',
      icon: Calendar,
      title: 'Encontros & Eventos Presenciais',
      desc: 'Palestras, cafés de negócios e encontros durante o ano pensados para gerar parcerias reais e crescimento conjunto.',
    },
  ];

  // Reusable reveal animation props
  const revealUp = (delay = 0) => ({
    initial: prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.62, delay, ease: EASE_OUT_EXPO },
  });

  // Softened light-band surface: +10% extra background image visibility beneath crisp editorial typography
  const lightBandStyle: React.CSSProperties = {
    backgroundColor: 'rgba(249, 250, 247, 0.77)',
    backdropFilter: 'blur(1px)',
    WebkitBackdropFilter: 'blur(1px)',
    color: '#0C261A',
  };

  // Solid deep emerald band for commanding contrast and rhythm
  const deepGreenBandStyle: React.CSSProperties = {
    background: 'linear-gradient(155deg, #0A3722 0%, #0E4B2D 52%, #082D1C 100%)',
    color: '#FFFFFF',
  };

  return (
    <div className="flex-grow flex flex-col w-full overflow-x-clip">
      {/* ==================== HEADER / VIDEO HERO — 100% INTACTO ==================== */}
      <OfficialSiteHero
        settings={settings}
        theme={theme}
        brands={brands}
        onNavigate={onNavigate}
        onOpenPreReg={() => setPreRegOpen(true)}
      />

      {/* ==================== FAIXA 1 (CLARA SUAVIZADA): MANIFESTO EDITORIAL ==================== */}
      <section
        id="sobre"
        ref={manifestoRef}
        className="relative z-10 w-full pt-24 sm:pt-28 lg:pt-20 pb-16 sm:pb-24 scroll-mt-8"
        style={lightBandStyle}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          {/* Configurable floating brand showcase frames on desktop (scroll parallax + clickable!) */}
          {leftFloatingBrand && (
            <motion.button
              type="button"
              style={{ y: floatLeftY }}
              onClick={() => setSelectedBrand(leftFloatingBrand)}
              title={`Conhecer ${leftFloatingBrand.brandName}`}
              className="hidden xl:flex flex-col items-center justify-center absolute -left-2 top-6 w-32 rounded-3xl bg-white p-2.5 shadow-[0_18px_40px_rgba(11,59,36,0.12)] border border-[#0C261A]/10 -rotate-6 cursor-pointer transition-transform hover:scale-105"
            >
              <div className="w-full aspect-square rounded-2xl overflow-hidden bg-white">
                <img
                  src={leftFloatingBrand.logo || '/icon-512.png'}
                  alt={leftFloatingBrand.brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="mt-1.5 text-[10px] font-bold text-[#0C261A] truncate max-w-full px-1">
                {leftFloatingBrand.brandName}
              </span>
            </motion.button>
          )}

          {rightFloatingBrand && (
            <motion.button
              type="button"
              style={{ y: floatRightY }}
              onClick={() => setSelectedBrand(rightFloatingBrand)}
              title={`Conhecer ${rightFloatingBrand.brandName}`}
              className="hidden xl:flex flex-col items-center justify-center absolute -right-2 bottom-2 w-32 rounded-3xl bg-white p-2.5 shadow-[0_18px_40px_rgba(11,59,36,0.12)] border border-[#0C261A]/10 rotate-6 cursor-pointer transition-transform hover:scale-105"
            >
              <div className="w-full aspect-square rounded-2xl overflow-hidden bg-white">
                <img
                  src={rightFloatingBrand.logo || '/icon-512.png'}
                  alt={rightFloatingBrand.brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="mt-1.5 text-[10px] font-bold text-[#0C261A] truncate max-w-full px-1">
                {rightFloatingBrand.brandName}
              </span>
            </motion.button>
          )}

          <motion.div
            {...revealUp(0)}
            className="max-w-3xl mx-auto text-center space-y-5"
          >
            <p className="text-xs font-bold tracking-[0.22em] uppercase text-[#15803D]">
              A Comunidade · Propósito em Movimento
            </p>
            <h2
              className="text-3xl sm:text-4xl lg:text-[2.85rem] font-serif font-bold leading-[1.12] tracking-tight text-[#0C261A]"
              style={{ textWrap: 'balance', color: '#0C261A' }}
            >
              {settings.siteAboutTitle ||
                'Muito além de um grupo: uma vitrine viva de negócios femininos'}
            </h2>
            <p className="text-sm sm:text-base lg:text-[1.05rem] leading-relaxed text-[#354E41] max-w-2xl mx-auto">
              {settings.siteAboutText ||
                'Aqui você conhece quem está por trás de cada marca, encontra profissionais de confiança para contratar ou indicar, acompanha oportunidades exclusivas e participa de encontros pensados para fortalecer o empreendedorismo feminino.'}
            </p>

            {/* Interactive CTA + Overlapping Real Brand Avatars */}
            <div className="pt-3 flex flex-col items-center gap-4">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('vitrine')}
                  className="min-h-[46px] px-7 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#0B3B24] text-white hover:bg-[#115535] transition-all shadow-lg flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Explorar Vitrine Pública</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setPreRegOpen(true)}
                  className="min-h-[46px] px-7 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] transition-all shadow-md flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Quero Fazer Parte</span>
                  <ArrowUpRight size={15} />
                </button>
              </div>

              {showcaseGridBrands.length > 0 && (
                <div className="flex items-center gap-3 pt-1">
                  <div className="flex -space-x-2.5">
                    {showcaseGridBrands.slice(0, 5).map((b) => (
                      <img
                        key={b.id}
                        src={b.logo || '/icon-512.png'}
                        alt={b.brandName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border-2 border-white bg-white shadow-sm"
                      />
                    ))}
                  </div>
                  <p className="text-xs font-semibold text-[#2E4A3B]">
                    {settings.siteMembersCountLabel || '+300 empreendedoras em movimento'}
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== FAIXA DINÂMICA INCLINADA (ROLANDO CONTINUAMENTE!) ==================== */}
      <div
        className="relative z-20 w-full py-4 sm:py-5 overflow-hidden bg-[#25D366] border-y border-[#0B3B24]/15 shadow-lg -my-2 select-none"
        style={{ transform: 'rotate(-1.2deg) scale(1.04)' }}
        aria-hidden="true"
      >
        <div className="overflow-hidden w-full">
          <motion.div
            className="flex w-max items-center will-change-transform"
            animate={{ x: ['0%', '-50%'] }}
            transition={{
              repeat: Infinity,
              repeatType: 'loop',
              duration: 24,
              ease: 'linear',
            }}
          >
            {[0, 1].map((half) => (
              <div key={half} className="flex items-center shrink-0">
                {[0, 1].map((rep) => (
                  <div key={`${half}-${rep}`} className="flex items-center gap-8 pr-8 shrink-0">
                    {RIBBON_PHRASES.map((phrase, idx) => (
                      <span
                        key={`${half}-${rep}-${idx}`}
                        className="inline-flex items-center gap-8 text-sm sm:text-base font-serif font-bold uppercase tracking-[0.12em] text-[#072616] whitespace-nowrap"
                      >
                        <span>{phrase}</span>
                        <span className="text-[#0B3B24]/55 text-xs">✦</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* ==================== FAIXA 2 (VERDE PROFUNDO CHAPADO): PILARES NUMERADOS ==================== */}
      <section className="relative z-10 w-full py-20 sm:py-24" style={deepGreenBandStyle}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          <motion.div
            {...revealUp(0)}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6"
          >
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#4ADE80]">
                Ecossistema de Autoridade
              </p>
              <h2
                className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-white"
                style={{ color: '#FFFFFF', textWrap: 'balance' }}
              >
                {settings.sitePillarsTitle || 'Tudo o que movimenta o seu negócio aqui dentro'}
              </h2>
            </div>
            <p className="text-sm text-emerald-100/85 max-w-md leading-relaxed">
              Quatro pilares pensados para transformar networking em visibilidade contínua, indicações qualificadas e parcerias que duram.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  {...revealUp(idx * 0.08)}
                  className="group rounded-[1.75rem] bg-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_18px_40px_rgba(0,0,0,0.22)] transition-transform duration-300 hover:-translate-y-1.5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold tracking-widest text-[#15803D] tabular-nums">
                        {pillar.num}
                      </span>
                      <div className="w-11 h-11 rounded-2xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center transition-colors duration-300 group-hover:bg-[#15803D] group-hover:text-white">
                        <Icon size={20} />
                      </div>
                    </div>
                    <h3
                      className="font-serif font-bold text-xl leading-snug text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-[13.5px] leading-relaxed text-[#3D5549]">
                      {pillar.desc}
                    </p>
                  </div>
                  <div className="h-[1px] w-full bg-[#0C261A]/10" />
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== FAIXA 3 (CLARA SUAVIZADA): VITRINE DE LOGOS (ATÉ 12 EM 2 LINHAS) + ANÚNCIO GRANDE ==================== */}
      <section id="vitrine-site" className="relative z-10 w-full py-20 sm:py-24 scroll-mt-8" style={lightBandStyle}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
          {/* 12 Commercialized Logo Highlight Slots (2 rows x 6 cols) + In-Page Vitrine Modal button */}
          <div className="space-y-9">
            <motion.div
              {...revealUp(0)}
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#15803D]">
                  Vitrine da Comunidade · 12 Espaços em Destaque
                </p>
                <h2
                  className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-[#0C261A]"
                  style={{ color: '#0C261A', textWrap: 'balance' }}
                >
                  Marcas reais que fazem o movimento acontecer
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowcaseSearch('');
                  setShowcaseCategory('todas');
                  setShowcaseModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#0B3B24]/25 text-xs font-extrabold uppercase tracking-wider text-[#0B3B24] hover:bg-[#0B3B24] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Ver todas na Vitrine</span>
                <ArrowRight size={14} />
              </button>
            </motion.div>

            {/* 2 rows x 6 columns on desktop — exact slot positions 01..12 */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {siteLogoHighlightSlots.map((slot, idx) => {
                if (slot.isFilled) {
                  const filledInner = (
                    <div className="aspect-square rounded-2xl overflow-hidden bg-white flex items-center justify-center p-1">
                      {slot.logo ? (
                        <img
                          src={slot.logo}
                          alt={slot.name || `Marca em destaque ${slot.labelIndex}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <span className="font-serif font-bold text-sm text-center text-[#0C261A] px-2 leading-snug">
                          {slot.name}
                        </span>
                      )}
                    </div>
                  );

                  if (slot.url) {
                    return (
                      <motion.a
                        key={slot.id}
                        href={slot.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        {...revealUp(idx * 0.03)}
                        title={slot.name || `Anunciante ${slot.labelIndex}`}
                        aria-label={`Acessar marca ${slot.name || slot.labelIndex}`}
                        className="group block rounded-3xl bg-white border border-[#0C261A]/10 p-2.5 sm:p-3 cursor-pointer shadow-sm hover:shadow-xl hover:border-[#15803D]/45 transition-all duration-300 hover:-translate-y-1.5"
                      >
                        {filledInner}
                      </motion.a>
                    );
                  }

                  if (slot.matchedBrand) {
                    return (
                      <motion.button
                        key={slot.id}
                        type="button"
                        {...revealUp(idx * 0.03)}
                        onClick={() => setSelectedBrand(slot.matchedBrand!)}
                        title={slot.name}
                        aria-label={`Ver informações da marca ${slot.name}`}
                        className="group rounded-3xl bg-white border border-[#0C261A]/10 p-2.5 sm:p-3 cursor-pointer shadow-sm hover:shadow-xl hover:border-[#15803D]/45 transition-all duration-300 hover:-translate-y-1.5"
                      >
                        {filledInner}
                      </motion.button>
                    );
                  }

                  return (
                    <motion.div
                      key={slot.id}
                      {...revealUp(idx * 0.03)}
                      title={slot.name || `Anunciante ${slot.labelIndex}`}
                      className="group rounded-3xl bg-white border border-[#0C261A]/10 p-2.5 sm:p-3 shadow-sm"
                    >
                      {filledInner}
                    </motion.div>
                  );
                }

                // Empty commercialized slot — styled like the larger ad placeholder below
                const advertiseUrl = buildAdvertiseUrl(
                  `LOGO EM DESTAQUE (Espaço ${slot.labelIndex})`
                );
                const emptyCardInner = (
                  <div className="aspect-square rounded-2xl flex flex-col items-center justify-center text-center gap-2 px-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#15803D] tabular-nums">
                      Espaço {slot.labelIndex}
                    </span>
                    <p
                      className="font-serif font-bold text-[15px] sm:text-base leading-tight text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      Sua marca pode estar aqui
                    </p>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25D366]/18 text-[#0B3B24] group-hover:bg-[#25D366] group-hover:text-white text-[9.5px] font-extrabold uppercase tracking-wider transition-colors whitespace-nowrap">
                      {advertiseUrl ? (
                        <WhatsAppIcon size={11} className="shrink-0" />
                      ) : (
                        <Megaphone size={11} className="shrink-0" />
                      )}
                      <span>Anunciar</span>
                    </span>
                  </div>
                );

                return advertiseUrl ? (
                  <motion.a
                    key={slot.id}
                    href={advertiseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    {...revealUp(idx * 0.03)}
                    title={`Quero anunciar no Espaço ${slot.labelIndex}`}
                    aria-label={`Sua marca pode estar aqui — anunciar no Espaço ${slot.labelIndex}`}
                    className="group block rounded-3xl bg-white/95 border-2 border-dashed border-[#15803D]/35 hover:border-[#15803D] hover:bg-[#F2FAF5] p-2.5 sm:p-3 shadow-xs hover:shadow-md transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                  >
                    {emptyCardInner}
                  </motion.a>
                ) : (
                  <motion.button
                    key={slot.id}
                    type="button"
                    onClick={() => setPreRegOpen(true)}
                    {...revealUp(idx * 0.03)}
                    title={`Quero anunciar no Espaço ${slot.labelIndex}`}
                    className="group rounded-3xl bg-white/95 border-2 border-dashed border-[#15803D]/35 hover:border-[#15803D] hover:bg-[#F2FAF5] p-2.5 sm:p-3 shadow-xs hover:shadow-md transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                  >
                    {emptyCardInner}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FAIXA EXCLUSIVA: ESPAÇO PUBLICITÁRIO GRANDE (G) COM FUNDO PRÓPRIO ==================== */}
      <section
        id="anuncio-grande"
        className="relative z-10 w-full py-12 sm:py-16 border-y-2 border-[#0B3B24]/20 scroll-mt-8"
        style={{
          background: 'linear-gradient(135deg, #CBE5D6 0%, #E1F1E7 50%, #C4E0CF 100%)',
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] flex items-center gap-2 text-[#0B3B24]">
            <Megaphone size={14} className="text-[#15803D]" />
            <span>Parceiro / Anunciante · Espaço Prime</span>
          </p>

            {largeAds.length > 0 ? (
              <div className="space-y-5">
                {largeAds.map((ad) => (
                  <motion.div
                    key={ad.id}
                    {...revealUp(0)}
                    className="rounded-[2rem] border-2 border-[#4ADE80]/55 overflow-hidden shadow-[0_20px_50px_rgba(7,42,25,0.28)] grid grid-cols-1 md:grid-cols-12 text-white"
                    style={{ background: 'linear-gradient(145deg, #0D472B 0%, #072A19 100%)' }}
                  >
                    {ad.image && (
                      <div
                        onClick={() => setSelectedAd(ad)}
                        className="md:col-span-6 min-h-[220px] sm:min-h-[280px] bg-white/5 overflow-hidden cursor-pointer group border-b md:border-b-0 md:border-r border-white/15"
                      >
                        <img
                          src={ad.image}
                          alt={ad.advertiserName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div
                      className={`${ad.image ? 'md:col-span-6' : 'md:col-span-12'} p-6 sm:p-9 flex flex-col justify-center gap-4`}
                    >
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#4ADE80]">
                        Patrocinador Prime · Destaque Exclusivo
                      </p>
                      <h3
                        onClick={() => setSelectedAd(ad)}
                        className="font-serif font-bold text-2xl sm:text-3xl leading-snug text-white hover:text-[#86EFAC] transition-colors cursor-pointer"
                        style={{ color: '#FFFFFF' }}
                      >
                        {ad.advertiserName}
                      </h3>
                      {ad.description && (
                        <p className="text-sm sm:text-base leading-relaxed line-clamp-3 text-[#D1E7DB]">
                          {ad.description}
                        </p>
                      )}
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                        {ad.ctaUrl && (
                          <a
                            href={ad.ctaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap"
                          >
                            <span>{ad.ctaLabel || 'Saiba Mais'}</span>
                            <ExternalLink size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedAd(ad)}
                          className="text-xs font-semibold text-[#86EFAC] hover:text-white hover:underline cursor-pointer transition-colors"
                        >
                          + detalhes
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                {...revealUp(0)}
                className="rounded-[2rem] border-2 border-dashed border-[#4ADE80]/65 p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_20px_50px_rgba(7,42,25,0.25)] text-white"
                style={{ background: 'linear-gradient(145deg, #0D472B 0%, #072A19 100%)' }}
              >
                <div className="space-y-2.5 text-center md:text-left max-w-2xl">
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#4ADE80]">
                    Espaço Prime · Tamanho Grande (G) · Banner Principal Exclusivo
                  </p>
                  <h3
                    className="font-serif font-bold text-2xl sm:text-3xl leading-snug text-white"
                    style={{ color: '#FFFFFF' }}
                  >
                    Sua marca em destaque máximo para toda a comunidade
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#D1E7DB]">
                    Espaço nobre logo abaixo dos 12 destaques da Vitrine, com fundo exclusivo de alta visibilidade, banner amplo, descrição completa e botão direto para seu WhatsApp, Instagram ou site.
                  </p>
                </div>

                {buildAdvertiseUrl('GRANDE (G) · ESPAÇO PRIME') ? (
                  <a
                    href={buildAdvertiseUrl('GRANDE (G) · ESPAÇO PRIME')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] shadow-lg transition-transform hover:scale-[1.02] whitespace-nowrap"
                  >
                    <WhatsAppIcon size={17} className="text-[#072616]" />
                    <span>Quero Anunciar Aqui</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPreRegOpen(true)}
                    className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    <Megaphone size={15} />
                    <span>Quero Anunciar Aqui</span>
                  </button>
                )}
              </motion.div>
            )}
        </div>
      </section>

      {/* ==================== FAIXA 4 (VERDE PROFUNDO CHAPADO): JORNADA 01-04 + ASSOCIADO DAMAS ==================== */}
      <section className="relative z-10 w-full py-20 sm:py-24" style={deepGreenBandStyle}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
          {/* 4-Step Visual Journey Cards */}
          <div className="space-y-10">
            <motion.div {...revealUp(0)} className="max-w-2xl space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#4ADE80]">
                Como Funciona
              </p>
              <h2
                className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-white"
                style={{ color: '#FFFFFF', textWrap: 'balance' }}
              >
                Da primeira conversa ao crescimento contínuo da sua marca
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {JOURNEY_STEPS.map((step, idx) => {
                const cardClasses =
                  step.tone === 'light'
                    ? 'bg-[#EEF5F0] text-[#0C261A] border border-white/40'
                    : step.tone === 'white'
                      ? 'bg-white text-[#0C261A] border border-white'
                      : step.tone === 'emerald'
                        ? 'bg-[#25D366] text-[#062415] border border-[#4ADE80]/50'
                        : 'bg-[#062315] text-white border border-white/15';

                const numColor =
                  step.tone === 'deep'
                    ? 'text-[#4ADE80]'
                    : step.tone === 'emerald'
                      ? 'text-[#062415]/80'
                      : 'text-[#15803D]';

                const descColor =
                  step.tone === 'deep'
                    ? 'text-emerald-100/85'
                    : step.tone === 'emerald'
                      ? 'text-[#062415]/85'
                      : 'text-[#3B5246]';

                return (
                  <motion.div
                    key={step.num}
                    {...revealUp(idx * 0.09)}
                    className={`rounded-[1.75rem] p-6 sm:p-7 flex flex-col justify-between min-h-[250px] shadow-xl transition-transform duration-300 hover:-translate-y-1.5 ${cardClasses}`}
                  >
                    <span className={`text-3xl sm:text-4xl font-serif font-bold tabular-nums ${numColor}`}>
                      {step.num}
                    </span>
                    <div className="space-y-2.5 pt-8">
                      <h3
                        className="font-serif font-bold text-xl leading-snug"
                        style={{ color: step.tone === 'deep' ? '#FFFFFF' : '#062415' }}
                      >
                        {step.title}
                      </h3>
                      <p className={`text-xs sm:text-[13px] leading-relaxed ${descColor}`}>
                        {step.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* ==================== PROJETO ASSOCIADO DAMAS ==================== */}
          {showAssociado && (
            <motion.div
              id="associado"
              {...revealUp(0.05)}
              className="rounded-[2rem] bg-white p-6 sm:p-8 shadow-2xl space-y-5 scroll-mt-8 text-[#0C261A]"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="max-w-3xl space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] flex items-center gap-1.5 text-[#15803D]">
                    <Handshake size={14} />
                    <span>{settings.associadoBadge || 'Clube de Benefícios & Parcerias'}</span>
                  </p>
                  <h2
                    className="text-2xl sm:text-3xl font-serif font-bold leading-snug text-[#0C261A]"
                    style={{ color: '#0C261A' }}
                  >
                    {settings.associadoTitle || 'Projeto Associado Damas'}
                  </h2>
                  <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line text-[#3E574A]">
                    {settings.associadoIntro ||
                      'O Projeto Associado Damas conecta empreendedoras, clientes e marcas parceiras em uma rede de benefícios exclusivos, descontos diferenciados e fortalecimento mútuo.'}
                  </p>
                </div>

                <div className="shrink-0">
                  {associadoCtaUrl ? (
                    <a
                      href={associadoCtaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] shadow-md transition-transform hover:scale-[1.02] whitespace-nowrap"
                    >
                      <span>{settings.associadoCtaLabel || 'Quero saber mais'}</span>
                      <ExternalLink size={14} />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreRegOpen(true)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] shadow-md cursor-pointer transition-transform hover:scale-[1.02] whitespace-nowrap"
                    >
                      <span>{settings.associadoCtaLabel || 'Quero saber mais'}</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#F4F8F5] border border-[#0B3B24]/10 p-4 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#0B3B24] text-white flex items-center justify-center shrink-0">
                      <Award size={16} />
                    </div>
                    <h3
                      className="font-serif font-bold text-base sm:text-lg leading-tight text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      {settings.associadoSupplierTitle || 'Como ser Fornecedor Parceiro'}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line text-[#3E574A]">
                    {settings.associadoSupplierText ||
                      'Prestadoras de serviços e marcas de produtos podem participar como fornecedoras oficiais oferecendo benefícios extras reais — como descontos expressivos, bônus ou diferenciais exclusivos no atendimento para quem faz parte da comunidade.'}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F4F8F5] border border-[#0B3B24]/10 p-4 sm:p-5 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#0B3B24] text-white flex items-center justify-center shrink-0">
                      <Users size={16} />
                    </div>
                    <h3
                      className="font-serif font-bold text-base sm:text-lg leading-tight text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      {settings.associadoMemberTitle || 'Como ser Associado Damas'}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line text-[#3E574A]">
                    {settings.associadoMemberText ||
                      'Associadas têm acesso direto às vantagens negociadas com nossos fornecedores parceiros, indicações qualificadas, eventos exclusivos e visibilidade contínua dentro da comunidade Damas em movimento.'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== SELO DAMAS DE EXCELÊNCIA ==================== */}
          <motion.div
            id="selo-excelencia"
            {...revealUp(0.06)}
            className="rounded-[2rem] bg-[#FAFDFB] border-2 border-[#4ADE80]/35 p-6 sm:p-9 shadow-2xl scroll-mt-8 text-[#0C261A]"
          >
            <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-9">
              <div className="w-36 h-36 sm:w-44 sm:h-44 shrink-0 rounded-3xl bg-white border-2 border-[#0B3B24]/15 shadow-md p-3 flex items-center justify-center">
                <img
                  src={DEFAULT_EXCELLENCE_SEAL_IMAGE}
                  alt={DEFAULT_EXCELLENCE_SEAL_CONTENT.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex-1 text-center md:text-left space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] inline-flex items-center gap-1.5 text-[#15803D]">
                  <ShieldCheck size={15} />
                  <span>{DEFAULT_EXCELLENCE_SEAL_CONTENT.kicker}</span>
                </p>
                <h2
                  className="text-2xl sm:text-3xl font-serif font-bold leading-tight text-[#0C261A]"
                  style={{ color: '#0C261A' }}
                >
                  {DEFAULT_EXCELLENCE_SEAL_CONTENT.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[#3E574A]">
                  {DEFAULT_EXCELLENCE_SEAL_CONTENT.fullDescription}
                </p>
                <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('vitrine')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#0B3B24] hover:bg-[#115535] text-white shadow-md transition-transform hover:scale-[1.02] cursor-pointer whitespace-nowrap"
                  >
                    <Store size={14} className="text-[#4ADE80]" />
                    <span>Ver Marcas na Vitrine</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== FAIXA 5A (CLARA SUAVIZADA): ANÚNCIOS MÉDIOS ==================== */}
      <section className="relative z-10 w-full py-16 sm:py-20" style={lightBandStyle}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Anúncios Médios (2 por linha) */}
          <div id="anuncios-medios" className="space-y-5 scroll-mt-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] flex items-center gap-2 text-[#15803D]">
              <Megaphone size={14} />
              <span>Parceiro / Anunciante</span>
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {mediumAds.map((ad) => (
                <motion.div
                  key={ad.id}
                  {...revealUp(0)}
                  className="rounded-3xl bg-white border border-[#0C261A]/10 overflow-hidden shadow-md flex flex-col"
                >
                  {ad.image && (
                    <div
                      onClick={() => setSelectedAd(ad)}
                      className="h-52 w-full overflow-hidden bg-stone-100 cursor-pointer group"
                    >
                      <img
                        src={ad.image}
                        alt={ad.advertiserName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  )}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-[#15803D]">
                        Anúncio Parceiro
                      </p>
                      <h3
                        onClick={() => setSelectedAd(ad)}
                        className="font-serif font-bold text-xl leading-snug text-[#0C261A] hover:text-[#15803D] transition-colors cursor-pointer"
                        style={{ color: '#0C261A' }}
                      >
                        {ad.advertiserName}
                      </h3>
                      {ad.description && (
                        <p className="text-xs sm:text-sm leading-relaxed line-clamp-3 text-[#425B4E]">
                          {ad.description}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2">
                      {ad.ctaUrl && (
                        <a
                          href={ad.ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider bg-[#0B3B24] text-white hover:bg-[#115535] flex items-center justify-center gap-2 shadow-sm transition-colors"
                        >
                          <span>{ad.ctaLabel || 'Saiba Mais'}</span>
                          <ExternalLink size={14} />
                        </a>
                      )}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedAd(ad)}
                          className="text-[11px] font-semibold text-[#15803D]/80 hover:text-[#0B3B24] hover:underline cursor-pointer transition-colors"
                        >
                          + detalhes
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}

              {Array.from({ length: emptyMediumSlots }).map((_, idx) => (
                <motion.div
                  key={`empty-medio-${idx}`}
                  {...revealUp(idx * 0.08)}
                  className="rounded-3xl bg-white border-2 border-dashed border-[#15803D]/35 p-6 flex flex-col justify-between gap-4 min-h-[210px]"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#15803D]">
                      Espaço Aberto · Tamanho Médio (M)
                    </p>
                    <h3
                      className="font-serif font-bold text-xl leading-snug text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      Anuncie sua marca neste espaço em destaque
                    </h3>
                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#435D50]">
                      Card amplo em 2 colunas com imagem, descrição da sua oferta e botão direto para o seu WhatsApp ou site.
                    </p>
                  </div>
                  {buildAdvertiseUrl('MÉDIO (M)') ? (
                    <a
                      href={buildAdvertiseUrl('MÉDIO (M)')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-white hover:bg-[#1ebe5d] flex items-center justify-center gap-2 shadow-sm transition-colors"
                    >
                      <WhatsAppIcon size={16} className="text-white" />
                      <span>Quero Anunciar Neste Espaço</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreRegOpen(true)}
                      className="w-full py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Megaphone size={14} />
                      <span>Quero Anunciar Neste Espaço</span>
                    </button>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FAIXA 5B (VERDE PROFUNDO): ENTREVISTAS & MATÉRIAS ==================== */}
      {articles.length > 0 && (
        <section
          id="materias"
          className="relative z-10 w-full py-20 sm:py-24 scroll-mt-8"
          style={deepGreenBandStyle}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <motion.div {...revealUp(0)} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.22em] flex items-center gap-2 text-[#4ADE80]">
                <Newspaper size={14} />
                <span>Conteúdo Editorial & Histórias</span>
              </p>
              <h2
                className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-white"
                style={{ color: '#FFFFFF' }}
              >
                Entrevistas & Matérias
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedArticles.map((art, idx) => (
                <motion.article
                  key={art.id}
                  {...revealUp(idx * 0.07)}
                  onClick={() => setReadingArticle(art)}
                  className="group rounded-[1.75rem] bg-white border border-white/15 overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1.5 flex flex-col cursor-pointer"
                >
                    {art.coverImage && (
                      <div className="h-52 w-full overflow-hidden bg-stone-100">
                        <img
                          src={art.coverImage}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs text-[#4B6357]">
                          <span className="font-bold text-[#15803D]">
                            {art.category || 'Matéria'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{art.publishedAtBr}</span>
                        </div>
                        <h3
                          className="font-serif font-bold text-xl leading-snug text-[#0C261A] group-hover:text-[#15803D] transition-colors"
                          style={{ color: '#0C261A' }}
                        >
                          {art.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] leading-relaxed line-clamp-3 text-[#435D50]">
                          {art.subtitle || art.content}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReadingArticle(art);
                        }}
                        className="w-full py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#0B3B24] text-white hover:bg-[#115535] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <BookOpen size={14} />
                        <span>Ler matéria completa</span>
                      </button>
                    </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== FAIXA 5C (CLARA SUAVIZADA OU SÁLVIA SE NÃO HOUVER MATÉRIAS): ANÚNCIOS PEQUENOS ==================== */}
      <section
        className={`relative z-10 w-full py-16 sm:py-20 ${articles.length === 0 ? 'border-y border-[#0B3B24]/12' : ''}`}
        style={
          articles.length === 0
            ? { backgroundColor: '#E5EFE9', color: '#0C261A' }
            : lightBandStyle
        }
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Anúncios Pequenos (3 por linha) */}
          <div id="anuncios-pequenos" className="space-y-5 scroll-mt-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] flex items-center gap-2 text-[#15803D]">
              <Megaphone size={14} />
              <span>Parceiro / Anunciante</span>
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {smallAds.map((ad) => (
                <div
                  key={ad.id}
                  className="rounded-2xl bg-white border border-[#0C261A]/10 overflow-hidden shadow-sm flex flex-col"
                >
                  {ad.image && (
                    <div
                      onClick={() => setSelectedAd(ad)}
                      className="h-36 w-full overflow-hidden bg-stone-100 cursor-pointer group"
                    >
                      <img
                        src={ad.image}
                        alt={ad.advertiserName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#15803D]">
                        Parceiro
                      </p>
                      <h4
                        onClick={() => setSelectedAd(ad)}
                        className="font-serif font-bold text-base leading-snug text-[#0C261A] hover:text-[#15803D] transition-colors cursor-pointer"
                        style={{ color: '#0C261A' }}
                      >
                        {ad.advertiserName}
                      </h4>
                      {ad.description && (
                        <p className="text-xs line-clamp-3 leading-relaxed text-[#435D50]">
                          {ad.description}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {ad.ctaUrl && (
                        <a
                          href={ad.ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-[#0B3B24] text-white hover:bg-[#115535] flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <span>{ad.ctaLabel || 'Saiba Mais'}</span>
                          <ExternalLink size={12} />
                        </a>
                      )}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedAd(ad)}
                          className="text-[11px] font-semibold text-[#15803D]/80 hover:text-[#0B3B24] hover:underline cursor-pointer transition-colors"
                        >
                          + detalhes
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {Array.from({ length: emptySmallSlots }).map((_, idx) => (
                <div
                  key={`empty-pequeno-${idx}`}
                  className="rounded-2xl bg-white border-2 border-dashed border-[#15803D]/30 p-5 flex flex-col justify-between gap-3 min-h-[170px]"
                >
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-[#15803D]">
                      Espaço Aberto · Pequeno (P)
                    </p>
                    <h4
                      className="font-serif font-bold text-base leading-snug text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      Espaço disponível para anunciante
                    </h4>
                    <p className="text-xs leading-relaxed text-[#435D50]">
                      Card compacto com foto/logo, descrição breve e link direto para sua marca.
                    </p>
                  </div>
                  {buildAdvertiseUrl('PEQUENO (P)') ? (
                    <a
                      href={buildAdvertiseUrl('PEQUENO (P)')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-[#25D366] text-white hover:bg-[#1ebe5d] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <WhatsAppIcon size={14} className="text-white" />
                      <span>Anunciar Aqui</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreRegOpen(true)}
                      className="w-full py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Megaphone size={12} />
                      <span>Anunciar Aqui</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FAIXA 6A (VERDE PROFUNDO CHAPADO): DEPOIMENTOS (VOZES DA COMUNIDADE) ==================== */}
      <section className="relative z-10 w-full py-20 sm:py-24" style={deepGreenBandStyle}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          {/* Depoimentos */}
          <div id="depoimentos" className="space-y-10 scroll-mt-8">
            <motion.div
              {...revealUp(0)}
              className="text-center max-w-2xl mx-auto space-y-3"
            >
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#4ADE80]">
                Vozes da Comunidade
              </p>
              <h2
                className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-white"
                style={{ color: '#FFFFFF', textWrap: 'balance' }}
              >
                Quem vive o movimento compartilha o resultado
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {displayTestimonials.slice(0, 6).map((dep, idx) => (
                <motion.figure
                  key={dep.id}
                  {...revealUp(idx * 0.08)}
                  className="rounded-[1.75rem] bg-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_18px_40px_rgba(0,0,0,0.22)]"
                >
                  <div className="space-y-4">
                    <div className="w-9 h-9 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center">
                      <Quote size={17} />
                    </div>
                    <blockquote className="text-sm leading-relaxed text-[#22392D]">
                      &ldquo;{dep.quote}&rdquo;
                    </blockquote>
                  </div>

                  <figcaption className="pt-4 border-t border-[#0C261A]/10 flex items-center gap-3">
                    {dep.avatar ? (
                      <img
                        src={dep.avatar}
                        alt={dep.authorName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-11 h-11 rounded-full object-cover border border-[#0C261A]/10 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#0B3B24] text-white font-serif font-bold text-sm flex items-center justify-center shrink-0">
                        {dep.authorName.trim().slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-serif font-bold text-sm text-[#0C261A] truncate">
                        {dep.authorName}
                      </p>
                      {dep.brandName && (
                        <p className="text-xs text-[#4A6356] truncate">{dep.brandName}</p>
                      )}
                    </div>
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FAIXA 6B (SÁLVIA EDITORIAL): PRÓXIMOS ENCONTROS & EVENTOS ==================== */}
      {activeEvents.length > 0 && (
        <section
          id="encontros"
          className="relative z-10 w-full py-20 sm:py-24 border-y border-[#0B3B24]/12 scroll-mt-8"
          style={{
            backgroundColor: '#E5EFE9',
            color: '#0C261A',
          }}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <motion.div {...revealUp(0)} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#15803D]">
                Agenda da Comunidade
              </p>
              <h2
                className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-[#0C261A]"
                style={{ color: '#0C261A' }}
              >
                Próximos Encontros & Eventos
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {activeEvents.map((ev, idx) => (
                <motion.div
                  key={ev.id}
                  {...revealUp(idx * 0.08)}
                  onClick={() => setSelectedEvent(ev)}
                  className="group rounded-[1.75rem] bg-white border border-[#0C261A]/10 overflow-hidden shadow-[0_14px_34px_rgba(11,59,36,0.08)] flex flex-col cursor-pointer transition-transform duration-300 hover:-translate-y-1.5"
                >
                  {ev.image && (
                    <div className="aspect-square max-h-56 w-full overflow-hidden bg-stone-100">
                      <img
                        src={ev.image}
                        alt={ev.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#15803D] tabular-nums">
                          {ev.dateBr} {ev.timeBr ? `· ${ev.timeBr}` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(ev);
                          }}
                          className="text-[11px] font-semibold text-[#4A6356] hover:text-[#15803D] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          + detalhes
                        </button>
                      </div>
                      <h3
                        className="font-serif font-bold text-xl text-[#0C261A] leading-snug"
                        style={{ color: '#0C261A' }}
                      >
                        {ev.title}
                      </h3>
                      {ev.location && (
                        <p className="text-xs flex items-center gap-1.5 text-[#476053]">
                          <MapPin size={13} className="text-[#15803D] shrink-0" />
                          <span>{ev.location}</span>
                        </p>
                      )}
                      <p className="text-xs line-clamp-3 leading-relaxed text-[#435D50]">
                        {ev.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreRegOpen(true);
                      }}
                      className="w-full py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] cursor-pointer transition-colors"
                    >
                      Quero Participar da Comunidade
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== FAIXA 7 (CLARA SUAVIZADA): IDEALIZADORA (JAQUELINE) + PATI - EASY BYZ CREATOR ==================== */}
      {(showFounder || showPartner) && (
        <section
          id="idealizadora"
          className="relative z-10 w-full py-20 sm:py-24 scroll-mt-8"
          style={lightBandStyle}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            {showFounder && (
              <motion.div
                {...revealUp(0)}
                className="rounded-[2.25rem] bg-white border border-[#0C261A]/10 p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_rgba(11,59,36,0.08)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
              >
                {/* Founder Portrait Frame */}
                <div className="lg:col-span-5 flex justify-center">
                  <div className="relative w-full max-w-[340px]">
                    <div
                      className="absolute -inset-3 rounded-[2.2rem] bg-[#25D366]/18 -rotate-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <div className="relative aspect-[4/5] w-full rounded-[2rem] overflow-hidden border-4 border-white shadow-xl bg-[#0B3B24]">
                      <img
                        src={founderImage}
                        alt={founderName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                </div>

                {/* Founder Story */}
                <div className="lg:col-span-7 space-y-5 text-left">
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#15803D]">
                      {founderKicker}
                    </p>
                    <h2
                      className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-[#0C261A]"
                      style={{ color: '#0C261A' }}
                    >
                      {founderName}
                    </h2>
                    <p className="text-sm font-semibold text-[#476053]">{founderRole}</p>
                  </div>

                  <p className="text-sm sm:text-[15.5px] leading-relaxed whitespace-pre-line text-[#2F473B]">
                    {founderBio}
                  </p>

                  {founderQuote && (
                    <div className="rounded-2xl bg-[#F2F8F4] border border-[#15803D]/18 p-5">
                      <p className="font-serif italic text-base sm:text-lg leading-relaxed text-[#0C261A]">
                        &ldquo;{founderQuote}&rdquo;
                      </p>
                    </div>
                  )}

                  {(founderInstagramUrl || founderWhatsappUrl) && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {founderInstagramUrl && (
                        <a
                          href={founderInstagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B3B24] text-white text-xs font-extrabold uppercase tracking-wider hover:bg-[#115535] transition-colors whitespace-nowrap"
                        >
                          <Instagram size={14} />
                          <span>Instagram</span>
                        </a>
                      )}
                      {founderWhatsappUrl && (
                        <a
                          href={founderWhatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#25D366] text-white text-xs font-extrabold uppercase tracking-wider hover:bg-[#1ebe5d] transition-colors whitespace-nowrap"
                        >
                          <WhatsAppIcon size={16} className="text-white" />
                          <span>Falar no WhatsApp</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Compact Partner / Tech Creator Block — Pati - Easy Byz Creator */}
            {showPartner && (
              <motion.div
                {...revealUp(0.08)}
                className="rounded-3xl bg-[#0B3B24] text-white p-5 sm:p-7 shadow-xl flex flex-col md:flex-row items-center justify-between gap-5"
              >
                <div className="flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-4 sm:gap-5 max-w-3xl">
                  <div className="w-[84px] h-[84px] sm:w-[104px] sm:h-[104px] rounded-2xl bg-[#d6dbd8] shadow-md flex items-center justify-center shrink-0 overflow-hidden border-2 border-white/85">
                    <img
                      src={partnerLogo}
                      alt={partnerName}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      fetchPriority="high"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#4ADE80]">
                      {partnerLabel}
                    </p>
                    <h3
                      className="font-serif font-bold text-xl sm:text-2xl text-white"
                      style={{ color: '#FFFFFF' }}
                    >
                      {partnerName}
                    </h3>
                    <p className="text-xs sm:text-[13.5px] leading-relaxed text-emerald-100/85">
                      {partnerText}
                    </p>
                  </div>
                </div>

                {partnerUrl && (
                  <a
                    href={partnerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] text-xs font-extrabold uppercase tracking-wider transition-colors whitespace-nowrap"
                  >
                    <span>{partnerCtaLabel}</span>
                    <ArrowUpRight size={14} />
                  </a>
                )}
              </motion.div>
            )}
          </div>
        </section>
      )}

      {/* ==================== FAIXA 8 (FAQ EDITORIAL EM SÁLVIA SUAVE PARA SEPARAR DOS BLOCOS CLAROS) ==================== */}
      {showFaq && faqItems.length > 0 && (
        <section
          id="faq"
          className="relative z-10 w-full py-20 sm:py-24 border-y border-[#0B3B24]/12 scroll-mt-8"
          style={{
            backgroundColor: '#E5EFE9',
            color: '#0C261A',
          }}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10">
            <motion.div {...revealUp(0)} className="text-center space-y-3">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#15803D]">
                Dúvidas Comuns
              </p>
              <h2
                className="text-3xl sm:text-4xl font-serif font-bold leading-tight text-[#0C261A]"
                style={{ color: '#0C261A' }}
              >
                Perguntas Frequentes
              </h2>
              <p className="text-sm text-[#435D50] max-w-xl mx-auto">
                Tudo o que você precisa saber sobre como participar, anunciar e aproveitar os benefícios da comunidade.
              </p>
            </motion.div>

            <div className="space-y-3">
              {faqItems.map((item, idx) => {
                const isOpen = openFaqId === item.id;
                return (
                  <motion.div
                    key={item.id}
                    {...revealUp(idx * 0.04)}
                    className="rounded-2xl bg-white border border-[#0C261A]/10 shadow-xs overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      className="w-full px-5 sm:px-7 py-5 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#F7FAF8] transition-colors"
                    >
                      <div className="flex items-baseline gap-3.5 min-w-0">
                        <span className="text-xs font-extrabold text-[#15803D] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-serif font-bold text-base sm:text-lg text-[#0C261A] leading-snug">
                          {item.question}
                        </span>
                      </div>
                      <span
                        className={`w-9 h-9 rounded-full border border-[#0C261A]/15 flex items-center justify-center shrink-0 transition-transform duration-300 ${
                          isOpen
                            ? 'bg-[#0B3B24] text-white border-[#0B3B24] rotate-45'
                            : 'bg-white text-[#0C261A]'
                        }`}
                      >
                        <Plus size={16} />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 sm:px-7 pb-6 pt-1 pl-12 sm:pl-14 text-sm leading-relaxed text-[#3D5549] whitespace-pre-line">
                            {item.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ==================== FAIXA 9 (CTA FINAL DE ALTO IMPACTO) ==================== */}
      <section
        id="participar"
        className="relative z-10 w-full py-16 sm:py-20 scroll-mt-8"
        style={lightBandStyle}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <motion.div
            {...revealUp(0)}
            className="rounded-[2.5rem] p-8 sm:p-14 text-center space-y-6 shadow-[0_28px_60px_rgba(11,59,36,0.28)] relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #0B3B24 0%, #14633B 55%, #0B3B24 100%)',
            }}
          >
            <div className="relative z-10 space-y-5 max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#4ADE80] inline-flex items-center gap-2">
                <CheckCircle2 size={14} />
                <span>Curadoria & Seleção Prévia</span>
              </p>

              <h2
                className="text-2xl sm:text-4xl lg:text-[2.6rem] font-serif font-bold leading-[1.15] whitespace-pre-line text-white"
                style={{ color: '#FFFFFF', textWrap: 'balance' }}
              >
                {(settings.siteCtaTitle || 'Quer fazer parte da comunidade\nDamas em movimento?').replace(
                  /\s+(damas em movimento)/i,
                  '\n$1'
                )}
              </h2>

              <p className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed text-emerald-100/90">
                {settings.siteCtaText ||
                  'A participação é mediante curadoria e pré-cadastro para manter a qualidade, a ética e a força das conexões dentro do grupo.'}
              </p>

              <div className="flex flex-col items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPreRegOpen(true)}
                  className="w-full sm:w-auto min-h-[52px] px-9 py-4 rounded-full text-xs font-extrabold uppercase tracking-widest bg-[#25D366] text-[#072616] hover:bg-[#1ebe5d] shadow-xl cursor-pointer transition-transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Fazer Pré-Cadastro Agora</span>
                  <ArrowRight size={16} />
                </button>
                <p className="text-[11px] font-normal tracking-wide text-emerald-100/70">
                  Participação mediante assinatura mensal / curadoria
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== RODAPÉ EDITORIAL CINÉTICO ==================== */}
      <footer
        ref={footerRef}
        className="relative z-10 w-full bg-[#062214] text-white border-t border-white/10 pt-16 sm:pt-20 pb-10 overflow-hidden"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14 sm:space-y-20">
          {/* 3-Column Bold Condensed Editorial Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-8 items-start">
            {/* Col 1: Primary Navigation (Tall Condensed Display Links) */}
            <nav aria-label="Navegação do site" className="md:col-span-4">
              <ul className="space-y-1.5 sm:space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('sobre')}
                    className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#25D366] hover:text-[#4ADE80] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                  >
                    A Comunidade
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('vitrine-site')}
                    className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#F7F5EE] hover:text-[#4ADE80] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                  >
                    Marcas do Grupo
                  </button>
                </li>
                {showAssociado && (
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('associado')}
                      className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#F7F5EE] hover:text-[#4ADE80] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                    >
                      Associado Damas
                    </button>
                  </li>
                )}
                {articles.length > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('materias')}
                      className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#F7F5EE] hover:text-[#4ADE80] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                    >
                      Entrevistas &amp; Matérias
                    </button>
                  </li>
                )}
                {activeEvents.length > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('encontros')}
                      className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#F7F5EE] hover:text-[#4ADE80] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                    >
                      Encontros &amp; Eventos
                    </button>
                  </li>
                )}
              </ul>
            </nav>

            {/* Col 2: Center Contact & Social Channels ("FALE CONOSCO") */}
            <div className="md:col-span-5 space-y-5">
              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#25D366]">
                  Fale Conosco
                </p>
                {footerEmail ? (
                  <a
                    href={`mailto:${footerEmail}`}
                    className="block font-oswald font-semibold text-2xl sm:text-[1.7rem] leading-tight text-[#F7F5EE] hover:text-[#4ADE80] transition-colors break-all"
                  >
                    {footerEmail}
                  </a>
                ) : footerInstagramUrl ? (
                  <a
                    href={footerInstagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-oswald font-semibold text-2xl sm:text-[1.7rem] leading-tight text-[#F7F5EE] hover:text-[#4ADE80] transition-colors"
                  >
                    {formatInstagramHandle(settings.instagramUrl || '') || '@damasemmovimento'}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPreRegOpen(true)}
                    className="block font-oswald font-semibold text-2xl sm:text-[1.7rem] leading-tight text-[#F7F5EE] hover:text-[#4ADE80] transition-colors cursor-pointer text-left"
                  >
                    Conecte-se com a Gestão
                  </button>
                )}
              </div>

              <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-emerald-100/75">
                <p className="font-semibold text-emerald-100/95">{footerCity}</p>
                <p className="max-w-sm">{footerDescription}</p>
              </div>

              {/* Primary Social Buttons + Large Damas Square Logo fitted right beside WhatsApp on the same row */}
              <div className="flex flex-nowrap items-center gap-2 sm:gap-2.5 pt-1">
                {footerInstagramUrl && (
                  <a
                    href={footerInstagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-[#25D366] hover:text-[#062214] hover:border-[#25D366] text-[11px] sm:text-xs font-semibold text-emerald-100 transition-all whitespace-nowrap"
                  >
                    <Instagram size={13} />
                    <span>Instagram</span>
                  </a>
                )}
                {footerWhatsappUrl && (
                  <a
                    href={footerWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full border border-[#25D366] bg-[#25D366] hover:bg-[#1ebe5d] text-[11px] sm:text-xs font-extrabold text-white shadow-sm transition-all whitespace-nowrap"
                  >
                    <WhatsAppIcon size={15} className="text-white" />
                    <span>WhatsApp</span>
                  </a>
                )}
                {/* Rounded-square Damas logo rising smoothly from the bottom of the footer right beside WhatsApp (exact same large size) */}
                <span
                  className={`inline-flex items-center justify-center shrink-0 ml-0.5 sm:ml-1 ${
                    footerLogoInView ? 'damas-logo-rise' : 'opacity-0 translate-y-64'
                  }`}
                >
                  <span
                    className="damas-logo-float w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-[#F7F5EE] p-2.5 border-2 border-[#4ADE80]/40 shadow-[0_18px_36px_rgba(0,0,0,0.48)] flex items-center justify-center overflow-hidden"
                    title={settings.brandName || 'Damas em movimento'}
                  >
                    <img
                      src={settings.logo || '/icon-512.png'}
                      alt={settings.brandName || 'Damas em movimento'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-2xl"
                    />
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {footerTiktokUrl ? (
                  <a
                    href={footerTiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-[#25D366] hover:text-[#062214] hover:border-[#25D366] text-xs font-semibold text-emerald-100 transition-all"
                  >
                    <TikTokIcon size={13} />
                    <span>TikTok</span>
                  </a>
                ) : (
                  <span
                    title="TikTok · Link em breve"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-semibold text-emerald-100/85 select-none"
                  >
                    <TikTokIcon size={13} />
                    <span>TikTok</span>
                  </span>
                )}
                {footerYoutubeUrl ? (
                  <a
                    href={footerYoutubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-[#25D366] hover:text-[#062214] hover:border-[#25D366] text-xs font-semibold text-emerald-100 transition-all"
                  >
                    <Youtube size={13} />
                    <span>YouTube</span>
                  </a>
                ) : (
                  <span
                    title="YouTube · Link em breve"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-semibold text-emerald-100/85 select-none"
                  >
                    <Youtube size={13} />
                    <span>YouTube</span>
                  </span>
                )}
                {footerFacebookUrl && (
                  <a
                    href={footerFacebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-[#25D366] hover:text-[#062214] hover:border-[#25D366] text-xs font-semibold text-emerald-100 transition-all"
                  >
                    <Facebook size={13} />
                    <span>Facebook</span>
                  </a>
                )}
                {footerLinkedinUrl && (
                  <a
                    href={footerLinkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-[#25D366] hover:text-[#062214] hover:border-[#25D366] text-xs font-semibold text-emerald-100 transition-all"
                  >
                    <Linkedin size={13} />
                    <span>LinkedIn</span>
                  </a>
                )}
                {footerEmail && footerInstagramUrl && (
                  <a
                    href={`mailto:${footerEmail}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-[#25D366] hover:text-[#062214] hover:border-[#25D366] text-xs font-semibold text-emerald-100 transition-all"
                  >
                    <Mail size={13} />
                    <span>E-mail</span>
                  </a>
                )}
              </div>
            </div>

            {/* Col 3: Secondary Actions in Muted Condensed Display + Highlighted CTA */}
            <div className="md:col-span-3 md:pl-2">
              <ul className="space-y-1.5 sm:space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('vitrine')}
                    className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-white/45 hover:text-[#F7F5EE] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                  >
                    Vitrine Pública
                  </button>
                </li>
                {showFounder && (
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('idealizadora')}
                      className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-white/45 hover:text-[#F7F5EE] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                    >
                      Idealizadora
                    </button>
                  </li>
                )}
                <li>
                  <button
                    type="button"
                    onClick={() => setPreRegOpen(true)}
                    className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-[#4ADE80] hover:text-[#25D366] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                  >
                    Quero Fazer Parte
                  </button>
                </li>
                <li>
                  {buildAdvertiseUrl('SITE') ? (
                    <a
                      href={buildAdvertiseUrl('SITE')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-white/45 hover:text-[#F7F5EE] hover:translate-x-2 transition-all duration-300"
                    >
                      Anunciar no Site
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollToSection('anuncio-grande')}
                      className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-white/45 hover:text-[#F7F5EE] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                    >
                      Anunciar no Site
                    </button>
                  )}
                </li>
                {showFaq && faqItems.length > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('faq')}
                      className="font-oswald font-bold text-3xl sm:text-[2.35rem] leading-[1.08] tracking-tight text-white/45 hover:text-[#F7F5EE] hover:translate-x-2 transition-all duration-300 cursor-pointer text-left"
                    >
                      Perguntas Frequentes
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Monumental Kinetic Display Wordmark — smooth autonomous wave motion identical on mobile & desktop */}
          <div className="relative py-6 sm:py-10 flex items-center justify-center overflow-visible">
            <motion.p
              style={{
                fontSize: 'clamp(2.85rem, 9.6vw, 7.6rem)',
                x: footerWordmarkX,
              }}
              aria-label={settings.brandName || 'Damas em movimento'}
              className="font-display-condensed uppercase text-center text-[#F7F5EE] tracking-[-0.015em] leading-[0.95] select-none flex flex-wrap items-center justify-center gap-x-[0.24em] gap-y-[0.08em]"
            >
              {footerWordmarkWords.map((wordObj, wIdx) => (
                <span key={`${wordObj.word}-${wIdx}`} className="inline-flex items-baseline whitespace-nowrap">
                  {wordObj.chars.map(({ char, idx }) => (
                    <motion.span
                      key={idx}
                      animate={{
                        y: ['0em', '-0.11em', '0.04em', '0em'],
                      }}
                      transition={{
                        duration: 2.9,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.085,
                      }}
                      className="inline-block will-change-transform"
                    >
                      {char}
                    </motion.span>
                  ))}
                </span>
              ))}
            </motion.p>
          </div>

          {/* Quiet Legal + Easy Byz Creator Logo Attribution Bar */}
          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6 text-[11px] text-emerald-100/65">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} {settings.brandName || 'Damas em movimento'} · Todos os direitos reservados.
            </p>
            <a
              href={partnerUrl || 'https://easybyzcreator.com'}
              target="_blank"
              rel="noopener noreferrer"
              title="Easy Byz Creator"
              className="group inline-flex flex-col items-center gap-1 cursor-pointer"
            >
              <span className="text-[9px] tracking-[0.22em] font-sans font-bold uppercase text-emerald-200/80 group-hover:text-[#4ADE80] transition-colors">
                DEVELOPED BY
              </span>
              <motion.div
                role="img"
                aria-label="Easy Byz Creator Logo"
                className="h-[104px] w-[104px] bg-white group-hover:bg-[#4ADE80] transition-colors duration-300"
                style={{
                  WebkitMaskImage: 'url("/easybyz-footer-logo.png")',
                  maskImage: 'url("/easybyz-footer-logo.png")',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              />
            </a>
          </div>
        </div>
      </footer>

      {/* ==================== OPTIONAL FLOATING AMBIENT AUDIO BUTTON ==================== */}
      {musicUrl && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicPlaying ? 'Silenciar música ambiente' : 'Ativar música ambiente'}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0B3B24] text-white border border-white/25 shadow-[0_12px_30px_rgba(0,0,0,0.28)] hover:bg-[#125535] transition-all cursor-pointer text-xs font-bold whitespace-nowrap"
        >
          {musicPlaying ? (
            <>
              <Volume2 size={15} className="text-[#4ADE80]" />
              <span>Som ligado</span>
            </>
          ) : (
            <>
              <VolumeX size={15} className="text-white/75" />
              <span>Ativar som</span>
            </>
          )}
        </button>
      )}

      {/* ==================== MODAL INTERNO DA VITRINE COMPLETA (BOTÃO "VER TODAS NA VITRINE" DO /SITE) ==================== */}
      <AnimatePresence>
        {showcaseModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
            onClick={() => {
              setShowcaseMenuOpen(false);
              setShowcaseModalOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl max-h-[90vh] rounded-[2rem] bg-[#F8FAF8] text-[#0C261A] shadow-2xl border border-white/30 flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-5 sm:px-7 py-4 sm:py-5 bg-[#0B3B24] text-white flex items-center justify-between gap-4 shrink-0">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#4ADE80]">
                    Vitrine da Comunidade
                  </p>
                  <h3 className="font-serif font-bold text-xl sm:text-2xl text-white leading-tight" style={{ color: '#FFFFFF' }}>
                    Todas as Marcas ({filteredModalBrands.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowcaseMenuOpen(false);
                    setShowcaseModalOpen(false);
                  }}
                  aria-label="Fechar Vitrine"
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Search & Alphabetical Category Hamburger Menu */}
              <div className="relative px-5 sm:px-7 py-4 bg-white border-b border-[#0C261A]/10 space-y-2.5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#4A6356]"
                    />
                    <input
                      type="text"
                      value={showcaseSearch}
                      onChange={(e) => setShowcaseSearch(e.target.value)}
                      placeholder="Buscar marca, nome, serviço ou cidade..."
                      className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#F2F6F3] border border-[#0C261A]/12 text-sm text-[#0C261A] placeholder:text-[#5B7467] focus:outline-none focus:border-[#15803D]"
                    />
                  </div>

                  {sortedModalCategories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowcaseMenuOpen((prev) => !prev)}
                      aria-expanded={showcaseMenuOpen}
                      aria-label="Filtrar por categoria"
                      className={`relative h-[42px] px-3.5 sm:px-4 rounded-full border text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shrink-0 ${
                        showcaseMenuOpen || showcaseCategory !== 'todas'
                          ? 'bg-[#0B3B24] text-white border-[#0B3B24]'
                          : 'bg-[#F2F6F3] text-[#0C261A] border-[#0C261A]/15 hover:bg-[#E4EFE8]'
                      }`}
                    >
                      {showcaseMenuOpen ? <X size={16} /> : <Menu size={16} />}
                      <span className="hidden sm:inline">Categorias</span>
                      {showcaseCategory !== 'todas' && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#25D366] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  )}
                </div>

                {activeShowcaseCategoryTitle && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#4A6356]">
                      Categoria:{' '}
                      <strong className="text-[#0B3B24]">{activeShowcaseCategoryTitle}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowcaseCategory('todas')}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803D] hover:underline cursor-pointer"
                    >
                      <span>Ver todas</span>
                      <X size={12} />
                    </button>
                  </div>
                )}

                {/* Hamburger Dropdown Menu (A-Z) */}
                <AnimatePresence>
                  {showcaseMenuOpen && sortedModalCategories.length > 0 && (
                    <>
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => setShowcaseMenuOpen(false)}
                        aria-hidden="true"
                      />
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="absolute right-5 sm:right-7 top-[calc(100%-6px)] z-30 w-[min(300px,calc(100vw-2.5rem))] max-h-[55vh] flex flex-col rounded-2xl bg-white border border-[#0C261A]/15 shadow-[0_22px_50px_rgba(6,34,20,0.22)] overflow-hidden"
                      >
                        <div className="px-4 py-3 bg-[#F4F8F5] border-b border-[#0C261A]/10 flex items-center justify-between">
                          <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#15803D]">
                            Categorias (A–Z)
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowcaseMenuOpen(false)}
                            aria-label="Fechar menu de categorias"
                            className="p-1 rounded-full text-[#4A6356] hover:bg-black/5 cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        <div className="p-1.5 overflow-y-auto space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowcaseCategory('todas');
                              setShowcaseMenuOpen(false);
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              showcaseCategory === 'todas'
                                ? 'bg-[#0B3B24] text-white'
                                : 'text-[#0C261A] hover:bg-[#EFF5F1]'
                            }`}
                          >
                            <span>Todas as Categorias</span>
                            <span className="inline-flex items-center gap-1.5 shrink-0">
                              <span
                                className={`text-[11px] tabular-nums ${
                                  showcaseCategory === 'todas'
                                    ? 'text-[#4ADE80]'
                                    : 'text-[#5B7467]'
                                }`}
                              >
                                ({brands.length})
                              </span>
                              {showcaseCategory === 'todas' && <Check size={14} />}
                            </span>
                          </button>

                          {sortedModalCategories.map((cat) => {
                            const isSelected = showcaseCategory === cat.id;
                            const count = brandCountByCategory[cat.id] || 0;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setShowcaseCategory(cat.id);
                                  setShowcaseMenuOpen(false);
                                }}
                                className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-[#0B3B24] text-white font-bold'
                                    : 'text-[#1E3629] hover:bg-[#EFF5F1]'
                                }`}
                              >
                                <span className="truncate">{cat.title}</span>
                                <span className="inline-flex items-center gap-1.5 shrink-0">
                                  <span
                                    className={`text-[11px] tabular-nums ${
                                      isSelected ? 'text-[#4ADE80]' : 'text-[#5B7467]'
                                    }`}
                                  >
                                    ({count})
                                  </span>
                                  {isSelected && <Check size={14} />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* Scrollable Grid of All Brands */}
              <div className="p-5 sm:p-7 overflow-y-auto flex-1">
                {filteredModalBrands.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <p className="font-serif font-bold text-lg text-[#0C261A]">
                      Nenhuma marca encontrada com esse filtro.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowcaseSearch('');
                        setShowcaseCategory('todas');
                      }}
                      className="text-xs font-bold text-[#15803D] underline cursor-pointer"
                    >
                      Limpar busca
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {filteredModalBrands.map((brand) => (
                      <button
                        key={brand.id}
                        type="button"
                        onClick={() => setSelectedBrand(brand)}
                        className="group rounded-2xl bg-white border border-[#0C261A]/10 p-2.5 text-center space-y-2 shadow-xs hover:shadow-lg hover:border-[#15803D]/45 transition-all hover:-translate-y-1 cursor-pointer"
                      >
                        <div className="aspect-square rounded-xl overflow-hidden bg-white border border-[#0C261A]/8">
                          <img
                            src={brand.logo || '/icon-512.png'}
                            alt={brand.brandName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <div className="px-0.5">
                          <p className="font-serif font-bold text-xs text-[#0C261A] truncate">
                            {brand.brandName}
                          </p>
                          <p className="text-[10px] text-[#4A6356] truncate">
                            {brand.categoryName || brand.ownerName}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MODAIS (MATÉRIA, MARCA, EVENTO E PRÉ-CADASTRO) ==================== */}

      {/* Full Article Reader Modal */}
      {readingArticle && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setReadingArticle(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[2rem] border shadow-2xl"
            style={{ backgroundColor: theme.surfaceBg, borderColor: theme.cardBorder, color: theme.text }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b backdrop-blur-xl"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  {readingArticle.category || 'Matéria'}
                </span>
                <span className="text-xs opacity-75 truncate">{readingArticle.publishedAtBr}</span>
              </div>
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="p-2 rounded-full border cursor-pointer shrink-0"
                style={{ borderColor: theme.primaryBorder }}
                aria-label="Fechar matéria"
              >
                <X size={16} />
              </button>
            </div>

            {readingArticle.coverImage && (
              <div className="w-full max-h-[380px] overflow-hidden bg-black/20">
                <img
                  src={readingArticle.coverImage}
                  alt={readingArticle.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-5 sm:p-8 space-y-5">
              <div className="space-y-2">
                <h2
                  className="font-serif font-bold text-2xl sm:text-3xl leading-tight"
                  style={{ color: theme.brandText }}
                >
                  {readingArticle.title}
                </h2>
                {readingArticle.subtitle && (
                  <p className="text-sm sm:text-base font-medium leading-relaxed" style={{ color: theme.textMuted }}>
                    {readingArticle.subtitle}
                  </p>
                )}
                {readingArticle.author && (
                  <p className="text-xs font-bold uppercase tracking-wider pt-1" style={{ color: '#25D366' }}>
                    {readingArticle.author}
                  </p>
                )}
              </div>

              <div
                className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line border-t pt-5"
                style={{ borderColor: theme.primaryBorder, color: theme.text }}
              >
                {readingArticle.content}
              </div>

              {readingArticle.links && readingArticle.links.length > 0 && (
                <div
                  className="px-5 py-4 rounded-2xl border flex flex-wrap items-center justify-center gap-3 text-center"
                  style={{
                    borderColor: 'rgba(37, 211, 102, 0.4)',
                    backgroundColor: 'rgba(37, 211, 102, 0.08)',
                  }}
                >
                  <p className="text-xs font-extrabold uppercase tracking-wider shrink-0" style={{ color: '#25D366' }}>
                    Links & Contatos da Matéria:
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {readingArticle.links.map((lnk, idx) => (
                      <a
                        key={idx}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-sm transition-transform hover:scale-[1.02]"
                        style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                      >
                        <span>{lnk.label}</span>
                        <ExternalLink size={13} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Brand Detail Modal (clicking any brand logo on /site or inside the Vitrine modal opens its full profile directly) */}
      {selectedBrand && (
        <div
          className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedBrand(null)}
        >
          <div
            className="relative w-full max-w-[520px] rounded-3xl border shadow-2xl overflow-hidden my-auto max-h-[88vh] flex flex-col"
            style={{
              backgroundColor: theme.modalBg,
              borderColor: theme.primaryBorder,
              color: theme.text,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedBrand(null)}
              aria-label="Fechar"
              className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer shadow-md transition-transform active:scale-95"
              style={{
                backgroundColor: theme.cardBgSolid,
                borderColor: theme.primaryBorderStrong,
                color: theme.text,
              }}
            >
              <X size={16} />
            </button>

            <div className="p-5 sm:p-6 space-y-3.5 overflow-y-auto">
              {/* Header compacto: logo quadrada ao lado das informações principais */}
              <div className="flex items-start gap-4 pr-8">
                <div
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border shadow-sm bg-white shrink-0 flex items-center justify-center"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <img
                    src={selectedBrand.logo || '/icon-512.png'}
                    alt={selectedBrand.brandName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <span
                    className="text-[10px] font-bold uppercase tracking-widest block truncate"
                    style={{ color: theme.primary }}
                  >
                    {selectedBrand.categoryName || 'Damas em movimento'}
                  </span>
                  <h3
                    className="text-lg sm:text-xl font-playfair font-bold tracking-tight leading-snug"
                    style={{ color: theme.categoryText }}
                  >
                    {selectedBrand.brandName}
                  </h3>
                  <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
                    por <strong style={{ color: theme.text }}>{selectedBrand.ownerName}</strong>
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px]" style={{ color: theme.textMuted }}>
                    {selectedBrand.city && (
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border"
                        style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                      >
                        <MapPin size={11} style={{ color: theme.primary }} />
                        {selectedBrand.city}
                      </span>
                    )}
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border"
                      style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                    >
                      {SERVICE_MODE_LABELS[selectedBrand.serviceMode] || 'Presencial e Online'}
                    </span>
                  </div>
                </div>
              </div>

              {(selectedBrand.servicesSummary || selectedBrand.bio) && (
                <div
                  className="space-y-2.5 pt-3 border-t"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  {selectedBrand.servicesSummary && (
                    <div>
                      <h4 className="text-[11px] font-bold uppercase tracking-wider mb-0.5" style={{ color: theme.primary }}>
                        O que oferece
                      </h4>
                      <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: theme.text }}>
                        {selectedBrand.servicesSummary}
                      </p>
                    </div>
                  )}

                  {selectedBrand.bio && (
                    <div>
                      <h4 className="text-[11px] font-bold uppercase tracking-wider mb-0.5" style={{ color: theme.primary }}>
                        Sobre a marca
                      </h4>
                      <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line" style={{ color: theme.textMuted }}>
                        {selectedBrand.bio}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {selectedBrand.keywords && selectedBrand.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedBrand.keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] border"
                      style={{
                        backgroundColor: theme.primaryTint08,
                        borderColor: theme.primaryBorder,
                        color: theme.text,
                      }}
                    >
                      <Tag size={10} style={{ color: theme.primary }} />
                      {kw}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-2 flex flex-col gap-2">
                <a
                  href={buildWhatsAppUrl(
                    selectedBrand.whatsapp,
                    `Olá ${selectedBrand.ownerName}! Te encontrei no site da comunidade Damas em movimento e gostaria de saber mais sobre a ${selectedBrand.brandName}.`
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
                    className={`grid gap-2 ${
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
                        className="py-2 px-3.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                        style={{
                          borderColor: theme.primaryBorderStrong,
                          color: theme.text,
                          backgroundColor: theme.primaryTint05,
                        }}
                      >
                        <Instagram size={13} className="shrink-0" style={{ color: theme.primary }} />
                        <span>Instagram</span>
                      </a>
                    )}
                    {sanitizeExternalUrl(selectedBrand.website) && (
                      <a
                        href={sanitizeExternalUrl(selectedBrand.website)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-3.5 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                        style={{
                          borderColor: theme.primaryBorderStrong,
                          color: theme.text,
                          backgroundColor: theme.primaryTint05,
                        }}
                      >
                        <Globe size={13} className="shrink-0" style={{ color: theme.primary }} />
                        <span>Site</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="relative w-full max-w-xl rounded-[2rem] border shadow-2xl overflow-hidden my-auto max-h-[92vh] overflow-y-auto"
            style={{
              backgroundColor: theme.modalBg,
              borderColor: theme.primaryBorder,
              color: theme.text,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Fechar evento"
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shadow-lg"
              style={{
                backgroundColor: theme.cardBgSolid,
                borderColor: theme.primaryBorderStrong,
                color: theme.text,
              }}
            >
              <X size={18} />
            </button>

            {selectedEvent.image && (
              <div className="w-full max-h-[340px] overflow-hidden bg-black/20">
                <img
                  src={selectedEvent.image}
                  alt={selectedEvent.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-7 space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    <Calendar size={13} />
                    <span>{selectedEvent.dateBr}</span>
                  </span>
                  {selectedEvent.timeBr && (
                    <span
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border"
                      style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
                    >
                      <Clock size={12} />
                      <span>{selectedEvent.timeBr}</span>
                    </span>
                  )}
                </div>

                <h3 className="font-serif font-bold text-2xl sm:text-3xl leading-snug" style={{ color: theme.brandText }}>
                  {selectedEvent.title}
                </h3>

                {selectedEvent.location && (
                  <p className="text-xs sm:text-sm font-medium flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                    <MapPin size={14} style={{ color: '#25D366' }} />
                    <span>{selectedEvent.location}</span>
                  </p>
                )}
              </div>

              {(selectedEvent.priceInfo || selectedEvent.maxSpots) && (
                <div
                  className="p-3.5 rounded-2xl border flex flex-wrap items-center gap-4 text-xs"
                  style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
                >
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
                <div className="border-t pt-4" style={{ borderColor: theme.primaryBorder }}>
                  <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.text }}>
                    {selectedEvent.description}
                  </p>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEvent(null);
                    setPreRegOpen(true);
                  }}
                  className="w-full py-3.5 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-lg cursor-pointer"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  Quero Participar da Comunidade
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL DE DETALHES DO ANUNCIANTE ==================== */}
      {selectedAd && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedAd(null)}
        >
          <div
            className="relative w-full max-w-2xl rounded-3xl overflow-hidden bg-white text-[#0C261A] shadow-2xl border border-[#0C261A]/10 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedAd(null)}
              aria-label="Fechar detalhes do anunciante"
              className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-black/65 hover:bg-black/80 text-white cursor-pointer transition-colors shadow-md"
            >
              <X size={18} />
            </button>

            <div className="flex-1 overflow-y-auto">
              {selectedAd.image ? (
                <div className="w-full max-h-72 sm:max-h-80 overflow-hidden bg-stone-100">
                  <img
                    src={selectedAd.image}
                    alt={selectedAd.advertiserName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-14 bg-[#0B3B24]" />
              )}

              <div className="p-6 sm:p-8 space-y-4">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
                    Parceiro / Anunciante
                  </p>
                  <h3
                    className="font-serif font-bold text-2xl sm:text-3xl leading-snug text-[#0C261A]"
                    style={{ color: '#0C261A' }}
                  >
                    {selectedAd.advertiserName}
                  </h3>
                </div>

                {selectedAd.description && (
                  <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line text-[#3A5246]">
                    {selectedAd.description}
                  </p>
                )}
              </div>
            </div>

            <div className="shrink-0 px-6 sm:px-8 py-4 bg-white border-t border-[#0C261A]/10 flex flex-wrap items-center justify-between gap-3">
              {selectedAd.ctaUrl ? (
                <a
                  href={selectedAd.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-xs font-extrabold uppercase tracking-wider bg-[#0B3B24] text-white hover:bg-[#115535] shadow-md transition-colors"
                >
                  <span>{selectedAd.ctaLabel || 'Saiba Mais'}</span>
                  <ExternalLink size={14} />
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setSelectedAd(null)}
                className="px-5 py-2.5 rounded-full border border-[#0C261A]/20 text-xs font-bold text-[#0C261A] hover:bg-stone-100 cursor-pointer transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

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
