import React, { useMemo, useState } from 'react';
import {
  Eye,
  Smartphone,
  Monitor,
  Maximize2,
  Minimize2,
  Sparkles,
  Search,
  Calendar,
  MapPin,
  MessageCircle,
  Instagram,
  Globe,
  ChevronLeft,
  ChevronRight,
  Lock,
  Clock,
  Store,
  ExternalLink,
} from 'lucide-react';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
  DailyShowcasePost,
} from '../types';
import { getBrandTheme, resolveSettingsForRoute } from '../utils/brandTheme';
import {
  buildInstagramUrl,
  formatDateTimeBR,
  formatRemaining24h,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { PublicShowcase } from './PublicShowcase';
import { OfficialSite } from './OfficialSite';

interface LiveThemePreviewProps {
  settings: CommunitySettings;
  previewRoute: AppRoute;
  onSelectPreviewRoute: (route: AppRoute) => void;
  brands: BrandProfile[];
  categories: BusinessCategory[];
  dailyPosts: DailyShowcasePost[];
  events: CommunityEvent[];
}

const PREVIEW_TABS: Array<{ id: AppRoute; label: string }> = [
  { id: 'vitrine', label: 'Vitrine' },
  { id: 'site', label: 'Site' },
  { id: 'clube', label: 'Clube' },
  { id: 'admin', label: 'Admin' },
];

const SERVICE_MODE_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  online: 'Online',
  ambos: 'Presencial e Online',
};

const PreviewCarousel: React.FC<{ images: string[]; brandName: string; theme: ReturnType<typeof getBrandTheme> }> = ({
  images,
  brandName,
  theme,
}) => {
  const [idx, setIdx] = useState(0);
  if (!images || images.length === 0) return null;
  const safeIdx = Math.min(idx, images.length - 1);
  return (
    <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-black/20">
      <img
        src={images[safeIdx]}
        alt={`${brandName} - foto ${safeIdx + 1}`}
        className="w-full h-full object-cover"
      />
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIdx((prev) => (prev - 1 + images.length) % images.length)}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/55 text-white cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setIdx((prev) => (prev + 1) % images.length)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/55 text-white cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                className="w-1.5 h-1.5 rounded-full cursor-pointer transition-all"
                style={{
                  backgroundColor: i === safeIdx ? theme.primary : 'rgba(255,255,255,0.45)',
                  transform: i === safeIdx ? 'scale(1.3)' : 'scale(1)',
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const LiveThemePreview: React.FC<LiveThemePreviewProps> = ({
  settings,
  previewRoute,
  onSelectPreviewRoute,
  brands,
  categories,
  dailyPosts,
  events,
}) => {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [expanded, setExpanded] = useState(false);
  const [vitrineKey, setVitrineKey] = useState(0);
  const [clubViewMode, setClubViewMode] = useState<'app' | 'login'>('app');
  const [clubSubTab, setClubSubTab] = useState<'feed' | 'directory' | 'events'>('feed');
  const [clubSearch, setClubSearch] = useState('');

  const resolved = resolveSettingsForRoute(settings, previewRoute);
  const theme = getBrandTheme(resolved);
  const isCustomPage = Boolean(settings.pageThemes?.[previewRoute]?.enabled);

  const activeBrands = useMemo(() => brands.filter((b) => b.active !== false), [brands]);
  const activeEvents = useMemo(() => events.filter((e) => e.active !== false), [events]);

  const filteredClubBrands = useMemo(() => {
    const q = normalizeSearchText(clubSearch);
    if (!q) return activeBrands;
    const terms = q.split(/\s+/).filter(Boolean);
    return activeBrands.filter((b) => {
      const hay = normalizeSearchText(
        `${b.brandName} ${b.ownerName} ${b.categoryName || ''} ${b.bio || ''} ${b.servicesSummary || ''} ${(b.keywords || []).join(' ')} ${b.city || ''}`
      );
      return terms.every((t) => hay.includes(t));
    });
  }, [activeBrands, clubSearch]);

  // Scoped CSS variables mirroring App.tsx so Tailwind `glass`, `font-*`, etc. reflect the previewed route
  const previewCssVars = {
    '--brand-primary': theme.primary,
    '--brand-primary-contrast': theme.primaryContrast,
    '--brand-button': theme.buttonBg,
    '--brand-button-contrast': theme.buttonContrast,
    '--brand-glass': theme.cardBg,
    '--brand-text': theme.text,
    '--brand-text-muted': theme.textMuted,
    '--brand-brand-text': theme.brandText,
    '--brand-category-text': theme.categoryText,
    '--brand-details': theme.details,
    '--brand-border': theme.cardBorder,
    '--brand-surface': theme.surfaceBg,
    backgroundColor: theme.surfaceBg,
    color: theme.text,
  } as React.CSSProperties;

  const handlePreviewNavigate = (route: AppRoute) => {
    onSelectPreviewRoute(route);
  };

  const renderPreviewFrame = () => (
    <div
      className={`mx-auto transition-all duration-300 ${
        viewportMode === 'mobile' ? 'max-w-[400px] w-full' : 'w-full'
      }`}
    >
      {/* Containing block (transform: translateZ(0)) traps position:fixed elements from PublicShowcase inside this screen! */}
      <div
        className={`live-preview-viewport relative w-full rounded-[1.75rem] border-2 overflow-hidden shadow-2xl ${
          expanded ? 'h-[calc(100vh-150px)]' : 'h-[660px]'
        }`}
        style={{
          ...previewCssVars,
          borderColor: theme.primaryBorderStrong,
          transform: 'translateZ(0)',
        }}
      >
        {/* Background Layer (mirrors App.tsx exactly) */}
        {resolved.backgroundImage ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none"
              style={{ backgroundImage: `url("${resolved.backgroundImage}")` }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={
                previewRoute === 'vitrine'
                  ? {
                      backgroundColor: 'rgba(205, 213, 208, 0.68)',
                      backgroundImage:
                        'linear-gradient(180deg, rgba(10, 22, 16, 0.24) 0%, rgba(10, 22, 16, 0.20) 100%)',
                      backdropFilter: 'blur(0.5px)',
                      WebkitBackdropFilter: 'blur(0.5px)',
                    }
                  : {
                      backgroundColor: theme.glassOverlay,
                      backgroundImage: theme.overlayVignette,
                      backdropFilter: theme.overlayBlur,
                      WebkitBackdropFilter: theme.overlayBlur,
                    }
              }
            />
          </>
        ) : (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                previewRoute === 'vitrine'
                  ? 'radial-gradient(circle at 18% 12%, rgba(21,128,61,0.06) 0%, transparent 45%), radial-gradient(circle at 85% 88%, rgba(11,59,36,0.05) 0%, transparent 45%), #F4F7F5'
                  : theme.isDark
                    ? `radial-gradient(circle at 18% 12%, ${theme.primaryTint18} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint12} 0%, transparent 45%), #0f0c0a`
                    : `radial-gradient(circle at 18% 12%, ${theme.primaryTint12} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint08} 0%, transparent 45%), #faf7f2`,
            }}
          />
        )}

        {/* Real Interactive Scrollable Viewport */}
        <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden">
          {previewRoute === 'vitrine' && (
            <PublicShowcase
              key={`vitrine-${vitrineKey}`}
              settings={resolved}
              categories={categories}
              brands={activeBrands}
              loading={false}
              onNavigate={handlePreviewNavigate}
            />
          )}

          {previewRoute === 'site' && (
            <OfficialSite
              settings={resolved}
              categories={categories}
              brands={activeBrands}
              events={activeEvents}
              onNavigate={handlePreviewNavigate}
            />
          )}

          {previewRoute === 'clube' && (
            <div className="min-h-full flex flex-col pb-12">
              {clubViewMode === 'login' ? (
                <div className="flex-1 flex items-center justify-center p-5">
                  <div
                    className="w-full max-w-md rounded-3xl border backdrop-blur-xl p-6 space-y-5 shadow-2xl"
                    style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                  >
                    <div className="flex flex-col items-center text-center space-y-2.5">
                      <div
                        className="w-20 h-20 rounded-full p-1 border-2 overflow-hidden"
                        style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
                      >
                        <img
                          src={resolved.logo || '/icon-512.png'}
                          alt={resolved.brandName}
                          className="w-full h-full object-cover rounded-full"
                        />
                      </div>
                      <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
                        Clube Exclusivo das Membras
                      </p>
                      <h2 className="font-serif font-bold text-2xl" style={{ color: theme.brandText }}>
                        {resolved.brandName || 'Damas em movimento'}
                      </h2>
                      <p className="text-xs" style={{ color: theme.textMuted }}>
                        Entre com seu WhatsApp cadastrado e seu código individual para acessar a Vitrine do Dia, eventos e busca entre colegas.
                      </p>
                    </div>
                    <div className="space-y-3">
                      <div
                        className="w-full px-4 py-3 rounded-2xl border text-xs opacity-70"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        (11) 99999-9999
                      </div>
                      <div
                        className="w-full px-4 py-3 rounded-2xl border text-xs opacity-70"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        Código individual (6 dígitos)
                      </div>
                      <button
                        type="button"
                        onClick={() => setClubViewMode('app')}
                        className="w-full py-3 rounded-full text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg"
                        style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                      >
                        <Lock size={14} />
                        <span>Entrar no Clube (Visualizar)</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Real Clube Header */}
                  <header
                    className="sticky top-0 z-30 border-b backdrop-blur-xl px-4 py-3 space-y-3"
                    style={{ backgroundColor: theme.headerBg, borderColor: theme.primaryBorder }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={resolved.logo || '/icon-512.png'}
                          alt={resolved.brandName}
                          className="w-9 h-9 rounded-full object-cover border shrink-0"
                          style={{ borderColor: theme.primary }}
                        />
                        <div className="min-w-0">
                          <p
                            className="text-[10px] font-bold uppercase tracking-widest"
                            style={{ color: theme.primary }}
                          >
                            Clube das Membras
                          </p>
                          <h2
                            className="font-serif font-bold text-sm truncate"
                            style={{ color: theme.brandText }}
                          >
                            {resolved.brandName || 'Damas em movimento'}
                          </h2>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setClubViewMode('login')}
                        className="px-3 py-1.5 rounded-full text-[10px] font-bold border cursor-pointer shrink-0"
                        style={{ borderColor: theme.primaryBorderStrong, color: theme.text }}
                      >
                        Ver Tela de Login
                      </button>
                    </div>

                    {/* Non-scrolling grid tabs matching MembersClub */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'feed' as const, label: `Vitrine 24h (${dailyPosts.length})`, icon: Sparkles },
                        { id: 'directory' as const, label: `Colegas (${activeBrands.length})`, icon: Search },
                        { id: 'events' as const, label: `Eventos (${activeEvents.length})`, icon: Calendar },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = clubSubTab === tab.id;
                        const isSearchTab = tab.id === 'directory';
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setClubSubTab(tab.id)}
                            className={`px-2.5 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                              isSearchTab ? 'border-2' : 'border'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: theme.buttonBg,
                                    color: theme.buttonContrast,
                                    borderColor: theme.buttonBg,
                                  }
                                : {
                                    backgroundColor: theme.cardBg,
                                    borderColor: isSearchTab ? '#25D366' : theme.cardBorder,
                                    color: theme.text,
                                  }
                            }
                          >
                            <Icon size={12} style={!active && isSearchTab ? { color: '#25D366' } : undefined} />
                            <span className="truncate">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </header>

                  {/* Real Clube Body */}
                  <div className="p-4 space-y-4">
                    {clubSubTab === 'feed' && (
                      <>
                        {dailyPosts.length === 0 ? (
                          <div
                            className="rounded-3xl border backdrop-blur-xl p-8 text-center space-y-2"
                            style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                          >
                            <Sparkles size={24} className="mx-auto" style={{ color: theme.primary }} />
                            <p className="font-serif font-bold text-base">Nenhuma divulgação nas últimas 24h</p>
                            <p className="text-xs" style={{ color: theme.textMuted }}>
                              Quando as membras publicarem na Vitrine do Dia, os carrosséis com fotos reais aparecerão aqui.
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-4">
                            {dailyPosts.map((post) => {
                              const matchingBrand = brands.find((b) => b.id === post.brandId);
                              const rawLink = post.linkUrl || matchingBrand?.website || '';
                              const resolvedLink = sanitizeExternalUrl(rawLink);
                              return (
                              <article
                                key={post.id}
                                className="rounded-3xl border backdrop-blur-xl p-4 space-y-3 shadow-lg"
                                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <img
                                      src={post.avatar || '/icon-192.png'}
                                      alt={post.brandName}
                                      className="w-10 h-10 rounded-full object-cover border shrink-0"
                                      style={{ borderColor: theme.primary }}
                                    />
                                    <div className="min-w-0">
                                      <p className="font-serif font-bold text-sm truncate" style={{ color: theme.brandText }}>
                                        {post.brandName}
                                      </p>
                                      <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>
                                        {post.ownerName} · {formatDateTimeBR(post.createdAt)}
                                      </p>
                                    </div>
                                  </div>
                                  <span
                                    className="text-[10px] font-bold flex items-center gap-1 shrink-0"
                                    style={{ color: theme.details }}
                                  >
                                    <Clock size={11} />
                                    {formatRemaining24h(post.expiresAt)}
                                  </span>
                                </div>

                                {post.images && post.images.length > 0 && (
                                  <PreviewCarousel
                                    images={post.images}
                                    brandName={post.brandName}
                                    theme={theme}
                                  />
                                )}

                                {post.text && (
                                  <p className="text-xs leading-relaxed whitespace-pre-line" style={{ color: theme.text }}>
                                    {post.text}
                                  </p>
                                )}

                                <div className="flex flex-wrap items-center gap-2">
                                  {resolvedLink && (
                                    <div
                                      className="flex-1 min-w-[120px] py-2.5 px-3 rounded-xl border text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                                      style={{
                                        backgroundColor: theme.surfaceBg,
                                        borderColor: theme.cardBorder,
                                        color: theme.text,
                                      }}
                                    >
                                      <ExternalLink size={13} />
                                      <span>Acessar Link</span>
                                    </div>
                                  )}
                                  <div
                                    className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                                  >
                                    <MessageCircle size={14} />
                                    <span>Chamar no WhatsApp</span>
                                  </div>
                                </div>
                              </article>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {clubSubTab === 'directory' && (
                      <div className="space-y-3">
                        <div
                          className="rounded-2xl border-2 backdrop-blur-xl px-3.5 py-2.5 flex items-center gap-2"
                          style={{ backgroundColor: theme.cardBg, borderColor: '#25D366' }}
                        >
                          <Search size={14} style={{ color: '#25D366' }} />
                          <input
                            type="text"
                            value={clubSearch}
                            onChange={(e) => setClubSearch(e.target.value)}
                            placeholder="Buscar colega por nome, marca, serviço ou palavra-chave..."
                            className="w-full bg-transparent text-xs outline-none"
                            style={{ color: theme.text }}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3">
                          {filteredClubBrands.map((b) => {
                            const igUrl = buildInstagramUrl(b.instagram);
                            const webUrl = sanitizeExternalUrl(b.website);
                            return (
                              <div
                                key={b.id}
                                className="rounded-3xl border backdrop-blur-xl p-4 space-y-3"
                                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                              >
                                <div className="flex items-center gap-3">
                                  <img
                                    src={b.logo || '/icon-512.png'}
                                    alt={b.brandName}
                                    className="w-14 h-14 rounded-2xl object-cover border shrink-0"
                                    style={{ borderColor: theme.primaryBorderStrong }}
                                  />
                                  <div className="min-w-0">
                                    <h4
                                      className="font-playfair font-bold text-base truncate"
                                      style={{ color: theme.categoryText }}
                                    >
                                      {b.brandName}
                                    </h4>
                                    <p className="text-xs font-bold truncate" style={{ color: theme.details }}>
                                      {b.ownerName}
                                    </p>
                                    <p className="text-[11px] truncate" style={{ color: theme.textMuted }}>
                                      {b.categoryName || 'Comunidade'}
                                      {b.city ? ` · ${b.city}` : ''}
                                      {b.serviceMode ? ` · ${SERVICE_MODE_LABELS[b.serviceMode] || ''}` : ''}
                                    </p>
                                  </div>
                                </div>

                                {(b.bio || b.servicesSummary) && (
                                  <p className="text-xs leading-relaxed" style={{ color: theme.text }}>
                                    {b.bio || b.servicesSummary}
                                  </p>
                                )}

                                <div className="flex flex-wrap gap-2">
                                  {igUrl && (
                                    <span
                                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1"
                                      style={{ borderColor: theme.primaryBorder, color: theme.text }}
                                    >
                                      <Instagram size={11} />
                                      Instagram
                                    </span>
                                  )}
                                  {webUrl && (
                                    <span
                                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1"
                                      style={{ borderColor: theme.primaryBorder, color: theme.text }}
                                    >
                                      <Globe size={11} />
                                      Site
                                    </span>
                                  )}
                                </div>

                                <div
                                  className="w-full py-2 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                                >
                                  <MessageCircle size={13} />
                                  <span>Falar no WhatsApp</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {clubSubTab === 'events' && (
                      <div className="space-y-3">
                        {activeEvents.length === 0 ? (
                          <div
                            className="rounded-3xl border backdrop-blur-xl p-8 text-center"
                            style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                          >
                            <p className="text-xs" style={{ color: theme.textMuted }}>
                              Nenhum evento ativo cadastrado.
                            </p>
                          </div>
                        ) : (
                          activeEvents.map((ev) => (
                            <div
                              key={ev.id}
                              className="rounded-3xl border backdrop-blur-xl overflow-hidden shadow-lg"
                              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                            >
                              {ev.image && (
                                <img
                                  src={ev.image}
                                  alt={ev.title}
                                  className="w-full aspect-square object-cover"
                                />
                              )}
                              <div className="p-4 space-y-2">
                                <p className="text-[11px] font-bold uppercase" style={{ color: theme.primary }}>
                                  {ev.dateBr} {ev.timeBr ? `às ${ev.timeBr}` : ''}
                                </p>
                                <h4 className="font-serif font-bold text-lg" style={{ color: theme.brandText }}>
                                  {ev.title}
                                </h4>
                                {ev.location && (
                                  <p className="text-xs flex items-center gap-1.5" style={{ color: theme.textMuted }}>
                                    <MapPin size={12} />
                                    {ev.location}
                                  </p>
                                )}
                                {ev.description && (
                                  <p className="text-xs leading-relaxed" style={{ color: theme.text }}>
                                    {ev.description}
                                  </p>
                                )}
                                <div
                                  className="w-full py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-center mt-2"
                                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                                >
                                  Quero Participar
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {previewRoute === 'admin' && (
            <div className="p-4 sm:p-5 space-y-4">
              <div
                className="rounded-3xl border backdrop-blur-xl p-4 space-y-3"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={resolved.logo || '/icon-512.png'}
                    alt="Logo"
                    className="w-11 h-11 rounded-full object-cover border"
                    style={{ borderColor: theme.primary }}
                  />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
                      Painel Admin
                    </p>
                    <p className="font-serif font-bold text-base" style={{ color: theme.brandText }}>
                      {resolved.brandName || 'Damas em movimento'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    `Membras (${activeBrands.length})`,
                    `Vitrine 24h (${dailyPosts.length})`,
                    `Eventos (${activeEvents.length})`,
                    'Configurações',
                  ].map((item, i) => (
                    <div
                      key={item}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-center border"
                      style={
                        i === 3
                          ? {
                              backgroundColor: theme.buttonBg,
                              color: theme.buttonContrast,
                              borderColor: theme.buttonBg,
                            }
                          : { borderColor: theme.primaryBorder, color: theme.text }
                      }
                    >
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="rounded-3xl border backdrop-blur-xl p-4 space-y-3"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div className="flex items-center gap-2">
                  <Store size={15} style={{ color: theme.primary }} />
                  <p className="font-serif font-bold text-sm" style={{ color: theme.categoryText }}>
                    Marcas Cadastradas ({activeBrands.length})
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {activeBrands.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      className="rounded-2xl border p-2.5 flex items-center gap-2"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      <img
                        src={b.logo || '/icon-512.png'}
                        alt={b.brandName}
                        className="w-9 h-9 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate" style={{ color: theme.text }}>
                          {b.brandName}
                        </p>
                        <p className="text-[10px] truncate" style={{ color: theme.textMuted }}>
                          {b.ownerName}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const controlsBar = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye size={16} style={{ color: theme.primary }} />
          <h4 className="font-serif font-bold text-sm sm:text-base">
            Pré-visualização Real ao Vivo
          </h4>
          <span
            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
            style={{
              backgroundColor: isCustomPage ? '#10b981' : theme.buttonBg,
              color: isCustomPage ? '#ffffff' : theme.buttonContrast,
            }}
          >
            {isCustomPage ? 'Visual próprio' : 'Usando padrão'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {previewRoute === 'vitrine' && resolved.introEnabled && (
            <button
              type="button"
              onClick={() => setVitrineKey((k) => k + 1)}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer"
              style={{ borderColor: theme.primaryBorderStrong }}
              title="Rever Tela de Boas-Vindas"
            >
              Rever Boas-Vindas
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewportMode('mobile')}
            className="p-1.5 rounded-xl border cursor-pointer"
            style={
              viewportMode === 'mobile'
                ? {
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonContrast,
                    borderColor: theme.buttonBg,
                  }
                : { borderColor: theme.primaryBorder }
            }
            title="Visualizar como Celular"
          >
            <Smartphone size={14} />
          </button>
          <button
            type="button"
            onClick={() => setViewportMode('desktop')}
            className="p-1.5 rounded-xl border cursor-pointer"
            style={
              viewportMode === 'desktop'
                ? {
                    backgroundColor: theme.buttonBg,
                    color: theme.buttonContrast,
                    borderColor: theme.buttonBg,
                  }
                : { borderColor: theme.primaryBorder }
            }
            title="Visualizar em Tela Larga"
          >
            <Monitor size={14} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1.5 rounded-xl border cursor-pointer"
            style={{ borderColor: theme.primaryBorder }}
            title={expanded ? 'Reduzir pré-visualização' : 'Ampliar em tela cheia'}
          >
            {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Quick switch to inspect any of the 4 screens */}
      <div className="grid grid-cols-4 gap-1.5">
        {PREVIEW_TABS.map((t) => {
          const active = previewRoute === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectPreviewRoute(t.id)}
              className="py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center"
              style={
                active
                  ? {
                      backgroundColor: theme.buttonBg,
                      color: theme.buttonContrast,
                      borderColor: theme.buttonBg,
                    }
                  : { borderColor: theme.primaryBorder }
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  if (expanded) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-6 flex flex-col gap-3"
        style={{ color: theme.text }}
      >
        <div
          className="glass rounded-3xl p-4 flex-1 flex flex-col gap-3 max-w-6xl w-full mx-auto overflow-hidden"
          style={{ backgroundColor: theme.cardBgSolid, borderColor: theme.primaryBorderStrong }}
        >
          {controlsBar}
          <div className="flex-1 overflow-hidden">{renderPreviewFrame()}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xl">
      {controlsBar}
      {renderPreviewFrame()}
      <p className="text-[11px] opacity-75 text-center">
        Você pode rolar, clicar e testar cada tela real acima com suas imagens e marcas cadastradas. Quando gostar, clique em{' '}
        <strong>Salvar Todas as Configurações</strong>.
      </p>
    </div>
  );
};
