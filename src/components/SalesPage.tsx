import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  Calendar,
  Check,
  CheckCheck,
  Crown,
  FileCheck2,
  Globe,
  Handshake,
  Instagram,
  Loader2,
  MapPin,
  Megaphone,
  MessageCircle,
  Quote,
  Sparkles,
  Store,
  Users,
  Youtube,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppRoute, CommunitySettings, SalesPlanLinks } from '../types';
import { api, ApiError } from '../services/apiClient';
import { buildInstagramUrl, buildTiktokUrl, buildWhatsAppUrl, sanitizeExternalUrl } from '../utils/brDate';
import { DEFAULT_FOUNDER_CONTENT } from '../utils/siteDefaults';
import { WhatsAppIcon } from './WhatsAppIcon';
import { TikTokIcon } from './TikTokIcon';

interface SalesPageProps {
  settings: CommunitySettings;
  onNavigate: (route: AppRoute) => void;
  onOpenContract?: (slug: string) => void;
}

interface ParticipationPlan {
  key: keyof SalesPlanLinks;
  contractPlanKey: 'comunidade_associado' | 'somente_associado';
  name: string;
  eyebrow: string;
  price: string;
  period: string;
  billingNote: string;
  description: string;
  featured?: boolean;
  ctaLabel: string;
  benefits: string[];
}

interface AdPlan {
  key: keyof SalesPlanLinks;
  name: string;
  slotsLabel: string;
  price: string;
  period: string;
  billingNote: string;
  description: string;
  dimensions: string;
  placement: string;
  exclusive?: boolean;
  ctaLabel: string;
  highlights: string[];
}

const PARTICIPATION_PLANS: ParticipationPlan[] = [
  {
    key: 'comunidadeAssociado',
    contractPlanKey: 'comunidade_associado',
    name: 'Comunidade + Benefícios de Associado',
    eyebrow: 'Mais completo',
    price: '58,80',
    period: '/mês',
    billingNote: 'Contrato anual · cobrança recorrente e renovação automática',
    description:
      'A experiência completa: sua marca na Comunidade e Vitrine Pública somada a todos os descontos e parcerias do Associado Damas.',
    featured: true,
    ctaLabel: 'Quero Comunidade + Associado',
    benefits: [
      'Perfil oficial da sua marca na Vitrine Pública e acesso ao Clube das Membras',
      'Participação ativa no grupo, cafés de negócios e rede de indicações qualificadas',
      'Acesso integral ao catálogo de benefícios e descontos do Associado Damas',
      'Oportunidades ampliadas de parcerias e conexões estratégicas',
    ],
  },
  {
    key: 'somenteAssociado',
    contractPlanKey: 'somente_associado',
    name: 'Associado',
    eyebrow: 'Rede de benefícios',
    price: '36,90',
    period: '/mês',
    billingNote: 'Assinatura recorrente · acesso aos benefícios da rede',
    description:
      'Ideal para quem deseja aproveitar os benefícios, descontos e condições diferenciadas com profissionais e marcas parceiras.',
    ctaLabel: 'Quero ser Associado',
    benefits: [
      'Acesso ao catálogo exclusivo de benefícios e descontos em parceiros Damas',
      'Atendimento e valores diferenciados em produtos e serviços da rede',
      'Acesso às novidades e ações especiais do Projeto Associado Damas',
      'Ativação rápida e prática com assinatura digital',
    ],
  },
];

const AD_PLANS: AdPlan[] = [
  {
    key: 'logoDestaque',
    name: 'Logo em Destaque na Página/Site Oficial',
    slotsLabel: '12 espaços disponíveis',
    price: '49,90',
    period: '/mês',
    billingNote: 'Contrato de 12 meses',
    placement: 'Site Oficial + Link da Bio do Instagram',
    dimensions: '1080 × 1080 px (1:1 quadrado)',
    description:
      'Sua marca exibida em destaque visual na página, fortalecendo lembrança de marca diante de toda a audiência da comunidade.',
    ctaLabel: 'Garantir Logo em Destaque',
    highlights: [
      'Logo da sua empresa em destaque na página',
      'Presença conjunta no Link da Bio do Instagram',
      'Link direto para seu WhatsApp, Instagram ou site',
    ],
  },
  {
    key: 'anuncioP',
    name: 'Espaço Start',
    slotsLabel: '3 espaços disponíveis',
    price: '147,00',
    period: '/mês',
    billingNote: 'Contrato anual · cobrança recorrente e renovação automática',
    placement: 'Site Oficial + Link da Bio do Instagram',
    dimensions: '800 × 450 px (16:9 horizontal)',
    description:
      'Espaço publicitário dedicado em formato P no Site Oficial com arte da marca, texto de apresentação e botão de ação direta.',
    ctaLabel: 'Reservar Espaço Start',
    highlights: [
      'Inserção no espaço comercial P do Site Oficial',
      'Inserção no Link da Bio do Instagram',
      'Arte dedicada + descrição + botão direto para contato',
    ],
  },
  {
    key: 'anuncioM',
    name: 'Espaço Plus',
    slotsLabel: '2 espaços disponíveis',
    price: '297,00',
    period: '/mês',
    billingNote: 'Contrato anual · cobrança recorrente e renovação automática',
    placement: 'Site Oficial + Link da Bio do Instagram',
    dimensions: '1000 × 600 px (5:3 horizontal)',
    description:
      'Espaço de destaque intermediário (formato M em 2 colunas) com maior presença visual e alto impacto para sua campanha.',
    ctaLabel: 'Reservar Espaço Plus',
    highlights: [
      'Inserção em destaque formato M no Site Oficial',
      'Inserção no Link da Bio do Instagram',
      'Maior área visual, descrição estratégica e CTA direto',
    ],
  },
  {
    key: 'anuncioG',
    name: 'Espaço Prime',
    slotsLabel: '1 espaço exclusivo',
    price: '547,00',
    period: '/mês',
    billingNote: 'Contrato anual · cobrança recorrente e renovação automática',
    placement: 'Site Oficial + Link da Bio do Instagram',
    dimensions: '1200 × 750 px (16:10 horizontal)',
    description:
      'Máxima visibilidade: o único banner principal formato G em largura total no Site Oficial combinado com presença no Link da Bio.',
    exclusive: true,
    ctaLabel: 'Reservar Espaço Prime',
    highlights: [
      'Exclusividade: apenas 1 espaço G em banner principal no Site',
      'Inserção privilegiada no Link da Bio do Instagram',
      'Destaque máximo com imagem ampla, copy e botão de conversão',
    ],
  },
];

export const SalesPage: React.FC<SalesPageProps> = ({ settings, onNavigate, onOpenContract }) => {
  const [startingPlanKey, setStartingPlanKey] = useState<string | null>(null);
  const brandName = settings.brandName || 'Damas em movimento';
  const brandLogo = settings.logo || '/icon-512.png';
  const cityLabel = (settings.siteFooterCity || 'Cabreúva · SP').trim();

  const founderName = (settings.founderName || DEFAULT_FOUNDER_CONTENT.name).trim();
  const founderRole = (settings.founderRole || DEFAULT_FOUNDER_CONTENT.role).trim();
  const founderImage = settings.founderImage || DEFAULT_FOUNDER_CONTENT.image;
  const founderBio = (settings.founderBio || DEFAULT_FOUNDER_CONTENT.bio).trim();
  const founderQuote = (settings.founderQuote || DEFAULT_FOUNDER_CONTENT.quote).trim();
  const founderBioParagraphs = founderBio
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const instagramUrl = buildInstagramUrl(
    settings.instagramUrl || 'https://instagram.com/damas.emmovimento'
  );
  const tiktokUrl = buildTiktokUrl(settings.siteFooterTiktokUrl || '');
  const youtubeUrl = sanitizeExternalUrl(settings.siteFooterYoutubeUrl || '');
  const adminWhatsappRaw = (
    settings.joinQuestionnaireWhatsapp ||
    settings.adminWhatsapp ||
    ''
  ).trim();
  const generalWhatsappUrl = adminWhatsappRaw
    ? buildWhatsAppUrl(
        adminWhatsappRaw,
        `Olá! Estava na página Quero Fazer Parte do ${brandName} e gostaria de tirar uma dúvida sobre os planos.`
      )
    : '';

  const getCheckoutHref = (
    planKey: keyof SalesPlanLinks,
    planLabel: string,
    priceLabel: string
  ): string => {
    const configured = sanitizeExternalUrl(settings.salesPlanLinks?.[planKey] || '');
    if (configured) return configured;
    if (adminWhatsappRaw) {
      return buildWhatsAppUrl(
        adminWhatsappRaw,
        `Olá! Vim pela página Quero Fazer Parte do ${brandName} e quero contratar: *${planLabel}* (${priceLabel}). Pode me enviar o link de pagamento?`
      );
    }
    return instagramUrl;
  };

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

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStartPlanContract = async (plan: ParticipationPlan) => {
    if (startingPlanKey) return;
    setStartingPlanKey(plan.contractPlanKey);
    try {
      const res = await api.publicStartContractFromSales(plan.contractPlanKey);
      if (res.slug) {
        if (onOpenContract) {
          onOpenContract(res.slug);
        } else {
          window.location.assign(`/contrato/${encodeURIComponent(res.slug)}`);
        }
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível preparar seu contrato agora. Tente novamente em instantes.'
      );
    } finally {
      setStartingPlanKey(null);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAF8] text-[#0C261A] antialiased selection:bg-[#25D366]/25 selection:text-[#0B3B24]">
      {/* ==================== HERO / TOPO NO PADRÃO DO /SITE ==================== */}
      <section className="relative z-20 w-full min-h-[600px] lg:min-h-[680px] overflow-x-clip flex flex-col justify-between">
        {/* Background Video + Scrim */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none select-none"
          style={{ backgroundColor: '#12100d' }}
          aria-hidden="true"
        >
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/hero-poster.jpg"
            className="w-full h-full object-cover object-center scale-[1.03]"
          >
            <source src="/hero-video.mp4" type="video/mp4" />
          </video>

          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(108deg, rgba(8, 28, 17, 0.92) 0%, rgba(11, 41, 24, 0.80) 48%, rgba(12, 22, 16, 0.62) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-28"
            style={{
              background: 'linear-gradient(0deg, rgba(8, 28, 17, 0.85) 0%, rgba(8, 28, 17, 0) 100%)',
            }}
          />
        </div>

        {/* Floating Pill Header — identical visual standard as /site */}
        <header className="relative z-30 w-full px-3 sm:px-6 pt-3.5 sm:pt-6">
          <div className="max-w-6xl mx-auto rounded-full bg-white/95 backdrop-blur-xl border border-white/80 shadow-[0_12px_36px_rgba(0,0,0,0.22)] px-2.5 sm:px-5 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-6">
            <button
              type="button"
              onClick={() => onNavigate('site')}
              className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer text-left"
            >
              <img
                src={brandLogo}
                alt={brandName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 sm:w-9 sm:h-9 rounded-full object-cover border border-stone-200 bg-white shrink-0"
              />
              <span className="font-serif font-bold text-[13.5px] sm:text-lg text-stone-900 tracking-tight whitespace-nowrap shrink-0">
                {brandName}
              </span>
            </button>

            <nav
              aria-label="Navegação da página"
              className="hidden md:flex items-center gap-6 text-xs font-semibold text-stone-700"
            >
              <button
                type="button"
                onClick={() => scrollToSection('perfis')}
                className="hover:text-[#0B3B24] transition-colors cursor-pointer whitespace-nowrap"
              >
                Comunidade × Associado
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('planos')}
                className="hover:text-[#0B3B24] transition-colors cursor-pointer whitespace-nowrap"
              >
                Planos
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('anuncios')}
                className="hover:text-[#0B3B24] transition-colors cursor-pointer whitespace-nowrap"
              >
                Anúncios
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('projeto')}
                className="hover:text-[#0B3B24] transition-colors cursor-pointer whitespace-nowrap"
              >
                O Projeto
              </button>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#0B3B24] hover:bg-[#0B3B24]/8 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Store size={14} />
                <span>Vitrine</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('planos')}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 rounded-full bg-[#0B3B24] hover:bg-[#115233] text-white text-[11px] sm:text-xs font-bold tracking-wide transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>Ver Planos</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </header>

        {/* Hero Main Content — 2-column layout with Sales Copy + WhatsApp Community Phone Mockup */}
        <div className="relative z-20 max-w-6xl mx-auto w-full px-5 sm:px-8 pt-10 pb-14 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* LEFT COLUMN: Editorial Headline + CTAs */}
            <div className="lg:col-span-7">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.26em] text-[#4ADE80] mb-4"
              >
                Quero Fazer Parte · {brandName}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.06 }}
                className="font-serif font-bold text-[2.15rem] sm:text-5xl lg:text-[3.35rem] leading-[1.08] tracking-tight text-white"
                style={{ color: '#FFFFFF' }}
              >
                Sua marca em movimento ao lado de mulheres que fazem negócios acontecer.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.14 }}
                className="mt-5 text-sm sm:text-base lg:text-[17px] leading-relaxed text-white/85 max-w-xl"
              >
                Escolha como participar do nosso ecossistema: entre para a Comunidade, torne-se
                Associado Damas ou dê destaque à sua empresa com anúncios no Site Oficial e no Link
                da Bio do Instagram.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.22 }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => scrollToSection('planos')}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.14em] shadow-[0_14px_34px_rgba(37,211,102,0.28)] transition-all cursor-pointer text-center"
                >
                  <span>Ver Planos de Participação</span>
                  <ArrowRight size={15} className="shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('anuncios')}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/25 text-white text-xs sm:text-[13px] font-bold tracking-wide backdrop-blur-sm transition-colors cursor-pointer text-center"
                >
                  <Megaphone size={15} className="text-[#4ADE80] shrink-0" />
                  <span>Espaços para Anúncios</span>
                </button>
              </motion.div>

              {/* Clean trust line */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.32 }}
                className="mt-9 pt-6 border-t border-white/15 flex flex-wrap gap-x-7 gap-y-2.5 text-xs font-medium text-white/75"
              >
                <span className="inline-flex items-center gap-2">
                  <Check size={14} className="text-[#4ADE80]" />
                  Curadoria ativa de marcas
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check size={14} className="text-[#4ADE80]" />
                  Vitrine Pública & Networking real
                </span>
                <span className="inline-flex items-center gap-2">
                  <Check size={14} className="text-[#4ADE80]" />
                  Encontros presenciais em {cityLabel}
                </span>
              </motion.div>
            </div>

            {/* RIGHT COLUMN: Phone Mockup showing the value & importance of being part of the group */}
            <div className="lg:col-span-5 relative flex flex-col items-center lg:items-end justify-center pt-4 lg:pt-0">
              <div className="relative h-[430px] sm:h-auto w-full flex items-start justify-center lg:justify-end">
                <div className="relative h-fit w-[328px] sm:w-full sm:max-w-[330px] flex items-start justify-center origin-top scale-[0.78] sm:scale-100">
                  {/* Floating Tag 1 — Top Right */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.16, duration: 0.5 }}
                    className="absolute -top-6 right-0 sm:-top-8 sm:-right-4 z-30"
                  >
                    <motion.button
                      type="button"
                      onClick={() => scrollToSection('planos')}
                      animate={{
                        y: [0, -10, -2, 8, 0],
                        x: [0, 6, -3, 4, 0],
                        rotate: [-1.2, 1.8, -0.6, 1.2, -1.2],
                      }}
                      transition={{ duration: 3.9, repeat: Infinity, ease: 'easeInOut' }}
                      className="flex items-center gap-2.5 rounded-2xl bg-white/96 backdrop-blur-md px-3 py-2 shadow-[0_16px_38px_rgba(0,0,0,0.36)] border border-white/90 cursor-pointer will-change-transform"
                    >
                      <span className="w-8 h-8 rounded-xl bg-[#25D366]/18 text-[#15803D] flex items-center justify-center shrink-0">
                        <Store size={15} />
                      </span>
                      <div className="text-left leading-tight">
                        <p className="text-[11.5px] font-bold text-stone-900 whitespace-nowrap">
                          Visibilidade todo dia
                        </p>
                        <p className="text-[10px] text-stone-600 whitespace-nowrap">
                          Vitrine Pública ativa 24h
                        </p>
                      </div>
                    </motion.button>
                  </motion.div>

                  {/* Floating Tag 2 — Middle Left */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.26, duration: 0.5 }}
                    className="absolute top-[130px] -left-2 sm:top-24 sm:-left-20 lg:-left-24 z-30"
                  >
                    <motion.button
                      type="button"
                      onClick={() => scrollToSection('perfis')}
                      animate={{
                        y: [0, 10, -4, -10, 0],
                        x: [0, -6, 5, -3, 0],
                        rotate: [1.4, -1.6, 0.8, -1.2, 1.4],
                      }}
                      transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="flex items-center gap-2 rounded-2xl bg-white/96 backdrop-blur-md px-3 py-2 shadow-[0_16px_38px_rgba(0,0,0,0.34)] border border-white/90 cursor-pointer will-change-transform"
                    >
                      <img
                        src="/icon-512.png"
                        alt={brandName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-xl object-contain border border-emerald-200 bg-white p-0.5 shrink-0"
                      />
                      <div className="text-left leading-tight">
                        <p className="text-[11.5px] font-bold text-stone-900 whitespace-nowrap">
                          Rede que indica você
                        </p>
                        <p className="text-[10px] text-stone-600 whitespace-nowrap">
                          +300 mulheres conectadas
                        </p>
                      </div>
                      <span className="w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    </motion.button>
                  </motion.div>

                  {/* Floating Tag 3 — Lower Left */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.34, duration: 0.5 }}
                    className="absolute bottom-10 -right-1 sm:right-auto sm:bottom-12 sm:-left-16 lg:-left-20 z-30"
                  >
                    <motion.button
                      type="button"
                      onClick={() => scrollToSection('anuncios')}
                      animate={{
                        y: [0, -9, 9, -3, 0],
                        x: [0, -5, 6, -2, 0],
                        rotate: [-1.2, 1.6, -1.4, 0.7, -1.2],
                      }}
                      transition={{ duration: 4.3, repeat: Infinity, ease: 'easeInOut' }}
                      className="flex items-center gap-2 rounded-2xl bg-white/96 backdrop-blur-md px-3 py-2 shadow-[0_16px_38px_rgba(0,0,0,0.36)] border border-white/90 cursor-pointer will-change-transform"
                    >
                      <span className="w-8 h-8 rounded-xl bg-[#25D366] text-[#072616] flex items-center justify-center shrink-0">
                        <Calendar size={14} />
                      </span>
                      <div className="text-left leading-tight">
                        <p className="text-[11.5px] font-bold text-stone-900 whitespace-nowrap">
                          Parcerias & Negócios
                        </p>
                        <p className="text-[10px] text-stone-600 flex items-center gap-1 whitespace-nowrap">
                          <MapPin size={10} className="text-stone-500 shrink-0" />
                          <span>{cityLabel}</span>
                        </p>
                      </div>
                    </motion.button>
                  </motion.div>

                  {/* Phone Mockup Frame */}
                  <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="relative z-20 h-fit w-[288px] sm:w-[308px] rounded-[2.5rem] bg-[#141416] p-[9px] sm:p-[10px] shadow-[0_26px_64px_rgba(0,0,0,0.54)] border border-white/20"
                  >
                    <div className="rounded-[2rem] overflow-hidden bg-[#efeae2] flex flex-col">
                      {/* iOS Status Bar */}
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

                      {/* WhatsApp Group Header */}
                      <div className="bg-[#075E54] px-3.5 pb-3 pt-1 text-white border-b border-black/10">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-white p-1 shadow-md border-2 border-white/90 shrink-0 overflow-hidden">
                            <img
                              src="/icon-512.png"
                              alt={brandName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain rounded-xl"
                            />
                          </div>
                          <div className="min-w-0 flex-1 text-left">
                            <p className="font-serif font-bold text-[13.5px] leading-tight text-white truncate">
                              {brandName}
                            </p>
                            <p className="text-[10px] text-emerald-100/95 truncate mt-0.5">
                              Comunidade Oficial · Negócios Reais
                            </p>
                            <p className="text-[9px] text-white/75 truncate">
                              Jaqueline, Camila, Tânia, Renata...
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Conversation Body focused on WHY joining transforms your business */}
                      <div
                        className="px-3 py-2.5 space-y-2 text-left relative"
                        style={{
                          backgroundColor: '#efeae2',
                          backgroundImage:
                            'radial-gradient(rgba(120, 100, 80, 0.08) 1px, transparent 1px)',
                          backgroundSize: '14px 14px',
                        }}
                      >
                        <div className="flex justify-center">
                          <span className="px-2.5 py-0.5 rounded-md bg-white/85 text-[9px] font-medium text-stone-600 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                            Por que fazer parte?
                          </span>
                        </div>

                        <div className="bg-white rounded-xl rounded-tl-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[94%]">
                          <p className="text-[10px] font-bold text-[#9f1d52]">
                            Camila · Estética & Bem-Estar
                          </p>
                          <p className="text-[11px] leading-snug text-stone-800 mt-0.5">
                            Meninas, só passando para agradecer! Fechei 3 clientes novas essa semana
                            que me encontraram direto pela Vitrine do Damas.
                          </p>
                          <div className="flex justify-end mt-0.5">
                            <span className="text-[9px] text-stone-400 tabular-nums">10:08</span>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl rounded-tl-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[94%]">
                          <p className="text-[10px] font-bold text-teal-700">
                            Tânia · Gastronomia
                          </p>
                          <p className="text-[11px] leading-snug text-stone-800 mt-0.5">
                            Entrar nesse grupo mudou meu negócio! Além das indicações, já fechei 2
                            parcerias no último café presencial.
                          </p>
                          <div className="flex justify-end mt-0.5">
                            <span className="text-[9px] text-stone-400 tabular-nums">10:10</span>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <div className="bg-[#d9fdd3] rounded-xl rounded-tr-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[90%]">
                            <p className="text-[11px] leading-snug text-stone-900">
                              Aqui você não empreende sozinha — tem uma rede inteira indicando sua
                              marca todos os dias!
                            </p>
                            <div className="flex items-center justify-end gap-1 mt-0.5">
                              <span className="text-[9px] text-stone-500 tabular-nums">10:12</span>
                              <CheckCheck size={12} className="text-sky-500" />
                            </div>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl rounded-tl-sm px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.09)] max-w-[94%]">
                          <p className="text-[10px] font-bold text-amber-700 flex items-center gap-1">
                            <Sparkles size={10} />
                            <span>Jaqueline · Idealizadora</span>
                          </p>
                          <p className="text-[11px] leading-snug text-stone-800 mt-0.5">
                            Quando mulheres fortes caminham juntas, cada marca cresce com
                            autoridade e resultado real.
                          </p>
                          <div className="flex justify-end mt-0.5">
                            <span className="text-[9px] text-stone-400 tabular-nums">10:14</span>
                          </div>
                        </div>
                      </div>

                      {/* Input Bar */}
                      <div className="bg-[#f0f2f5] px-2.5 pt-2 pb-1.5 border-t border-stone-200/80">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 rounded-full bg-white px-3 py-1.5 text-[10px] text-stone-400 text-left shadow-xs">
                            Sua marca também pode estar aqui...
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

      {/* ==================== BLOCO DE AUTORIDADE & CITAÇÃO EDITORIAL ==================== */}
      <section className="relative z-10 py-14 sm:py-20 px-5 sm:px-8 bg-[#F4F8F5] border-b border-[#0B3B24]/10">
        <div className="max-w-5xl mx-auto">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center justify-center gap-4 sm:gap-5 mx-auto">
              <div className="w-[76px] h-[76px] sm:w-[86px] sm:h-[86px] rounded-2xl bg-white border-2 border-[#0B3B24]/25 p-1.5 shadow-[0_6px_18px_rgba(11,59,36,0.08)] overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={brandLogo}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left">
                <h2 className="font-serif font-bold text-[1.75rem] sm:text-[2.2rem] text-[#0B3B24] leading-tight">
                  Por que fazer parte
                </h2>
                <p className="text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#15803D] mt-1">
                  Autoridade &amp; Rede Real · {cityLabel}
                </p>
              </div>
            </div>

            <div className="rounded-[1.75rem] bg-white border border-[#0B3B24]/12 px-6 sm:px-10 py-7 sm:py-9 space-y-3.5 shadow-[0_10px_32px_rgba(11,59,36,0.06)]">
              <div className="flex justify-center text-[#15803D]">
                <Quote size={26} strokeWidth={1.7} />
              </div>
              <blockquote className="font-serif italic text-[1.18rem] sm:text-[1.42rem] lg:text-[1.55rem] leading-[1.6] text-[#143D28]">
                &ldquo;Empreender sozinha exige o dobro de esforço para chegar na metade do caminho.
                Quando você caminha em uma rede curada de mulheres que indicam, confiam e fazem
                negócios juntas, sua marca cresce com autoridade todos os dias.&rdquo;
              </blockquote>
            </div>

            <p className="text-[14.5px] sm:text-[15.5px] leading-relaxed text-[#395244] max-w-2xl mx-auto">
              O <strong className="text-[#0C261A]">{brandName}</strong> nasceu para ser muito mais
              do que um grupo de mensagens: é um ecossistema estruturado em{' '}
              <strong className="text-[#0C261A]">{cityLabel}</strong> que transforma visibilidade
              digital, indicações qualificadas e encontros presenciais em resultados reais para o
              seu negócio.
            </p>
          </div>

          <div className="mt-10 pt-8 border-t border-[#0B3B24]/10 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
            <div className="rounded-2xl bg-white border border-[#0B3B24]/12 p-5 text-center shadow-[0_4px_16px_rgba(11,59,36,0.04)]">
              <p className="font-serif font-bold text-2xl sm:text-[1.7rem] text-[#0B3B24] leading-none">
                +300 empreendedoras
              </p>
              <p className="text-xs sm:text-[13px] text-[#3F594B] mt-2 leading-relaxed">
                Uma comunidade ativa, curada e consolidada de mulheres que movimentam a economia
                local.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0B3B24]/12 p-5 text-center shadow-[0_4px_16px_rgba(11,59,36,0.04)]">
              <p className="font-serif font-bold text-2xl sm:text-[1.7rem] text-[#0B3B24] leading-none">
                Visibilidade 24h
              </p>
              <p className="text-xs sm:text-[13px] text-[#3F594B] mt-2 leading-relaxed">
                Sua empresa posicionada com profissionalismo na Vitrine Pública, no Site Oficial e
                nos canais do grupo.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#0B3B24]/12 p-5 text-center shadow-[0_4px_16px_rgba(11,59,36,0.04)]">
              <p className="font-serif font-bold text-2xl sm:text-[1.7rem] text-[#0B3B24] leading-none">
                Conexões que vendem
              </p>
              <p className="text-xs sm:text-[13px] text-[#3F594B] mt-2 leading-relaxed">
                Indicações qualificadas, cafés de negócios e parcerias estratégicas que encurtam o
                caminho até novos clientes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== PARTICIPANTE DA COMUNIDADE × ASSOCIADO ==================== */}
      <section id="perfis" className="py-16 sm:py-24 px-5 sm:px-8 bg-[#F2F7F4] border-b border-[#0B3B24]/10">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#15803D]">
              Entenda a diferença
            </p>
            <h2 className="font-serif font-bold text-3xl sm:text-4xl text-[#0B3B24] leading-[1.12] mt-2">
              Participante da Comunidade × Associado Damas
            </h2>
            <p className="text-sm sm:text-[15px] text-[#3F594B] mt-3 leading-relaxed">
              Conheça o papel de cada modalidade para escolher o formato que melhor acompanha o seu
              momento — ou combine os dois para viver o ecossistema completo.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Participante da Comunidade */}
            <article className="rounded-[2rem] bg-white border border-[#0B3B24]/15 p-7 sm:p-9 shadow-[0_12px_36px_rgba(11,59,36,0.05)] flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#0B3B24] text-white flex items-center justify-center shrink-0">
                    <Users size={22} />
                  </div>
                  <div>
                    <p className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
                      Modalidade 01
                    </p>
                    <h3 className="font-serif font-bold text-2xl text-[#0B3B24] leading-tight">
                      Participante da Comunidade
                    </h3>
                  </div>
                </div>

                <p className="text-[14.5px] leading-relaxed text-[#2F473B]">
                  É a empreendedora que integra ativamente a rede{' '}
                  <strong className="text-[#0B3B24]">{brandName}</strong> para divulgar seu
                  negócio, construir autoridade local e gerar novas conexões comerciais junto a
                  outras mulheres empreendedoras.
                </p>

                <ul className="mt-6 space-y-3 border-t border-[#0B3B24]/10 pt-5">
                  {[
                    'Presença oficial da marca na Vitrine Pública para clientes finais',
                    'Participação ativa no grupo, networking organizado e indicações qualificadas',
                    'Acesso à agenda de encontros presenciais, cafés de negócios e ações da comunidade',
                    'Ambiente curado com foco em ética, parceria e crescimento real',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#233A2E]">
                      <span className="w-5 h-5 rounded-full bg-[#E6F5EC] text-[#15803D] flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={12} strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            {/* Associado Damas */}
            <article className="rounded-[2rem] bg-[#0B3B24] text-white border border-[#15803D]/40 p-7 sm:p-9 shadow-[0_18px_46px_rgba(11,59,36,0.18)] flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-[#25D366] text-[#072012] flex items-center justify-center shrink-0">
                    <Award size={22} />
                  </div>
                  <div>
                    <p className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#4ADE80]">
                      Modalidade 02
                    </p>
                    <h3 className="font-serif font-bold text-2xl text-white leading-tight" style={{ color: '#FFFFFF' }}>
                      Associado Damas
                    </h3>
                  </div>
                </div>

                <p className="text-[14.5px] leading-relaxed text-white/85">
                  É quem participa da nossa rede de vantagens e parcerias exclusivas — aproveitando
                  condições especiais em produtos e serviços das marcas parceiras e fortalecendo a
                  economia local liderada por mulheres.
                </p>

                <ul className="mt-6 space-y-3 border-t border-white/15 pt-5">
                  {[
                    'Acesso a descontos e benefícios exclusivos em empresas parceiras da rede',
                    'Condições especiais pensadas para gerar economia real no dia a dia',
                    'Pode ser contratado isoladamente ou combinado com a participação na Comunidade',
                    'Conexão direta com negócios de confiança indicados pelo movimento',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-white/90">
                      <span className="w-5 h-5 rounded-full bg-[#25D366]/20 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={12} strokeWidth={3} />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ==================== BLOCO 1 — PLANOS DE PARTICIPAÇÃO ==================== */}
      <section id="planos" className="py-16 sm:py-24 px-5 sm:px-8 bg-white border-b border-[#0B3B24]/10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-14">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.24em] text-[#15803D]">
              Bloco 1 · Planos de Participação
            </p>
            <h2 className="font-serif font-bold text-3xl sm:text-4xl lg:text-[2.6rem] text-[#0B3B24] leading-[1.1] mt-2">
              Escolha o seu plano para fazer parte
            </h2>
            <p className="text-sm sm:text-[15px] text-[#3F594B] mt-3 leading-relaxed">
              Valores transparentes e condições claras para você entrar no movimento com segurança.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-6 lg:gap-8 items-stretch">
            {PARTICIPATION_PLANS.map((plan) => {
              const isFeatured = Boolean(plan.featured);
              const isStarting = startingPlanKey === plan.contractPlanKey;

              return (
                <article
                  key={plan.key}
                  className={`rounded-[2rem] p-7 sm:p-9 flex flex-col justify-between transition-transform duration-200 ${
                    isFeatured
                      ? 'bg-[#0B3B24] text-white border-2 border-[#25D366] shadow-[0_24px_60px_rgba(11,59,36,0.22)] md:-translate-y-1.5'
                      : 'bg-[#F8FAF8] text-[#0C261A] border-2 border-[#0B3B24]/45 shadow-[0_12px_32px_rgba(11,59,36,0.09)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`text-[10.5px] font-extrabold uppercase tracking-[0.2em] ${
                          isFeatured ? 'text-[#4ADE80]' : 'text-[#15803D]'
                        }`}
                      >
                        {plan.eyebrow}
                      </span>
                      {isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25D366] text-[#072012] text-[10px] font-extrabold uppercase tracking-wider">
                          <Crown size={11} />
                          Recomendado
                        </span>
                      )}
                    </div>

                    <h3
                      className={`font-serif font-bold text-2xl leading-tight ${
                        isFeatured ? 'text-white' : 'text-[#0B3B24]'
                      }`}
                      style={isFeatured ? { color: '#FFFFFF' } : undefined}
                    >
                      {plan.name}
                    </h3>

                    <p
                      className={`text-sm mt-2.5 leading-relaxed ${
                        isFeatured ? 'text-white/80' : 'text-[#425B4E]'
                      }`}
                    >
                      {plan.description}
                    </p>

                    {/* Price */}
                    <div
                      className={`mt-6 pt-5 border-t ${
                        isFeatured ? 'border-white/15' : 'border-[#0B3B24]/20'
                      }`}
                    >
                      <div className="flex items-baseline gap-1 tabular-nums">
                        <span
                          className={`text-sm font-bold ${
                            isFeatured ? 'text-white/80' : 'text-[#3F594B]'
                          }`}
                        >
                          R$
                        </span>
                        <span
                          className={`font-serif font-bold text-[2.6rem] leading-none tracking-tight ${
                            isFeatured ? 'text-white' : 'text-[#0B3B24]'
                          }`}
                        >
                          {plan.price}
                        </span>
                        <span
                          className={`text-sm font-semibold ${
                            isFeatured ? 'text-white/75' : 'text-[#476053]'
                          }`}
                        >
                          {plan.period}
                        </span>
                      </div>
                      <p
                        className={`text-[11.5px] font-medium mt-2 leading-snug ${
                          isFeatured ? 'text-[#86EFAC]' : 'text-[#15803D]'
                        }`}
                      >
                        {plan.billingNote}
                      </p>
                    </div>

                    <ul className="mt-6 space-y-2.5">
                      {plan.benefits.map((benefit) => (
                        <li
                          key={benefit}
                          className={`flex items-start gap-2.5 text-[13.5px] leading-snug ${
                            isFeatured ? 'text-white/90' : 'text-[#263E31]'
                          }`}
                        >
                          <Check
                            size={15}
                            strokeWidth={2.8}
                            className={`shrink-0 mt-0.5 ${
                              isFeatured ? 'text-[#4ADE80]' : 'text-[#15803D]'
                            }`}
                          />
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-2 space-y-2.5">
                    <button
                      type="button"
                      disabled={Boolean(startingPlanKey)}
                      onClick={() => handleStartPlanContract(plan)}
                      className={`w-full min-h-[52px] px-5 py-3.5 rounded-full text-xs font-extrabold uppercase tracking-[0.12em] flex items-center justify-center gap-2 text-center leading-snug transition-all cursor-pointer disabled:opacity-70 ${
                        isFeatured
                          ? 'bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] shadow-[0_12px_28px_rgba(37,211,102,0.3)]'
                          : 'bg-[#0B3B24] hover:bg-[#125535] text-white'
                      }`}
                    >
                      {isStarting ? (
                        <>
                          <Loader2 size={15} className="animate-spin shrink-0" />
                          <span>Preparando contrato...</span>
                        </>
                      ) : (
                        <>
                          <span className="text-center">{plan.ctaLabel}</span>
                          <ArrowUpRight size={15} className="shrink-0" />
                        </>
                      )}
                    </button>
                    <p
                      className={`text-[11px] font-medium text-center flex items-center justify-center gap-1.5 ${
                        isFeatured ? 'text-white/70' : 'text-[#476053]'
                      }`}
                    >
                      <FileCheck2 size={12} className={isFeatured ? 'text-[#4ADE80]' : 'text-[#15803D]'} />
                      <span>1º Contrato eletrônico · 2º Pagamento seguro via Asaas</span>
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== BLOCO 2 — ANÚNCIOS & PATROCÍNIO ==================== */}
      <section id="anuncios" className="py-16 sm:py-24 px-5 sm:px-8 bg-[#0A2918] text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
            <div className="max-w-2xl">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.24em] text-[#4ADE80]">
                Bloco 2 · Anúncios & Patrocínio
              </p>
              <h2
                className="font-serif font-bold text-3xl sm:text-4xl lg:text-[2.6rem] text-white leading-[1.1] mt-2"
                style={{ color: '#FFFFFF' }}
              >
                Destaque sua empresa no Site Oficial e no Link da Bio do Instagram
              </h2>
            </div>

            <div className="rounded-2xl bg-white/8 border border-[#4ADE80]/30 px-5 py-4 max-w-md backdrop-blur-xs">
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-[#4ADE80]">
                Dupla Exposição Garantida
              </p>
              <p className="text-xs sm:text-[13px] text-white/85 mt-1 leading-relaxed">
                Em todos os formatos abaixo, sua empresa recebe inserção no seu espaço contratado
                no <strong className="text-white">Site Oficial</strong> e também no{' '}
                <strong className="text-white">Link da Bio do Instagram</strong>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {AD_PLANS.map((ad) => {
              const href = getCheckoutHref(
                ad.key,
                `${ad.name} (${ad.slotsLabel})`,
                `R$ ${ad.price}${ad.period}`
              );
              const isExclusive = Boolean(ad.exclusive);

              return (
                <article
                  key={ad.key}
                  className={`rounded-[1.75rem] p-5 xl:p-6 flex flex-col justify-between transition-colors ${
                    isExclusive
                      ? 'bg-gradient-to-br from-[#124B2E] to-[#0B321E] border-2 border-[#4ADE80] shadow-[0_22px_54px_rgba(0,0,0,0.3)]'
                      : 'bg-white/[0.06] border border-white/80 hover:border-white'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#25D366]/18 border border-[#4ADE80]/35 text-[#86EFAC] text-[10px] font-extrabold uppercase tracking-[0.12em]">
                        <Megaphone size={11} />
                        {ad.slotsLabel}
                      </span>
                      {isExclusive && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25D366] text-[#072012] text-[9.5px] font-extrabold uppercase tracking-wider">
                          <Crown size={10} />
                          Exclusivo
                        </span>
                      )}
                    </div>

                    <h3
                      className="font-serif font-bold text-[1.35rem] leading-tight text-white"
                      style={{ color: '#FFFFFF' }}
                    >
                      {ad.name}
                    </h3>
                    <p className="text-[11.5px] font-semibold text-[#4ADE80] mt-1">
                      {ad.placement}
                    </p>

                    <p className="text-[13px] text-white/80 mt-3 leading-relaxed">
                      {ad.description}
                    </p>

                    <div className="mt-3 rounded-xl bg-white/[0.07] border border-white/12 px-3 py-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#86EFAC]">
                        Tamanho do anúncio
                      </p>
                      <p className="text-xs font-semibold text-white mt-0.5 tabular-nums">
                        {ad.dimensions}
                      </p>
                    </div>

                    {/* Price */}
                    <div className="mt-5 pt-4 border-t border-white/15">
                      <div className="flex items-baseline gap-1 tabular-nums">
                        <span className="text-xs font-bold text-white/75">R$</span>
                        <span className="font-serif font-bold text-[2.1rem] xl:text-[2.25rem] leading-none tracking-tight text-white">
                          {ad.price}
                        </span>
                        <span className="text-xs font-semibold text-white/75">{ad.period}</span>
                      </div>
                      <p className="text-[11px] font-medium text-[#86EFAC] mt-2 leading-snug">
                        {ad.billingNote}
                      </p>
                    </div>

                    <ul className="mt-4 space-y-2">
                      {ad.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-[12.5px] text-white/90 leading-snug"
                        >
                          <Check size={14} strokeWidth={2.8} className="text-[#4ADE80] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 pt-2">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full min-h-[48px] px-4 py-3 rounded-full text-[11px] font-extrabold uppercase tracking-[0.11em] flex items-center justify-center gap-1.5 text-center leading-snug transition-all ${
                        isExclusive
                          ? 'bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] shadow-[0_12px_28px_rgba(37,211,102,0.3)]'
                          : 'bg-white hover:bg-[#EAF5EE] text-[#0B3B24]'
                      }`}
                    >
                      <span className="text-center">{ad.ctaLabel}</span>
                      <ArrowUpRight size={14} className="shrink-0" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== O PROJETO & IDEALIZADORA (JAQUE) ==================== */}
      <section id="projeto" className="py-16 sm:py-24 px-5 sm:px-8 bg-white border-b border-[#0B3B24]/10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Portrait */}
          <div className="lg:col-span-5">
            <div className="relative rounded-[2rem] overflow-hidden border border-[#0B3B24]/15 bg-[#0A2918] shadow-[0_24px_60px_rgba(11,59,36,0.14)] aspect-[4/5] max-w-md mx-auto">
              <img
                src={founderImage}
                alt={founderName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-top"
              />
              <div
                className="absolute inset-x-0 bottom-0 p-6 text-white"
                style={{
                  background:
                    'linear-gradient(0deg, rgba(8, 28, 17, 0.92) 0%, rgba(8, 28, 17, 0.52) 55%, rgba(8, 28, 17, 0) 100%)',
                }}
              >
                <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#4ADE80]">
                  Idealizadora do Projeto
                </p>
                <p className="font-serif font-bold text-2xl text-white mt-0.5 leading-tight">
                  {founderName}
                </p>
                <p className="text-xs text-white/80 mt-0.5">{founderRole}</p>
              </div>
            </div>
          </div>

          {/* Narrative */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#15803D]">
                Sobre o Projeto
              </p>
              <h2 className="font-serif font-bold text-3xl sm:text-4xl text-[#0B3B24] leading-[1.12] mt-2">
                Um ecossistema vivo criado para dar visibilidade, estrutura e movimento a negócios femininos.
              </h2>
            </div>

            <div className="space-y-4 text-[15px] leading-relaxed text-[#2F473B]">
              {founderBioParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {founderQuote && (
              <blockquote className="relative pl-5 pr-5 py-4 border-l-2 border-[#15803D] bg-[#F4FAF6] rounded-r-2xl">
                <Quote size={18} className="text-[#15803D]/45 mb-1.5" />
                <p className="font-serif italic text-[17px] sm:text-lg text-[#0B3B24] leading-snug">
                  &ldquo;{founderQuote}&rdquo;
                </p>
                <footer className="mt-2 text-xs font-bold uppercase tracking-[0.14em] text-[#15803D]">
                  — {founderName}
                </footer>
              </blockquote>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              <div className="rounded-2xl border border-[#0B3B24]/12 bg-[#F8FAF8] p-4">
                <Store size={18} className="text-[#15803D] mb-2" />
                <p className="font-serif font-bold text-base text-[#0B3B24]">Vitrine Pública</p>
                <p className="text-xs text-[#476053] mt-1 leading-relaxed">
                  Clientes encontram sua marca e serviços todos os dias com facilidade.
                </p>
              </div>
              <div className="rounded-2xl border border-[#0B3B24]/12 bg-[#F8FAF8] p-4">
                <Handshake size={18} className="text-[#15803D] mb-2" />
                <p className="font-serif font-bold text-base text-[#0B3B24]">Indicações Reais</p>
                <p className="text-xs text-[#476053] mt-1 leading-relaxed">
                  Rede de confiança que movimenta parcerias e novas oportunidades.
                </p>
              </div>
              <div className="rounded-2xl border border-[#0B3B24]/12 bg-[#F8FAF8] p-4">
                <Sparkles size={18} className="text-[#15803D] mb-2" />
                <p className="font-serif font-bold text-base text-[#0B3B24]">Encontros Locais</p>
                <p className="text-xs text-[#476053] mt-1 leading-relaxed">
                  Cafés de negócios e eventos presenciais que fortalecem conexões.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== DUVIDAS / ATENDIMENTO DIRETO ==================== */}
      <section className="py-14 sm:py-16 px-5 sm:px-8 bg-[#F4FAF6] border-b border-[#0B3B24]/10">
        <div className="max-w-4xl mx-auto rounded-[2rem] bg-white border border-[#0B3B24]/14 p-7 sm:p-10 shadow-[0_12px_36px_rgba(11,59,36,0.06)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#15803D]">
              Atendimento Personalizado
            </p>
            <h2 className="font-serif font-bold text-2xl sm:text-3xl text-[#0B3B24] leading-tight mt-1">
              Ficou com alguma dúvida sobre qual opção escolher?
            </h2>
            <p className="text-sm text-[#425B4E] mt-2 leading-relaxed">
              Fale diretamente com a nossa gestão no WhatsApp para tirar dúvidas sobre os planos da
              comunidade, Associado Damas ou disponibilidade dos espaços publicitários.
            </p>
          </div>

          {generalWhatsappUrl && (
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold uppercase tracking-[0.14em] transition-colors shadow-md text-center"
            >
              <WhatsAppIcon size={18} className="text-white" />
              <span>Falar no WhatsApp</span>
            </a>
          )}
        </div>
      </section>

      {/* ==================== RODAPÉ EDITORIAL (SEM LINK PARA /CLUBE) ==================== */}
      <footer className="bg-[#082416] text-white px-5 sm:px-8 pt-10 pb-8 text-center">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/25 hover:border-white/50 text-white/90 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              <ArrowUp size={13} />
              <span>Topo</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-3">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 rounded-full border border-white/25 hover:border-[#4ADE80] hover:text-[#4ADE80] text-white/90 flex items-center justify-center transition-colors"
            >
              <Instagram size={16} />
            </a>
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
            {generalWhatsappUrl && (
              <a
                href={generalWhatsappUrl}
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
          <div className="relative py-3 sm:py-4 flex items-center justify-center overflow-visible">
            <p
              style={{
                fontSize: 'clamp(2.4rem, 7.6vw, 5.2rem)',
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
              <p>
                © {new Date().getFullYear()} {brandName} · Todos os direitos reservados.
              </p>
              <p>{cityLabel}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
