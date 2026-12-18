import React, { useState } from 'react';
import {
  Sparkles,
  Calendar,
  Store,
  ArrowRight,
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
import { OfficialSiteHero } from './OfficialSiteHero';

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
    <div className="flex-grow flex flex-col w-full pb-20 overflow-x-clip">
      {/* Video Hero with Floating Top Bar, Highlight Tags & Complete Overlapping WhatsApp Phone Mockup */}
      <OfficialSiteHero
        settings={settings}
        theme={theme}
        brands={brands}
        onNavigate={onNavigate}
        onOpenPreReg={() => setPreRegOpen(true)}
      />

      {/* About & Pillars */}
      <section
        id="sobre"
        className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-20 lg:pt-9 pb-12 w-full space-y-8 sm:space-y-10 scroll-mt-8"
      >
        <div className="max-w-2xl lg:max-w-xl space-y-3 text-center sm:text-left">
          <h2
            className="text-2xl sm:text-3xl font-serif font-bold leading-snug"
            style={{
              color: theme.brandText,
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.35)',
            }}
          >
            {settings.siteAboutTitle || 'Muito além de um grupo: uma vitrine viva de negócios femininos'}
          </h2>
          <p
            className="text-sm sm:text-base leading-relaxed font-medium"
            style={{
              color: theme.text,
              textShadow: '0 1px 8px rgba(0, 0, 0, 0.25)',
            }}
          >
            {settings.siteAboutText ||
              'Aqui você conhece quem está por trás de cada marca, encontra profissionais de confiança para contratar ou indicar, acompanha oportunidades exclusivas e participa de encontros pensados para fortalecer o empreendedorismo feminino.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-3xl border backdrop-blur-xl p-5 sm:p-6 space-y-3 shadow-md"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center border"
                  style={{
                    backgroundColor: 'rgba(37, 211, 102, 0.16)',
                    borderColor: 'rgba(37, 211, 102, 0.38)',
                    color: '#25D366',
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 className="font-serif font-bold text-lg" style={{ color: theme.text }}>
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-[13px] leading-relaxed" style={{ color: theme.textMuted }}>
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
        <section id="encontros" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6 scroll-mt-8">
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
      <section id="participar" className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 w-full scroll-mt-8">
        <div
          className="rounded-[2rem] border backdrop-blur-xl p-6 sm:p-12 text-center space-y-5 shadow-2xl"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
        >
          <h2 className="text-xl sm:text-3xl font-serif font-bold leading-snug" style={{ color: theme.brandText }}>
            {settings.siteCtaTitle || 'Quer fazer parte da comunidade Damas em movimento?'}
          </h2>
          <p className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed" style={{ color: theme.textMuted }}>
            {settings.siteCtaText ||
              'A participação é mediante curadoria e pré-cadastro para manter a qualidade, a ética e a força das conexões dentro do grupo.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPreRegOpen(true)}
              className="w-full sm:w-auto min-h-[48px] px-8 py-4 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg cursor-pointer transition-transform active:scale-95"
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
