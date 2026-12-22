import React, { useEffect, useState } from 'react';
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
import { PublicShowcase } from './components/PublicShowcase';
import { OfficialSite } from './components/OfficialSite';
import { MembersClub } from './components/MembersClub';
import { AdminPanel } from './components/AdminPanel';
import { PublicContractPage } from './components/PublicContractPage';
import Footer from './components/Footer';

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/contrato/')) return 'contrato';
  if (path.startsWith('/admin') || hash.includes('admin')) return 'admin';
  if (path.startsWith('/clube') || hash.includes('clube')) return 'clube';
  if (path.startsWith('/site') || hash.includes('site')) return 'site';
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
    case 'vitrine':
    default:
      return '/';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [contractSlug, setContractSlug] = useState<string>(() => parseContractSlugFromLocation());
  const [settings, setSettings] = useState<CommunitySettings>(DEFAULT_COMMUNITY_SETTINGS);
  const [categories, setCategories] = useState<BusinessCategory[]>(DEFAULT_BUSINESS_CATEGORIES);
  const [brands, setBrands] = useState<BrandProfile[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(true);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const targetPath = routeToPath(nextRoute);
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
    ensureCommunitySeed();
  }, []);

  // Live public Firestore subscriptions (settings, categories, public active brands, public active events)
  useEffect(() => {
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
      unsubSettings();
      unsubCats();
      unsubBrands();
      unsubEvents();
    };
  }, []);

  const activeSettings = resolveSettingsForRoute(settings, route);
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
        <PublicContractPage slug={contractSlug} />
      </>
    );
  }

  return (
    <div
      className="min-h-screen w-full relative flex flex-col"
      style={{ backgroundColor: theme.surfaceBg, color: theme.text }}
    >
      {/* Optional Background Photo + Luxury Vignette Overlay */}
      {activeSettings.backgroundImage ? (
        <>
          <div
            className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url("${activeSettings.backgroundImage}")` }}
          />
          <div
            className="fixed inset-0 z-0 pointer-events-none"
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
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: theme.isDark
              ? `radial-gradient(circle at 18% 12%, ${theme.primaryTint18} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint12} 0%, transparent 45%), #0f0c0a`
              : `radial-gradient(circle at 18% 12%, ${theme.primaryTint12} 0%, transparent 45%), radial-gradient(circle at 85% 88%, ${theme.primaryTint08} 0%, transparent 45%), #faf7f2`,
          }}
        />
      )}

      <Toaster position="top-center" richColors />

      <div className="relative z-10 flex-grow flex flex-col w-full">
        {route === 'vitrine' && (
          <PublicShowcase
            settings={activeSettings}
            categories={categories}
            brands={brands}
            events={events}
            loading={loadingBrands}
            onNavigate={navigate}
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

        {route !== 'admin' && route !== 'site' && <Footer settings={activeSettings} />}
      </div>
    </div>
  );
}
