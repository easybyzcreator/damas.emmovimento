import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ExternalLink,
  Globe,
  Instagram,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { AppRoute, AssociadoBenefitPartner, CommunitySettings } from '../types';
import { api, getMemberToken } from '../services/apiClient';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { WhatsAppIcon } from './WhatsAppIcon';

interface AssociadoBenefitsPageProps {
  settings: CommunitySettings;
  onNavigate: (route: AppRoute) => void;
}

const SERVICE_MODE_LABELS: Record<'presencial' | 'online' | 'ambos', string> = {
  presencial: 'Presencial',
  online: 'Online',
  ambos: 'Presencial & Online',
};

export const AssociadoBenefitsPage: React.FC<AssociadoBenefitsPageProps> = ({
  settings,
  onNavigate,
}) => {
  const [loading, setLoading] = useState(true);
  const [partners, setPartners] = useState<AssociadoBenefitPartner[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [selectedPartner, setSelectedPartner] = useState<AssociadoBenefitPartner | null>(null);

  const hasMemberSession = Boolean(getMemberToken());
  const brandName = settings.brandName || 'Damas em movimento';
  const brandLogo = settings.logo || '/icon-512.png';

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.publicListAssociadoBenefits();
        if (!active) return;
        setPartners((res.benefits || []) as AssociadoBenefitPartner[]);
      } catch {
        if (active) setPartners([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, number>();
    partners.forEach((p) => {
      const cat = (p.category || 'Outros').trim() || 'Outros';
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [partners]);

  const filteredPartners = useMemo(() => {
    const q = normalizeSearchText(search);
    const terms = q.split(' ').filter(Boolean);

    return partners.filter((p) => {
      const cat = (p.category || 'Outros').trim() || 'Outros';
      if (selectedCategory !== 'todas' && cat !== selectedCategory) return false;
      if (terms.length === 0) return true;
      const haystack = normalizeSearchText(
        [
          p.businessName,
          p.professionalName,
          p.category,
          p.benefitHeadline,
          p.benefitDetails,
          p.howToUse,
          p.city,
          (p.serviceMode && SERVICE_MODE_LABELS[p.serviceMode]) || '',
        ].join(' ')
      );
      return terms.every((t) => haystack.includes(t));
    });
  }, [partners, search, selectedCategory]);

  const buildPartnerWhatsApp = (partner: AssociadoBenefitPartner) => {
    if (!partner.whatsapp || partner.whatsapp.replace(/\D/g, '').length < 10) return '';
    return buildWhatsAppUrl(
      partner.whatsapp,
      `Olá! Sou Associada ${brandName} e vi seu benefício exclusivo (*${partner.benefitHeadline}*) no Catálogo de Benefícios Associado Damas. Gostaria de mais informações!`
    );
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col bg-[#F4F7F5] text-[#0C261A]">
      {/* Subtle Vitrine doodle backdrop if configured */}
      {settings.backgroundImage && (
        <>
          <div
            className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat pointer-events-none"
            style={{ backgroundImage: `url("${settings.backgroundImage}")` }}
            aria-hidden="true"
          />
          <div
            className="fixed inset-0 z-0 pointer-events-none"
            style={{
              backgroundColor: 'rgba(244, 247, 245, 0.88)',
              backdropFilter: 'blur(0.5px)',
              WebkitBackdropFilter: 'blur(0.5px)',
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* ==================== TOP HEADER ==================== */}
      <header className="relative z-20 bg-[#0B3B24] text-white border-b border-white/10 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate(hasMemberSession ? 'clube' : 'site')}
            className="flex items-center gap-2.5 cursor-pointer text-left min-w-0"
          >
            <img
              src={brandLogo}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-contain bg-white p-0.5 border border-white/30 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#4ADE80] truncate">
                Associado Damas
              </p>
              <p className="font-serif font-bold text-sm sm:text-base text-white truncate leading-tight">
                {brandName}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {hasMemberSession && (
              <button
                type="button"
                onClick={() => onNavigate('clube')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] text-xs font-extrabold cursor-pointer transition-colors"
              >
                <ArrowLeft size={13} />
                <span>Voltar ao Clube</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('vitrine')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Store size={13} />
              <span>Vitrine</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('site')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Globe size={13} />
              <span className="hidden sm:inline">Site Oficial</span>
              <span className="sm:hidden">Site</span>
            </button>
          </div>
        </div>

        {/* Hero Banner */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-10 sm:pt-8 sm:pb-12 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#25D366]/15 border border-[#4ADE80]/35 text-[#4ADE80] text-[11px] font-extrabold uppercase tracking-[0.2em]">
            <Award size={13} />
            <span>Rede Exclusiva de Benefícios</span>
          </div>

          <h1
            className="font-serif font-bold text-2xl sm:text-4xl lg:text-[2.65rem] leading-[1.12] text-white max-w-3xl mx-auto"
            style={{ color: '#FFFFFF' }}
          >
            Benefícios &amp; Parceiros Associado Damas
          </h1>

          <p className="text-xs sm:text-[15px] text-white/85 max-w-2xl mx-auto leading-relaxed">
            Profissionais e empresas parceiras selecionadas com atendimento dedicado, descontos e
            valores diferenciados para quem faz parte do Projeto Associado Damas.
          </p>

          {/* Search Input */}
          <div className="max-w-xl mx-auto pt-2">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0B3B24]/60 pointer-events-none"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por profissional, empresa, categoria ou benefício..."
                className="w-full pl-11 pr-10 py-3.5 rounded-full bg-white text-[#0C261A] placeholder:text-slate-500 text-sm border-2 border-[#4ADE80]/40 focus:border-[#25D366] outline-none shadow-lg"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Limpar busca"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ==================== MAIN CATALOG ==================== */}
      <main className="relative z-10 flex-grow max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-7">
        {/* Category Filter Bar */}
        {categoryOptions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('todas')}
              className={`px-3.5 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer border ${
                selectedCategory === 'todas'
                  ? 'bg-[#0B3B24] text-white border-[#0B3B24] shadow-sm'
                  : 'bg-white text-[#0B3B24] border-[#0B3B24]/25 hover:border-[#0B3B24]/60'
              }`}
            >
              Todas ({partners.length})
            </button>
            {categoryOptions.map(([cat, count]) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? 'bg-[#0B3B24] text-white border-[#0B3B24] shadow-sm'
                      : 'bg-white text-[#0C261A] border-[#0B3B24]/25 hover:border-[#0B3B24]/60'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="rounded-3xl bg-white border border-[#0B3B24]/15 p-12 flex flex-col items-center justify-center gap-3 shadow-xs">
            <Loader2 size={28} className="animate-spin text-[#15803D]" />
            <p className="text-xs font-semibold text-[#3F594B]">
              Carregando parceiros e benefícios exclusivos...
            </p>
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="rounded-3xl bg-white border-2 border-[#0B3B24]/15 p-10 sm:p-14 text-center space-y-3 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-[#E6F5EC] text-[#15803D] flex items-center justify-center mx-auto">
              <Award size={26} />
            </div>
            <h2 className="font-serif font-bold text-xl text-[#0B3B24]">
              {partners.length === 0
                ? 'Novos parceiros sendo adicionados em breve'
                : 'Nenhum parceiro encontrado para essa busca'}
            </h2>
            <p className="text-xs sm:text-sm text-[#425B4E] max-w-md mx-auto leading-relaxed">
              {partners.length === 0
                ? 'Estamos cadastrando os profissionais e empresas com benefícios exclusivos do Projeto Associado Damas. Volte em breve!'
                : 'Tente limpar a pesquisa ou selecionar outra categoria acima.'}
            </p>
            {(search || selectedCategory !== 'todas') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('todas');
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B3B24] text-white text-xs font-bold cursor-pointer"
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPartners.map((partner) => {
              const waUrl = buildPartnerWhatsApp(partner);
              const igUrl = partner.instagram ? buildInstagramUrl(partner.instagram) : '';
              const siteUrl = sanitizeExternalUrl(partner.website || '');

              return (
                <article
                  key={partner.id}
                  className="rounded-3xl bg-white border-2 border-[#0B3B24]/20 hover:border-[#15803D]/60 shadow-[0_8px_28px_rgba(11,59,36,0.06)] hover:shadow-[0_14px_36px_rgba(11,59,36,0.12)] transition-all p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    {/* Top row: Logo + Name */}
                    <div className="flex items-start gap-3.5">
                      <div className="w-16 h-16 rounded-2xl bg-[#F8FAF8] border border-[#0B3B24]/15 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                        {partner.logo ? (
                          <img
                            src={partner.logo}
                            alt={partner.businessName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain rounded-xl"
                          />
                        ) : (
                          <span className="font-serif font-bold text-xl text-[#0B3B24]">
                            {partner.businessName.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#15803D]">
                            {partner.category || 'Benefício Parceiro'}
                          </span>
                          {partner.featured && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#25D366]/15 text-[#0B3B24] text-[9.5px] font-extrabold uppercase">
                              <Sparkles size={9} />
                              Destaque
                            </span>
                          )}
                        </div>
                        <h2 className="font-serif font-bold text-lg text-[#0B3B24] leading-snug">
                          {partner.businessName}
                        </h2>
                        {partner.professionalName && (
                          <p className="text-xs font-medium text-[#476053] mt-0.5 truncate">
                            {partner.professionalName}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Highlighted Exclusive Benefit Box */}
                    <div className="rounded-2xl bg-[#EBF9F0] border border-[#15803D]/30 px-3.5 py-3 space-y-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#15803D]">
                        <Tag size={11} />
                        <span>Benefício Exclusivo</span>
                      </div>
                      <p className="text-sm font-extrabold text-[#0B3B24] leading-snug">
                        {partner.benefitHeadline}
                      </p>
                    </div>

                    {/* Details */}
                    {partner.benefitDetails && (
                      <p className="text-xs sm:text-[13px] text-[#324B3E] leading-relaxed line-clamp-3">
                        {partner.benefitDetails}
                      </p>
                    )}

                    {/* Location & Mode */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#476053]">
                      {partner.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} className="text-[#15803D] shrink-0" />
                          <span>{partner.city}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 size={12} className="text-[#15803D] shrink-0" />
                        <span>
                          {(partner.serviceMode && SERVICE_MODE_LABELS[partner.serviceMode]) ||
                            'Presencial & Online'}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-[#0B3B24]/10 flex items-center gap-2">
                    {waUrl ? (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      >
                        <WhatsAppIcon size={15} className="text-[#072012] shrink-0" />
                        <span>Usar Benefício</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedPartner(partner)}
                        className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B3B24] hover:bg-[#115233] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>Ver Benefício</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedPartner(partner)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#0B3B24]/25 hover:border-[#0B3B24] text-[#0B3B24] text-xs font-bold cursor-pointer transition-colors"
                    >
                      Ver +
                    </button>

                    {igUrl && (
                      <a
                        href={igUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] w-[42px] rounded-xl border border-[#0B3B24]/20 hover:border-[#0B3B24] text-[#0B3B24] flex items-center justify-center shrink-0 transition-colors"
                        title="Instagram"
                        aria-label={`Instagram de ${partner.businessName}`}
                      >
                        <Instagram size={15} />
                      </a>
                    )}

                    {siteUrl && !igUrl && (
                      <a
                        href={siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] w-[42px] rounded-xl border border-[#0B3B24]/20 hover:border-[#0B3B24] text-[#0B3B24] flex items-center justify-center shrink-0 transition-colors"
                        title="Site"
                        aria-label={`Site de ${partner.businessName}`}
                      >
                        <ExternalLink size={15} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom CTA card for non-members or sharing */}
        <section className="rounded-3xl bg-[#0B3B24] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-lg border border-[#25D366]/35">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#4ADE80]">
              Projeto Associado Damas
            </p>
            <h2
              className="font-serif font-bold text-xl sm:text-2xl text-white leading-snug"
              style={{ color: '#FFFFFF' }}
            >
              Quer fazer parte ou oferecer benefícios como parceira?
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Conheça os planos de participação da comunidade e do Projeto Associado Damas e aproveite
              toda a rede de vantagens em Cabreúva e região.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('querofazerparte')}
            className="px-6 py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] text-xs font-extrabold uppercase tracking-[0.14em] shrink-0 cursor-pointer shadow-md transition-colors"
          >
            Quero Fazer Parte
          </button>
        </section>
      </main>

      {/* ==================== PARTNER DETAILS MODAL ==================== */}
      {selectedPartner && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedPartner(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white text-[#0C261A] border border-[#0B3B24]/20 shadow-2xl p-6 space-y-5 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-16 h-16 rounded-2xl bg-[#F8FAF8] border border-[#0B3B24]/15 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {selectedPartner.logo ? (
                    <img
                      src={selectedPartner.logo}
                      alt={selectedPartner.businessName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-xl"
                    />
                  ) : (
                    <span className="font-serif font-bold text-xl text-[#0B3B24]">
                      {selectedPartner.businessName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#15803D]">
                    {selectedPartner.category || 'Parceiro Associado'}
                  </p>
                  <h3 className="font-serif font-bold text-xl text-[#0B3B24] leading-snug">
                    {selectedPartner.businessName}
                  </h3>
                  {selectedPartner.professionalName && (
                    <p className="text-xs font-medium text-[#476053]">
                      {selectedPartner.professionalName}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPartner(null)}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-2xl bg-[#EBF9F0] border border-[#15803D]/35 p-4 space-y-1">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#15803D]">
                Benefício para Associado Damas
              </p>
              <p className="text-base font-extrabold text-[#0B3B24]">
                {selectedPartner.benefitHeadline}
              </p>
            </div>

            {selectedPartner.benefitDetails && (
              <div className="space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Detalhes do Atendimento &amp; Benefício
                </p>
                <p className="text-sm text-[#233A2E] leading-relaxed whitespace-pre-line">
                  {selectedPartner.benefitDetails}
                </p>
              </div>
            )}

            {selectedPartner.howToUse && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0B3B24]">
                  Como utilizar
                </p>
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedPartner.howToUse}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#476053]">
              {selectedPartner.city && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} className="text-[#15803D]" />
                  {selectedPartner.city}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-[#15803D]" />
                {(selectedPartner.serviceMode &&
                  SERVICE_MODE_LABELS[selectedPartner.serviceMode]) ||
                  'Presencial & Online'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200">
              {buildPartnerWhatsApp(selectedPartner) && (
                <a
                  href={buildPartnerWhatsApp(selectedPartner)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm"
                >
                  <WhatsAppIcon size={16} className="text-[#072012]" />
                  <span>Falar no WhatsApp</span>
                </a>
              )}
              {selectedPartner.instagram && (
                <a
                  href={buildInstagramUrl(selectedPartner.instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#0B3B24]/25 text-[#0B3B24] text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50"
                >
                  <Instagram size={15} />
                  <span>Instagram</span>
                </a>
              )}
              {sanitizeExternalUrl(selectedPartner.website || '') && (
                <a
                  href={sanitizeExternalUrl(selectedPartner.website || '')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#0B3B24]/25 text-[#0B3B24] text-xs font-bold flex items-center gap-1.5 hover:bg-slate-50"
                >
                  <ExternalLink size={15} />
                  <span>Site</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
