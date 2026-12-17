import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Users,
  Calendar,
  Store,
  ArrowRight,
  CheckCircle2,
  MapPin,
  HeartHandshake,
} from 'lucide-react';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
} from '../types';
import { getBrandTheme } from '../utils/brandTheme';
import { PreRegisterModal } from './PreRegisterModal';

interface OfficialSiteProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  brands: BrandProfile[];
  events: CommunityEvent[];
  onNavigate: (route: AppRoute) => void;
}

export const OfficialSite: React.FC<OfficialSiteProps> = ({
  settings,
  brands,
  categories,
  events,
  onNavigate,
}) => {
  const theme = getBrandTheme(settings);
  const [preRegOpen, setPreRegOpen] = useState(false);

  const featuredBrands = brands.filter((b) => b.featured).slice(0, 6);
  const previewBrands = featuredBrands.length > 0 ? featuredBrands : brands.slice(0, 6);
  const activeEvents = events.filter((e) => e.active).slice(0, 3);

  const pillars = [
    {
      icon: Store,
      title: 'Vitrine Pública de Marcas',
      desc: 'Cada participante tem sua marca apresentada com busca por nome, área e serviços, gerando novos clientes fora do grupo.',
    },
    {
      icon: Sparkles,
      title: 'Divulgação Organizada',
      desc: 'Espaço exclusivo para que as empreendedoras da comunidade apresentem suas ofertas, novidades e diferenciais todos os dias.',
    },
    {
      icon: HeartHandshake,
      title: 'Conexões & Indicações Reais',
      desc: 'Encontre em segundos quem faz o que você precisa dentro da comunidade e fortaleça negócios liderados por mulheres.',
    },
    {
      icon: Calendar,
      title: 'Encontros & Eventos Presenciais',
      desc: 'Palestras, cafés de negócios e encontros durante o ano pensados para gerar parcerias reais e crescimento conjunto.',
    },
  ];

  return (
    <div className="flex-grow flex flex-col w-full pb-20">
      {/* Top Bar — NO Clube link */}
      <header
        className="sticky top-0 z-40 w-full backdrop-blur-xl border-b"
        style={{ backgroundColor: theme.headerBg, borderColor: theme.primaryBorder }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={settings.logo || '/icon-512.png'}
              alt={settings.brandName}
              className="w-10 h-10 rounded-full object-cover border shrink-0"
              style={{ borderColor: theme.primary }}
            />
            <span
              className="font-serif font-bold text-lg truncate"
              style={{ color: theme.brandText }}
            >
              {settings.brandName || 'Damas em movimento'}
            </span>
          </div>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer"
              style={{
                borderColor: theme.primaryBorderStrong,
                color: theme.text,
                backgroundColor: theme.primaryTint05,
              }}
            >
              Vitrine de Marcas
            </button>
            <button
              type="button"
              onClick={() => setPreRegOpen(true)}
              className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              Quero Participar
            </button>
          </nav>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-14 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-7 space-y-6 text-center lg:text-left"
          >
            <p
              className="text-xs font-bold uppercase tracking-[0.22em]"
              style={{ color: theme.primary }}
            >
              {settings.siteHeroBadge || 'COMUNIDADE SELETA DE EMPREENDEDORAS'}
            </p>

            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-serif font-bold leading-[1.08] tracking-tight"
              style={{ color: theme.brandText }}
            >
              {settings.siteHeroTitle ||
                'Mulheres que constroem negócios, geram conexões e crescem juntas.'}
            </h1>

            <p
              className="text-base sm:text-lg leading-relaxed max-w-2xl mx-auto lg:mx-0"
              style={{ color: theme.textMuted }}
            >
              {settings.siteHeroSubtitle ||
                'A Damas em movimento reúne quase 300 empreendedoras em um ecossistema curado para gerar visibilidade real, indicações qualificadas e parcerias duradouras.'}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('vitrine')}
                className="px-7 py-4 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                <span>Explorar Vitrine de Marcas</span>
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => setPreRegOpen(true)}
                className="px-7 py-4 rounded-full text-xs font-bold uppercase tracking-widest border cursor-pointer transition-transform active:scale-95"
                style={{
                  borderColor: theme.primaryBorderStrong,
                  color: theme.text,
                  backgroundColor: theme.cardBg,
                }}
              >
                Quero Fazer Parte
              </button>
            </div>

            <div
              className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs font-semibold"
              style={{ color: theme.textMuted }}
            >
              <span className="flex items-center gap-2">
                <Users size={15} style={{ color: theme.primary }} />
                {settings.siteMembersCountLabel || '+300 empreendedoras conectadas'}
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} style={{ color: theme.primary }} />
                Curadoria e seleção prévia
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-5 flex justify-center"
          >
            <div
              className="w-full max-w-sm rounded-[2rem] border backdrop-blur-xl p-8 text-center space-y-5 shadow-2xl"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
            >
              <div
                className="w-44 h-44 mx-auto rounded-full p-2 border-2 shadow-xl overflow-hidden"
                style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
              >
                <img
                  src={settings.logo || '/icon-512.png'}
                  alt={settings.brandName}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div className="space-y-1.5">
                <p className="font-script text-3xl" style={{ color: theme.primary }}>
                  {settings.brandName || 'Damas em movimento'}
                </p>
                <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                  {settings.slogan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreRegOpen(true)}
                className="w-full py-3 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm cursor-pointer"
                style={{
                  backgroundColor: theme.buttonBg,
                  color: theme.buttonContrast,
                }}
              >
                Quero Fazer Parte do Grupo
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* About & Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 w-full space-y-10">
        <div className="max-w-3xl space-y-3">
          <h2 className="text-2xl sm:text-3xl font-serif font-bold" style={{ color: theme.brandText }}>
            {settings.siteAboutTitle || 'Muito além de um grupo: uma vitrine viva de negócios femininos'}
          </h2>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: theme.textMuted }}>
            {settings.siteAboutText ||
              'Aqui você conhece quem está por trás de cada marca, encontra profissionais de confiança para contratar ou indicar, acompanha oportunidades exclusivas e participa de encontros pensados para fortalecer o empreendedorismo feminino.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-3xl border backdrop-blur-xl p-6 space-y-3 shadow-md"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{ backgroundColor: theme.primaryTint12, color: theme.primary }}
                >
                  <Icon size={20} />
                </div>
                <h3 className="font-serif font-bold text-lg" style={{ color: theme.text }}>
                  {pillar.title}
                </h3>
                <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Preview of Brands */}
      {previewBrands.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 w-full space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
                Vitrine da Comunidade
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-1" style={{ color: theme.brandText }}>
                Conheça algumas marcas do grupo
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              style={{ color: theme.primary }}
            >
              <span>Ver todas na Vitrine</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {previewBrands.map((brand) => (
              <div
                key={brand.id}
                onClick={() => onNavigate('vitrine')}
                className="rounded-2xl border backdrop-blur-xl p-3 text-center space-y-2.5 cursor-pointer transition-transform hover:-translate-y-1"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div className="aspect-square rounded-xl overflow-hidden border" style={{ borderColor: theme.primaryBorder }}>
                  <img
                    src={brand.logo || '/icon-512.png'}
                    alt={brand.brandName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div>
                  <p className="font-serif font-bold text-xs truncate" style={{ color: theme.text }}>
                    {brand.brandName}
                  </p>
                  <p className="text-[10px] truncate" style={{ color: theme.textMuted }}>
                    {brand.categoryName || brand.ownerName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events Teaser — NO Clube link */}
      {activeEvents.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
              Agenda da Comunidade
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-1" style={{ color: theme.brandText }}>
              Próximos Encontros & Eventos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {activeEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-3xl border backdrop-blur-xl overflow-hidden shadow-md flex flex-col"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                {ev.image && (
                  <div className="aspect-square max-h-56 w-full overflow-hidden">
                    <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold" style={{ color: theme.primary }}>
                      {ev.dateBr} {ev.timeBr ? `· ${ev.timeBr}` : ''}
                    </span>
                    <h3 className="font-serif font-bold text-lg" style={{ color: theme.text }}>
                      {ev.title}
                    </h3>
                    {ev.location && (
                      <p className="text-xs flex items-center gap-1" style={{ color: theme.textMuted }}>
                        <MapPin size={12} /> {ev.location}
                      </p>
                    )}
                    <p className="text-xs line-clamp-3" style={{ color: theme.textMuted }}>
                      {ev.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreRegOpen(true)}
                    className="w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    Quero Participar da Comunidade
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Final Pre-Registration CTA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 w-full">
        <div
          className="rounded-[2rem] border backdrop-blur-xl p-8 sm:p-12 text-center space-y-5 shadow-2xl"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
        >
          <h2 className="text-2xl sm:text-3xl font-serif font-bold" style={{ color: theme.brandText }}>
            {settings.siteCtaTitle || 'Quer fazer parte da comunidade Damas em movimento?'}
          </h2>
          <p className="text-sm sm:text-base max-w-xl mx-auto" style={{ color: theme.textMuted }}>
            {settings.siteCtaText ||
              'A participação é mediante curadoria e pré-cadastro para manter a qualidade, a ética e a força das conexões dentro do grupo.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPreRegOpen(true)}
              className="px-8 py-4 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              Fazer Pré-Cadastro Agora
            </button>
          </div>
        </div>
      </section>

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
