import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  Save,
  Loader2,
  Eye,
  EyeOff,
  X,
  Quote,
  UserCheck,
  HelpCircle,
  Volume2,
  Layers,
  Sparkles,
  Globe,
} from 'lucide-react';
import { toast } from 'sonner';
import { BrandProfile, CommunitySettings, SiteFaqItem, SiteTestimonial } from '../types';
import { BrandTheme } from '../utils/brandTheme';
import { api } from '../services/apiClient';
import { compressToWebPFit } from '../utils/imageCompressor';
import { buildTiktokUrl, sanitizeExternalUrl } from '../utils/brDate';
import {
  DEFAULT_AMBIENT_MUSIC_DRIVE_ID,
  normalizeAdminMusicInput,
} from '../utils/ambientAudio';
import {
  DEFAULT_FOUNDER_CONTENT,
  DEFAULT_PARTNER_CONTENT,
  DEFAULT_SITE_FAQ_ITEMS,
} from '../utils/siteDefaults';

interface TestimonialsPanelProps {
  theme: BrandTheme;
  loading: boolean;
  testimonials: SiteTestimonial[];
  onChange: React.Dispatch<React.SetStateAction<SiteTestimonial[]>>;
}

export const SiteTestimonialsAdminPanel: React.FC<TestimonialsPanelProps> = ({
  theme,
  loading,
  testimonials,
  onChange,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [form, setForm] = useState({
    authorName: '',
    brandName: '',
    quote: '',
    avatar: '',
    active: true,
    order: 0,
  });

  const openNew = () => {
    setEditingId(null);
    setForm({
      authorName: '',
      brandName: '',
      quote: '',
      avatar: '',
      active: true,
      order: testimonials.length,
    });
    setFormOpen(true);
  };

  const openEdit = (dep: SiteTestimonial) => {
    setEditingId(dep.id);
    setForm({
      authorName: dep.authorName,
      brandName: dep.brandName || '',
      quote: dep.quote,
      avatar: dep.avatar || '',
      active: dep.active !== false,
      order: dep.order ?? 0,
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.authorName.trim() || !form.quote.trim()) {
      toast.error('Informe o nome e o depoimento da membra.');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const res = await api.adminUpdateSiteTestimonial(editingId, form);
        onChange((prev) => prev.map((d) => (d.id === editingId ? res.testimonial : d)));
        toast.success('Depoimento atualizado!');
      } else {
        const res = await api.adminCreateSiteTestimonial(form);
        onChange((prev) => [...prev, res.testimonial]);
        toast.success('Depoimento publicado no /site!');
      }
      setFormOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar depoimento.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (dep: SiteTestimonial) => {
    try {
      const res = await api.adminUpdateSiteTestimonial(dep.id, { active: !dep.active });
      onChange((prev) => prev.map((d) => (d.id === dep.id ? res.testimonial : d)));
      toast.success(res.testimonial.active ? 'Depoimento visível no /site.' : 'Depoimento oculto.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao alterar status.');
    }
  };

  const handleDelete = async (dep: SiteTestimonial) => {
    try {
      await api.adminDeleteSiteTestimonial(dep.id);
      onChange((prev) => prev.filter((d) => d.id !== dep.id));
      toast.success('Depoimento removido.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir depoimento.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs opacity-80 max-w-xl">
          Cadastre depoimentos reais das participantes para aparecerem na seção{' '}
          <strong>Vozes da Comunidade</strong> no <strong>/site</strong>. Enquanto nenhum for
          cadastrado, o site exibe depoimentos modelo automaticamente.
        </p>
        <button
          type="button"
          onClick={openNew}
          className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer"
          style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
        >
          <Plus size={16} />
          <span>Novo Depoimento</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="glass rounded-3xl p-5 sm:p-6 border space-y-4 shadow-xl"
          style={{ borderColor: '#25D366' }}
        >
          <div
            className="flex items-center justify-between gap-2 pb-2 border-b"
            style={{ borderColor: theme.primaryBorder }}
          >
            <h3 className="font-serif font-bold text-lg flex items-center gap-2">
              <Quote size={18} style={{ color: '#25D366' }} />
              <span>{editingId ? 'Editar Depoimento' : 'Adicionar Novo Depoimento'}</span>
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-2 rounded-xl border cursor-pointer"
              style={{ borderColor: theme.primaryBorder }}
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {form.avatar ? (
              <div className="relative w-20 h-20 rounded-full overflow-hidden border shrink-0 bg-black/20">
                <img src={form.avatar} alt="Foto" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, avatar: '' }))}
                  className="absolute top-0.5 right-0.5 p-1 rounded-full bg-black/75 text-white cursor-pointer"
                >
                  <X size={11} />
                </button>
              </div>
            ) : (
              <div
                className="w-20 h-20 rounded-full border border-dashed flex items-center justify-center text-[11px] opacity-65 shrink-0"
                style={{ borderColor: theme.primaryBorder }}
              >
                Sem foto
              </div>
            )}

            <div className="space-y-1.5">
              <label
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {uploadingAvatar ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                <span>Enviar Foto / Logo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setUploadingAvatar(true);
                    try {
                      const res = await compressToWebPFit(f, 480, 480, 110_000);
                      setForm((p) => ({ ...p, avatar: res.dataUrl }));
                      toast.success(`Foto otimizada (${res.sizeKb} KB)!`);
                    } catch (err: any) {
                      toast.error(err?.message || 'Erro ao otimizar foto.');
                    } finally {
                      setUploadingAvatar(false);
                    }
                  }}
                />
              </label>
              <p className="text-[11px] opacity-75">Opcional — foto da membra ou logo da marca.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">Nome da Participante *</label>
              <input
                type="text"
                required
                value={form.authorName}
                onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                placeholder="Ex: Maria Clara"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Marca / Segmento</label>
              <input
                type="text"
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                placeholder="Ex: Studio Clara · Estética"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Depoimento *</label>
            <textarea
              rows={4}
              required
              value={form.quote}
              onChange={(e) => setForm({ ...form, quote: e.target.value })}
              placeholder="Escreva o relato sobre a experiência dentro da comunidade Damas em movimento..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-[#25D366]"
              />
              <span>Visível no /site</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                <span>{editingId ? 'Salvar Alterações' : 'Publicar Depoimento'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="glass rounded-3xl p-10 flex justify-center">
          <Loader2 size={26} className="animate-spin" style={{ color: '#25D366' }} />
        </div>
      ) : testimonials.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center space-y-2">
          <p className="font-serif font-bold text-lg">Nenhum depoimento cadastrado ainda.</p>
          <p className="text-xs opacity-75">
            Clique em &ldquo;Novo Depoimento&rdquo; para substituir os exemplos padrão pelos relatos
            reais das participantes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {testimonials.map((dep) => (
            <div
              key={dep.id}
              className="glass rounded-3xl p-5 border flex flex-col justify-between gap-4"
              style={{ borderColor: theme.primaryBorder }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {dep.avatar ? (
                      <img
                        src={dep.avatar}
                        alt={dep.authorName}
                        className="w-10 h-10 rounded-full object-cover border shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#25D366]/20 text-[#25D366] font-bold text-xs flex items-center justify-center shrink-0">
                        {dep.authorName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-serif font-bold text-sm truncate">{dep.authorName}</p>
                      <p className="text-[11px] opacity-75 truncate">{dep.brandName}</p>
                    </div>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white shrink-0"
                    style={{ backgroundColor: dep.active ? '#10b981' : '#6b7280' }}
                  >
                    {dep.active ? 'No ar' : 'Oculto'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed opacity-85 line-clamp-4">
                  &ldquo;{dep.quote}&rdquo;
                </p>
              </div>

              <div
                className="pt-3 border-t flex items-center justify-between gap-2"
                style={{ borderColor: theme.primaryBorder }}
              >
                <button
                  type="button"
                  onClick={() => handleToggle(dep)}
                  className="px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  {dep.active ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>{dep.active ? 'Ocultar' : 'Exibir'}</span>
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(dep)}
                    className="px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    <Edit3 size={13} />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(dep)}
                    className="px-2.5 py-1.5 rounded-xl border border-red-400/40 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface FounderPartnerPanelProps {
  settings: CommunitySettings;
  theme: BrandTheme;
  brands?: BrandProfile[];
  onSaveSettingsPatch: (patch: Partial<CommunitySettings>) => Promise<void>;
}

const resolveInitialFounderName = (raw?: string) => {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === 'Jaqueline') return DEFAULT_FOUNDER_CONTENT.name;
  return trimmed;
};

const resolveInitialPartnerName = (raw?: string) => {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === 'Easy Byz Creator') return DEFAULT_PARTNER_CONTENT.name;
  return trimmed;
};

export const SiteFounderPartnerAdminPanel: React.FC<FounderPartnerPanelProps> = ({
  settings,
  theme,
  brands = [],
  onSaveSettingsPatch,
}) => {
  const [saving, setSaving] = useState(false);
  const [uploadingFounder, setUploadingFounder] = useState(false);
  const [uploadingPartner, setUploadingPartner] = useState(false);

  const [founderEnabled, setFounderEnabled] = useState(settings.founderEnabled !== false);
  const [founderKicker, setFounderKicker] = useState(
    settings.founderKicker || DEFAULT_FOUNDER_CONTENT.kicker
  );
  const [founderName, setFounderName] = useState(resolveInitialFounderName(settings.founderName));
  const [founderRole, setFounderRole] = useState(
    settings.founderRole || DEFAULT_FOUNDER_CONTENT.role
  );
  const [founderBio, setFounderBio] = useState(
    settings.founderBio || DEFAULT_FOUNDER_CONTENT.bio
  );
  const [founderQuote, setFounderQuote] = useState(
    settings.founderQuote !== undefined ? settings.founderQuote : DEFAULT_FOUNDER_CONTENT.quote
  );
  const [founderImage, setFounderImage] = useState(
    settings.founderImage || DEFAULT_FOUNDER_CONTENT.image
  );
  const [founderInstagram, setFounderInstagram] = useState(settings.founderInstagram || '');
  const [founderWhatsapp, setFounderWhatsapp] = useState(settings.founderWhatsapp || '');

  const [partnerEnabled, setPartnerEnabled] = useState(settings.partnerEnabled !== false);
  const [partnerLabel, setPartnerLabel] = useState(
    settings.partnerLabel || DEFAULT_PARTNER_CONTENT.label
  );
  const [partnerName, setPartnerName] = useState(resolveInitialPartnerName(settings.partnerName));
  const [partnerText, setPartnerText] = useState(
    settings.partnerText || DEFAULT_PARTNER_CONTENT.text
  );
  const [partnerLogo, setPartnerLogo] = useState(
    settings.partnerLogo || DEFAULT_PARTNER_CONTENT.logo
  );
  const [partnerUrl, setPartnerUrl] = useState(settings.partnerUrl || '');
  const [partnerCtaLabel, setPartnerCtaLabel] = useState(
    settings.partnerCtaLabel || DEFAULT_PARTNER_CONTENT.ctaLabel
  );

  // 2 Logos flutuantes no bloco Manifesto do /site
  const [manifestoLeftBrandId, setManifestoLeftBrandId] = useState(
    settings.siteManifestoLeftBrandId || ''
  );
  const [manifestoRightBrandId, setManifestoRightBrandId] = useState(
    settings.siteManifestoRightBrandId || ''
  );

  // Rodapé editorial e redes sociais do /site
  const [footerCity, setFooterCity] = useState(settings.siteFooterCity || '');
  const [footerDescription, setFooterDescription] = useState(settings.siteFooterDescription || '');
  const [footerEmail, setFooterEmail] = useState(settings.siteFooterEmail || '');
  const [footerFacebookUrl, setFooterFacebookUrl] = useState(settings.siteFooterFacebookUrl || '');
  const [footerYoutubeUrl, setFooterYoutubeUrl] = useState(settings.siteFooterYoutubeUrl || '');
  const [footerLinkedinUrl, setFooterLinkedinUrl] = useState(settings.siteFooterLinkedinUrl || '');
  const [footerTiktokUrl, setFooterTiktokUrl] = useState(settings.siteFooterTiktokUrl || '');

  const [siteMusicEnabled, setSiteMusicEnabled] = useState(settings.siteMusicEnabled !== false);
  const [siteMusicUrl, setSiteMusicUrl] = useState(
    settings.siteMusicUrl || DEFAULT_AMBIENT_MUSIC_DRIVE_ID
  );
  const [salesLinks, setSalesLinks] = useState({
    comunidade: settings.salesPlanLinks?.comunidade || '',
    comunidadeAssociado: settings.salesPlanLinks?.comunidadeAssociado || '',
    somenteAssociado: settings.salesPlanLinks?.somenteAssociado || '',
    logoDestaque: settings.salesPlanLinks?.logoDestaque || '',
    anuncioP: settings.salesPlanLinks?.anuncioP || '',
    anuncioM: settings.salesPlanLinks?.anuncioM || '',
    anuncioG: settings.salesPlanLinks?.anuncioG || '',
  });

  const selectableBrands = [...brands]
    .filter((b) => b.active !== false)
    .sort((a, b) => a.brandName.localeCompare(b.brandName, 'pt-BR'));

  const selectedLeftBrand = selectableBrands.find((b) => b.id === manifestoLeftBrandId);
  const selectedRightBrand = selectableBrands.find((b) => b.id === manifestoRightBrandId);

  useEffect(() => {
    setFounderEnabled(settings.founderEnabled !== false);
    if (settings.founderKicker !== undefined) setFounderKicker(settings.founderKicker);
    if (settings.founderName !== undefined) {
      setFounderName(resolveInitialFounderName(settings.founderName));
    }
    if (settings.founderRole !== undefined) setFounderRole(settings.founderRole);
    if (settings.founderBio !== undefined) setFounderBio(settings.founderBio);
    if (settings.founderQuote !== undefined) setFounderQuote(settings.founderQuote);
    if (settings.founderImage !== undefined) {
      setFounderImage(settings.founderImage || DEFAULT_FOUNDER_CONTENT.image);
    }
    if (settings.founderInstagram !== undefined) setFounderInstagram(settings.founderInstagram);
    if (settings.founderWhatsapp !== undefined) setFounderWhatsapp(settings.founderWhatsapp);

    setPartnerEnabled(settings.partnerEnabled !== false);
    if (settings.partnerLabel !== undefined) setPartnerLabel(settings.partnerLabel);
    if (settings.partnerName !== undefined) {
      setPartnerName(resolveInitialPartnerName(settings.partnerName));
    }
    if (settings.partnerText !== undefined) setPartnerText(settings.partnerText);
    if (settings.partnerLogo !== undefined) {
      setPartnerLogo(settings.partnerLogo || DEFAULT_PARTNER_CONTENT.logo);
    }
    if (settings.partnerUrl !== undefined) setPartnerUrl(settings.partnerUrl);
    if (settings.partnerCtaLabel !== undefined) setPartnerCtaLabel(settings.partnerCtaLabel);

    if (settings.siteManifestoLeftBrandId !== undefined) {
      setManifestoLeftBrandId(settings.siteManifestoLeftBrandId);
    }
    if (settings.siteManifestoRightBrandId !== undefined) {
      setManifestoRightBrandId(settings.siteManifestoRightBrandId);
    }

    if (settings.siteFooterCity !== undefined) setFooterCity(settings.siteFooterCity);
    if (settings.siteFooterDescription !== undefined) {
      setFooterDescription(settings.siteFooterDescription);
    }
    if (settings.siteFooterEmail !== undefined) setFooterEmail(settings.siteFooterEmail);
    if (settings.siteFooterFacebookUrl !== undefined) {
      setFooterFacebookUrl(settings.siteFooterFacebookUrl);
    }
    if (settings.siteFooterYoutubeUrl !== undefined) {
      setFooterYoutubeUrl(settings.siteFooterYoutubeUrl);
    }
    if (settings.siteFooterLinkedinUrl !== undefined) {
      setFooterLinkedinUrl(settings.siteFooterLinkedinUrl);
    }
    if (settings.siteFooterTiktokUrl !== undefined) {
      setFooterTiktokUrl(settings.siteFooterTiktokUrl);
    }

    setSiteMusicEnabled(settings.siteMusicEnabled !== false);
    if (settings.siteMusicUrl !== undefined) {
      setSiteMusicUrl(settings.siteMusicUrl || DEFAULT_AMBIENT_MUSIC_DRIVE_ID);
    }
    if (settings.salesPlanLinks) {
      setSalesLinks({
        comunidade: settings.salesPlanLinks.comunidade || '',
        comunidadeAssociado: settings.salesPlanLinks.comunidadeAssociado || '',
        somenteAssociado: settings.salesPlanLinks.somenteAssociado || '',
        logoDestaque: settings.salesPlanLinks.logoDestaque || '',
        anuncioP: settings.salesPlanLinks.anuncioP || '',
        anuncioM: settings.salesPlanLinks.anuncioM || '',
        anuncioG: settings.salesPlanLinks.anuncioG || '',
      });
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettingsPatch({
        founderEnabled,
        founderKicker: founderKicker.trim(),
        founderName: founderName.trim(),
        founderRole: founderRole.trim(),
        founderBio: founderBio.trim(),
        founderQuote: founderQuote.trim(),
        founderImage,
        founderInstagram: founderInstagram.trim(),
        founderWhatsapp: founderWhatsapp.trim(),
        partnerEnabled,
        partnerLabel: partnerLabel.trim(),
        partnerName: partnerName.trim(),
        partnerText: partnerText.trim(),
        partnerLogo,
        partnerUrl: sanitizeExternalUrl(partnerUrl.trim()),
        partnerCtaLabel: partnerCtaLabel.trim(),
        siteManifestoLeftBrandId: manifestoLeftBrandId,
        siteManifestoRightBrandId: manifestoRightBrandId,
        siteFooterCity: footerCity.trim(),
        siteFooterDescription: footerDescription.trim(),
        siteFooterEmail: footerEmail.trim(),
        siteFooterFacebookUrl: sanitizeExternalUrl(footerFacebookUrl.trim()),
        siteFooterYoutubeUrl: sanitizeExternalUrl(footerYoutubeUrl.trim()),
        siteFooterLinkedinUrl: sanitizeExternalUrl(footerLinkedinUrl.trim()),
        siteFooterTiktokUrl: buildTiktokUrl(footerTiktokUrl.trim()),
        siteMusicEnabled,
        siteMusicUrl: normalizeAdminMusicInput(siteMusicUrl),
        salesPlanLinks: {
          comunidade: sanitizeExternalUrl(salesLinks.comunidade.trim()),
          comunidadeAssociado: sanitizeExternalUrl(salesLinks.comunidadeAssociado.trim()),
          somenteAssociado: sanitizeExternalUrl(salesLinks.somenteAssociado.trim()),
          logoDestaque: sanitizeExternalUrl(salesLinks.logoDestaque.trim()),
          anuncioP: sanitizeExternalUrl(salesLinks.anuncioP.trim()),
          anuncioM: sanitizeExternalUrl(salesLinks.anuncioM.trim()),
          anuncioG: sanitizeExternalUrl(salesLinks.anuncioG.trim()),
        },
      });
      toast.success('Configurações do /site salvas com sucesso!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      {/* 2 Logos Flutuantes no Topo do /site */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div
          className="pb-3 border-b"
          style={{ borderColor: theme.primaryBorder }}
        >
          <h3 className="font-serif font-bold text-xl flex items-center gap-2">
            <Sparkles size={19} style={{ color: '#25D366' }} />
            <span>2 Logos Flutuantes — Topo do /site</span>
          </h3>
          <p className="text-xs opacity-80 mt-0.5">
            Escolha quais 2 marcas do grupo aparecem nos cards flutuantes ao lado da frase principal &ldquo;Muito além de um grupo: uma vitrine viva de negócios femininos&rdquo;.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-black/10 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                {selectedLeftBrand?.logo ? (
                  <img
                    src={selectedLeftBrand.logo}
                    alt={selectedLeftBrand.brandName}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">Auto</span>
                )}
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-bold">Card Flutuante Esquerdo</label>
                <p className="text-[11px] opacity-75 truncate">
                  {selectedLeftBrand ? selectedLeftBrand.brandName : 'Automático (1ª marca da Vitrine)'}
                </p>
              </div>
            </div>
            <select
              value={manifestoLeftBrandId}
              onChange={(e) => setManifestoLeftBrandId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            >
              <option value="" className="text-black">
                Automático (1ª marca da Vitrine)
              </option>
              {selectableBrands.map((b) => (
                <option key={b.id} value={b.id} className="text-black">
                  {b.brandName}
                </option>
              ))}
            </select>
          </div>

          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white border border-black/10 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                {selectedRightBrand?.logo ? (
                  <img
                    src={selectedRightBrand.logo}
                    alt={selectedRightBrand.brandName}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">Auto</span>
                )}
              </div>
              <div className="min-w-0">
                <label className="block text-xs font-bold">Card Flutuante Direito</label>
                <p className="text-[11px] opacity-75 truncate">
                  {selectedRightBrand ? selectedRightBrand.brandName : 'Automático (2ª marca da Vitrine)'}
                </p>
              </div>
            </div>
            <select
              value={manifestoRightBrandId}
              onChange={(e) => setManifestoRightBrandId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            >
              <option value="" className="text-black">
                Automático (2ª marca da Vitrine)
              </option>
              {selectableBrands.map((b) => (
                <option key={b.id} value={b.id} className="text-black">
                  {b.brandName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {/* Bloco Idealizadora (Jaque) */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-5"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
          style={{ borderColor: theme.primaryBorder }}
        >
          <div>
            <h3 className="font-serif font-bold text-xl flex items-center gap-2">
              <UserCheck size={19} style={{ color: '#25D366' }} />
              <span>Idealizadora do Projeto (Jaque)</span>
            </h3>
            <p className="text-xs opacity-80 mt-0.5">
              Foto, história e contatos da idealizadora exibidos em destaque no /site.
            </p>
          </div>
          <label
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: '#25D366' }}
          >
            <input
              type="checkbox"
              checked={founderEnabled}
              onChange={(e) => setFounderEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#25D366]"
            />
            <span>Exibir no /site</span>
          </label>
        </div>

        {/* Foto da Jaque */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {founderImage ? (
            <div className="relative w-28 h-36 rounded-2xl overflow-hidden border shrink-0 bg-black/20">
              <img src={founderImage} alt={founderName} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setFounderImage('')}
                className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <div
              className="w-28 h-36 rounded-2xl border border-dashed flex items-center justify-center text-xs opacity-65 shrink-0 text-center px-2"
              style={{ borderColor: theme.primaryBorder }}
            >
              Sem foto
            </div>
          )}

          <div className="space-y-1.5">
            <label
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              {uploadingFounder ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              <span>Enviar Foto da Idealizadora</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setUploadingFounder(true);
                  try {
                    const res = await compressToWebPFit(f, 900, 1125, 180_000);
                    setFounderImage(res.dataUrl);
                    toast.success(`Foto otimizada (${res.sizeKb} KB)!`);
                  } catch (err: any) {
                    toast.error(err?.message || 'Erro ao otimizar imagem.');
                  } finally {
                    setUploadingFounder(false);
                  }
                }}
              />
            </label>
            <p className="text-[11px] opacity-75">
              Fotos em formato retrato (vertical) ficam incríveis na moldura editorial.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Subtítulo superior</label>
            <input
              type="text"
              value={founderKicker}
              onChange={(e) => setFounderKicker(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Nome</label>
            <input
              type="text"
              value={founderName}
              onChange={(e) => setFounderName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Cargo / Título</label>
            <input
              type="text"
              value={founderRole}
              onChange={(e) => setFounderRole(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">História / Apresentação</label>
          <textarea
            rows={5}
            value={founderBio}
            onChange={(e) => setFounderBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.inputText,
            }}
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Frase em destaque (opcional)</label>
          <input
            type="text"
            value={founderQuote}
            onChange={(e) => setFounderQuote(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.inputText,
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Instagram (opcional)</label>
            <input
              type="text"
              value={founderInstagram}
              onChange={(e) => setFounderInstagram(e.target.value)}
              placeholder="@damasemmovimento"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">WhatsApp (opcional)</label>
            <input
              type="text"
              value={founderWhatsapp}
              onChange={(e) => setFounderWhatsapp(e.target.value)}
              placeholder="(19) 99999-9999"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>
      </div>

      {/* Bloco Compacto Easy Byz */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-5"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
          style={{ borderColor: theme.primaryBorder }}
        >
          <div>
            <h3 className="font-serif font-bold text-xl flex items-center gap-2">
              <Layers size={19} style={{ color: '#25D366' }} />
              <span>Espaço Compacto — Easy Byz</span>
            </h3>
            <p className="text-xs opacity-80 mt-0.5">
              Faixa elegante logo abaixo da Idealizadora apresentando a parceria tecnológica Easy Byz.
            </p>
          </div>
          <label
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: '#25D366' }}
          >
            <input
              type="checkbox"
              checked={partnerEnabled}
              onChange={(e) => setPartnerEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#25D366]"
            />
            <span>Exibir no /site</span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {partnerLogo ? (
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden border bg-white p-1 shrink-0">
              <img src={partnerLogo} alt={partnerName} className="w-full h-full object-contain" />
              <button
                type="button"
                onClick={() => setPartnerLogo('')}
                className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/75 text-white cursor-pointer"
              >
                <X size={10} />
              </button>
            </div>
          ) : (
            <div
              className="w-16 h-16 rounded-2xl border border-dashed flex items-center justify-center text-[10px] opacity-65 shrink-0"
              style={{ borderColor: theme.primaryBorder }}
            >
              Logo
            </div>
          )}

          <label
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {uploadingPartner ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            <span>Enviar Logo Easy Byz</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                setUploadingPartner(true);
                try {
                  const res = await compressToWebPFit(f, 480, 480, 110_000);
                  setPartnerLogo(res.dataUrl);
                  toast.success(`Logo otimizado (${res.sizeKb} KB)!`);
                } catch (err: any) {
                  toast.error(err?.message || 'Erro ao otimizar logo.');
                } finally {
                  setUploadingPartner(false);
                }
              }}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Selo superior</label>
            <input
              type="text"
              value={partnerLabel}
              onChange={(e) => setPartnerLabel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Nome</label>
            <input
              type="text"
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Descrição curta</label>
          <textarea
            rows={3}
            value={partnerText}
            onChange={(e) => setPartnerText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.inputText,
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Texto do botão</label>
            <input
              type="text"
              value={partnerCtaLabel}
              onChange={(e) => setPartnerCtaLabel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Link da Easy Byz (Site / WhatsApp / Instagram)</label>
            <input
              type="text"
              value={partnerUrl}
              onChange={(e) => setPartnerUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>
      </div>

      {/* Rodapé Editorial & Redes Sociais do /site */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div
          className="pb-3 border-b"
          style={{ borderColor: theme.primaryBorder }}
        >
          <h3 className="font-serif font-bold text-xl flex items-center gap-2">
            <Globe size={19} style={{ color: '#25D366' }} />
            <span>Rodapé &amp; Redes Sociais do /site</span>
          </h3>
          <p className="text-xs opacity-80 mt-0.5">
            Personalize os canais exibidos no rodapé completo do /site. O Instagram e o WhatsApp oficiais já são puxados automaticamente das Configurações Gerais.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Cidade / Região (exibida no rodapé)</label>
            <input
              type="text"
              value={footerCity}
              onChange={(e) => setFooterCity(e.target.value)}
              placeholder="Ex: Cabreúva & Região · SP"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">E-mail de contato (opcional)</label>
            <input
              type="email"
              value={footerEmail}
              onChange={(e) => setFooterEmail(e.target.value)}
              placeholder="contato@damasemmovimento.com.br"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Descrição institucional curta no rodapé</label>
          <textarea
            rows={2}
            value={footerDescription}
            onChange={(e) => setFooterDescription(e.target.value)}
            placeholder="Comunidade feminina de empreendedorismo, conexões estratégicas, indicações qualificadas e negócios reais."
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.inputText,
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Link do Facebook (opcional)</label>
            <input
              type="text"
              value={footerFacebookUrl}
              onChange={(e) => setFooterFacebookUrl(e.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Link do YouTube (opcional)</label>
            <input
              type="text"
              value={footerYoutubeUrl}
              onChange={(e) => setFooterYoutubeUrl(e.target.value)}
              placeholder="https://youtube.com/@..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Link do LinkedIn (opcional)</label>
            <input
              type="text"
              value={footerLinkedinUrl}
              onChange={(e) => setFooterLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/company/..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Link do TikTok (opcional)</label>
            <input
              type="text"
              value={footerTiktokUrl}
              onChange={(e) => setFooterTiktokUrl(e.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>
      </div>

      {/* Música Ambiente (Opcional) */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif font-bold text-lg flex items-center gap-2">
              <Volume2 size={18} style={{ color: '#25D366' }} />
              <span>Música Ambiente (/site e /links)</span>
            </h3>
            <p className="text-xs opacity-80 mt-0.5">
              Aceita o ID do arquivo no Google Drive (ex.: {DEFAULT_AMBIENT_MUSIC_DRIVE_ID}), link do Google Drive ou link direto .mp3. Toca no /site e no /links com botão flutuante de ligar/silenciar.
            </p>
          </div>
          <label
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: '#25D366' }}
          >
            <input
              type="checkbox"
              checked={siteMusicEnabled}
              onChange={(e) => setSiteMusicEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#25D366]"
            />
            <span>Música ativada</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">
            ID do Google Drive ou link do áudio (.mp3)
          </label>
          <input
            type="text"
            value={siteMusicUrl}
            onChange={(e) => setSiteMusicUrl(e.target.value)}
            placeholder={DEFAULT_AMBIENT_MUSIC_DRIVE_ID}
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.inputText,
            }}
          />
        </div>
      </div>

      {/* Links de Checkout (Asaas) — Página de Vendas /querofazerparte */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div
          className="pb-3 border-b"
          style={{ borderColor: theme.primaryBorder }}
        >
          <h3 className="font-serif font-bold text-lg flex items-center gap-2">
            <Sparkles size={18} style={{ color: '#25D366' }} />
            <span>Links de Checkout Asaas — Página /querofazerparte</span>
          </h3>
          <p className="text-xs opacity-80 mt-0.5">
            Cole aqui os links de pagamento do Asaas. Para os planos de participação, a cliente assina o contrato eletrônico primeiro e, logo ao concluir, é direcionada automaticamente para o link do Asaas configurado abaixo.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[
            {
              key: 'comunidadeAssociado',
              label: 'Comunidade + Benefícios de Associado (R$ 58,80/mês) · Pós-contrato',
            },
            { key: 'somenteAssociado', label: 'Associado (R$ 36,90/mês) · Pós-contrato' },
            { key: 'logoDestaque', label: 'Logo em Destaque na Página/Site Oficial (R$ 49,90/mês)' },
            { key: 'anuncioP', label: 'Espaço Start — Site + Bio (R$ 147,00/mês)' },
            { key: 'anuncioM', label: 'Espaço Plus — Site + Bio (R$ 297,00/mês)' },
            { key: 'anuncioG', label: 'Espaço Prime — Site + Bio (R$ 547,00/mês)' },
          ].map((item) => (
            <div key={item.key}>
              <label className="block text-xs font-bold mb-1">{item.label}</label>
              <input
                type="url"
                value={salesLinks[item.key as keyof typeof salesLinks]}
                onChange={(e) =>
                  setSalesLinks((prev) => ({ ...prev, [item.key]: e.target.value }))
                }
                placeholder="https://www.asaas.com/c/..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          <span>Salvar Alterações do /site</span>
        </button>
      </div>
    </form>
  );
};

interface FaqPanelProps {
  settings: CommunitySettings;
  theme: BrandTheme;
  onSaveSettingsPatch: (patch: Partial<CommunitySettings>) => Promise<void>;
}

export const SiteFaqAdminPanel: React.FC<FaqPanelProps> = ({
  settings,
  theme,
  onSaveSettingsPatch,
}) => {
  const [saving, setSaving] = useState(false);
  const [faqEnabled, setFaqEnabled] = useState(settings.siteFaqEnabled !== false);
  const [items, setItems] = useState<SiteFaqItem[]>(
    settings.siteFaqItems && settings.siteFaqItems.length > 0
      ? settings.siteFaqItems
      : DEFAULT_SITE_FAQ_ITEMS
  );

  useEffect(() => {
    setFaqEnabled(settings.siteFaqEnabled !== false);
    if (settings.siteFaqItems && settings.siteFaqItems.length > 0) {
      setItems(settings.siteFaqItems);
    }
  }, [settings]);

  const addQuestion = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `faq_${Date.now()}`,
        question: '',
        answer: '',
        active: true,
      },
    ]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = items
      .map((item) => ({
        ...item,
        question: item.question.trim(),
        answer: item.answer.trim(),
      }))
      .filter((item) => item.question && item.answer);

    if (cleaned.length === 0) {
      toast.error('Adicione pelo menos uma pergunta e resposta preenchidas.');
      return;
    }

    setSaving(true);
    try {
      await onSaveSettingsPatch({
        siteFaqEnabled: faqEnabled,
        siteFaqItems: cleaned,
      });
      setItems(cleaned);
      toast.success('Perguntas Frequentes (FAQ) salvas no /site!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar FAQ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="glass rounded-3xl p-5 sm:p-6 border space-y-5 max-w-4xl"
      style={{ borderColor: theme.primaryBorder }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div>
          <h3 className="font-serif font-bold text-xl flex items-center gap-2">
            <HelpCircle size={19} style={{ color: '#25D366' }} />
            <span>Perguntas Frequentes (FAQ) do /site</span>
          </h3>
          <p className="text-xs opacity-80 mt-0.5">
            Edite, adicione ou remova as dúvidas frequentes exibidas em formato sanfona no /site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: '#25D366' }}
          >
            <input
              type="checkbox"
              checked={faqEnabled}
              onChange={(e) => setFaqEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#25D366]"
            />
            <span>Exibir FAQ</span>
          </label>
          <button
            type="button"
            onClick={addQuestion}
            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            <Plus size={14} />
            <span>Nova Pergunta</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="p-4 rounded-2xl border space-y-3"
            style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Pergunta {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.active !== false}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((q, i) => (i === idx ? { ...q, active: e.target.checked } : q))
                      )
                    }
                    className="w-3.5 h-3.5 accent-[#25D366]"
                  />
                  <span>Ativa</span>
                </label>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 rounded-lg border border-red-400/40 text-red-400 cursor-pointer"
                  title="Remover pergunta"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <input
              type="text"
              value={item.question}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((q, i) => (i === idx ? { ...q, question: e.target.value } : q))
                )
              }
              placeholder="Digite a pergunta..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-semibold"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />

            <textarea
              rows={3}
              value={item.answer}
              onChange={(e) =>
                setItems((prev) =>
                  prev.map((q, i) => (i === idx ? { ...q, answer: e.target.value } : q))
                )
              }
              placeholder="Digite a resposta clara e objetiva..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          <span>Salvar Perguntas Frequentes</span>
        </button>
      </div>
    </form>
  );
};
