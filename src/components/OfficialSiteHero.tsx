import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { AppRoute, BrandProfile, CommunitySettings } from '../types';
import { BrandTheme } from '../utils/brandTheme';
import { WhatsAppIcon } from './WhatsAppIcon';

interface OfficialSiteHeroProps {
  settings: CommunitySettings;
  theme: BrandTheme;
  brands: BrandProfile[];
  onNavigate: (route: AppRoute) => void;
  onOpenPreReg: () => void;
}

export const OfficialSiteHero: React.FC<OfficialSiteHeroProps> = ({
  settings,
  theme,
  brands,
  onNavigate,
  onOpenPreReg,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Compositor-only gentle parallax transforms on scroll
  const videoY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, 56]);
  const phoneY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -18]);
  const tagTopY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -34]);
  const tagMidY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -18]);
  const tagBotY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [0, -40]);

  const pwaLogo = '/icon-512.png';
  const brandLogo = settings.logo || pwaLogo;
  const brandName = settings.brandName || 'Damas em movimento';

  const avatarSamples = brands
    .filter((b) => Boolean(b.logo))
    .slice(0, 3)
    .map((b) => ({ id: b.id, name: b.brandName, logo: b.logo }));

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      ref={heroRef}
      className="relative z-20 w-full min-h-[640px] lg:min-h-[730px] overflow-x-clip overflow-y-visible flex flex-col justify-between"
    >
      {/* Background Video + Scrims Container */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none select-none shadow-2xl"
        style={{ backgroundColor: '#16100d' }}
        aria-hidden="true"
      >
        {/* MOBILE VIDEO: Full-width 16:9 framed cleanly below the title so heads stay unobstructed */}
        <div className="sm:hidden absolute inset-x-0 top-[168px] w-full aspect-video overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/hero-poster.jpg"
            className="w-full h-full object-cover"
          >
            <source src="/hero-video.mp4" type="video/mp4" />
          </video>
          {/* Soft top & bottom edge feathering so the full video blends cleanly without hiding the scene */}
          <div
            className="absolute inset-x-0 top-0 h-16"
            style={{
              background: 'linear-gradient(180deg, #16100d 0%, rgba(22, 16, 13, 0.55) 48%, rgba(22, 16, 13, 0) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-16"
            style={{
              background: 'linear-gradient(0deg, #16100d 0%, rgba(22, 16, 13, 0.6) 52%, rgba(22, 16, 13, 0) 100%)',
            }}
          />
          {/* Subtle darkening only enough to keep any edge contrast balanced while preserving video clarity */}
          <div className="absolute inset-0 bg-black/15" />
        </div>

        {/* DESKTOP / TABLET VIDEO: Full-bleed looping background with smooth parallax */}
        <motion.div
          style={{ y: videoY }}
          className="hidden sm:block absolute inset-0 -top-8 -bottom-16 will-change-transform"
        >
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
        </motion.div>

        {/* Desktop directional editorial scrim */}
        <div
          className="hidden sm:block absolute inset-0"
          style={{
            background:
              'linear-gradient(105deg, rgba(16, 11, 8, 0.84) 0%, rgba(18, 12, 9, 0.66) 46%, rgba(18, 12, 9, 0.34) 76%, rgba(18, 12, 9, 0.50) 100%)',
          }}
        />
        <div
          className="hidden sm:block absolute inset-x-0 top-0 h-28"
          style={{
            background: 'linear-gradient(180deg, rgba(14, 9, 7, 0.62) 0%, rgba(14, 9, 7, 0) 100%)',
          }}
        />
        <div
          className="hidden sm:block absolute inset-x-0 bottom-0 h-24"
          style={{
            background: 'linear-gradient(0deg, rgba(16, 11, 8, 0.65) 0%, rgba(16, 11, 8, 0) 100%)',
          }}
        />
      </div>

      {/* Floating Glass Pill Top Navigation Bar — full brand name always visible on mobile */}
      <header className="relative z-30 w-full px-2.5 sm:px-6 pt-3.5 sm:pt-6">
        <div className="max-w-5xl mx-auto rounded-full bg-white/95 backdrop-blur-xl border border-white/80 shadow-[0_12px_36px_rgba(0,0,0,0.22)] px-2 sm:px-5 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 sm:gap-8">
          {/* Zone 1: Brand Wordmark (never truncated on mobile) */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 cursor-pointer text-left"
          >
            <img
              src={brandLogo}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border border-stone-200 bg-white shrink-0"
            />
            <span className="font-serif font-bold text-[13px] sm:text-lg text-stone-900 tracking-tight whitespace-nowrap shrink-0">
              {brandName}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links (desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-stone-700"
          >
            <button
              type="button"
              onClick={() => scrollToSection('sobre')}
              className="hover:text-stone-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Comunidade
            </button>
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="hover:text-stone-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Vitrine
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('encontros')}
              className="hover:text-stone-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Encontros
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('participar')}
              className="hover:text-stone-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Pré-cadastro
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenPreReg}
              className="px-2.5 sm:px-5 py-1.5 sm:py-2.5 rounded-full text-[10px] sm:text-xs font-bold tracking-wide shadow-md transition-transform active:scale-95 cursor-pointer flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
              style={{ backgroundColor: '#1c1512', color: '#ffffff' }}
            >
              <span>Quero Participar</span>
              <ArrowUpRight size={12} className="sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Hero Content Over Video */}
      <div className="relative z-20 max-w-6xl mx-auto w-full px-4 sm:px-6 pt-5 sm:pt-14 pb-8 lg:pb-0 flex-1 flex items-center lg:items-end">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center lg:items-end w-full">
          {/* LEFT COLUMN: Editorial Copy & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 text-center lg:text-left lg:pb-14"
          >
            {/* Subtle Kicker Capsule (desktop/tablet; omitted on mobile so Title follows Top Bar directly) */}
            <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-black/50 backdrop-blur-md border border-white/25 px-3.5 py-1.5 shadow-sm mb-6">
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                Comunidade
              </span>
              <span className="text-xs font-medium text-white/95">
                {settings.siteHeroBadge || 'Comunidade seleta de empreendedoras'}
              </span>
            </div>

            {/* Display Headline */}
            <h1
              className="text-[1.85rem] sm:text-5xl lg:text-[3.45rem] font-serif font-bold leading-[1.1] lg:leading-[1.06] tracking-tight text-white max-w-2xl mx-auto lg:mx-0"
              style={{
                textWrap: 'balance',
                textShadow: '0 4px 24px rgba(0, 0, 0, 0.65)',
              }}
            >
              {settings.siteHeroTitle ||
                'Mulheres que constroem negócios, geram conexões e crescem juntas.'}
            </h1>

            {/* ~5 lines of open breathing space on mobile so the full-width video shines unobstructed between Title and Subtitle */}
            <div className="h-[135px] sm:hidden" aria-hidden="true" />

            {/* Body Description */}
            <p
              className="mt-4 sm:mt-6 text-sm sm:text-base lg:text-[1.05rem] leading-relaxed text-white/95 max-w-xl mx-auto lg:mx-0 font-normal"
              style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.55)' }}
            >
              {!settings.siteHeroSubtitle ||
              settings.siteHeroSubtitle.trim() ===
                'A Damas em movimento reúne quase 300 empreendedoras em um ecossistema curado para gerar visibilidade real, indicações qualificadas, encontros presenciais e parcerias duradouras.'
                ? 'A Damas em movimento reúne quase 300 empreendedoras em um ecossistema que saiu de um grupo do Whatsapp para gerar visibilidade real, indicações qualificadas, encontros presenciais e parcerias duradouras.'
                : settings.siteHeroSubtitle}
            </p>

            {/* Dual Action Buttons — Full-width stack on mobile, side-by-side on sm+ */}
            <div className="mt-5 sm:mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-2.5 sm:gap-3 max-w-md sm:max-w-none mx-auto lg:mx-0">
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                className="w-full sm:w-auto min-h-[46px] px-6 sm:px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-[0_10px_28px_rgba(0,0,0,0.3)] flex items-center justify-center gap-2 cursor-pointer transition-transform hover:scale-[1.02] active:scale-95 whitespace-nowrap"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                <span>Explorar Vitrine de Marcas</span>
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={onOpenPreReg}
                className="w-full sm:w-auto min-h-[46px] px-6 sm:px-7 py-3.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/15 hover:bg-white/25 text-white backdrop-blur-md border border-white/45 flex items-center justify-center cursor-pointer transition-all active:scale-95 whitespace-nowrap"
              >
                Quero Fazer Parte
              </button>
            </div>

            {/* Social Proof Row */}
            <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-white/95">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2 shrink-0">
                  {avatarSamples.length > 0 ? (
                    avatarSamples.map((av) => (
                      <img
                        key={av.id}
                        src={av.logo}
                        alt={av.name}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border-2 border-white bg-white shadow-sm"
                      />
                    ))
                  ) : (
                    <>
                      <div className="w-8 h-8 rounded-full bg-white border-2 border-white overflow-hidden shadow-sm">
                        <img
                          src={pwaLogo}
                          alt="Damas em movimento"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="w-8 h-8 rounded-full bg-amber-100 border-2 border-white flex items-center justify-center text-[11px] font-bold text-stone-800 shadow-sm">
                        DM
                      </div>
                      <div className="w-8 h-8 rounded-full bg-rose-100 border-2 border-white flex items-center justify-center text-[11px] font-bold text-stone-800 shadow-sm">
                        +
                      </div>
                    </>
                  )}
                </div>
                <div className="text-left leading-tight">
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <Users size={13} style={{ color: '#25D366' }} />
                    <span>{settings.siteMembersCountLabel || '+300 empreendedoras conectadas'}</span>
                  </p>
                  <p className="text-[11px] text-white/85 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={11} style={{ color: '#25D366' }} />
                    <span>Curadoria e seleção prévia</span>
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Complete Phone Mockup + ALL 3 Floating Tags Overlaid on Both Mobile & Desktop */}
          <div className="lg:col-span-5 relative flex flex-col items-center lg:items-end justify-end pt-4 sm:pt-12 lg:pt-8">
            <div className="relative h-[385px] sm:h-auto w-full flex items-start justify-center lg:justify-end -mb-12 sm:-mb-16">
              <div className="relative h-fit w-[328px] sm:w-full sm:max-w-[330px] flex items-start justify-center origin-top scale-[0.70] sm:scale-100">
              {/* Floating Tag 1 — Top Right (continuous weightless floating + click to Vitrine) */}
              <motion.div
                style={{ y: tagTopY }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute -top-5 right-0 sm:-top-12 sm:-right-3 lg:-right-6 z-30"
              >
                <motion.button
                  type="button"
                  onClick={() => onNavigate('vitrine')}
                  animate={{
                    y: [0, -14, -3, 10, 0],
                    x: [0, 8, -4, 5, 0],
                    rotate: [-1.5, 2.2, -0.8, 1.4, -1.5],
                  }}
                  transition={{
                    duration: 3.8,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  className="group flex items-center gap-2 sm:gap-3 rounded-2xl bg-white/96 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 shadow-[0_16px_38px_rgba(0,0,0,0.36)] border border-white/90 max-w-[196px] sm:max-w-none sm:min-w-[232px] cursor-pointer hover:shadow-[0_20px_44px_rgba(37,211,102,0.32)] will-change-transform"
                >
                  <div
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                    style={{ backgroundColor: 'rgba(37, 211, 102, 0.16)', color: '#16a34a' }}
                  >
                    <Store size={14} className="sm:w-[17px] sm:h-[17px]" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="text-[11px] sm:text-[12px] font-bold text-stone-900 truncate">
                        Vitrine de Marcas
                      </p>
                      <span className="text-[9px] sm:text-[10px] font-semibold text-emerald-700 shrink-0">
                        ativo
                      </span>
                    </div>
                    <p className="text-[10px] sm:text-[11px] text-stone-600 truncate">
                      Visibilidade real · clientes
                    </p>
                  </div>
                </motion.button>
              </motion.div>

              {/* Floating Tag 2 — Upper Left (opposite weightless floating rhythm + check pop) */}
              <motion.div
                style={{ y: tagMidY }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute top-[122px] left-0 sm:top-20 sm:-left-24 lg:-left-32 z-30"
              >
                <motion.button
                  type="button"
                  onClick={onOpenPreReg}
                  animate={{
                    y: [0, 12, -5, -14, 0],
                    x: [0, -8, 6, -4, 0],
                    rotate: [1.7, -2.0, 1.0, -1.4, 1.7],
                  }}
                  transition={{
                    duration: 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  className="group flex items-center gap-2 sm:gap-2.5 rounded-2xl bg-white/96 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 shadow-[0_16px_38px_rgba(0,0,0,0.34)] border border-white/90 max-w-[202px] sm:max-w-[238px] cursor-pointer hover:shadow-[0_20px_44px_rgba(37,211,102,0.32)] will-change-transform"
                >
                  <img
                    src={pwaLogo}
                    alt="Logo Damas em movimento"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border border-rose-200 bg-white shrink-0 transition-transform duration-200 group-hover:scale-105"
                  />
                  <div className="min-w-0 text-left">
                    <p className="text-[11px] sm:text-[12px] font-bold text-stone-900 truncate">
                      Indicação confirmada
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-stone-600 truncate">
                      Conexão real entre membras
                    </p>
                  </div>
                  <div className="damas-hero-check-pop w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <Check size={11} strokeWidth={3} className="sm:w-[13px] sm:h-[13px]" />
                  </div>
                </motion.button>
              </motion.div>

              {/* Floating Tag 3 — Lower Left (distinct weightless floating trajectory + click to Encontros) */}
              <motion.div
                style={{ y: tagBotY }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.35, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-14 right-0 sm:right-auto sm:bottom-20 sm:-left-20 lg:-left-28 z-30"
              >
                <motion.button
                  type="button"
                  onClick={() => scrollToSection('encontros')}
                  animate={{
                    y: [0, -12, 11, -4, 0],
                    x: [0, -7, 8, -3, 0],
                    rotate: [-1.4, 1.9, -1.7, 0.8, -1.4],
                  }}
                  transition={{
                    duration: 4.2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  className="group flex items-center gap-2 sm:gap-2.5 rounded-2xl bg-white/96 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 shadow-[0_16px_38px_rgba(0,0,0,0.36)] border border-white/90 max-w-[228px] sm:max-w-none cursor-pointer hover:shadow-[0_20px_44px_rgba(37,211,102,0.32)] will-change-transform"
                >
                  <div
                    className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                    style={{ backgroundColor: '#25D366', color: '#ffffff' }}
                  >
                    <Calendar size={14} className="sm:w-4 sm:h-4" />
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="text-[11px] sm:text-[12px] font-bold text-stone-900 truncate sm:whitespace-nowrap">
                      Encontros Presenciais
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-stone-600 flex items-center gap-1 truncate sm:whitespace-nowrap">
                      <MapPin size={10} className="text-stone-500 shrink-0" />
                      <span className="truncate">Cabreúva · Café de Negócios</span>
                    </p>
                  </div>
                </motion.button>
              </motion.div>

              {/* COMPLETE Phone Mockup (full 4 rounded corners + bottom home bar, extending over lower edge) */}
              <motion.div
                style={{ y: phoneY }}
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-20 h-fit w-[282px] sm:w-[308px] rounded-[2.5rem] sm:rounded-[2.6rem] bg-[#141416] p-[9px] sm:p-[10px] shadow-[0_24px_60px_rgba(0,0,0,0.52)] border border-white/20"
              >
                {/* Complete Inner Phone Display */}
                <div className="rounded-[2rem] sm:rounded-[2.05rem] overflow-hidden bg-[#efeae2] flex flex-col">
                  {/* iOS Status Bar + Dynamic Island */}
                  <div className="bg-[#075E54] px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-semibold text-white">
                    <span className="tabular-nums">9:41</span>
                    <div className="w-20 h-4 rounded-full bg-black/95" aria-hidden="true" />
                    <div className="flex items-center gap-1 text-[9px] text-white/90">
                      <span>5G</span>
                      <span className="inline-block w-4 h-2 rounded-[2px] border border-white/80 p-[1px]">
                        <span className="block w-full h-full bg-white rounded-[1px]" />
                      </span>
                    </div>
                  </div>

                  {/* Highlighted PWA Logo Spotlight Banner inside Phone Top */}
                  <div className="bg-[#075E54] px-3.5 pb-3 pt-1 text-white border-b border-black/10">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white p-1 shadow-md border-2 border-white/90 shrink-0 overflow-hidden">
                        <img
                          src={pwaLogo}
                          alt="Logo PWA Damas em movimento"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain rounded-xl"
                        />
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="font-serif font-bold text-[13.5px] sm:text-[14px] leading-tight text-white truncate">
                          {brandName}
                        </p>
                        <p className="text-[10px] text-emerald-100/95 truncate mt-0.5">
                          Grupo Oficial · +300 empreendedoras
                        </p>
                        <p className="text-[9px] text-white/75 truncate">
                          Camila, Pati, Jaqueline, Renata...
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* WhatsApp Group Conversation Body */}
                  <div
                    className="px-3 py-2.5 space-y-2 text-left relative"
                    style={{
                      backgroundColor: '#efeae2',
                      backgroundImage:
                        'radial-gradient(rgba(120, 100, 80, 0.08) 1px, transparent 1px)',
                      backgroundSize: '14px 14px',
                    }}
                  >
                    {/* Date Separator */}
                    <div className="flex justify-center">
                      <span className="px-2.5 py-0.5 rounded-md bg-white/85 text-[9px] font-medium text-stone-600 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                        Hoje · Conexões do Grupo
                      </span>
                    </div>

                    {/* Message 1 */}
                    <div className="bg-white rounded-xl rounded-tl-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[92%]">
                      <p className="text-[10px] font-bold text-[#9f1d52]">
                        Camila · Estética & Bem-Estar
                      </p>
                      <p className="text-[11px] leading-snug text-stone-800 mt-0.5">
                        Meninas, alguém indica uma profissional de site ou identidade visual aqui do
                        grupo?
                      </p>
                      <div className="flex justify-end mt-0.5">
                        <span className="text-[9px] text-stone-400 tabular-nums">09:14</span>
                      </div>
                    </div>

                    {/* Message 2 */}
                    <div className="bg-white rounded-xl rounded-tl-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[92%]">
                      <p className="text-[10px] font-bold text-teal-700">
                        Pati · Easy Byz Creator
                      </p>
                      <p className="text-[11px] leading-snug text-stone-800 mt-0.5">
                        Oii Camila! Eu desenvolvo sites e apps personalizados. Já te chamei no
                        privado!
                      </p>
                      <div className="flex justify-end mt-0.5">
                        <span className="text-[9px] text-stone-400 tabular-nums">09:16</span>
                      </div>
                    </div>

                    {/* Message 3 — Outgoing Green Bubble */}
                    <div className="flex justify-end">
                      <div className="bg-[#d9fdd3] rounded-xl rounded-tr-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[88%]">
                        <p className="text-[11px] leading-snug text-stone-900">
                          Que rede incrível! Já fechei 3 novas clientes essa semana pelas
                          indicações daqui.
                        </p>
                        <div className="flex items-center justify-end gap-1 mt-0.5">
                          <span className="text-[9px] text-stone-500 tabular-nums">09:18</span>
                          <CheckCheck size={12} className="text-sky-500" />
                        </div>
                      </div>
                    </div>

                    {/* Message 4 — Event Highlight */}
                    <div className="bg-white rounded-xl rounded-tl-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[92%]">
                      <p className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                        <Sparkles size={10} />
                        <span>Gestão · Damas em movimento</span>
                      </p>
                      <p className="text-[11px] leading-snug text-stone-800 mt-0.5">
                        Lembrete: nosso próximo Café de Negócios já está com inscrições abertas!
                      </p>
                      <div className="flex justify-end mt-0.5">
                        <span className="text-[9px] text-stone-400 tabular-nums">09:20</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom WhatsApp Input Bar + iOS Home Bar */}
                  <div className="bg-[#f0f2f5] px-2.5 pt-2 pb-1.5 border-t border-stone-200/80">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 rounded-full bg-white px-3 py-1.5 text-[10px] text-stone-400 text-left shadow-xs">
                        Mensagem no grupo...
                      </div>
                      <div className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
                        <WhatsAppIcon size={15} className="text-white" />
                      </div>
                    </div>
                    <div className="mt-2 flex justify-center">
                      <div className="w-24 h-1 rounded-full bg-stone-400/70" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
