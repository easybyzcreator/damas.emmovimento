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
} from 'lucide-react';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
} from '../types';
import { getBrandTheme } from '../utils/brandTheme';
import {
  buildInstagramUrl,
  buildWhatsAppUrl,
  formatInstagramHandle,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { PwaInstallBanner } from './PwaInstallBanner';
import { PreRegisterModal } from './PreRegisterModal';

interface PublicShowcaseProps {
  settings: CommunitySettings;
  categories: BusinessCategory[];
  brands: BrandProfile[];
  events?: CommunityEvent[];
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
}

const SERVICE_MODE_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  online: 'Online',
  ambos: 'Presencial e Online',
};

export const PublicShowcase: React.FC<PublicShowcaseProps> = ({
  settings,
  categories,
  brands,
  events = [],
  loading,
  onNavigate,
}) => {
  const theme = getBrandTheme(settings);
  const [introDismissed, setIntroDismissed] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<BrandProfile | null>(null);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [preRegOpen, setPreRegOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement>(null);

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
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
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

  const groupedByCategory = useMemo(() => {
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
    return Array.from(groups.values()).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  }, [filteredBrands, categories]);

  // --- OPTIONAL WELCOME INTRO SCREEN (EXACT #order STYLE) ---
  if (settings.introEnabled && !introDismissed) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center min-h-screen p-4 select-none">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="w-full max-w-md backdrop-blur-xl rounded-[2.5rem] border shadow-2xl p-8 flex flex-col items-center text-center space-y-5"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
        >
          <div
            onClick={handleLogoTap}
            className="w-[144px] h-[144px] rounded-full p-1.5 shadow-lg flex items-center justify-center overflow-hidden border-2 cursor-default"
            style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
          >
            <img
              src={settings.logo || '/icon-512.png'}
              alt={settings.brandName || 'Damas em movimento'}
              className="w-full h-full object-cover rounded-full pointer-events-none"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="space-y-3">
            <h1
              className="text-3xl font-serif font-bold tracking-tight"
              style={{ color: theme.brandText }}
            >
              {settings.introTitle || settings.brandName || 'Damas em movimento'}
            </h1>

            <div className="flex items-center justify-center gap-3 py-1">
              <div className="h-[1px] w-12" style={{ backgroundColor: theme.primaryBorderStrong }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.primary }} />
              <div className="h-[1px] w-12" style={{ backgroundColor: theme.primaryBorderStrong }} />
            </div>

            <p className="text-3xl font-script font-normal py-0.5" style={{ color: theme.text }}>
              {settings.introSubtitle || 'Conectadas para crescer'}
            </p>

            <p className="text-sm max-w-xs font-medium italic mx-auto" style={{ color: theme.textMuted }}>
              {settings.introDescription ||
                'Explore nossa vitrine de marcas femininas, conheça empreendedoras de confiança e fale direto pelo WhatsApp.'}
            </p>
          </div>

          <div className="w-full pt-2 space-y-3">
            <button
              type="button"
              onClick={() => setIntroDismissed(true)}
              className="w-full min-h-[54px] py-4 px-6 rounded-full font-bold text-sm tracking-widest uppercase shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              {settings.introButtonText || 'EXPLORAR VITRINE'}
            </button>

            <p
              className="text-[10px] font-mono font-bold tracking-widest uppercase pt-1"
              style={{ color: theme.textMuted }}
            >
              {settings.introBottomText || 'DAMAS EM MOVIMENTO · VITRINE DE MARCAS'}
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  // --- MAIN MOBILE-FIRST #order STYLE VITRINE (NO CLUB BUTTON) ---
  return (
    <div className="flex-grow flex flex-col items-center p-4 pb-24 relative w-full">
      {/* Full-screen transparent backdrop so tapping anywhere outside closes the mobile Áreas menu immediately */}
      {categoryMenuOpen && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setCategoryMenuOpen(false)}
          onTouchEnd={() => setCategoryMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Top-Left Floating Áreas Dropdown — identical to #order's Menu button */}
      <div ref={categoryMenuRef} className="fixed top-4 left-4 z-40">
        <button
          type="button"
          onClick={() => setCategoryMenuOpen((v) => !v)}
          className="min-h-[40px] px-4 py-1.5 rounded-full border shadow-md flex items-center gap-2 text-[11px] font-black tracking-wide transition-all cursor-pointer active:scale-95 hover:brightness-110"
          style={{
            backgroundColor: theme.buttonBg,
            borderColor: theme.buttonBg,
            color: theme.buttonContrast,
          }}
        >
          <MenuIcon size={15} strokeWidth={2.4} />
          <span>Áreas</span>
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
              className="mt-2 w-60 max-h-[65vh] overflow-y-auto rounded-2xl border backdrop-blur-xl shadow-xl py-1.5"
              style={{ backgroundColor: theme.modalBg, borderColor: theme.primaryBorder }}
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all');
                  setCategoryMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: selectedCategoryId === 'all' ? theme.buttonBg : 'transparent',
                  color: selectedCategoryId === 'all' ? theme.buttonContrast : theme.text,
                }}
              >
                Todas as Áreas ({brands.length})
              </button>
              {activeCategories.map((cat) => {
                const count = brands.filter((b) => b.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setCategoryMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer border-t flex items-center justify-between gap-2"
                    style={{
                      borderColor: theme.primaryBorder,
                      backgroundColor: selectedCategoryId === cat.id ? theme.buttonBg : 'transparent',
                      color: selectedCategoryId === cat.id ? theme.buttonContrast : theme.text,
                    }}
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

      {/* Top-Right Floating Próximos Eventos Button */}
      <div className="fixed top-4 right-4 z-40">
        <button
          type="button"
          onClick={() => {
            setSelectedEvent(null);
            setEventsModalOpen(true);
          }}
          className="min-h-[40px] px-4 py-1.5 rounded-full border shadow-md flex items-center gap-2 text-[11px] font-black tracking-wide transition-all cursor-pointer active:scale-95 hover:brightness-110"
          style={{
            backgroundColor: theme.buttonBg,
            borderColor: theme.buttonBg,
            color: theme.buttonContrast,
          }}
        >
          <Calendar size={14} strokeWidth={2.4} />
          <span>Próximos Eventos</span>
          {activeEvents.length > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none"
              style={{ backgroundColor: 'rgba(0,0,0,0.2)', color: theme.buttonContrast }}
            >
              {activeEvents.length}
            </span>
          )}
        </button>
      </div>

      {/* Discreet PWA Install Banner */}
      <div className="w-full mt-14">
        <PwaInstallBanner settings={settings} />
      </div>

      {/* Centered Mobile-First Brand Header — identical to #order */}
      <div className="mt-2 mb-4 relative">
        <div
          onClick={handleLogoTap}
          className="w-[160px] h-[160px] rounded-full p-1 shadow-md flex items-center justify-center overflow-hidden border-2 cursor-default select-none"
          style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
        >
          <img
            src={settings.logo || '/icon-512.png'}
            alt={settings.brandName || 'Damas em movimento'}
            className="w-full h-full object-cover rounded-full pointer-events-none"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      <h1
        className="text-3xl sm:text-4xl font-serif font-bold mb-3 text-center tracking-tight"
        style={{
          color: theme.brandText,
          textShadow: '0 2px 12px rgba(0, 0, 0, 0.35)',
        }}
      >
        {settings.brandName || 'Damas em movimento'}
      </h1>

      {(settings.showcaseSubtitle || settings.slogan) && (
        <p
          className="font-medium mb-6 text-center whitespace-pre-wrap max-w-md mx-auto text-sm leading-relaxed"
          style={{
            color: theme.brandText,
            textShadow: '0 1px 10px rgba(0, 0, 0, 0.38)',
          }}
        >
          {settings.showcaseSubtitle || settings.slogan}
        </p>
      )}

      {/* Clean Search Bar — centered in max-w-2xl column */}
      <div className="w-full max-w-2xl mx-auto mb-8 space-y-2.5">
        <div
          className="relative flex items-center rounded-full border-2 backdrop-blur-xl shadow-sm overflow-hidden transition-shadow focus-within:shadow-[0_0_0_3px_rgba(37,211,102,0.22)]"
          style={{ backgroundColor: theme.cardBg, borderColor: '#25D366' }}
        >
          <Search size={17} className="ml-4 shrink-0" style={{ color: theme.brandText }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por marca, nome, produto ou serviço..."
            className="vitrine-search-input w-full px-3.5 py-3 text-sm bg-transparent outline-none font-medium"
            style={
              {
                color: theme.brandText,
                '--vitrine-placeholder': theme.brandText,
              } as React.CSSProperties
            }
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="mr-3 p-1.5 rounded-full cursor-pointer"
              style={{ color: theme.brandText }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {selectedCategoryId !== 'all' && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className="px-3.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: theme.primaryTint18,
                color: theme.text,
                borderColor: theme.primaryBorderStrong,
              }}
            >
              <span>
                Área: {categories.find((c) => c.id === selectedCategoryId)?.title || 'Selecionada'}
              </span>
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Mobile-First 2-Column Vertical Brand Cards — identical to #order */}
      <div className="w-full max-w-2xl mx-auto space-y-10">
        {loading ? (
          <div className="py-14 flex flex-col items-center gap-3">
            <div
              className="w-10 h-10 border-4 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: theme.primary, borderTopColor: 'transparent' }}
            />
            <p className="text-sm" style={{ color: theme.textMuted }}>
              Carregando marcas...
            </p>
          </div>
        ) : filteredBrands.length === 0 ? (
          <div
            className="rounded-3xl border backdrop-blur-xl p-8 text-center space-y-3"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.primaryBorder }}
          >
            <p className="text-lg font-serif font-bold" style={{ color: theme.text }}>
              {brands.length === 0
                ? 'Ainda não há marcas cadastradas na vitrine'
                : searchQuery.trim()
                  ? `Nenhuma marca encontrada para "${searchQuery.trim()}".`
                  : 'Nenhuma marca cadastrada nesta área ainda.'}
            </p>
            <p className="text-xs" style={{ color: theme.textMuted }}>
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
                className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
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
                  className="text-2xl font-serif font-bold tracking-tight"
                  style={{
                    color: theme.brandText,
                    textShadow: '0 2px 12px rgba(0, 0, 0, 0.38)',
                  }}
                >
                  {group.title}
                </h2>
                <div className="h-[1px] w-16" style={{ backgroundColor: theme.brandText, opacity: 0.85 }} />
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                {group.items.map((brand) => {
                  const waLink = buildWhatsAppUrl(
                    brand.whatsapp,
                    `Olá ${brand.ownerName}! Te encontrei na vitrine da comunidade Damas em movimento e gostaria de saber mais sobre a ${brand.brandName}.`
                  );
                  return (
                    <motion.article
                      key={brand.id}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => setSelectedBrand(brand)}
                      className="rounded-3xl border backdrop-blur-xl p-2.5 sm:p-3 shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between"
                      style={{
                        backgroundColor: theme.cardBg,
                        borderColor: theme.cardBorder,
                      }}
                    >
                      <div>
                        {/* 1:1 Square Brand Photo on top (exact #order card style) */}
                        <div
                          className="w-full aspect-square rounded-2xl overflow-hidden border mb-2.5 shadow-inner"
                          style={{ borderColor: theme.primaryBorder, backgroundColor: theme.cardBgSolid }}
                        >
                          <img
                            src={brand.logo || '/icon-512.png'}
                            alt={brand.brandName}
                            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                            loading="lazy"
                          />
                        </div>

                        <div className="px-0.5 space-y-1.5">
                          <div className="flex flex-col items-center text-center space-y-1.5 pt-0.5 pb-0.5">
                            <h3
                              className="text-lg sm:text-xl font-playfair font-bold tracking-tight leading-tight line-clamp-2 text-center"
                              style={{ color: theme.categoryText }}
                            >
                              {brand.brandName}
                            </h3>
                            <div
                              className="h-[1px] w-12"
                              style={{ backgroundColor: theme.primaryBorderStrong }}
                            />
                          </div>
                          <p
                            className="text-[11px] font-bold truncate text-left"
                            style={{ color: theme.details }}
                          >
                            {brand.ownerName}
                          </p>
                          {(brand.servicesSummary || brand.bio) && (
                            <p
                              className="text-[11px] leading-snug line-clamp-2 text-left"
                              style={{ color: theme.textMuted }}
                            >
                              {brand.servicesSummary || brand.bio}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 mt-2 space-y-1.5">
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full py-2.5 px-3 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-95"
                          style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                        >
                          <MessageCircle size={13} />
                          <span>WhatsApp</span>
                        </a>
                        <div className="text-center">
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: theme.details }}
                          >
                            + Detalhes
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

        {/* Pre-Registration CTA Card ("Quero fazer parte do grupo") — NO Club link */}
        <section
          className="rounded-3xl border backdrop-blur-xl p-6 text-center space-y-3 shadow-md"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
        >
          <div
            className="w-10 h-10 rounded-full mx-auto flex items-center justify-center"
            style={{ backgroundColor: theme.primaryTint12, color: theme.primary }}
          >
            <Sparkles size={18} />
          </div>
          <h2 className="text-lg font-serif font-bold" style={{ color: theme.brandText }}>
            Você é mulher empreendedora?
          </h2>
          <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: theme.textMuted }}>
            Nossa comunidade é fechada e selecionada previamente. Envie seu pré-cadastro para nossa curadoria.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setPreRegOpen(true)}
              className="px-6 py-3 rounded-full text-xs font-bold uppercase tracking-widest shadow-md cursor-pointer transition-transform active:scale-95"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              {settings.showcaseJoinLabel || 'Quero fazer parte do grupo'}
            </button>
          </div>
        </section>
      </div>

      {/* Brand Detail Modal */}
      <AnimatePresence>
        {selectedBrand && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBrand(null)}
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
                onClick={() => setSelectedBrand(null)}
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
                    src={selectedBrand.logo || '/icon-512.png'}
                    alt={selectedBrand.brandName}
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
                    {selectedBrand.categoryName || 'Damas em movimento'}
                  </span>
                  <h3
                    className="text-2xl font-playfair font-bold tracking-tight mt-0.5"
                    style={{ color: theme.categoryText }}
                  >
                    {selectedBrand.brandName}
                  </h3>
                  <p className="text-sm font-medium mt-0.5" style={{ color: theme.textMuted }}>
                    por <strong style={{ color: theme.text }}>{selectedBrand.ownerName}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs" style={{ color: theme.textMuted }}>
                  {selectedBrand.city && (
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border"
                      style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                    >
                      <MapPin size={13} style={{ color: theme.primary }} />
                      {selectedBrand.city}
                    </span>
                  )}
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border"
                    style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                  >
                    {SERVICE_MODE_LABELS[selectedBrand.serviceMode] || 'Presencial e Online'}
                  </span>
                </div>

                {selectedBrand.servicesSummary && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: theme.primary }}>
                      O que oferece
                    </h4>
                    <p className="text-sm leading-relaxed" style={{ color: theme.text }}>
                      {selectedBrand.servicesSummary}
                    </p>
                  </div>
                )}

                {selectedBrand.bio && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: theme.primary }}>
                      Sobre a marca
                    </h4>
                    <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.textMuted }}>
                      {selectedBrand.bio}
                    </p>
                  </div>
                )}

                {selectedBrand.keywords && selectedBrand.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedBrand.keywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border"
                        style={{
                          backgroundColor: theme.primaryTint08,
                          borderColor: theme.primaryBorder,
                          color: theme.text,
                        }}
                      >
                        <Tag size={11} style={{ color: theme.primary }} />
                        {kw}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-3 flex flex-col gap-2.5">
                  <a
                    href={buildWhatsAppUrl(
                      selectedBrand.whatsapp,
                      `Olá ${selectedBrand.ownerName}! Te encontrei na vitrine da comunidade Damas em movimento e gostaria de saber mais sobre a ${selectedBrand.brandName}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-full font-bold text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    <MessageCircle size={16} />
                    <span>Chamar no WhatsApp</span>
                  </a>

                  <div className="grid grid-cols-2 gap-2.5">
                    {buildInstagramUrl(selectedBrand.instagram) && (
                      <a
                        href={buildInstagramUrl(selectedBrand.instagram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5"
                        style={{
                          borderColor: theme.primaryBorderStrong,
                          color: theme.text,
                          backgroundColor: theme.primaryTint05,
                        }}
                      >
                        <Instagram size={14} style={{ color: theme.primary }} />
                        <span className="truncate">{formatInstagramHandle(selectedBrand.instagram)}</span>
                      </a>
                    )}
                    {sanitizeExternalUrl(selectedBrand.website) && (
                      <a
                        href={sanitizeExternalUrl(selectedBrand.website)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-4 rounded-full border text-xs font-bold flex items-center justify-center gap-1.5"
                        style={{
                          borderColor: theme.primaryBorderStrong,
                          color: theme.text,
                          backgroundColor: theme.primaryTint05,
                        }}
                      >
                        <Globe size={14} style={{ color: theme.primary }} />
                        <span>Site / Link</span>
                      </a>
                    )}
                  </div>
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
              className="fixed inset-0 bg-black/75 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              className="relative w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
              style={{
                backgroundColor: theme.modalBg,
                borderColor: theme.primaryBorder,
                color: theme.text,
              }}
            >
              <div
                className="flex items-center justify-between gap-3 px-5 py-4 border-b shrink-0"
                style={{ borderColor: theme.primaryBorder }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar size={18} style={{ color: '#25D366' }} />
                  <h3 className="font-serif font-bold text-lg truncate" style={{ color: theme.brandText }}>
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
                  className="w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer shrink-0"
                  style={{ borderColor: theme.primaryBorderStrong, color: theme.text }}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                {selectedEvent ? (
                  <div className="space-y-4">
                    {selectedEvent.image && (
                      <div className="w-full max-h-72 rounded-2xl overflow-hidden border bg-black/20" style={{ borderColor: theme.primaryBorder }}>
                        <img
                          src={selectedEvent.image}
                          alt={selectedEvent.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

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

                    {selectedEvent.location && (
                      <p className="text-xs sm:text-sm flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                        <MapPin size={14} style={{ color: '#25D366' }} />
                        <span>{selectedEvent.location}</span>
                      </p>
                    )}

                    {(selectedEvent.priceInfo || selectedEvent.maxSpots) && (
                      <div
                        className="p-3 rounded-2xl border flex flex-wrap gap-4 text-xs"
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
                      <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: theme.text }}>
                        {selectedEvent.description}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(null)}
                        className="px-4 py-3 rounded-full border text-xs font-bold cursor-pointer"
                        style={{ borderColor: theme.primaryBorderStrong, color: theme.text }}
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
                        className="flex-1 py-3 px-5 rounded-full text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer"
                        style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                      >
                        Quero Participar da Comunidade
                      </button>
                    </div>
                  </div>
                ) : activeEvents.length === 0 ? (
                  <div className="py-8 text-center space-y-2">
                    <p className="font-serif font-bold text-base" style={{ color: theme.text }}>
                      Nenhum evento agendado no momento.
                    </p>
                    <p className="text-xs" style={{ color: theme.textMuted }}>
                      Em breve divulgaremos nossos próximos encontros, cafés de negócios e feiras!
                    </p>
                  </div>
                ) : (
                  activeEvents.map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
                      className="rounded-2xl border overflow-hidden cursor-pointer transition-transform hover:-translate-y-0.5 flex flex-col sm:flex-row"
                      style={{ borderColor: theme.primaryBorder, backgroundColor: theme.cardBg }}
                    >
                      {ev.image && (
                        <div className="sm:w-32 h-36 sm:h-auto shrink-0 overflow-hidden bg-black/20">
                          <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                        <div className="space-y-1">
                          <span className="text-[11px] font-extrabold" style={{ color: '#25D366' }}>
                            {ev.dateBr} {ev.timeBr ? `· ${ev.timeBr}` : ''}
                          </span>
                          <h4 className="font-serif font-bold text-base leading-snug" style={{ color: theme.text }}>
                            {ev.title}
                          </h4>
                          {ev.location && (
                            <p className="text-[11px] flex items-center gap-1" style={{ color: theme.textMuted }}>
                              <MapPin size={11} /> {ev.location}
                            </p>
                          )}
                          {ev.description && (
                            <p className="text-xs line-clamp-2" style={{ color: theme.textMuted }}>
                              {ev.description}
                            </p>
                          )}
                        </div>
                        <span className="text-[11px] font-bold" style={{ color: '#25D366' }}>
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
