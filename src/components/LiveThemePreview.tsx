import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import {
  getAdminCardTheme,
  getBrandTheme,
  resolveSettingsForRoute,
} from '../utils/brandTheme';
import {
  buildInstagramUrl,
  formatDateTimeBR,
  formatRemaining24h,
  normalizeSearchText,
  sanitizeExternalUrl,
} from '../utils/brDate';
import { WhatsAppIcon } from './WhatsAppIcon';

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

const PreviewCarousel: React.FC<{
  images: string[];
  brandName: string;
  theme: ReturnType<typeof getBrandTheme>;
}> = ({ images, brandName, theme }) => {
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
  dailyPosts,
  events,
}) => {
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const [expanded, setExpanded] = useState(false);
  const [clubViewMode, setClubViewMode] = useState<'app' | 'login'>('app');
  const [clubSubTab, setClubSubTab] = useState<'feed' | 'directory' | 'events'>('feed');
  const [clubSearch, setClubSearch] = useState('');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(390);

  const resolved = resolveSettingsForRoute(settings, previewRoute);
  const theme = getBrandTheme(resolved);
  const controlsTheme = getAdminCardTheme(getBrandTheme(settings));
  const isCustomPage = Boolean(settings.pageThemes?.[previewRoute]?.enabled);
  const usesRealIframe = previewRoute === 'vitrine' || previewRoute === 'site';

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

  // Measure the available preview stage width so both 390px mobile and 1280px desktop scale crisply without broken media queries
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.floor(el.getBoundingClientRect().width);
      if (next > 0) setStageWidth(next);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded, viewportMode, previewRoute]);

  // Push live unsaved settings to the isolated preview iframe
  const pushSettingsToIframe = () => {
    if (!usesRealIframe || !iframeRef.current?.contentWindow) return;
    iframeRef.current.contentWindow.postMessage(
      { type: 'DAMAS_LIVE_PREVIEW_SETTINGS', settings },
      window.location.origin
    );
  };

  useEffect(() => {
    pushSettingsToIframe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, previewRoute, usesRealIframe]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'DAMAS_LIVE_PREVIEW_READY') {
        pushSettingsToIframe();
      } else if (
        payload.type === 'DAMAS_LIVE_PREVIEW_NAVIGATE' &&
        (payload.route === 'vitrine' ||
          payload.route === 'site' ||
          payload.route === 'clube' ||
          payload.route === 'admin')
      ) {
        onSelectPreviewRoute(payload.route);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings, previewRoute, usesRealIframe, onSelectPreviewRoute]);

  const handleReplayIntro = () => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'DAMAS_LIVE_PREVIEW_REPLAY_INTRO' },
        window.location.origin
      );
    }
  };

  // True responsive iframe sizing: 390px for Mobile, 1280px for Desktop, scaled cleanly into the container
  const targetIframeWidth = viewportMode === 'mobile' ? 390 : 1280;
  const frameHeightPx = expanded ? Math.max(580, Math.floor((typeof window !== 'undefined' ? window.innerHeight : 860) - 180)) : 660;
  const scale =
    viewportMode === 'mobile'
      ? Math.min(1, stageWidth / targetIframeWidth)
      : Math.min(1, stageWidth / targetIframeWidth);
  const visibleWidth = Math.round(targetIframeWidth * scale);
  const scaledIframeHeight = Math.round(frameHeightPx / scale);

  const iframeSrc = previewRoute === 'site' ? '/site?preview=1' : '/?preview=1';

  // Scoped CSS variables for Clube & Admin interactive preview screens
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

  const renderPreviewFrame = () => {
    if (usesRealIframe) {
      return (
        <div ref={stageRef} className="w-full flex justify-center overflow-hidden">
          <div
            className="live-preview-viewport relative rounded-[1.75rem] border-2 overflow-hidden shadow-2xl bg-[#F4F7F5]"
            style={{
              width: `${visibleWidth}px`,
              height: `${frameHeightPx}px`,
              borderColor: controlsTheme.primaryBorderStrong,
            }}
          >
            <iframe
              key={previewRoute}
              ref={iframeRef}
              src={iframeSrc}
              onLoad={pushSettingsToIframe}
              title={`Pré-visualização ao vivo — ${previewRoute}`}
              className="border-0 block bg-white"
              style={{
                width: `${targetIframeWidth}px`,
                height: `${scaledIframeHeight}px`,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            />
          </div>
        </div>
      );
    }

    return (
      <div
        ref={stageRef}
        className={`mx-auto transition-all duration-300 ${
          viewportMode === 'mobile' ? 'max-w-[390px] w-full' : 'w-full'
        }`}
      >
        <div
          className={`live-preview-viewport relative w-full rounded-[1.75rem] border-2 overflow-hidden shadow-2xl ${
            expanded ? 'h-[calc(100vh-170px)]' : 'h-[660px]'
          }`}
          style={{
            ...previewCssVars,
            borderColor: controlsTheme.primaryBorderStrong,
            transform: 'translateZ(0)',
          }}
        >
          {/* Background Layer */}
          {resolved.backgroundImage ? (
            <>
              <div
                className="absolute inset-0 bg-cover bg-center bg-no-repeat pointer-events-none"
                style={{ backgroundImage: `url("${resolved.backgroundImage}")` }}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundColor: theme.glassOverlay,
                  backgroundImage: theme.overlayVignette,
                  backdropFilter: theme.overlayBlur,
                  WebkitBackdropFilter: theme.overlayBlur,
                }}
              />
            </>
          ) : (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: theme.isDark
                  ? `radial-gradient(circle at 18% 12%, ${theme.primaryTint18} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint12} 0%, transparent 45%), #0f0c0a`
                  : `radial-gradient(circle at 18% 12%, ${theme.primaryTint12} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint08} 0%, transparent 45%), #faf7f2`,
              }}
            />
          )}

          {/* Interactive Scrollable Preview Viewport for Clube & Admin */}
          <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden">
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
                          className="w-20 h-20 rounded-2xl p-1.5 border-2 overflow-hidden bg-white shadow-sm"
                          style={{ borderColor: '#25D366' }}
                        >
                          <img
                            src={resolved.logo || '/icon-512.png'}
                            alt={resolved.brandName}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <p
                          className="text-[11px] font-bold uppercase tracking-widest"
                          style={{ color: theme.primary }}
                        >
                          Clube Exclusivo das Membras
                        </p>
                        <h2
                          className="font-serif font-bold text-2xl"
                          style={{ color: theme.brandText }}
                        >
                          {resolved.brandName || 'Damas em movimento'}
                        </h2>
                        <p className="text-xs" style={{ color: theme.textMuted }}>
                          Entre com seu WhatsApp cadastrado e seu código individual para acessar a
                          Vitrine do Dia, eventos e busca entre colegas.
                        </p>
                      </div>
                      <div className="space-y-3">
                        <div
                          className="w-full px-4 py-3 rounded-2xl border text-xs opacity-75"
                          style={{ borderColor: theme.primaryBorder, color: theme.text }}
                        >
                          (11) 99999-9999
                        </div>
                        <div
                          className="w-full px-4 py-3 rounded-2xl border text-xs opacity-75"
                          style={{ borderColor: theme.primaryBorder, color: theme.text }}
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
                    {/* Clube Header */}
                    <header
                      className="sticky top-0 z-30 border-b backdrop-blur-xl px-4 py-3 space-y-3"
                      style={{
                        backgroundColor: theme.isDark ? 'rgba(26, 32, 29, 0.96)' : theme.headerBg,
                        borderColor: theme.primaryBorder,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={resolved.logo || '/icon-512.png'}
                            alt={resolved.brandName}
                            className="w-10 h-10 rounded-xl object-cover border-2 bg-white shrink-0"
                            style={{ borderColor: '#25D366' }}
                          />
                          <div className="min-w-0">
                            <p
                              className="text-[10px] font-bold uppercase tracking-widest"
                              style={{ color: '#4ADE80' }}
                            >
                              Clube das Membras
                            </p>
                            <h2
                              className="font-serif font-bold text-sm truncate"
                              style={{ color: theme.isDark ? '#FFFFFF' : theme.brandText }}
                            >
                              {resolved.brandName || 'Damas em movimento'}
                            </h2>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setClubViewMode('login')}
                          className="px-3 py-1.5 rounded-full text-[10px] font-bold border cursor-pointer shrink-0"
                          style={{
                            borderColor: theme.primaryBorderStrong,
                            color: theme.isDark ? '#FFFFFF' : theme.text,
                          }}
                        >
                          Tela de Login
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'feed' as const, label: `Vitrine (${dailyPosts.length})`, icon: Sparkles },
                          { id: 'directory' as const, label: `Colegas (${activeBrands.length})`, icon: Search },
                          { id: 'events' as const, label: `Eventos (${activeEvents.length})`, icon: Calendar },
                        ].map((tab) => {
                          const Icon = tab.icon;
                          const active = clubSubTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setClubSubTab(tab.id)}
                              className="px-2 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all border"
                              style={
                                active
                                  ? {
                                      backgroundColor: '#25D366',
                                      color: '#072616',
                                      borderColor: '#25D366',
                                    }
                                  : {
                                      backgroundColor: theme.isDark
                                        ? 'rgba(255,255,255,0.06)'
                                        : theme.cardBg,
                                      borderColor: 'rgba(37, 211, 102, 0.4)',
                                      color: theme.isDark ? '#FFFFFF' : theme.text,
                                    }
                              }
                            >
                              <Icon size={12} className="shrink-0" />
                              <span className="truncate">{tab.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </header>

                    {/* Clube Body */}
                    <div className="p-4 space-y-4">
                      {clubSubTab === 'feed' && (
                        <>
                          {dailyPosts.length === 0 ? (
                            <div
                              className="rounded-3xl border backdrop-blur-xl p-8 text-center space-y-2"
                              style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                            >
                              <Sparkles
                                size={24}
                                className="mx-auto"
                                style={{ color: theme.primary }}
                              />
                              <p
                                className="font-serif font-bold text-base"
                                style={{ color: theme.text }}
                              >
                                Nenhuma divulgação nas últimas 24h
                              </p>
                              <p className="text-xs" style={{ color: theme.textMuted }}>
                                Quando as membras publicarem na Vitrine do Dia, os carrosséis com
                                fotos reais aparecerão aqui.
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
                                    style={{
                                      backgroundColor: theme.isDark
                                        ? 'rgba(24, 30, 27, 0.94)'
                                        : theme.cardBg,
                                      borderColor: 'rgba(37, 211, 102, 0.35)',
                                    }}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <img
                                          src={post.avatar || '/icon-192.png'}
                                          alt={post.brandName}
                                          className="w-10 h-10 rounded-xl object-cover border-2 bg-white shrink-0"
                                          style={{ borderColor: '#25D366' }}
                                        />
                                        <div className="min-w-0">
                                          <p
                                            className="font-serif font-bold text-sm truncate"
                                            style={{
                                              color: theme.isDark ? '#FFFFFF' : theme.brandText,
                                            }}
                                          >
                                            {post.brandName}
                                          </p>
                                          <p
                                            className="text-[11px] truncate"
                                            style={{
                                              color: theme.isDark ? '#A9BEB3' : theme.textMuted,
                                            }}
                                          >
                                            {post.ownerName} · {formatDateTimeBR(post.createdAt)}
                                          </p>
                                        </div>
                                      </div>
                                      <span className="text-[10px] font-bold flex items-center gap-1 shrink-0 text-[#4ADE80]">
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
                                      <p
                                        className="text-xs leading-relaxed whitespace-pre-line"
                                        style={{ color: theme.isDark ? '#F1F5F2' : theme.text }}
                                      >
                                        {post.text}
                                      </p>
                                    )}

                                    <div
                                      className={`grid gap-2 ${
                                        resolvedLink ? 'grid-cols-2' : 'grid-cols-1'
                                      }`}
                                    >
                                      {resolvedLink && (
                                        <div
                                          className="py-2.5 px-3 rounded-xl border text-[10.5px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 text-center"
                                          style={{
                                            backgroundColor: theme.isDark
                                              ? 'rgba(255,255,255,0.08)'
                                              : '#F4F8F5',
                                            borderColor: theme.isDark
                                              ? 'rgba(255,255,255,0.22)'
                                              : 'rgba(11,59,36,0.25)',
                                            color: theme.isDark ? '#FFFFFF' : '#0C261A',
                                          }}
                                        >
                                          <ExternalLink size={12} className="text-[#4ADE80] shrink-0" />
                                          <span>Acessar Link</span>
                                        </div>
                                      )}
                                      <div className="py-2.5 px-3 rounded-xl text-[10.5px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 text-center bg-[#25D366] text-white">
                                        <WhatsAppIcon size={14} className="text-white shrink-0" />
                                        <span>WhatsApp</span>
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
                          <div className="rounded-2xl border-2 border-[#0B3B24] bg-white px-3.5 py-2.5 flex items-center gap-2">
                            <Search size={14} className="text-[#15803D] shrink-0" />
                            <input
                              type="text"
                              value={clubSearch}
                              onChange={(e) => setClubSearch(e.target.value)}
                              placeholder="Buscar colega por nome, marca ou serviço..."
                              className="w-full bg-transparent text-xs outline-none text-[#0C261A]"
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-3">
                            {filteredClubBrands.map((b) => {
                              const igUrl = buildInstagramUrl(b.instagram);
                              const webUrl = sanitizeExternalUrl(b.website);
                              return (
                                <div
                                  key={b.id}
                                  className="rounded-3xl border-2 border-[#0B3B24]/25 bg-white text-[#0C261A] p-4 space-y-3 shadow-sm"
                                >
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={b.logo || '/icon-512.png'}
                                      alt={b.brandName}
                                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#0B3B24]/30 shrink-0 bg-white"
                                    />
                                    <div className="min-w-0">
                                      <h4 className="font-playfair font-bold text-base truncate text-[#0C261A]">
                                        {b.brandName}
                                      </h4>
                                      <p className="text-xs font-bold truncate text-[#15803D]">
                                        {b.ownerName}
                                      </p>
                                      <p className="text-[11px] truncate text-[#5B7367]">
                                        {b.categoryName || 'Comunidade'}
                                        {b.city ? ` · ${b.city}` : ''}
                                        {b.serviceMode
                                          ? ` · ${SERVICE_MODE_LABELS[b.serviceMode] || ''}`
                                          : ''}
                                      </p>
                                    </div>
                                  </div>

                                  {(b.bio || b.servicesSummary) && (
                                    <p className="text-xs leading-relaxed text-[#334B3F]">
                                      {b.bio || b.servicesSummary}
                                    </p>
                                  )}

                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 py-2 px-2 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 bg-[#25D366] text-white">
                                      <WhatsAppIcon size={14} className="text-white shrink-0" />
                                      <span>Whats</span>
                                    </div>
                                    {igUrl && (
                                      <span className="flex-1 py-2 px-2 rounded-full text-[10.5px] font-bold border border-[#0B3B24]/25 text-[#0B3B24] inline-flex items-center justify-center gap-1">
                                        <Instagram size={11} />
                                        Insta
                                      </span>
                                    )}
                                    {webUrl && (
                                      <span className="flex-1 py-2 px-2 rounded-full text-[10.5px] font-bold border border-[#0B3B24]/25 text-[#0B3B24] inline-flex items-center justify-center gap-1">
                                        <Globe size={11} />
                                        Site
                                      </span>
                                    )}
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
                            <div className="rounded-3xl border border-[#0B3B24]/15 bg-white p-8 text-center">
                              <p className="text-xs text-[#5B7367]">
                                Nenhum evento ativo cadastrado.
                              </p>
                            </div>
                          ) : (
                            activeEvents.map((ev) => (
                              <div
                                key={ev.id}
                                className="rounded-3xl border-2 border-[#0B3B24]/20 bg-white text-[#0C261A] overflow-hidden shadow-md"
                              >
                                {ev.image && (
                                  <img
                                    src={ev.image}
                                    alt={ev.title}
                                    className="w-full aspect-square object-cover"
                                  />
                                )}
                                <div className="p-4 space-y-2">
                                  <p className="text-[11px] font-bold uppercase text-[#15803D]">
                                    {ev.dateBr} {ev.timeBr ? `às ${ev.timeBr}` : ''}
                                  </p>
                                  <h4 className="font-serif font-bold text-lg text-[#0C261A]">
                                    {ev.title}
                                  </h4>
                                  {ev.location && (
                                    <p className="text-xs flex items-center gap-1.5 text-[#5B7367]">
                                      <MapPin size={12} className="text-[#15803D]" />
                                      {ev.location}
                                    </p>
                                  )}
                                  {ev.description && (
                                    <p className="text-xs leading-relaxed text-[#334B3F]">
                                      {ev.description}
                                    </p>
                                  )}
                                  <div className="w-full py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider text-center mt-2 bg-[#0B3B24] text-white">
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
              <div className="p-4 space-y-4">
                <div
                  className="rounded-3xl border backdrop-blur-xl p-4 space-y-3"
                  style={{ backgroundColor: 'rgba(16, 13, 11, 0.72)', borderColor: 'rgba(255,245,230,0.18)' }}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolved.logo || '/icon-512.png'}
                      alt="Logo"
                      className="w-11 h-11 rounded-full object-cover border bg-white shrink-0"
                      style={{ borderColor: theme.primary }}
                    />
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-bold uppercase tracking-widest"
                        style={{ color: theme.primary }}
                      >
                        Painel Admin
                      </p>
                      <p className="font-serif font-bold text-base truncate text-white">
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
                            : { borderColor: 'rgba(255,245,230,0.2)', color: '#ffffff' }
                        }
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-900/15 bg-[#fcfcfa]/90 backdrop-blur-xl p-4 space-y-3 text-[#111827] shadow-lg">
                  <div className="flex items-center gap-2">
                    <Store size={15} className="text-[#0B3B24]" />
                    <p className="font-serif font-bold text-sm text-[#0C261A]">
                      Marcas Cadastradas ({activeBrands.length})
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {activeBrands.slice(0, 4).map((b) => (
                      <div
                        key={b.id}
                        className="rounded-2xl border border-slate-900/15 bg-white p-2.5 flex items-center gap-2 min-w-0"
                      >
                        <img
                          src={b.logo || '/icon-512.png'}
                          alt={b.brandName}
                          className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate text-[#111827]">{b.brandName}</p>
                          <p className="text-[10px] truncate text-[#4b5563]">{b.ownerName}</p>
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
  };

  const controlsBar = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye size={16} style={{ color: controlsTheme.primary }} />
          <h4 className="font-serif font-bold text-sm sm:text-base text-[#111827]">
            Pré-visualização Real ao Vivo
          </h4>
          <span
            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
            style={{
              backgroundColor: isCustomPage ? '#10b981' : controlsTheme.buttonBg,
              color: isCustomPage ? '#ffffff' : controlsTheme.buttonContrast,
            }}
          >
            {isCustomPage ? 'Visual próprio' : 'Usando padrão'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {previewRoute === 'vitrine' && resolved.introEnabled && (
            <button
              type="button"
              onClick={handleReplayIntro}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer text-[#111827] hover:bg-black/5 transition-colors"
              style={{ borderColor: controlsTheme.primaryBorderStrong }}
              title="Rever Tela de Boas-Vindas"
            >
              Rever Boas-Vindas
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewportMode('mobile')}
            className="p-1.5 rounded-xl border cursor-pointer transition-colors"
            style={
              viewportMode === 'mobile'
                ? {
                    backgroundColor: controlsTheme.buttonBg,
                    color: controlsTheme.buttonContrast,
                    borderColor: controlsTheme.buttonBg,
                  }
                : { borderColor: controlsTheme.primaryBorder, color: '#111827' }
            }
            title="Visualizar como Celular (390px)"
          >
            <Smartphone size={14} />
          </button>
          <button
            type="button"
            onClick={() => setViewportMode('desktop')}
            className="p-1.5 rounded-xl border cursor-pointer transition-colors"
            style={
              viewportMode === 'desktop'
                ? {
                    backgroundColor: controlsTheme.buttonBg,
                    color: controlsTheme.buttonContrast,
                    borderColor: controlsTheme.buttonBg,
                  }
                : { borderColor: controlsTheme.primaryBorder, color: '#111827' }
            }
            title="Visualizar como Desktop (1280px)"
          >
            <Monitor size={14} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-1.5 rounded-xl border cursor-pointer text-[#111827] hover:bg-black/5 transition-colors"
            style={{ borderColor: controlsTheme.primaryBorder }}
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
                      backgroundColor: controlsTheme.buttonBg,
                      color: controlsTheme.buttonContrast,
                      borderColor: controlsTheme.buttonBg,
                    }
                  : { borderColor: controlsTheme.primaryBorder, color: '#111827' }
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
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md p-4 sm:p-6 flex flex-col gap-3">
        <div className="admin-light-cards glass rounded-3xl p-4 flex-1 flex flex-col gap-3 max-w-6xl w-full mx-auto overflow-hidden text-[#111827]">
          {controlsBar}
          <div className="flex-1 overflow-hidden flex items-center justify-center">
            {renderPreviewFrame()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="glass rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xl">
      {controlsBar}
      {renderPreviewFrame()}
      <p className="text-[11px] text-[#4b5563] text-center">
        Você pode rolar, clicar e testar cada tela real acima em modo celular ou desktop. Quando
        gostar, clique em <strong className="text-[#111827]">Salvar Todas as Configurações</strong>.
      </p>
    </div>
  );
};
