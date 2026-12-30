import React, { Suspense, lazy, useEffect, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { Toaster } from 'sonner';
import { db } from './firebase';
import {
  AppRoute,
  BrandProfile,
  BusinessCategory,
  CommunityEvent,
  CommunitySettings,
} from './types';
import { getBrandTheme, resolveSettingsForRoute } from './utils/brandTheme';
import {
  DEFAULT_BUSINESS_CATEGORIES,
  DEFAULT_COMMUNITY_SETTINGS,
  ensureCommunitySeed,
} from './services/communitySeedService';
import Footer from './components/Footer';

// Carregamento sob demanda por página (Code Splitting): cada visitante baixa apenas o código da tela que abriu
const PublicShowcase = lazy(() =>
  import('./components/PublicShowcase').then((m) => ({ default: m.PublicShowcase }))
);
const OfficialSite = lazy(() =>
  import('./components/OfficialSite').then((m) => ({ default: m.OfficialSite }))
);
const MembersClub = lazy(() =>
  import('./components/MembersClub').then((m) => ({ default: m.MembersClub }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const PublicContractPage = lazy(() =>
  import('./components/PublicContractPage').then((m) => ({ default: m.PublicContractPage }))
);
const BioLinksPage = lazy(() =>
  import('./components/BioLinksPage').then((m) => ({ default: m.BioLinksPage }))
);
const SalesPage = lazy(() =>
  import('./components/SalesPage').then((m) => ({ default: m.SalesPage }))
);
const AssociadoBenefitsPage = lazy(() =>
  import('./components/AssociadoBenefitsPage').then((m) => ({ default: m.AssociadoBenefitsPage }))
);

const RouteLoadingFallback: React.FC<{ dark?: boolean }> = ({ dark = false }) => (
  <div
    className="flex-grow flex flex-col items-center justify-center min-h-[60vh] gap-3 px-4"
    style={{ color: dark ? '#e5e7eb' : '#0B3B24' }}
  >
    <div
      className="w-9 h-9 rounded-full border-2 border-current border-t-transparent animate-spin"
      aria-hidden="true"
    />
    <p className="text-xs font-semibold tracking-wider uppercase opacity-75">Carregando...</p>
  </div>
);

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/contrato/')) return 'contrato';
  if (path.startsWith('/admin') || hash.includes('admin')) return 'admin';
  if (path.startsWith('/clube') || hash.includes('clube')) return 'clube';
  if (path.startsWith('/site') || hash.includes('site')) return 'site';
  if (path.startsWith('/links') || hash.includes('links')) return 'links';
  if (path.startsWith('/querofazerparte') || hash.includes('querofazerparte')) {
    return 'querofazerparte';
  }
  if (
    path.startsWith('/beneficiosassociadosdamas') ||
    hash.includes('beneficiosassociadosdamas')
  ) {
    return 'beneficiosassociadosdamas';
  }
  return 'vitrine';
}

function parseContractSlugFromLocation(): string {
  const path = window.location.pathname;
  const match = /^\/contrato\/([^/?#]+)/i.exec(path);
  return match ? decodeURIComponent(match[1]).trim() : '';
}

function routeToPath(route: AppRoute): string {
  switch (route) {
    case 'admin':
      return '/admin';
    case 'clube':
      return '/clube';
    case 'site':
      return '/site';
    case 'links':
      return '/links';
    case 'querofazerparte':
      return '/querofazerparte';
    case 'beneficiosassociadosdamas':
      return '/beneficiosassociadosdamas';
    case 'vitrine':
    default:
      return '/';
  }
}

export default function App() {
  const isLivePreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === '1';

  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [contractSlug, setContractSlug] = useState<string>(() => parseContractSlugFromLocation());
  const [settings, setSettings] = useState<CommunitySettings>(DEFAULT_COMMUNITY_SETTINGS);
  const [previewSettingsOverride, setPreviewSettingsOverride] = useState<CommunitySettings | null>(null);
  const [previewIntroKey, setPreviewIntroKey] = useState(0);
  const [categories, setCategories] = useState<BusinessCategory[]>(DEFAULT_BUSINESS_CATEGORIES);
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [vitrineIntroVisible, setVitrineIntroVisible] = useState(false);

  useEffect(() => {
    if (!isLivePreview) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const payload = event.data;
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'DAMAS_LIVE_PREVIEW_SETTINGS' && payload.settings) {
        setPreviewSettingsOverride(payload.settings as CommunitySettings);
      } else if (payload.type === 'DAMAS_LIVE_PREVIEW_REPLAY_INTRO') {
        setPreviewIntroKey((k) => k + 1);
      }
    };
    window.addEventListener('message', handleMessage);
    window.parent?.postMessage({ type: 'DAMAS_LIVE_PREVIEW_READY' }, window.location.origin);
    return () => window.removeEventListener('message', handleMessage);
  }, [isLivePreview]);

  const navigate = (nextRoute: AppRoute) => {
    if (isLivePreview && window.parent && window.parent !== window) {
      if (nextRoute === 'vitrine' || nextRoute === 'site' || nextRoute === 'clube' || nextRoute === 'admin') {
        window.parent.postMessage(
          { type: 'DAMAS_LIVE_PREVIEW_NAVIGATE', route: nextRoute },
          window.location.origin
        );
        return;
      }
    }
    setRoute(nextRoute);
    const targetPath = routeToPath(nextRoute);
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openContractBySlug = (slug: string) => {
    const clean = slug.trim();
    if (!clean) return;
    setContractSlug(clean);
    setRoute('contrato');
    const targetPath = `/contrato/${encodeURIComponent(clean)}`;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => {
      setRoute(parseRouteFromLocation());
      setContractSlug(parseContractSlugFromLocation());
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  // Seed default community config & categories if Firestore is brand new
  useEffect(() => {
    if (route === 'contrato') return;
    ensureCommunitySeed();
  }, [route]);

  // Core Firestore subscriptions (settings & categories — lightweight, needed on non-contract routes)
  useEffect(() => {
    if (route === 'contrato') return;

    const unsubSettings = onSnapshot(
      doc(db, 'configuracoes', 'geral'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<CommunitySettings>;
          setSettings((prev) => ({
            ...DEFAULT_COMMUNITY_SETTINGS,
            ...prev,
            ...data,
          }));
        }
      },
      (err) => {
        console.warn('[Firestore settings listener]', err?.message || err);
      }
    );

    const unsubCats = onSnapshot(
      collection(db, 'categorias'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<BusinessCategory, 'id'>) }))
            .filter((c) => c.active !== false)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          setCategories(list);
        }
      },
      (err) => {
        console.warn('[Firestore categories listener]', err?.message || err);
      }
    );

    return () => {
      unsubSettings();
      unsubCats();
    };
  }, [route]);

  // Route-aware Firestore subscriptions:
  // - marcas only load on /vitrine and /site (avoiding heavy downloads on /links, /clube, /admin)
  // - eventos load on /vitrine, /site, and /links (lightweight, for next event highlight)
  const needsPublicBrands = route === 'vitrine' || route === 'site';
  const needsPublicEvents = route === 'vitrine' || route === 'site' || route === 'links';

  useEffect(() => {
    if (!needsPublicBrands) return;
    setLoadingBrands(true);

    const unsubBrands = onSnapshot(
      collection(db, 'marcas'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<BrandProfile, 'id'>) }))
          .filter((b) => b.active !== false)
          .sort((a, b) => a.brandName.localeCompare(b.brandName, 'pt-BR'));
        setBrands(list);
        setLoadingBrands(false);
      },
      (err) => {
        console.warn('[Firestore brands listener]', err?.message || err);
        setLoadingBrands(false);
      }
    );

    return () => {
      unsubBrands();
    };
  }, [needsPublicBrands]);

  useEffect(() => {
    if (!needsPublicEvents) return;

    const unsubEvents = onSnapshot(
      collection(db, 'eventos'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityEvent, 'id'>) }))
          .filter((e) => e.active !== false)
          .sort((a, b) => b.createdAt - a.createdAt);
        setEvents(list);
      },
      (err) => {
        console.warn('[Firestore events listener]', err?.message || err);
      }
    );

    return () => {
      unsubEvents();
    };
  }, [needsPublicEvents]);

  const effectiveSettings = previewSettingsOverride || settings;
  const activeSettings = resolveSettingsForRoute(effectiveSettings, route);
  const theme = getBrandTheme(activeSettings);

  // Sync CSS variables, document title, theme-color, and dynamic PWA manifest
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', theme.primary);
    root.style.setProperty('--button-color', theme.buttonBg);
    root.style.setProperty('--primary-border', theme.primaryBorder);
    root.style.setProperty('--glass-color', theme.cardBg);
    root.style.setProperty('--surface-color', theme.surfaceBg);
    root.style.setProperty('--text-color', theme.text);
    root.style.setProperty('--category-text-color', theme.categoryText);
    root.style.setProperty('--brand-text-color', theme.brandText);

    const brandTitle = settings.brandName || 'Damas em movimento';
    const suffix =
      route === 'contrato'
        ? ' · Contrato Oficial'
        : route === 'admin'
          ? ' · Painel Admin'
          : route === 'clube'
            ? ' · Clube das Membras'
            : route === 'site'
              ? ' · Comunidade'
              : route === 'links'
                ? ' · Links Oficiais'
                : route === 'querofazerparte'
                  ? ' · Quero Fazer Parte'
                  : route === 'beneficiosassociadosdamas'
                    ? ' · Benefícios Associado Damas'
                    : ' · Vitrine de Marcas';
    document.title = `${brandTitle}${suffix}`;

    const themeColorMeta =
      document.getElementById('theme-color') || document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme.surfaceBg);
    }

    const manifestLink = document.getElementById('manifest-link') as HTMLLinkElement | null;
    let blobUrl: string | null = null;
    if (manifestLink && typeof window !== 'undefined') {
      const origin = window.location.origin;
      const dynamicManifest = {
        id: '/',
        name: brandTitle,
        short_name: brandTitle,
        description: `${brandTitle} — Comunidade Feminina de Negócios e Vitrine de Marcas`,
        start_url: `${origin}/`,
        scope: `${origin}/`,
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: theme.surfaceBg,
        theme_color: theme.surfaceBg,
        icons: [
          { src: `${origin}/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${origin}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${origin}/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      };
      const blob = new Blob([JSON.stringify(dynamicManifest)], { type: 'application/manifest+json' });
      blobUrl = URL.createObjectURL(blob);
      manifestLink.setAttribute('href', blobUrl);
    }

    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [
    route,
    settings.brandName,
    theme.primary,
    theme.buttonBg,
    theme.primaryBorder,
    theme.cardBg,
    theme.surfaceBg,
    theme.text,
    theme.categoryText,
    theme.brandText,
  ]);

  if (route === 'contrato') {
    return (
      <>
        <Toaster position="top-center" richColors />
        <Suspense fallback={<RouteLoadingFallback />}>
          <PublicContractPage slug={contractSlug} />
        </Suspense>
      </>
    );
  }

  if (route === 'links') {
    const linksCustomBg =
      settings.pageThemes?.links?.enabled &&
      settings.pageThemes.links.backgroundMode === 'custom' &&
      settings.pageThemes.links.backgroundImage
        ? settings.pageThemes.links.backgroundImage
        : '';
    const vitrineDoodleBg = (settings.pageThemes?.vitrine?.backgroundImage || '').trim();
    const resolvedLinksBg =
      linksCustomBg || vitrineDoodleBg || activeSettings.backgroundImage || settings.backgroundImage;

    return (
      <>
        <Toaster position="top-center" richColors />
        <Suspense fallback={<RouteLoadingFallback />}>
          <BioLinksPage
            settings={{
              ...activeSettings,
              backgroundImage: resolvedLinksBg,
            }}
            brands={brands}
            categories={categories}
            events={events}
            onNavigate={navigate}
          />
        </Suspense>
      </>
    );
  }

  if (route === 'querofazerparte') {
    return (
      <>
        <Toaster position="top-center" richColors />
        <Suspense fallback={<RouteLoadingFallback />}>
          <SalesPage
            settings={activeSettings}
            onNavigate={navigate}
            onOpenContract={openContractBySlug}
          />
        </Suspense>
      </>
    );
  }

  if (route === 'beneficiosassociadosdamas') {
    const vitrineDoodleBg = (settings.pageThemes?.vitrine?.backgroundImage || '').trim();
    const resolvedBenefitsBg =
      vitrineDoodleBg || activeSettings.backgroundImage || settings.backgroundImage;

    return (
      <>
        <Toaster position="top-center" richColors />
        <Suspense fallback={<RouteLoadingFallback />}>
          <AssociadoBenefitsPage
            settings={{
              ...activeSettings,
              backgroundImage: resolvedBenefitsBg,
            }}
            onNavigate={navigate}
          />
        </Suspense>
      </>
    );
  }

  const isEditorialVitrine = route === 'vitrine';
  const isVitrineIntro = isEditorialVitrine && vitrineIntroVisible;

  return (
    <div
      className="min-h-screen w-full relative flex flex-col"
      style={{
        backgroundColor: isEditorialVitrine ? '#F4F7F5' : theme.surfaceBg,
        color: isEditorialVitrine ? '#0C261A' : theme.text,
      }}
    >
      {/* Optional Background Photo + Overlay (light editorial veil for Vitrine; theme glass for Clube/Admin) */}
      {activeSettings.backgroundImage ? (
        <>
          <div
            className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${activeSettings.backgroundImage}")` }}
          />
          <div
            className="fixed inset-0 z-0 pointer-events-none"
            style={
              isEditorialVitrine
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
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: isEditorialVitrine
              ? 'radial-gradient(circle at 18% 12%, rgba(21,128,61,0.06) 0%, transparent 45%), radial-gradient(circle at 85% 88%, rgba(11,59,36,0.05) 0%, transparent 45%), #F4F7F5'
              : theme.isDark
                ? `radial-gradient(circle at 18% 12%, ${theme.primaryTint18} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint12} 0%, transparent 45%), #0f0c0a`
                : `radial-gradient(circle at 18% 12%, ${theme.primaryTint12} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint08} 0%, transparent 45%), #faf7f2`,
          }}
        />
      )}

      {/* Unified full-screen intro veil so the Welcome Intro card and Footer share one continuous backdrop with zero cut */}
      {isVitrineIntro && (
        <div className="fixed inset-0 z-0 pointer-events-none bg-[#061E12]/42" />
      )}

      <Toaster position="top-center" richColors />

      <div className="relative z-10 flex-grow flex flex-col w-full">
        <Suspense fallback={<RouteLoadingFallback dark={!isEditorialVitrine && theme.isDark} />}>
          {route === 'vitrine' && (
            <PublicShowcase
              key={`vitrine-${previewIntroKey}`}
              settings={activeSettings}
              categories={categories}
              brands={brands}
              events={events}
              loading={loadingBrands}
              onNavigate={navigate}
              onIntroVisibilityChange={setVitrineIntroVisible}
            />
          )}

          {route === 'site' && (
            <OfficialSite
              settings={activeSettings}
              categories={categories}
              brands={brands}
              events={events}
              onNavigate={navigate}
            />
          )}

          {route === 'clube' && (
            <MembersClub settings={activeSettings} categories={categories} onNavigate={navigate} />
          )}

          {route === 'admin' && (
            <AdminPanel
              settings={settings}
              themeSettings={activeSettings}
              onSettingsUpdated={(next) => setSettings(next)}
              onNavigate={navigate}
            />
          )}
        </Suspense>

        {route !== 'admin' && route !== 'site' && (
          <Footer
            settings={activeSettings}
            variant={isEditorialVitrine ? (isVitrineIntro ? 'intro' : 'editorial') : 'theme'}
          />
        )}
      </div>
    </div>
  );
}
