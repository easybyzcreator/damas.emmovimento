import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Crown,
  Globe,
  Handshake,
  Instagram,
  MapPin,
  Megaphone,
  MessageCircle,
  Quote,
  Share2,
  ShieldCheck,
  Sparkles,
  Store,
  Volume2,
  VolumeX,
  X,
  Youtube,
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
import { buildInstagramUrl, buildTiktokUrl, buildWhatsAppUrl, sanitizeExternalUrl } from '../utils/brDate';
import { resolveAmbientAudioUrl, useAmbientMusic } from '../utils/ambientAudio';
import {
  DEFAULT_EXCELLENCE_SEAL_CONTENT,
  DEFAULT_EXCELLENCE_SEAL_IMAGE,
  DEFAULT_FOUNDER_CONTENT,
} from '../utils/siteDefaults';
import { PreRegisterModal } from './PreRegisterModal';
import { WhatsAppIcon } from './WhatsAppIcon';
import { TikTokIcon } from './TikTokIcon';

const RIBBON_PHRASES = [
  'Damas em movimento',
  'Conexões reais',
  'Negócios liderados por mulheres',
  'Vitrine Pública de Marcas',
  'Indicações qualificadas',
  'Encontros presenciais',
  'Empreendedorismo feminino',
];

interface BioTopSponsor {
  id: string;
  slotNumber: number;
  name: string;
  image: string;
  url: string;
  active: boolean;
}

interface BioLinksPageProps {
  settings: CommunitySettings;
  brands?: BrandProfile[];
  categories: BusinessCategory[];
  events: CommunityEvent[];
  onNavigate: (route: AppRoute) => void;
}

const COMMUNITY_PILLARS = [
  {
    icon: Store,
    title: 'Vitrine de Marcas',
    description: 'Visibilidade contínua para clientes encontrarem seu produto ou serviço todos os dias.',
  },
  {
    icon: Handshake,
    title: 'Conexões Reais',
    description: 'Curadoria prévia e indicações qualificadas entre empreendedoras de confiança.',
  },
  {
    icon: Sparkles,
    title: 'Clube & Vitrine 24h',
    description: 'Divulgação diária, busca interna de colegas e espaço exclusivo para membras.',
  },
  {
    icon: Calendar,
    title: 'Encontros Presenciais',
    description: 'Cafés de negócios, eventos locais e parcerias que geram resultado de verdade.',
  },
];

export const BioLinksPage: React.FC<BioLinksPageProps> = ({
  settings,
  brands = [],
  categories,
  events,
  onNavigate,
}) => {
  const [preRegOpen, setPreRegOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [vitrineSponsors, setVitrineSponsors] = useState<BioTopSponsor[]>([]);

  useEffect(() => {
    let cancelled = false;
    api
      .publicGetVitrineExtras()
      .then((res) => {
        if (cancelled) return;
        setVitrineSponsors(Array.isArray(res.sponsors) ? res.sponsors : []);
      })
      .catch(() => {
        // Silent fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const musicUrl = useMemo(() => resolveAmbientAudioUrl(settings), [settings]);
  const { musicPlaying, toggleMusic } = useAmbientMusic(musicUrl);

  const brandName = settings.brandName || 'Damas em movimento';
  const pwaLogo = '/icon-512.png';
  const brandLogo = settings.logo || pwaLogo;
  const cityLabel = (settings.siteFooterCity || 'Cabreúva · SP').trim();

  const instagramUrl = buildInstagramUrl(settings.instagramUrl || 'https://instagram.com/damas.emmovimento');
  const tiktokUrl = buildTiktokUrl(settings.siteFooterTiktokUrl || '');
  const youtubeUrl = sanitizeExternalUrl(settings.siteFooterYoutubeUrl || '');
  const adminWhatsappRaw = (settings.joinQuestionnaireWhatsapp || settings.adminWhatsapp || '').trim();
  const whatsappGeneralUrl = adminWhatsappRaw
    ? buildWhatsAppUrl(
        adminWhatsappRaw,
        `Olá! Vim pelo link da bio do Instagram do ${brandName} e gostaria de saber mais sobre a comunidade.`
      )
    : '';
  const whatsappAdvertiseUrl = adminWhatsappRaw
    ? buildWhatsAppUrl(
        adminWhatsappRaw,
        `Olá! Vim pelo link da bio do ${brandName} e tenho interesse em anunciar minha marca no site.`
      )
    : '';

  const founderName = (settings.founderName || DEFAULT_FOUNDER_CONTENT.name).trim();
  const founderKicker = (settings.founderKicker || DEFAULT_FOUNDER_CONTENT.kicker).trim();
  const founderImage = (settings.founderImage || DEFAULT_FOUNDER_CONTENT.image).trim();
  const founderQuote = (settings.founderQuote || DEFAULT_FOUNDER_CONTENT.quote).trim();

  const nextEvent = useMemo(() => {
    const active = events.filter((ev) => ev.active !== false);
    return active.length > 0 ? active[0] : null;
  }, [events]);

  const topSponsorSlots = useMemo(() => {
    return Array.from({ length: 6 }, (_, idx) => {
      const found = vitrineSponsors[idx];
      return {
        id: found?.id || `bio_top_spon_${idx + 1}`,
        index: idx + 1,
        labelIndex: String(idx + 1).padStart(2, '0'),
        name: (found?.name || '').trim(),
        image: found?.active && found?.image ? found.image : '',
        url: found?.url ? sanitizeExternalUrl(found.url) : '',
      };
    });
  }, [vitrineSponsors]);

  const sponsorSlots = useMemo(() => {
    const saved = Array.isArray(settings.bioSponsors) ? settings.bioSponsors : [];
    const brandsMap = new Map(brands.map((b) => [b.id, b]));
    return Array.from({ length: 12 }, (_, idx) => {
      const item = saved[idx];
      const matchedBrand = item?.brandId ? brandsMap.get(item.brandId) : undefined;
      return {
        id: item?.id || `sponsor_${idx + 1}`,
        index: idx + 1,
        labelIndex: String(idx + 1).padStart(2, '0'),
        name: (item?.name || matchedBrand?.brandName || '').trim(),
        logo: (item?.logo || matchedBrand?.logo || '').trim(),
        url: item?.url ? sanitizeExternalUrl(item.url) : '',
      };
    });
  }, [settings.bioSponsors, brands]);

  const footerWordmarkWords = useMemo(() => {
    const raw = brandName.trim();
    let globalIdx = 0;
    return raw.split(/\s+/).map((word) => {
      const chars = Array.from(word).map((char) => ({
        char,
        idx: globalIdx++,
      }));
      globalIdx++;
      return { word, chars };
    });
  }, [brandName]);

  const subtleWallpaperUrl = (settings.backgroundImage || '').trim();

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareTitle = `${brandName} · Links Oficiais`;
    const shareText = `Conheça a comunidade ${brandName} — Vitrine de Marcas, Clube das Membras e Encontros Presenciais.`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copiado para compartilhar!');
        return;
      } catch {
        // fallback ignored
      }
    }
    toast.info('Compartilhe o link da página pelo navegador.');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen w-full py-0 sm:py-8 px-0 sm:px-4 flex flex-col items-center justify-start relative"
      style={{
        background:
          'radial-gradient(circle at 18% 12%, rgba(21, 128, 61, 0.06) 0%, transparent 48%), radial-gradient(circle at 82% 86%, rgba(11, 59, 36, 0.05) 0%, transparent 50%), #F2F6F3',
      }}
    >
      {/* Seamless discreet Vitrine WhatsApp-doodle wallpaper across the entire viewport */}
      {subtleWallpaperUrl && (
        <div
          className="fixed inset-0 z-0 pointer-events-none select-none bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url("${subtleWallpaperUrl}")`,
            opacity: 0.16,
          }}
          aria-hidden="true"
        />
      )}

      {/* Centered Editorial Mobile-First Mini-Site Sheet */}
      <main className="relative z-10 w-full max-w-[464px] bg-[#FAFBF9]/80 backdrop-blur-[0.5px] sm:rounded-[2.25rem] sm:shadow-[0_24px_70px_rgba(10,41,24,0.14)] sm:border sm:border-[#0B3B24]/10 overflow-hidden flex flex-col">

        {/* TOP SECTION: Hero Header following /site video header + lively floating tags + editorial lockup */}
        <div className="relative z-10 p-3.5 sm:p-4 pb-0">
          <section className="relative w-full min-h-[468px] rounded-[1.75rem] overflow-hidden bg-[#101813] shadow-[0_18px_42px_rgba(10,41,24,0.24)] flex flex-col justify-between p-4 sm:p-5">
            {/* Background Video identical to /site Header */}
            <div className="absolute inset-0 pointer-events-none select-none" aria-hidden="true">
              <video
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                poster="/hero-poster.jpg"
                className="w-full h-full object-cover object-center scale-[1.04]"
              >
                <source src="/hero-video.mp4" type="video/mp4" />
              </video>
              {/* Measured Editorial Forest-Green Scrim for crisp legibility */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10, 26, 17, 0.72) 0%, rgba(12, 32, 21, 0.28) 36%, rgba(9, 35, 22, 0.80) 72%, rgba(7, 30, 18, 0.96) 100%)',
                }}
              />
            </div>

            {/* Top Bar inside Hero Frame (matches /site + inspiration top badges) */}
            <div className="relative z-20 flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onNavigate('site')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0A2918]/80 hover:bg-[#0A2918] text-white border border-white/25 backdrop-blur-md text-[10.5px] font-bold uppercase tracking-[0.14em] shadow-sm transition-all active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Globe size={12} className="text-[#4ADE80] shrink-0" />
                <span>Ver Site</span>
              </button>

              <div className="flex flex-col items-end gap-2.5">
                <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-[#0A2918]/80 text-white/95 border border-white/20 backdrop-blur-md text-[10px] font-bold uppercase tracking-[0.14em] whitespace-nowrap">
                  {cityLabel}
                </span>

                {/* Circular Damas Seal Badge (+70% size) */}
                <div className="w-24 h-24 sm:w-[108px] sm:h-[108px] rounded-full bg-white p-2 shadow-[0_12px_32px_rgba(0,0,0,0.38)] border-2 border-white/95 overflow-hidden flex items-center justify-center">
                  <img
                    src={brandLogo}
                    alt={brandName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-full"
                  />
                </div>
              </div>
            </div>

            {/* Middle Open Video Space with 2 Compact Animated Tags echoing /site Hero */}
            <div className="relative z-20 my-auto py-4 flex flex-col gap-2.5">
              <motion.div
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.18, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="self-start"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('vitrine')}
                  className="damas-hero-tag-2 flex items-center gap-2 rounded-2xl bg-white/94 backdrop-blur-md px-3 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.28)] border border-white/90 cursor-pointer active:scale-95 transition-transform"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#25D366]/18 text-[#15803D] flex items-center justify-center shrink-0">
                    <Store size={13} />
                  </span>
                  <div className="text-left leading-tight">
                    <p className="text-[11px] font-bold text-[#0C261A] whitespace-nowrap">
                      Vitrine de Marcas
                    </p>
                    <p className="text-[9.5px] text-[#476053] whitespace-nowrap">
                      Visibilidade real · clientes
                    </p>
                  </div>
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="self-end"
              >
                <button
                  type="button"
                  onClick={() => setPreRegOpen(true)}
                  className="damas-hero-tag-1 flex items-center gap-2 rounded-2xl bg-white/94 backdrop-blur-md px-3 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.28)] border border-white/90 cursor-pointer active:scale-95 transition-transform"
                >
                  <div className="text-left leading-tight">
                    <p className="text-[11px] font-bold text-[#0C261A] whitespace-nowrap">
                      {settings.siteMembersCountLabel || '+300 empreendedoras'}
                    </p>
                    <p className="text-[9.5px] text-[#476053] whitespace-nowrap">
                      Indicações reais entre membras
                    </p>
                  </div>
                  <span className="damas-hero-check-pop w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>
              </motion.div>
            </div>

            {/* Bottom Centered Editorial Brand Lockup */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 text-center space-y-2 pt-2 pb-1"
            >
              <h1
                className="font-serif font-bold text-[2.05rem] sm:text-[2.3rem] text-white leading-[1.08] tracking-tight"
                style={{
                  textWrap: 'balance',
                  textShadow: '0 4px 20px rgba(0, 0, 0, 0.55)',
                }}
              >
                {brandName}
              </h1>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#86EFAC]">
                Comunidade Feminina de Negócios
              </p>
              <p className="text-[13px] leading-relaxed text-white/92 max-w-[320px] mx-auto">
                Mulheres que constroem negócios, geram conexões e crescem juntas.
              </p>
              <p className="font-serif italic text-[13px] text-[#BBF7D0]">
                Coloque sua marca em movimento aqui.
              </p>
            </motion.div>
          </section>

          {/* Primary Full-Width CTA + Circular Quick-Action Icons */}
          <div className="pt-4 pb-6 space-y-4">
            <button
              type="button"
              onClick={() => setPreRegOpen(true)}
              className="w-full min-h-[50px] px-6 py-3.5 rounded-full bg-[#0B3B24] hover:bg-[#115535] text-white text-xs font-extrabold uppercase tracking-[0.18em] shadow-[0_10px_24px_rgba(11,59,36,0.24)] flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span>Quero Fazer Parte</span>
              <ArrowRight size={15} />
            </button>

            {/* Circular Quick Icon Bar — All icons neatly aligned on a single horizontal line */}
            <div className="flex items-center justify-between sm:justify-center flex-nowrap gap-1.5 sm:gap-2.5">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title="Instagram"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white hover:bg-[#EDF6F0] hover:border-[#0B3B24]/35 text-[#0B3B24] flex items-center justify-center transition-colors shadow-xs"
                >
                  <Instagram size={16} />
                </a>
              )}
              {tiktokUrl ? (
                <a
                  href={tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  title="TikTok"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white hover:bg-[#EDF6F0] hover:border-[#0B3B24]/35 text-[#0B3B24] flex items-center justify-center transition-colors shadow-xs"
                >
                  <TikTokIcon size={16} />
                </a>
              ) : (
                <span
                  aria-label="TikTok"
                  title="TikTok · Link em breve"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white text-[#0B3B24]/85 flex items-center justify-center shadow-xs"
                >
                  <TikTokIcon size={16} />
                </span>
              )}
              {youtubeUrl ? (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  title="YouTube"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white hover:bg-[#EDF6F0] hover:border-[#0B3B24]/35 text-[#0B3B24] flex items-center justify-center transition-colors shadow-xs"
                >
                  <Youtube size={17} />
                </a>
              ) : (
                <span
                  aria-label="YouTube"
                  title="YouTube · Link em breve"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white text-[#0B3B24]/85 flex items-center justify-center shadow-xs"
                >
                  <Youtube size={17} />
                </span>
              )}
              {whatsappGeneralUrl && (
                <a
                  href={whatsappGeneralUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  title="WhatsApp"
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#25D366] bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center transition-colors shadow-sm"
                >
                  <WhatsAppIcon size={19} className="text-white" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                aria-label="Vitrine de Marcas"
                title="Vitrine de Marcas"
                className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white hover:bg-[#EDF6F0] hover:border-[#0B3B24]/35 text-[#0B3B24] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
              >
                <Store size={16} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('site')}
                aria-label="Site Oficial"
                title="Site Oficial"
                className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white hover:bg-[#EDF6F0] hover:border-[#0B3B24]/35 text-[#0B3B24] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
              >
                <Globe size={16} />
              </button>
              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartilhar"
                title="Compartilhar"
                className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-[#0B3B24]/18 bg-white hover:bg-[#EDF6F0] hover:border-[#0B3B24]/35 text-[#0B3B24] flex items-center justify-center transition-colors shadow-xs cursor-pointer"
              >
                <Share2 size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* PONTUAL BIO LINKS SECTION */}
        <section className="relative z-10 px-4 sm:px-6 py-6 border-t border-[#0B3B24]/10 space-y-2.5">
          <div className="text-center mb-3.5">
            <h2 className="font-serif font-bold text-[1.45rem] text-[#0B3B24] leading-tight">
              Acesso Rápido
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#15803D] mt-1">
              Canais Oficiais da Comunidade
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('vitrine')}
            className="w-full min-h-[62px] rounded-2xl border border-[#0B3B24]/15 bg-white/88 backdrop-blur-[2px] hover:bg-white hover:border-[#0B3B24]/35 px-4 py-3 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] cursor-pointer group shadow-[0_2px_10px_rgba(11,59,36,0.04)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#0B3B24] text-white flex items-center justify-center shrink-0">
              <Store size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[#0C261A] leading-tight">
                Vitrine Pública de Marcas
              </p>
              <p className="text-[11.5px] text-[#476053] truncate mt-0.5">
                Encontre marcas, produtos e serviços das membras
              </p>
            </div>
            <ArrowRight
              size={16}
              className="text-[#15803D] shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('querofazerparte')}
            className="w-full min-h-[62px] rounded-2xl border border-[#15803D]/30 bg-[#EDF8F1]/92 backdrop-blur-[2px] hover:bg-[#E1F4E8] hover:border-[#15803D]/55 px-4 py-3 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] cursor-pointer group shadow-[0_2px_10px_rgba(11,59,36,0.04)]"
          >
            <div className="w-10 h-10 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
              <Crown size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[#0C261A] leading-tight">
                Quero Fazer Parte · Planos & Anúncios
              </p>
              <p className="text-[11.5px] text-[#355A45] truncate mt-0.5">
                Conheça a Comunidade, Associado Damas e espaços publicitários
              </p>
            </div>
            <ArrowRight
              size={16}
              className="text-[#15803D] shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('site')}
            className="w-full min-h-[62px] rounded-2xl border border-[#0B3B24]/15 bg-white/88 backdrop-blur-[2px] hover:bg-white hover:border-[#0B3B24]/35 px-4 py-3 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] cursor-pointer group shadow-[0_2px_10px_rgba(11,59,36,0.04)]"
          >
            <div className="w-10 h-10 rounded-xl bg-white border border-[#0B3B24]/18 text-[#0B3B24] flex items-center justify-center shrink-0">
              <Globe size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-bold text-[#0C261A] leading-tight">
                Site Oficial
              </p>
              <p className="text-[11.5px] text-[#476053] truncate mt-0.5">
                Nossa história, entrevistas, matérias e Associado Damas
              </p>
            </div>
            <ArrowRight
              size={16}
              className="text-[#15803D] shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </button>

          {nextEvent ? (
            <button
              type="button"
              onClick={() => setSelectedEvent(nextEvent)}
              className="w-full min-h-[62px] rounded-2xl border border-[#15803D]/25 bg-[#EFFAF3] hover:bg-[#E2F5E9] hover:border-[#15803D]/45 px-4 py-3 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#25D366] text-[#072616] flex items-center justify-center shrink-0">
                <Calendar size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#15803D] leading-none">
                  Próximo Evento · {nextEvent.dateBr}
                </p>
                <p className="text-[13.5px] font-bold text-[#0C261A] truncate mt-1 leading-tight">
                  {nextEvent.title}
                </p>
              </div>
              <ArrowRight
                size={16}
                className="text-[#15803D] shrink-0 transition-transform group-hover:translate-x-0.5"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('site')}
              className="w-full min-h-[62px] rounded-2xl border border-[#0B3B24]/15 bg-[#F6FAF7] hover:bg-[#EBF4EE] hover:border-[#0B3B24]/35 px-4 py-3 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#25D366]/20 text-[#0B3B24] flex items-center justify-center shrink-0">
                <Calendar size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-[#0C261A] leading-tight">
                  Encontros & Eventos
                </p>
                <p className="text-[11.5px] text-[#476053] truncate mt-0.5">
                  Cafés de negócios e agenda presencial da comunidade
                </p>
              </div>
              <ArrowRight
                size={16}
                className="text-[#15803D] shrink-0 transition-transform group-hover:translate-x-0.5"
              />
            </button>
          )}

          {whatsappAdvertiseUrl && (
            <a
              href={whatsappAdvertiseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[62px] rounded-2xl border border-[#25D366] bg-[#25D366] hover:bg-[#1ebe5d] px-4 py-3 flex items-center gap-3.5 text-left transition-all active:scale-[0.99] shadow-sm group"
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                <WhatsAppIcon size={20} className="text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-extrabold text-white leading-tight">
                  Anuncie sua Marca no Site
                </p>
                <p className="text-[11.5px] font-medium text-white/90 truncate mt-0.5">
                  Fale no WhatsApp sobre os espaços comerciais
                </p>
              </div>
              <ArrowRight
                size={16}
                className="text-white shrink-0 transition-transform group-hover:translate-x-0.5"
              />
            </a>
          )}
        </section>

        {/* ABOUT SECTION (matches image 3 editorial quote + summary) */}
        <section className="relative z-10 px-4 sm:px-6 py-7 border-t border-[#0B3B24]/10 text-center space-y-5">
          <div>
            <h2 className="font-serif font-bold text-[1.6rem] text-[#0B3B24] leading-tight">
              Sobre o Damas
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#15803D] mt-1">
              Curadoria & Negócios · {cityLabel}
            </p>
          </div>

          <div className="rounded-2xl bg-white/88 backdrop-blur-[2px] border border-[#0B3B24]/12 px-5 py-5 space-y-2.5 shadow-[0_2px_12px_rgba(11,59,36,0.04)]">
            <div className="flex justify-center text-[#15803D]">
              <Quote size={20} strokeWidth={1.8} />
            </div>
            <p className="font-serif italic text-[15px] leading-relaxed text-[#143D28]">
              &ldquo;{founderQuote}&rdquo;
            </p>
          </div>

          <p className="text-[13px] leading-relaxed text-[#395244] max-w-[360px] mx-auto">
            Reunimos quase <strong className="text-[#0C261A]">300 empreendedoras</strong> em um
            ecossistema acolhedor e organizado para gerar{' '}
            <strong className="text-[#0C261A]">visibilidade real</strong>, indicações qualificadas e
            parcerias duradouras.
          </p>
        </section>

        {/* SELO DAMAS DE EXCELÊNCIA BLOCK */}
        <section className="relative z-10 px-4 sm:px-6 py-6 border-t border-[#0B3B24]/10">
          <div className="rounded-[1.75rem] bg-white/94 backdrop-blur-[2px] border-2 border-[#0B3B24]/15 p-5 shadow-[0_6px_22px_rgba(11,59,36,0.06)] flex flex-col items-center text-center space-y-3">
            <div className="w-28 h-28 rounded-2xl bg-[#FAFDFB] border border-[#0B3B24]/12 p-2 flex items-center justify-center shadow-xs">
              <img
                src={DEFAULT_EXCELLENCE_SEAL_IMAGE}
                alt={DEFAULT_EXCELLENCE_SEAL_CONTENT.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-1.5">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
                <ShieldCheck size={12} />
                <span>{DEFAULT_EXCELLENCE_SEAL_CONTENT.kicker}</span>
              </p>
              <h2 className="font-serif font-bold text-[1.45rem] text-[#0B3B24] leading-tight">
                {DEFAULT_EXCELLENCE_SEAL_CONTENT.title}
              </h2>
              <p className="text-[12.5px] leading-relaxed text-[#395244] max-w-[340px] mx-auto">
                {DEFAULT_EXCELLENCE_SEAL_CONTENT.shortSummary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-full bg-[#0B3B24] hover:bg-[#115535] text-white text-[11px] font-extrabold uppercase tracking-[0.14em] shadow-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Store size={14} className="text-[#4ADE80]" />
              <span>Ver Marcas na Vitrine</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </section>

        {/* 4 PILLARS 2x2 GRID (matches images 3 & 4) */}
        <section className="relative z-10 px-4 sm:px-6 py-7 border-t border-[#0B3B24]/10 space-y-5">
          <div className="text-center">
            <h2 className="font-serif font-bold text-[1.6rem] text-[#0B3B24] leading-tight">
              Nossos Pilares
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#15803D] mt-1">
              O Ecossistema em Movimento
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {COMMUNITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl bg-white/88 backdrop-blur-[2px] border border-[#0B3B24]/12 p-4 text-center flex flex-col items-center gap-2.5 shadow-[0_2px_10px_rgba(11,59,36,0.04)]"
                >
                  <div className="w-10 h-10 rounded-full bg-[#F2F8F4] border border-[#15803D]/20 text-[#15803D] flex items-center justify-center shadow-xs">
                    <Icon size={17} />
                  </div>
                  <h3 className="font-serif font-bold text-[14.5px] text-[#0B3B24] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-[11.5px] leading-relaxed text-[#476053]">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Highlighted Site CTA Card (matches image 4) */}
          <div className="rounded-2xl bg-white/90 backdrop-blur-[2px] border border-[#0B3B24]/14 px-5 py-6 text-center space-y-4 shadow-[0_4px_14px_rgba(11,59,36,0.05)]">
            <h3
              className="font-serif font-bold text-[1.35rem] leading-snug text-[#0B3B24]"
              style={{ textWrap: 'balance' }}
            >
              Quer conhecer toda a estrutura da comunidade?
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('site')}
              className="w-full min-h-[46px] px-5 py-3 rounded-full bg-[#15803D] hover:bg-[#116932] text-white text-xs font-extrabold uppercase tracking-[0.14em] shadow-sm inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <span>Acesse nosso site</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* FOUNDER PORTRAIT CARD (matches image 5) */}
        <section className="relative z-10 px-4 sm:px-6 pb-7">
          <div className="relative rounded-[1.75rem] overflow-hidden aspect-[4/3.6] bg-[#0B3B24] shadow-[0_14px_34px_rgba(10,41,24,0.18)] border border-[#0B3B24]/10">
            <img
              src={founderImage}
              alt={founderName}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(10, 41, 24, 0.04) 38%, rgba(10, 41, 24, 0.72) 76%, rgba(8, 30, 18, 0.94) 100%)',
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-5 text-left text-white">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#86EFAC]">
                {founderKicker}
              </p>
              <p className="font-serif font-bold text-[1.6rem] leading-tight mt-0.5">
                {founderName}
              </p>
              <p className="text-[11.5px] text-white/85 mt-1">
                {cityLabel} · {brandName}
              </p>
            </div>
          </div>
        </section>

        {/* ANIMATED SLANTED GREEN MARQUEE RIBBON (identical to /site) */}
        <div className="relative z-10 w-full py-2 overflow-hidden">
          <div
            className="relative z-10 w-[108%] -ml-[4%] py-3 overflow-hidden bg-[#25D366] border-y border-[#0B3B24]/15 shadow-md select-none"
            style={{ transform: 'rotate(-1.35deg)' }}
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
                      <div key={`${half}-${rep}`} className="flex items-center gap-6 pr-6 shrink-0">
                        {RIBBON_PHRASES.map((phrase, idx) => (
                          <span
                            key={`${half}-${rep}-${idx}`}
                            className="inline-flex items-center gap-6 text-[11.5px] sm:text-xs font-serif font-bold uppercase tracking-[0.12em] text-[#072616] whitespace-nowrap"
                          >
                            <span>{phrase}</span>
                            <span className="text-[#0B3B24]/55 text-[10px]">✦</span>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </motion.div>
            </div>
          </div>
        </div>

        {/* PATROCINADORES (6 cards grandes 2x3) + 12 DESTAQUES DO SITE (2 linhas x 6 cards) */}
        <section className="relative z-10 px-4 sm:px-6 pt-6 pb-8 space-y-5">
          <div className="text-center">
            <h2 className="font-serif font-bold text-[1.45rem] text-[#0B3B24] leading-tight">
              Patrocinadores &amp; Destaques
            </h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#15803D] mt-1">
              Marcas que apoiam o movimento
            </p>
          </div>

          {/* 6 Patrocinadores no tamanho destaque (2 linhas × 3 cards) */}
          <div className="grid grid-cols-3 gap-2.5">
            {topSponsorSlots.map((slot) => {
              if (slot.image) {
                const cardInner = (
                  <div className="aspect-square w-full rounded-2xl bg-white border-2 border-[#0B3B24]/30 p-2 flex items-center justify-center shadow-xs hover:border-[#15803D] hover:shadow-md transition-all overflow-hidden">
                    <img
                      src={slot.image}
                      alt={slot.name || `Patrocinador ${slot.labelIndex}`}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </div>
                );

                return slot.url ? (
                  <a
                    key={slot.id}
                    href={slot.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={slot.name || `Patrocinador ${slot.labelIndex}`}
                    className="block active:scale-[0.98] transition-transform"
                  >
                    {cardInner}
                  </a>
                ) : (
                  <div key={slot.id} title={slot.name || `Patrocinador ${slot.labelIndex}`}>
                    {cardInner}
                  </div>
                );
              }

              const emptyContent = (
                <div className="aspect-square w-full rounded-2xl border-2 border-dashed border-[#15803D]/35 bg-white/90 hover:bg-[#ECF7F0] hover:border-[#15803D] p-2 flex flex-col items-center justify-center text-center gap-1 transition-colors">
                  <span className="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-[#15803D] tabular-nums">
                    {slot.labelIndex}
                  </span>
                  <span className="font-serif font-bold text-[11px] text-[#0C261A] leading-tight">
                    Sua marca aqui
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#15803D]">
                    Anunciar
                  </span>
                </div>
              );

              return whatsappAdvertiseUrl ? (
                <a
                  key={slot.id}
                  href={whatsappAdvertiseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Quero patrocinar o espaço ${slot.labelIndex}`}
                  className="block active:scale-[0.98] transition-transform"
                >
                  {emptyContent}
                </a>
              ) : (
                <div key={slot.id}>{emptyContent}</div>
              );
            })}
          </div>

          {/* 12 Logos em Destaque sincronizados com o /site (2 linhas × 6 cards) */}
          <div className="pt-3 border-t border-[#0B3B24]/12">
            <div className="grid grid-cols-6 gap-1.5">
              {sponsorSlots.map((slot) => {
                if (slot.logo) {
                  const miniCardInner = (
                    <div className="aspect-square w-full rounded-xl bg-white border border-[#0B3B24]/25 p-1 flex items-center justify-center shadow-2xs hover:border-[#15803D] hover:shadow-sm transition-all overflow-hidden">
                      <img
                        src={slot.logo}
                        alt={slot.name || `Destaque ${slot.labelIndex}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  );

                  return slot.url ? (
                    <a
                      key={slot.id}
                      href={slot.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={slot.name || `Destaque ${slot.labelIndex}`}
                      className="block active:scale-[0.96] transition-transform"
                    >
                      {miniCardInner}
                    </a>
                  ) : (
                    <div key={slot.id} title={slot.name || `Destaque ${slot.labelIndex}`}>
                      {miniCardInner}
                    </div>
                  );
                }

                const miniEmpty = (
                  <div className="aspect-square w-full rounded-xl border border-dashed border-[#15803D]/40 bg-white/90 hover:bg-[#ECF7F0] hover:border-[#15803D] p-0.5 flex flex-col items-center justify-center text-center leading-none gap-0.5 transition-colors">
                    <span className="text-[8.5px] font-extrabold text-[#15803D] tabular-nums">
                      {slot.labelIndex}
                    </span>
                    <span className="text-[7.5px] font-bold text-[#0C261A]/80 tracking-tight">
                      Anunciar
                    </span>
                  </div>
                );

                return whatsappAdvertiseUrl ? (
                  <a
                    key={slot.id}
                    href={whatsappAdvertiseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Quero anunciar no espaço ${slot.labelIndex}`}
                    className="block active:scale-[0.96] transition-transform"
                  >
                    {miniEmpty}
                  </a>
                ) : (
                  <div key={slot.id}>{miniEmpty}</div>
                );
              })}
            </div>
          </div>
        </section>

        {/* INTEGRATED FOREST-GREEN FOOTER (matches image 5 + kinetic animated wordmark from /site) */}
        <footer className="relative z-10 bg-[#0A2918] text-white px-5 sm:px-6 pt-8 pb-9 text-center space-y-5 overflow-hidden">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/25 hover:border-white/50 hover:bg-white/10 text-[10.5px] font-bold uppercase tracking-[0.18em] text-white/90 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowUp size={12} />
              <span>Topo</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-2.5">
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 rounded-full border border-white/25 hover:border-[#4ADE80] hover:text-[#4ADE80] text-white/90 flex items-center justify-center transition-colors"
              >
                <Instagram size={16} />
              </a>
            )}
            {tiktokUrl ? (
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                title="TikTok"
                className="w-10 h-10 rounded-full border border-white/25 hover:border-[#4ADE80] hover:text-[#4ADE80] text-white/90 flex items-center justify-center transition-colors"
              >
                <TikTokIcon size={16} />
              </a>
            ) : (
              <span
                aria-label="TikTok"
                title="TikTok · Link em breve"
                className="w-10 h-10 rounded-full border border-white/25 text-white/85 flex items-center justify-center"
              >
                <TikTokIcon size={16} />
              </span>
            )}
            {youtubeUrl ? (
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                title="YouTube"
                className="w-10 h-10 rounded-full border border-white/25 hover:border-[#4ADE80] hover:text-[#4ADE80] text-white/90 flex items-center justify-center transition-colors"
              >
                <Youtube size={17} />
              </a>
            ) : (
              <span
                aria-label="YouTube"
                title="YouTube · Link em breve"
                className="w-10 h-10 rounded-full border border-white/25 text-white/85 flex items-center justify-center"
              >
                <Youtube size={17} />
              </span>
            )}
            {whatsappGeneralUrl && (
              <a
                href={whatsappGeneralUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-10 h-10 rounded-full border border-[#25D366] bg-[#25D366] hover:bg-[#1ebe5d] text-white flex items-center justify-center transition-colors shadow-sm"
              >
                <WhatsAppIcon size={19} className="text-white" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              aria-label="Vitrine de Marcas"
              className="w-10 h-10 rounded-full border border-white/25 hover:border-[#4ADE80] hover:text-[#4ADE80] text-white/90 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Store size={16} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('site')}
              aria-label="Site Oficial"
              className="w-10 h-10 rounded-full border border-white/25 hover:border-[#4ADE80] hover:text-[#4ADE80] text-white/90 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Globe size={16} />
            </button>
          </div>

          {/* Kinetic Animated Display Wordmark — same smooth autonomous wave motion as /site footer */}
          <div className="relative py-2.5 flex items-center justify-center overflow-visible">
            <p
              style={{
                fontSize: 'clamp(2.15rem, 10.6vw, 2.85rem)',
              }}
              aria-label={brandName}
              className="font-display-condensed uppercase text-center text-[#F7F5EE] tracking-[-0.015em] leading-[0.95] select-none flex flex-wrap items-center justify-center gap-x-[0.22em] gap-y-[0.06em]"
            >
              {footerWordmarkWords.map((wordObj, wIdx) => (
                <span
                  key={`${wordObj.word}-${wIdx}`}
                  className="inline-flex items-baseline whitespace-nowrap"
                >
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
            </p>
          </div>

          <div className="border-t border-white/15 pt-5 flex flex-col items-center gap-2">
            <a
              href="https://easybyzcreator.com"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex flex-col items-center gap-1"
              title="Easy Byz Creator"
            >
              <span className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/70 group-hover:text-white transition-colors">
                Desenvolvido por
              </span>
              <div
                role="img"
                aria-label="Easy Byz Creator"
                className="w-24 h-24 transition-transform duration-300 group-hover:scale-105"
                style={{
                  backgroundColor: '#EAF5EE',
                  WebkitMaskImage: 'url("/easybyz-footer-logo.png")',
                  maskImage: 'url("/easybyz-footer-logo.png")',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                }}
              />
            </a>

            <div className="text-[11px] text-white/60 leading-relaxed pt-1">
              <p>© {new Date().getFullYear()} {brandName} · Todos os direitos reservados.</p>
              <p>{cityLabel}</p>
            </div>
          </div>
        </footer>
      </main>

      {/* Event Detail Modal (when clicking Next Event shortcut) */}
      <AnimatePresence>
        {selectedEvent && (
          <div
            className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-[2rem] bg-white border border-[#0B3B24]/15 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Fechar"
                className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-white/95 text-[#0C261A] shadow-md border border-[#0C261A]/10 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
              >
                <X size={17} />
              </button>

              {selectedEvent.image && (
                <div className="w-full aspect-[16/10] bg-[#0B3B24] overflow-hidden shrink-0">
                  <img
                    src={selectedEvent.image}
                    alt={selectedEvent.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="p-6 space-y-4 overflow-y-auto text-left">
                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-[#15803D]">
                    Próximo Encontro
                  </p>
                  <h3 className="font-serif font-bold text-2xl text-[#0C261A] mt-1 leading-tight">
                    {selectedEvent.title}
                  </h3>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-medium text-[#395244]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#15803D]" />
                    {selectedEvent.dateBr}
                  </span>
                  {selectedEvent.timeBr && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} className="text-[#15803D]" />
                      {selectedEvent.timeBr}
                    </span>
                  )}
                  {selectedEvent.location && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#15803D]" />
                      {selectedEvent.location}
                    </span>
                  )}
                </div>

                {selectedEvent.description && (
                  <p className="text-sm leading-relaxed text-[#2F473B] whitespace-pre-line">
                    {selectedEvent.description}
                  </p>
                )}

                <div className="pt-2 flex flex-col gap-2">
                  {whatsappGeneralUrl && (
                    <a
                      href={buildWhatsAppUrl(
                        adminWhatsappRaw,
                        `Olá! Vi o evento "${selectedEvent.title}" (${selectedEvent.dateBr}) no link da bio do ${brandName} e gostaria de saber como participar.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[46px] px-5 py-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors shadow-sm"
                    >
                      <WhatsAppIcon size={17} className="text-white" />
                      <span>Informações no WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEvent(null);
                      onNavigate('querofazerparte');
                    }}
                    className="w-full min-h-[44px] px-5 py-2.5 rounded-full border border-[#0B3B24]/20 bg-[#F6FAF7] hover:bg-[#EAF4EE] text-[#0B3B24] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Conhecer Planos da Comunidade</span>
                    <ArrowRight size={14} className="text-[#15803D]" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating ambient music toggle button */}
      {musicUrl && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={musicPlaying ? 'Silenciar música ambiente' : 'Ativar música ambiente'}
          className="fixed bottom-4 right-4 z-[70] inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#082416]/90 hover:bg-[#0B3B24] text-white text-[11px] font-bold tracking-wide shadow-[0_12px_28px_rgba(0,0,0,0.28)] border border-white/20 backdrop-blur-md transition-all cursor-pointer"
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

      {/* Pre-Registration Modal ("Quero Fazer Parte") */}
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
