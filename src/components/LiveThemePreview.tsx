import React from 'react';
import {
  Eye,
  Menu as MenuIcon,
  MessageCircle,
  Search,
  Sparkles,
  Calendar,
  Users,
} from 'lucide-react';
import { AppRoute, CommunitySettings } from '../types';
import { getBrandTheme, resolveSettingsForRoute } from '../utils/brandTheme';

interface LiveThemePreviewProps {
  settings: CommunitySettings;
  previewRoute: AppRoute;
  onSelectPreviewRoute: (route: AppRoute) => void;
}

const PREVIEW_TABS: Array<{ id: AppRoute; label: string }> = [
  { id: 'vitrine', label: 'Vitrine' },
  { id: 'site', label: 'Site' },
  { id: 'clube', label: 'Clube' },
  { id: 'admin', label: 'Admin' },
];

export const LiveThemePreview: React.FC<LiveThemePreviewProps> = ({
  settings,
  previewRoute,
  onSelectPreviewRoute,
}) => {
  const resolved = resolveSettingsForRoute(settings, previewRoute);
  const theme = getBrandTheme(resolved);
  const isCustomPage = Boolean(settings.pageThemes?.[previewRoute]?.enabled);

  return (
    <div className="glass rounded-3xl p-4 sm:p-5 space-y-3.5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye size={15} style={{ color: theme.primary }} />
          <h4 className="font-serif font-bold text-sm">Pré-visualização ao Vivo</h4>
        </div>
        <span
          className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
          style={{
            backgroundColor: isCustomPage ? 'rgba(16,185,129,0.2)' : theme.primaryTint18,
            color: isCustomPage ? '#34d399' : theme.primary,
          }}
        >
          {isCustomPage ? 'Visual próprio' : 'Usando padrão'}
        </span>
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
              className="py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer text-center"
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

      {/* Realistic live screen frame */}
      <div
        className="relative w-full rounded-[1.75rem] border-2 overflow-hidden shadow-2xl min-h-[450px]"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.primaryBorderStrong,
          color: theme.text,
        }}
      >
        {/* Background Layer (mirrors App.tsx exactly) */}
        {resolved.backgroundImage ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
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

        {/* Screen Content */}
        <div className="relative z-10 p-4 space-y-3.5">
          {previewRoute === 'vitrine' && (
            <>
              <div className="flex items-center justify-between">
                <span
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 shadow"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  <MenuIcon size={11} />
                  <span>Áreas</span>
                </span>
                {resolved.introEnabled && (
                  <span
                    className="px-2 py-0.5 rounded-full text-[9px] font-bold border"
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.cardBorder,
                      color: theme.details,
                    }}
                  >
                    Capa ativa
                  </span>
                )}
              </div>

              <div className="flex flex-col items-center text-center space-y-1.5 pt-1">
                <div
                  className="w-16 h-16 rounded-full p-0.5 border-2 overflow-hidden shadow-md"
                  style={{ borderColor: theme.primary, backgroundColor: theme.cardBgSolid }}
                >
                  <img
                    src={resolved.logo || '/icon-512.png'}
                    alt="Logo preview"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <p
                  className="font-serif font-bold text-base leading-tight"
                  style={{ color: theme.brandText }}
                >
                  {resolved.brandName || 'Damas em movimento'}
                </p>
                <p
                  className="text-[10px] leading-snug max-w-[230px] line-clamp-2"
                  style={{ color: theme.textMuted }}
                >
                  {resolved.showcaseSubtitle || resolved.slogan}
                </p>
              </div>

              <div
                className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] backdrop-blur-md"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <Search size={11} style={{ color: theme.primary }} />
                <span style={{ color: theme.textMuted }}>Buscar marca, produto ou serviço...</span>
              </div>

              <div className="text-center space-y-0.5">
                <p
                  className="font-serif font-bold text-xs"
                  style={{ color: theme.categoryText }}
                >
                  Beleza &amp; Estética
                </p>
                <div
                  className="h-[1px] w-10 mx-auto"
                  style={{ backgroundColor: theme.primaryBorderStrong }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { brand: 'Studio Bella', owner: 'Juliana' },
                  { brand: 'Ateliê Rosa', owner: 'Camila' },
                ].map((sample) => (
                  <div
                    key={sample.brand}
                    className="rounded-2xl border p-2 backdrop-blur-md space-y-1.5 shadow"
                    style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
                  >
                    <div
                      className="w-full aspect-square rounded-xl flex items-center justify-center border"
                      style={{
                        backgroundColor: theme.primaryTint12,
                        borderColor: theme.primaryBorder,
                      }}
                    >
                      <Sparkles size={18} style={{ color: theme.primary }} />
                    </div>
                    <div className="flex flex-col items-center text-center space-y-1">
                      <p
                        className="font-playfair font-bold tracking-tight text-xs leading-tight text-center truncate w-full"
                        style={{ color: theme.categoryText }}
                      >
                        {sample.brand}
                      </p>
                      <div
                        className="h-[1px] w-8"
                        style={{ backgroundColor: theme.primaryBorderStrong }}
                      />
                    </div>
                    <p
                      className="text-[9px] font-bold text-left truncate"
                      style={{ color: theme.details }}
                    >
                      {sample.owner}
                    </p>
                    <div
                      className="w-full py-1.5 rounded-full text-[9px] font-bold uppercase flex items-center justify-center gap-1"
                      style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                    >
                      <MessageCircle size={9} />
                      <span>WhatsApp</span>
                    </div>
                    <p
                      className="text-[8px] font-bold uppercase text-center"
                      style={{ color: theme.details }}
                    >
                      + Detalhes
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          {previewRoute === 'site' && (
            <>
              <div
                className="rounded-2xl border px-3 py-2 backdrop-blur-md flex items-center justify-between"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={resolved.logo || '/icon-512.png'}
                    alt="Logo"
                    className="w-6 h-6 rounded-full object-cover border"
                    style={{ borderColor: theme.primary }}
                  />
                  <span
                    className="font-serif font-bold text-[11px] truncate"
                    style={{ color: theme.brandText }}
                  >
                    {resolved.brandName || 'Damas em movimento'}
                  </span>
                </div>
                <span
                  className="px-2 py-1 rounded-full text-[8px] font-bold uppercase shrink-0"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  Participar
                </span>
              </div>

              <div
                className="rounded-2xl border p-4 backdrop-blur-md space-y-2.5"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <span
                  className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border"
                  style={{
                    color: theme.primary,
                    borderColor: theme.primaryBorderStrong,
                    backgroundColor: theme.primaryTint12,
                  }}
                >
                  {resolved.siteHeroBadge || 'Comunidade Feminina'}
                </span>
                <p
                  className="font-serif font-bold text-base leading-snug"
                  style={{ color: theme.brandText }}
                >
                  {resolved.siteHeroTitle || 'Mulheres que se conectam e crescem juntas'}
                </p>
                <p className="text-[10px] leading-relaxed line-clamp-3" style={{ color: theme.textMuted }}>
                  {resolved.siteHeroSubtitle ||
                    'Uma rede curada de empreendedoras para gerar negócios, parcerias e encontros.'}
                </p>
                <div className="flex gap-2 pt-1">
                  <span
                    className="px-3 py-1.5 rounded-full text-[9px] font-bold uppercase"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    Explorar Vitrine
                  </span>
                  <span
                    className="px-3 py-1.5 rounded-full text-[9px] font-bold border"
                    style={{ borderColor: theme.primaryBorderStrong, color: theme.text }}
                  >
                    Quero fazer parte
                  </span>
                </div>
              </div>

              <div
                className="rounded-2xl border p-3 backdrop-blur-md flex items-center justify-between"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div>
                  <p className="text-[10px] font-bold" style={{ color: theme.categoryText }}>
                    {resolved.siteMembersCountLabel || '+300 empreendedoras'}
                  </p>
                  <p className="text-[9px]" style={{ color: theme.textMuted }}>
                    Conexões reais e negócios locais
                  </p>
                </div>
                <Users size={18} style={{ color: theme.details }} />
              </div>
            </>
          )}

          {previewRoute === 'clube' && (
            <>
              <div
                className="rounded-2xl border p-3 backdrop-blur-md flex items-center gap-2.5"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <img
                  src={resolved.logo || '/icon-512.png'}
                  alt="Logo"
                  className="w-9 h-9 rounded-full object-cover border"
                  style={{ borderColor: theme.primary }}
                />
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase" style={{ color: theme.primary }}>
                    Clube Exclusivo
                  </p>
                  <p className="font-serif font-bold text-xs truncate" style={{ color: theme.brandText }}>
                    {resolved.brandName || 'Damas em movimento'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {['Vitrine 24h', 'Eventos', 'Minha Marca'].map((label, idx) => (
                  <div
                    key={label}
                    className="py-1.5 rounded-xl text-[9px] font-bold text-center border"
                    style={
                      idx === 0
                        ? {
                            backgroundColor: theme.buttonBg,
                            color: theme.buttonContrast,
                            borderColor: theme.buttonBg,
                          }
                        : {
                            backgroundColor: theme.cardBg,
                            borderColor: theme.cardBorder,
                            color: theme.text,
                          }
                    }
                  >
                    {label}
                  </div>
                ))}
              </div>

              <div
                className="rounded-2xl border p-3 backdrop-blur-md space-y-2"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-serif font-bold" style={{ color: theme.text }}>
                    Divulgação do Dia (24h)
                  </span>
                  <span className="text-[9px] font-bold" style={{ color: theme.details }}>
                    23h restantes
                  </span>
                </div>
                <div
                  className="h-28 rounded-xl border flex flex-col items-center justify-center gap-1"
                  style={{
                    backgroundColor: theme.primaryTint12,
                    borderColor: theme.primaryBorder,
                  }}
                >
                  <Sparkles size={18} style={{ color: theme.primary }} />
                  <span className="text-[9px]" style={{ color: theme.textMuted }}>
                    Carrossel até 5 fotos 1080×1080
                  </span>
                </div>
                <div
                  className="w-full py-1.5 rounded-full text-[9px] font-bold uppercase text-center"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  Falar no WhatsApp
                </div>
              </div>

              <div
                className="rounded-2xl border p-2.5 backdrop-blur-md flex items-center gap-2"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <Calendar size={14} style={{ color: theme.primary }} />
                <span className="text-[10px] font-semibold" style={{ color: theme.text }}>
                  Próximo encontro da comunidade
                </span>
              </div>
            </>
          )}

          {previewRoute === 'admin' && (
            <div className="space-y-3">
              <div
                className="rounded-2xl border p-3 backdrop-blur-md space-y-2"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <div className="flex items-center gap-2">
                  <img
                    src={resolved.logo || '/icon-512.png'}
                    alt="Logo"
                    className="w-8 h-8 rounded-full object-cover border"
                    style={{ borderColor: theme.primary }}
                  />
                  <div>
                    <p className="text-[8px] font-bold uppercase" style={{ color: theme.primary }}>
                      Painel Admin
                    </p>
                    <p className="font-serif font-bold text-xs" style={{ color: theme.brandText }}>
                      {resolved.brandName || 'Damas em movimento'}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {['Membras', 'Pré-cadastros', 'Eventos', 'Configurações'].map((item, i) => (
                    <div
                      key={item}
                      className="px-2 py-1.5 rounded-lg text-[9px] font-bold text-center border"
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
                className="rounded-2xl border p-3 backdrop-blur-md space-y-2"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.cardBorder }}
              >
                <p className="font-serif font-bold text-xs" style={{ color: theme.categoryText }}>
                  Exemplo de Card no Painel
                </p>
                <p className="text-[10px]" style={{ color: theme.textMuted }}>
                  Assim ficarão os cards, textos e botões quando você salvar o tema do Painel Admin.
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] font-bold" style={{ color: theme.details }}>
                    Destaque ativo
                  </span>
                  <span
                    className="px-3 py-1 rounded-xl text-[9px] font-bold uppercase"
                    style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                  >
                    Salvar
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-[11px] opacity-70 text-center">
        As alterações aparecem aqui na hora. Quando gostar do resultado, clique em{' '}
        <strong>Salvar Todas as Configurações</strong>.
      </p>
    </div>
  );
};
