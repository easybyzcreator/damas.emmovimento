import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Newspaper,
  Megaphone,
  Handshake,
  Plus,
  Edit3,
  Trash2,
  Upload,
  Save,
  Loader2,
  ExternalLink,
  Link2,
  Calendar,
  Eye,
  EyeOff,
  X,
  RefreshCw,
  Quote,
  UserCheck,
  HelpCircle,
  Star,
  DollarSign,
  Lock,
  LayoutGrid,
  Award,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AssociadoBenefitPartner,
  BrandProfile,
  CommunitySettings,
  MemberRecord,
  SiteAd,
  SiteAdSize,
  SiteArticle,
  SiteArticleLink,
  SiteTestimonial,
} from '../types';
import { getAdminCardTheme, getBrandTheme } from '../utils/brandTheme';
import { api } from '../services/apiClient';
import { compressToWebPFit } from '../utils/imageCompressor';
import { BrazilianDatePicker } from './BrazilianDatePicker';
import { maskCurrencyBRL, sanitizeExternalUrl } from '../utils/brDate';
import {
  SiteFaqAdminPanel,
  SiteFounderPartnerAdminPanel,
  SiteTestimonialsAdminPanel,
} from './SiteExtrasAdminPanels';
import { SiteLogoAdsAdminPanel } from './SiteLogoAdsAdminPanel';
import { AssociadoBenefitsAdminPanel } from './AssociadoBenefitsAdminPanel';
import { VitrineSponsorsAdminPanel } from './VitrineSponsorsAdminPanel';
import { ExcellenceSealAdminPanel } from './ExcellenceSealAdminPanel';

export type SiteContentSubTab =
  | 'articles'
  | 'logo_ads'
  | 'vitrine_sponsors'
  | 'ads'
  | 'associado'
  | 'benefits_catalog'
  | 'excellence_seal'
  | 'testimonials'
  | 'founder'
  | 'faq';

interface SiteContentAdminTabProps {
  settings: CommunitySettings;
  brands?: BrandProfile[];
  members?: MemberRecord[];
  initialSubTab?: SiteContentSubTab;
  onSaveSettingsPatch: (patch: Partial<CommunitySettings>) => Promise<void>;
}

type SubTab = SiteContentSubTab;

const ARTICLE_CATEGORIES = ['Entrevista', 'Matéria', 'Novidade', 'História de Sucesso', 'Dica'];

const AD_SIZE_META: Record<
  SiteAdSize,
  { label: string; shortLabel: string; dimensions: string; hint: string; badgeBg: string }
> = {
  pequeno: {
    label: 'Pequeno (P)',
    shortLabel: 'Pequeno',
    dimensions: '800 × 450 px (16:9 horizontal)',
    hint: '3 cards por linha — fica abaixo de Entrevistas & Matérias no /site',
    badgeBg: '#3b82f6',
  },
  medio: {
    label: 'Médio (M)',
    shortLabel: 'Médio',
    dimensions: '1000 × 600 px (5:3 horizontal)',
    hint: '2 cards lado a lado — fica abaixo do Projeto Associado Damas no /site',
    badgeBg: '#8b5cf6',
  },
  grande: {
    label: 'Grande (G)',
    shortLabel: 'Grande',
    dimensions: '1200 × 750 px (16:10 horizontal)',
    hint: 'Banner largura total — destaque nobre logo abaixo da Vitrine de Marcas no /site',
    badgeBg: '#f59e0b',
  },
};

function formatAdMoneyBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function adNumberToMaskedBRL(value?: number): string {
  const n = Number(value) || 0;
  if (n <= 0) return '';
  return maskCurrencyBRL(String(Math.round(n * 100)));
}

function parseAdMaskedBRL(masked: string): number {
  const digits = String(masked || '').replace(/\D/g, '');
  if (!digits) return 0;
  return Math.round(parseInt(digits, 10)) / 100;
}

function parseBrDateToYmd(dateBr?: string): number | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(dateBr || '').trim());
  if (!m) return null;
  return Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]);
}

function getTodayYmdBRT(): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === 'year')?.value || '2026');
  const m = Number(parts.find((p) => p.type === 'month')?.value || '1');
  const d = Number(parts.find((p) => p.type === 'day')?.value || '1');
  return y * 10000 + m * 100 + d;
}

function getAdScheduleStatus(ad: SiteAd): { label: string; color: string } {
  if (!ad.active) return { label: 'Pausado', color: '#6b7280' };
  const today = getTodayYmdBRT();
  const start = parseBrDateToYmd(ad.startDateBr);
  const end = parseBrDateToYmd(ad.endDateBr);
  if (start !== null && today < start) return { label: 'Agendado', color: '#f59e0b' };
  if (end !== null && today > end) return { label: 'Expirado', color: '#ef4444' };
  return { label: 'No ar agora', color: '#10b981' };
}

function getTodayBr(): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export const SiteContentAdminTab: React.FC<SiteContentAdminTabProps> = ({
  settings,
  brands = [],
  members = [],
  initialSubTab,
  onSaveSettingsPatch,
}) => {
  const theme = getAdminCardTheme(getBrandTheme(settings));
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab || 'articles');

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const filledLogoAdsCount = (Array.isArray(settings.bioSponsors) ? settings.bioSponsors : [])
    .slice(0, 12)
    .filter((s) => Boolean((s?.logo || '').trim() || (s?.name || '').trim() || (s?.brandId || '').trim())).length;
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState<SiteArticle[]>([]);
  const [ads, setAds] = useState<SiteAd[]>([]);
  const [testimonials, setTestimonials] = useState<SiteTestimonial[]>([]);
  const [benefitPartners, setBenefitPartners] = useState<AssociadoBenefitPartner[]>([]);

  // --- ARTICLE FORM ---
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [articleFormOpen, setArticleFormOpen] = useState(false);
  const [savingArticle, setSavingArticle] = useState(false);
  const [uploadingArticleImg, setUploadingArticleImg] = useState(false);
  const [articleForm, setArticleForm] = useState<{
    title: string;
    category: string;
    subtitle: string;
    author: string;
    coverImage: string;
    content: string;
    links: SiteArticleLink[];
    publishedAtBr: string;
    active: boolean;
    featured: boolean;
  }>({
    title: '',
    category: 'Entrevista',
    subtitle: '',
    author: '',
    coverImage: '',
    content: '',
    links: [],
    publishedAtBr: getTodayBr(),
    active: true,
    featured: false,
  });

  // --- AD FORM ---
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [adFormOpen, setAdFormOpen] = useState(false);
  const [savingAd, setSavingAd] = useState(false);
  const [uploadingAdImg, setUploadingAdImg] = useState(false);
  const adDescTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [adForm, setAdForm] = useState<{
    advertiserName: string;
    size: SiteAdSize;
    image: string;
    description: string;
    ctaLabel: string;
    ctaUrl: string;
    startDateBr: string;
    endDateBr: string;
    monthlyValueStr: string;
    installmentsCount: number;
    active: boolean;
    order: number;
  }>({
    advertiserName: '',
    size: 'medio',
    image: '',
    description: '',
    ctaLabel: 'Saiba Mais',
    ctaUrl: '',
    startDateBr: getTodayBr(),
    endDateBr: '',
    monthlyValueStr: '',
    installmentsCount: 12,
    active: true,
    order: 0,
  });

  useEffect(() => {
    if (!adFormOpen || subTab !== 'ads') return;
    const raf = window.requestAnimationFrame(() => {
      const el = adDescTextareaRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.max(120, el.scrollHeight)}px`;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [adForm.description, adFormOpen, subTab]);

  // --- ASSOCIADO DAMAS FORM ---
  const [savingAssociado, setSavingAssociado] = useState(false);
  const [associadoEnabled, setAssociadoEnabled] = useState(settings.associadoEnabled !== false);
  const [associadoBadge, setAssociadoBadge] = useState(
    settings.associadoBadge || 'Clube de Benefícios & Parcerias'
  );
  const [associadoTitle, setAssociadoTitle] = useState(
    settings.associadoTitle || 'Projeto Associado Damas'
  );
  const [associadoIntro, setAssociadoIntro] = useState(
    settings.associadoIntro ||
      'O Projeto Associado Damas conecta empreendedoras, clientes e marcas parceiras em uma rede de benefícios exclusivos, descontos diferenciados e fortalecimento mútuo.'
  );
  const [associadoSupplierTitle, setAssociadoSupplierTitle] = useState(
    settings.associadoSupplierTitle || 'Como ser Fornecedor Parceiro'
  );
  const [associadoSupplierText, setAssociadoSupplierText] = useState(
    settings.associadoSupplierText ||
      'Prestadoras de serviços e marcas de produtos podem participar como fornecedoras oficiais oferecendo benefícios extras reais — como descontos expressivos, bônus ou diferenciais exclusivos no atendimento para quem faz parte da comunidade.'
  );
  const [associadoMemberTitle, setAssociadoMemberTitle] = useState(
    settings.associadoMemberTitle || 'Como ser Associado Damas'
  );
  const [associadoMemberText, setAssociadoMemberText] = useState(
    settings.associadoMemberText ||
      'Associadas têm acesso direto às vantagens negociadas com nossos fornecedores parceiros, indicações qualificadas, eventos exclusivos e visibilidade contínua dentro da comunidade Damas em movimento.'
  );
  const [associadoCtaLabel, setAssociadoCtaLabel] = useState(
    settings.associadoCtaLabel || 'Quero saber mais sobre o Associado Damas'
  );
  const [associadoCtaUrl, setAssociadoCtaUrl] = useState(settings.associadoCtaUrl || '');

  useEffect(() => {
    setAssociadoEnabled(settings.associadoEnabled !== false);
    if (settings.associadoBadge !== undefined) setAssociadoBadge(settings.associadoBadge);
    if (settings.associadoTitle !== undefined) setAssociadoTitle(settings.associadoTitle);
    if (settings.associadoIntro !== undefined) setAssociadoIntro(settings.associadoIntro);
    if (settings.associadoSupplierTitle !== undefined)
      setAssociadoSupplierTitle(settings.associadoSupplierTitle);
    if (settings.associadoSupplierText !== undefined)
      setAssociadoSupplierText(settings.associadoSupplierText);
    if (settings.associadoMemberTitle !== undefined)
      setAssociadoMemberTitle(settings.associadoMemberTitle);
    if (settings.associadoMemberText !== undefined)
      setAssociadoMemberText(settings.associadoMemberText);
    if (settings.associadoCtaLabel !== undefined)
      setAssociadoCtaLabel(settings.associadoCtaLabel);
    if (settings.associadoCtaUrl !== undefined) setAssociadoCtaUrl(settings.associadoCtaUrl);
  }, [settings]);

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      const [siteRes, benefitsRes] = await Promise.allSettled([
        api.adminListSiteContent(),
        api.adminListAssociadoBenefits(),
      ]);
      if (siteRes.status === 'fulfilled') {
        setArticles(siteRes.value.articles || []);
        setAds(siteRes.value.ads || []);
        setTestimonials(siteRes.value.testimonials || []);
      } else {
        toast.error(siteRes.reason?.message || 'Erro ao carregar conteúdo do site.');
      }
      if (benefitsRes.status === 'fulfilled') {
        setBenefitPartners((benefitsRes.value.benefits || []) as AssociadoBenefitPartner[]);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar conteúdo do site.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  // --- ARTICLE HANDLERS ---
  const sortArticlesList = (list: SiteArticle[]) =>
    [...list].sort(
      (a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0)
    );

  const openNewArticle = () => {
    setEditingArticleId(null);
    setArticleForm({
      title: '',
      category: 'Entrevista',
      subtitle: '',
      author: '',
      coverImage: '',
      content: '',
      links: [{ label: '', url: '' }],
      publishedAtBr: getTodayBr(),
      active: true,
      featured: false,
    });
    setArticleFormOpen(true);
  };

  const openEditArticle = (art: SiteArticle) => {
    setEditingArticleId(art.id);
    setArticleForm({
      title: art.title,
      category: art.category || 'Entrevista',
      subtitle: art.subtitle || '',
      author: art.author || '',
      coverImage: art.coverImage || '',
      content: art.content,
      links: art.links && art.links.length > 0 ? [...art.links] : [],
      publishedAtBr: art.publishedAtBr || getTodayBr(),
      active: art.active !== false,
      featured: Boolean(art.featured),
    });
    setArticleFormOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleForm.title.trim() || !articleForm.content.trim()) {
      toast.error('Preencha o título e o texto completo da matéria/entrevista.');
      return;
    }
    setSavingArticle(true);
    try {
      const payload = {
        ...articleForm,
        links: articleForm.links
          .map((l) => ({
            label: l.label.trim() || 'Acessar link',
            url: sanitizeExternalUrl(l.url.trim()),
          }))
          .filter((l) => Boolean(l.url)),
      };
      if (editingArticleId) {
        const res = await api.adminUpdateSiteArticle(editingArticleId, payload);
        setArticles((prev) =>
          sortArticlesList(
            prev.map((a) =>
              a.id === editingArticleId
                ? res.article
                : res.article.featured
                  ? { ...a, featured: false }
                  : a
            )
          )
        );
        toast.success('Matéria atualizada com sucesso!');
      } else {
        const res = await api.adminCreateSiteArticle(payload);
        setArticles((prev) =>
          sortArticlesList([
            res.article,
            ...prev.map((a) => (res.article.featured ? { ...a, featured: false } : a)),
          ])
        );
        toast.success('Matéria publicada no /site!');
      }
      setArticleFormOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar matéria.');
    } finally {
      setSavingArticle(false);
    }
  };

  const handleDeleteArticle = async (art: SiteArticle) => {
    try {
      await api.adminDeleteSiteArticle(art.id);
      setArticles((prev) => prev.filter((a) => a.id !== art.id));
      toast.success('Matéria removida.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir matéria.');
    }
  };

  const handleToggleArticleActive = async (art: SiteArticle) => {
    try {
      const res = await api.adminUpdateSiteArticle(art.id, { active: !art.active });
      setArticles((prev) => sortArticlesList(prev.map((a) => (a.id === art.id ? res.article : a))));
      toast.success(res.article.active ? 'Matéria visível no /site.' : 'Matéria ocultada.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao alterar status.');
    }
  };

  const handleToggleArticleFeatured = async (art: SiteArticle) => {
    try {
      const nextFeatured = !art.featured;
      const res = await api.adminUpdateSiteArticle(art.id, { featured: nextFeatured });
      setArticles((prev) =>
        sortArticlesList(
          prev.map((a) =>
            a.id === art.id
              ? res.article
              : nextFeatured
                ? { ...a, featured: false }
                : a
          )
        )
      );
      toast.success(
        nextFeatured
          ? 'Matéria destacada em 1º lugar no /site!'
          : 'Destaque de 1º lugar removido.'
      );
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao definir matéria em destaque.');
    }
  };

  // --- AD HANDLERS ---
  const openNewAd = (presetSize: SiteAdSize = 'medio') => {
    setEditingAdId(null);
    setAdForm({
      advertiserName: '',
      size: presetSize,
      image: '',
      description: '',
      ctaLabel: 'Saiba Mais',
      ctaUrl: '',
      startDateBr: getTodayBr(),
      endDateBr: '',
      monthlyValueStr: '',
      installmentsCount: 12,
      active: true,
      order: ads.length,
    });
    setAdFormOpen(true);
  };

  const openEditAd = (ad: SiteAd) => {
    setEditingAdId(ad.id);
    setAdForm({
      advertiserName: ad.advertiserName,
      size: ad.size,
      image: ad.image || '',
      description: ad.description || '',
      ctaLabel: ad.ctaLabel || 'Saiba Mais',
      ctaUrl: ad.ctaUrl || '',
      startDateBr: ad.startDateBr || '',
      endDateBr: ad.endDateBr || '',
      monthlyValueStr: adNumberToMaskedBRL(ad.monthlyValue),
      installmentsCount: ad.installmentsCount || 12,
      active: ad.active !== false,
      order: ad.order ?? 0,
    });
    setAdFormOpen(true);
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adForm.advertiserName.trim()) {
      toast.error('Informe o nome do anunciante ou título do anúncio.');
      return;
    }
    const startYmd = parseBrDateToYmd(adForm.startDateBr);
    const endYmd = parseBrDateToYmd(adForm.endDateBr);
    if (startYmd && endYmd && endYmd < startYmd) {
      toast.error('A data de término não pode ser anterior à data de início.');
      return;
    }
    setSavingAd(true);
    try {
      const monthlyValue = parseAdMaskedBRL(adForm.monthlyValueStr);
      const payload = {
        advertiserName: adForm.advertiserName,
        size: adForm.size,
        image: adForm.image,
        description: adForm.description,
        ctaLabel: adForm.ctaLabel,
        ctaUrl: sanitizeExternalUrl(adForm.ctaUrl.trim()),
        startDateBr: adForm.startDateBr,
        endDateBr: adForm.endDateBr,
        monthlyValue,
        installmentsCount: Math.max(1, Math.min(60, Number(adForm.installmentsCount) || 12)),
        active: adForm.active,
        order: adForm.order,
      };
      if (editingAdId) {
        const res = await api.adminUpdateSiteAd(editingAdId, payload);
        setAds((prev) => prev.map((a) => (a.id === editingAdId ? res.ad : a)));
        toast.success('Anúncio atualizado!');
      } else {
        const res = await api.adminCreateSiteAd(payload);
        setAds((prev) => [res.ad, ...prev]);
        toast.success('Anúncio cadastrado com sucesso!');
      }
      setAdFormOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar anúncio.');
    } finally {
      setSavingAd(false);
    }
  };

  const handleDeleteAd = async (ad: SiteAd) => {
    try {
      await api.adminDeleteSiteAd(ad.id);
      setAds((prev) => prev.filter((a) => a.id !== ad.id));
      toast.success('Anúncio excluído.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir anúncio.');
    }
  };

  const handleToggleAdActive = async (ad: SiteAd) => {
    try {
      const res = await api.adminUpdateSiteAd(ad.id, { active: !ad.active });
      setAds((prev) => prev.map((a) => (a.id === ad.id ? res.ad : a)));
      toast.success(res.ad.active ? 'Anúncio ativado.' : 'Anúncio pausado.');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao alterar status.');
    }
  };

  // --- ASSOCIADO HANDLER ---
  const handleSaveAssociado = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAssociado(true);
    try {
      await onSaveSettingsPatch({
        associadoEnabled,
        associadoBadge: associadoBadge.trim(),
        associadoTitle: associadoTitle.trim(),
        associadoIntro: associadoIntro.trim(),
        associadoSupplierTitle: associadoSupplierTitle.trim(),
        associadoSupplierText: associadoSupplierText.trim(),
        associadoMemberTitle: associadoMemberTitle.trim(),
        associadoMemberText: associadoMemberText.trim(),
        associadoCtaLabel: associadoCtaLabel.trim(),
        associadoCtaUrl: sanitizeExternalUrl(associadoCtaUrl.trim()),
      });
      toast.success('Seção Projeto Associado Damas salva no /site!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar Projeto Associado Damas.');
    } finally {
      setSavingAssociado(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'articles',
                label: `Entrevistas & Matérias (${articles.length})`,
                icon: Newspaper,
              },
              {
                id: 'logo_ads',
                label: `12 Anúncios · Logos (${filledLogoAdsCount}/12)`,
                icon: LayoutGrid,
              },
              {
                id: 'vitrine_sponsors',
                label: '6 Patrocinadores (Vitrine)',
                icon: Sparkles,
              },
              { id: 'ads', label: `Anúncios P / M / G (${ads.length})`, icon: Megaphone },
              { id: 'associado', label: 'Projeto Associado Damas', icon: Handshake },
              {
                id: 'benefits_catalog',
                label: `Benefícios Associado (${benefitPartners.length})`,
                icon: Award,
              },
              {
                id: 'excellence_seal',
                label: 'Selo de Excelência',
                icon: ShieldCheck,
              },
              {
                id: 'testimonials',
                label: `Depoimentos (${testimonials.length})`,
                icon: Quote,
              },
              { id: 'founder', label: 'Idealizadora, Logos & Rodapé', icon: UserCheck },
              { id: 'faq', label: 'FAQ', icon: HelpCircle },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold border flex items-center gap-2 transition-all cursor-pointer"
                style={
                  active
                    ? { backgroundColor: '#25D366', color: '#0b1c12', borderColor: '#25D366' }
                    : { borderColor: theme.primaryBorder }
                }
              >
                <Icon size={15} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={loadContent}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          style={{ borderColor: theme.primaryBorder }}
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Recarregar</span>
        </button>
      </div>

      {/* ==================== SUB-TAB 1: ENTREVISTAS & MATÉRIAS ==================== */}
      {subTab === 'articles' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs opacity-80 max-w-xl">
              Publique entrevistas, matérias e novidades no estilo blog diretamente no <strong>/site</strong>, com foto de capa, texto completo e links clicáveis no final de cada publicação.
            </p>
            <button
              type="button"
              onClick={openNewArticle}
              className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              <Plus size={16} />
              <span>Nova Matéria / Entrevista</span>
            </button>
          </div>

          {articleFormOpen && (
            <form
              onSubmit={handleSaveArticle}
              className="glass rounded-3xl p-5 sm:p-6 border space-y-4 shadow-xl"
              style={{ borderColor: '#25D366' }}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.primaryBorder }}>
                <h3 className="font-serif font-bold text-lg">
                  {editingArticleId ? 'Editar Matéria / Entrevista' : 'Publicar Nova Matéria / Entrevista'}
                </h3>
                <button
                  type="button"
                  onClick={() => setArticleFormOpen(false)}
                  className="p-2 rounded-xl border cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Cover image */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {articleForm.coverImage ? (
                  <div className="relative w-40 h-28 rounded-2xl overflow-hidden border shrink-0 bg-black/20" style={{ borderColor: theme.primaryBorder }}>
                    <img
                      src={articleForm.coverImage}
                      alt="Capa"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setArticleForm((prev) => ({ ...prev, coverImage: '' }))}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white cursor-pointer"
                      title="Remover imagem"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <div
                    className="w-40 h-28 rounded-2xl border border-dashed flex items-center justify-center text-xs opacity-65 shrink-0"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    Sem capa
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    {uploadingArticleImg ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>Enviar Imagem da Matéria</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setUploadingArticleImg(true);
                        try {
                          const res = await compressToWebPFit(f, 1280, 960, 195_000);
                          setArticleForm((prev) => ({ ...prev, coverImage: res.dataUrl }));
                          toast.success(`Imagem otimizada (${res.sizeKb} KB)!`);
                        } catch (err: any) {
                          toast.error(err?.message || 'Erro ao otimizar imagem.');
                        } finally {
                          setUploadingArticleImg(false);
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] opacity-75">
                    Formato horizontal (16:9 ou 4:3) fica perfeito nos cards e na leitura completa.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">Título *</label>
                  <input
                    type="text"
                    required
                    value={articleForm.title}
                    onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })}
                    placeholder="Ex: Entrevista com Maria Silva — Como crescer sua marca local"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Tag / Categoria</label>
                  <select
                    value={articleForm.category}
                    onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  >
                    {ARTICLE_CATEGORIES.map((c) => (
                      <option key={c} value={c} className="text-black">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold mb-1">Autora / Entrevistada (opcional)</label>
                  <input
                    type="text"
                    value={articleForm.author}
                    onChange={(e) => setArticleForm({ ...articleForm, author: e.target.value })}
                    placeholder="Ex: Por Patricia Guimarães"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Data da Publicação</label>
                  <BrazilianDatePicker
                    value={articleForm.publishedAtBr}
                    onChange={(val) => setArticleForm({ ...articleForm, publishedAtBr: val })}
                    theme={theme}
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={articleForm.active}
                      onChange={(e) => setArticleForm({ ...articleForm, active: e.target.checked })}
                      className="w-4 h-4 accent-[#25D366]"
                    />
                    <span>Publicada e visível no /site</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Resumo / Chamada curta (opcional)</label>
                <input
                  type="text"
                  value={articleForm.subtitle}
                  onChange={(e) => setArticleForm({ ...articleForm, subtitle: e.target.value })}
                  placeholder="Uma frase curta que aparece no card antes de abrir a leitura completa"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Texto completo da matéria / entrevista *</label>
                <textarea
                  rows={8}
                  required
                  value={articleForm.content}
                  onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })}
                  placeholder="Escreva ou cole aqui todo o texto da entrevista ou matéria. Quebras de linha serão preservadas."
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>

              {/* Links no final da matéria */}
              <div
                className="p-4 rounded-2xl border space-y-3"
                style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Link2 size={14} style={{ color: '#25D366' }} />
                      <span>Links no final da matéria (Instagram, WhatsApp, Site, Vídeo...)</span>
                    </p>
                    <p className="text-[11px] opacity-75">
                      Esses botões aparecem destacados no rodapé da matéria quando a pessoa lê.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setArticleForm((prev) => ({
                        ...prev,
                        links: [...prev.links, { label: '', url: '' }],
                      }))
                    }
                    className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    <Plus size={13} />
                    <span>Adicionar Link</span>
                  </button>
                </div>

                {articleForm.links.length === 0 ? (
                  <p className="text-[11px] opacity-70 italic">Nenhum link adicionado ainda.</p>
                ) : (
                  <div className="space-y-2">
                    {articleForm.links.map((lnk, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={lnk.label}
                          onChange={(e) =>
                            setArticleForm((prev) => {
                              const next = [...prev.links];
                              next[idx] = { ...next[idx], label: e.target.value };
                              return { ...prev, links: next };
                            })
                          }
                          placeholder="Texto do botão (Ex: Seguir no Instagram)"
                          className="sm:col-span-4 px-3 py-2 rounded-xl border text-xs"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                        <input
                          type="text"
                          value={lnk.url}
                          onChange={(e) =>
                            setArticleForm((prev) => {
                              const next = [...prev.links];
                              next[idx] = { ...next[idx], url: e.target.value };
                              return { ...prev, links: next };
                            })
                          }
                          placeholder="https://instagram.com/... ou https://wa.me/..."
                          className="sm:col-span-7 px-3 py-2 rounded-xl border text-xs"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setArticleForm((prev) => ({
                              ...prev,
                              links: prev.links.filter((_, i) => i !== idx),
                            }))
                          }
                          className="sm:col-span-1 p-2 rounded-xl border border-red-400/40 text-red-400 flex items-center justify-center cursor-pointer"
                          title="Remover link"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border"
                style={{
                  borderColor: articleForm.featured ? '#f59e0b' : theme.primaryBorder,
                  backgroundColor: articleForm.featured ? 'rgba(245, 158, 11, 0.10)' : 'transparent',
                }}
              >
                <label className="flex items-center gap-2.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={articleForm.featured}
                    onChange={(e) => setArticleForm({ ...articleForm, featured: e.target.checked })}
                    className="w-4 h-4 accent-[#f59e0b]"
                  />
                  <Star
                    size={15}
                    className={articleForm.featured ? 'text-amber-400 fill-amber-400' : 'opacity-70'}
                  />
                  <span>Destacar esta matéria em 1º lugar no /site</span>
                </label>
                <span className="text-[11px] opacity-75">
                  Aparece sempre como matéria principal no topo do bloco de Entrevistas &amp; Matérias.
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setArticleFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingArticle}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  {savingArticle ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  <span>{editingArticleId ? 'Salvar Alterações' : 'Publicar no /site'}</span>
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="glass rounded-3xl p-10 flex justify-center">
              <Loader2 size={26} className="animate-spin" style={{ color: '#25D366' }} />
            </div>
          ) : articles.length === 0 ? (
            <div className="glass rounded-3xl p-10 text-center space-y-2">
              <p className="font-serif font-bold text-lg">Nenhuma matéria ou entrevista publicada ainda.</p>
              <p className="text-xs opacity-75">
                Clique em &ldquo;Nova Matéria / Entrevista&rdquo; acima para criar a primeira publicação no /site.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {articles.map((art) => (
                <div
                  key={art.id}
                  className="glass rounded-3xl overflow-hidden border flex flex-col"
                  style={{ borderColor: art.featured ? '#f59e0b' : theme.primaryBorder }}
                >
                  {art.coverImage && (
                    <div className="h-44 w-full overflow-hidden bg-black/20 relative">
                      <img src={art.coverImage} alt={art.title} className="w-full h-full object-cover" />
                      {art.featured && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-400 text-[#0b1c12] shadow-md">
                          <Star size={11} className="fill-current" />
                          Destaque em 1º lugar
                        </span>
                      )}
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                          >
                            {art.category}
                          </span>
                          {art.featured && !art.coverImage && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-400 text-[#0b1c12]">
                              <Star size={10} className="fill-current" />
                              1º lugar no /site
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] opacity-75">
                          <span>{art.publishedAtBr}</span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                            style={{ backgroundColor: art.active ? '#10b981' : '#6b7280' }}
                          >
                            {art.active ? 'Publicada' : 'Oculta'}
                          </span>
                        </div>
                      </div>
                      <h4 className="font-serif font-bold text-lg leading-snug">{art.title}</h4>
                      {art.subtitle && <p className="text-xs opacity-80">{art.subtitle}</p>}
                      <p className="text-xs opacity-70 line-clamp-3">{art.content}</p>
                      {art.links && art.links.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {art.links.map((l, i) => (
                            <a
                              key={i}
                              href={l.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border"
                              style={{ borderColor: theme.primaryBorder }}
                            >
                              <ExternalLink size={10} />
                              <span>{l.label}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: theme.primaryBorder }}>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleArticleFeatured(art)}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                          style={
                            art.featured
                              ? {
                                  borderColor: '#f59e0b',
                                  backgroundColor: 'rgba(245, 158, 11, 0.16)',
                                  color: '#fbbf24',
                                }
                              : { borderColor: theme.primaryBorder }
                          }
                          title="Escolher esta matéria para aparecer em 1º lugar no /site"
                        >
                          <Star size={13} className={art.featured ? 'fill-current' : ''} />
                          <span>{art.featured ? 'Em 1º lugar' : 'Destacar em 1º'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArticleActive(art)}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                        >
                          {art.active ? <EyeOff size={13} /> : <Eye size={13} />}
                          <span>{art.active ? 'Ocultar' : 'Publicar'}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditArticle(art)}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                        >
                          <Edit3 size={13} />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteArticle(art)}
                          className="px-3 py-1.5 rounded-xl border border-red-400/40 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 size={13} />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 1B: 12 ANÚNCIOS (LOGOS EM DESTAQUE) ==================== */}
      {subTab === 'logo_ads' && (
        <SiteLogoAdsAdminPanel
          settings={settings}
          theme={theme}
          brands={brands}
          onSaveSettingsPatch={onSaveSettingsPatch}
        />
      )}

      {/* ==================== SUB-TAB 2: ANÚNCIOS COMERCIAIS (P / M / G) ==================== */}
      {subTab === 'ads' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs opacity-80 max-w-xl">
              Gerencie espaços publicitários <strong>Pequeno (P)</strong>, <strong>Médio (M)</strong> e <strong>Grande (G)</strong> no <strong>/site</strong>. Cada anúncio entra no ar e sai automaticamente conforme a <strong>data de início e término</strong> configuradas.
            </p>
            <button
              type="button"
              onClick={() => openNewAd('medio')}
              className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              <Plus size={16} />
              <span>Novo Anúncio</span>
            </button>
          </div>

          {adFormOpen && (
            <form
              onSubmit={handleSaveAd}
              className="glass rounded-3xl p-5 sm:p-6 border space-y-4 shadow-xl"
              style={{ borderColor: '#25D366' }}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.primaryBorder }}>
                <h3 className="font-serif font-bold text-lg">
                  {editingAdId ? 'Editar Anúncio' : 'Cadastrar Novo Anúncio'}
                </h3>
                <button
                  type="button"
                  onClick={() => setAdFormOpen(false)}
                  className="p-2 rounded-xl border cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Tamanho do espaço (P / M / G) */}
              <div>
                <label className="block text-xs font-bold mb-2">Tamanho do Espaço Publicitário *</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['pequeno', 'medio', 'grande'] as SiteAdSize[]).map((sz) => {
                    const meta = AD_SIZE_META[sz];
                    const selected = adForm.size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setAdForm({ ...adForm, size: sz })}
                        className="p-3 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1"
                        style={
                          selected
                            ? {
                                borderColor: '#25D366',
                                backgroundColor: 'rgba(37, 211, 102, 0.14)',
                              }
                            : { borderColor: theme.primaryBorder }
                        }
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-extrabold block">{meta.label}</span>
                        </div>
                        <span
                          className="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-md"
                          style={{
                            backgroundColor: selected ? 'rgba(21, 128, 61, 0.15)' : theme.primaryTint08,
                            color: selected ? '#047857' : theme.primary,
                          }}
                        >
                          Arte ideal: {meta.dimensions}
                        </span>
                        <span className="text-[11px] opacity-75 block leading-snug">{meta.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Imagem do anúncio */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {adForm.image ? (
                  <div className="relative w-44 h-28 rounded-2xl overflow-hidden border shrink-0 bg-black/20" style={{ borderColor: theme.primaryBorder }}>
                    <img src={adForm.image} alt="Anúncio" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setAdForm((prev) => ({ ...prev, image: '' }))}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white cursor-pointer"
                      title="Remover imagem"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <div
                    className="w-44 h-28 rounded-2xl border border-dashed flex items-center justify-center text-xs opacity-65 shrink-0"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    Sem arte/banner
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    {uploadingAdImg ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    <span>Enviar Imagem / Banner</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        setUploadingAdImg(true);
                        try {
                          const res = await compressToWebPFit(f, 1400, 960, 195_000);
                          setAdForm((prev) => ({ ...prev, image: res.dataUrl }));
                          toast.success(`Arte otimizada (${res.sizeKb} KB)!`);
                        } catch (err: any) {
                          toast.error(err?.message || 'Erro ao otimizar imagem.');
                        } finally {
                          setUploadingAdImg(false);
                        }
                      }}
                    />
                  </label>
                  <p className="text-[11px] font-bold text-emerald-400">
                    Tamanho recomendado para {AD_SIZE_META[adForm.size].label}: {AD_SIZE_META[adForm.size].dimensions}
                  </p>
                  <p className="text-[11px] opacity-75">
                    Otimizado automaticamente em WebP leve para carregamento rápido no /site.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold mb-1">Nome do Anunciante / Título *</label>
                  <input
                    type="text"
                    required
                    value={adForm.advertiserName}
                    onChange={(e) => setAdForm({ ...adForm, advertiserName: e.target.value })}
                    placeholder="Ex: Clínica Bella Estética — 20% OFF"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Texto do Botão de Ação</label>
                  <input
                    type="text"
                    value={adForm.ctaLabel}
                    onChange={(e) => setAdForm({ ...adForm, ctaLabel: e.target.value })}
                    placeholder="Ex: Falar no WhatsApp / Saiba Mais"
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
                <label className="block text-xs font-bold mb-1">Link de Direcionamento (Site, Instagram ou WhatsApp)</label>
                <input
                  type="text"
                  value={adForm.ctaUrl}
                  onChange={(e) => setAdForm({ ...adForm, ctaUrl: e.target.value })}
                  placeholder="https://wa.me/5519... ou https://seusite.com.br"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-bold">Descrição do Anúncio</label>
                  <span className="text-[11px] opacity-65 tabular-nums">
                    {adForm.description.length.toLocaleString('pt-BR')} / 5.000 caracteres
                  </span>
                </div>
                <textarea
                  ref={adDescTextareaRef}
                  rows={4}
                  maxLength={5000}
                  value={adForm.description}
                  onChange={(e) => {
                    setAdForm({ ...adForm, description: e.target.value });
                    const el = e.currentTarget;
                    el.style.height = 'auto';
                    el.style.height = `${Math.max(120, el.scrollHeight)}px`;
                  }}
                  placeholder="Texto apresentando a marca, serviço ou condição especial anunciada..."
                  className="w-full px-3.5 py-3 rounded-xl border text-sm leading-relaxed overflow-hidden resize-none transition-[height] duration-100"
                  style={{
                    minHeight: '120px',
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>

              {/* Período de veiculação: Início e Término */}
              <div
                className="p-4 rounded-2xl border space-y-3"
                style={{
                  borderColor: 'rgba(37, 211, 102, 0.4)',
                  backgroundColor: 'rgba(37, 211, 102, 0.08)',
                }}
              >
                <p className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-emerald-400">
                  <Calendar size={14} />
                  <span>Período de Veiculação do Anunciante</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Data de Início</label>
                    <BrazilianDatePicker
                      value={adForm.startDateBr}
                      onChange={(val) => setAdForm({ ...adForm, startDateBr: val })}
                      theme={theme}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Data de Término</label>
                    <BrazilianDatePicker
                      value={adForm.endDateBr}
                      onChange={(val) => setAdForm({ ...adForm, endDateBr: val })}
                      theme={theme}
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adForm.active}
                        onChange={(e) => setAdForm({ ...adForm, active: e.target.checked })}
                        className="w-4 h-4 accent-[#25D366]"
                      />
                      <span>Anúncio ativo</span>
                    </label>
                  </div>
                </div>
                <p className="text-[11px] opacity-75">
                  Deixe a data de início ou término em branco se quiser exibir sem prazo limite. Quando passar da data de término, o anúncio sai do /site automaticamente.
                </p>
              </div>

              {/* Acordo Comercial do Anúncio (Uso Interno — Nunca exibido no /site) */}
              {(() => {
                const monthlyVal = parseAdMaskedBRL(adForm.monthlyValueStr);
                const parcels = Math.max(1, Number(adForm.installmentsCount) || 12);
                const damasMonth = Math.round(monthlyVal * 90) / 100;
                const easyByzMonth = Math.round((monthlyVal - damasMonth) * 100) / 100;
                const contractTotal = Math.round(monthlyVal * parcels * 100) / 100;
                return (
                  <div
                    className="p-4 rounded-2xl border space-y-3"
                    style={{
                      borderColor: 'rgba(245, 158, 11, 0.45)',
                      backgroundColor: 'rgba(245, 158, 11, 0.08)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 text-amber-400">
                        <DollarSign size={14} />
                        <span>Valor Comercial do Anúncio (Financeiro 90% / 10%)</span>
                      </p>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                        <Lock size={10} />
                        Uso interno · Não aparece no /site
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">Valor Mensal Acordado (R$)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={adForm.monthlyValueStr}
                          onChange={(e) =>
                            setAdForm({ ...adForm, monthlyValueStr: maskCurrencyBRL(e.target.value) })
                          }
                          placeholder="R$ 0,00"
                          className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Nº de Parcelas Mensais</label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          value={adForm.installmentsCount}
                          onChange={(e) =>
                            setAdForm({
                              ...adForm,
                              installmentsCount: Math.max(1, Math.min(60, Number(e.target.value) || 12)),
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                      </div>
                      <div className="flex flex-col justify-end pb-1 text-[11px] space-y-0.5">
                        <span className="opacity-75">
                          Total ({parcels}x): <strong className="opacity-100">{formatAdMoneyBRL(contractTotal)}</strong>
                        </span>
                        <span className="text-emerald-400 font-bold">
                          Damas (90%): {formatAdMoneyBRL(damasMonth)}/mês
                        </span>
                        <span className="text-amber-300 font-bold">
                          Easy Byz (10%): {formatAdMoneyBRL(easyByzMonth)}/mês
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] opacity-75">
                      Este valor alimenta automaticamente a aba <strong>Financeiro &amp; Comissões → Anúncios do Site (90% / 10%)</strong> para controle mensal das 12 parcelas e acerto de comissão. Nunca é exibido no site público.
                    </p>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAd}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                >
                  {savingAd ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  <span>{editingAdId ? 'Salvar Anúncio' : 'Cadastrar Anúncio'}</span>
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="glass rounded-3xl p-10 flex justify-center">
              <Loader2 size={26} className="animate-spin" style={{ color: '#25D366' }} />
            </div>
          ) : ads.length === 0 ? (
            <div className="glass rounded-3xl p-10 text-center space-y-2">
              <p className="font-serif font-bold text-lg">Nenhum anúncio cadastrado ainda.</p>
              <p className="text-xs opacity-75">
                Cadastre anunciantes nos tamanhos Pequeno, Médio ou Grande com controle automático de início e término.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {ads.map((ad) => {
                const status = getAdScheduleStatus(ad);
                const sizeMeta = AD_SIZE_META[ad.size] || AD_SIZE_META.medio;
                return (
                  <div
                    key={ad.id}
                    className="glass rounded-3xl overflow-hidden border flex flex-col"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    {ad.image && (
                      <div className="h-40 w-full overflow-hidden bg-black/20">
                        <img src={ad.image} alt={ad.advertiserName} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white"
                            style={{ backgroundColor: sizeMeta.badgeBg }}
                          >
                            Espaço {sizeMeta.label}
                          </span>
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase text-white"
                            style={{ backgroundColor: status.color }}
                          >
                            {status.label}
                          </span>
                        </div>

                        <h4 className="font-serif font-bold text-lg leading-snug">{ad.advertiserName}</h4>
                        {ad.description && <p className="text-xs opacity-80 line-clamp-3">{ad.description}</p>}

                        <div
                          className="p-2.5 rounded-xl border text-[11px] flex flex-wrap items-center gap-x-4 gap-y-1"
                          style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
                        >
                          <span>
                            <strong>Início:</strong> {ad.startDateBr || 'Imediato'}
                          </span>
                          <span>
                            <strong>Término:</strong> {ad.endDateBr || 'Sem limite'}
                          </span>
                        </div>

                        {(ad.monthlyValue ?? 0) > 0 && (
                          <div
                            className="p-2.5 rounded-xl border text-[11px] flex flex-wrap items-center justify-between gap-2"
                            style={{
                              borderColor: 'rgba(245, 158, 11, 0.35)',
                              backgroundColor: 'rgba(245, 158, 11, 0.08)',
                            }}
                          >
                            <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                              <Lock size={11} />
                              <span>
                                {ad.installmentsCount || 12}x de {formatAdMoneyBRL(ad.monthlyValue || 0)}/mês
                              </span>
                            </span>
                            <span className="opacity-85">
                              Damas 90%: <strong>{formatAdMoneyBRL(Math.round((ad.monthlyValue || 0) * 90) / 100)}</strong> · Easy Byz 10%: <strong>{formatAdMoneyBRL(Math.round(((ad.monthlyValue || 0) - Math.round((ad.monthlyValue || 0) * 90) / 100) * 100) / 100)}</strong>
                            </span>
                          </div>
                        )}

                        {ad.ctaUrl && (
                          <a
                            href={ad.ctaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline truncate max-w-full"
                          >
                            <ExternalLink size={12} />
                            <span>
                              {ad.ctaLabel || 'Saiba Mais'} ({ad.ctaUrl})
                            </span>
                          </a>
                        )}
                      </div>

                      <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-2" style={{ borderColor: theme.primaryBorder }}>
                        <button
                          type="button"
                          onClick={() => handleToggleAdActive(ad)}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                        >
                          {ad.active ? <EyeOff size={13} /> : <Eye size={13} />}
                          <span>{ad.active ? 'Pausar' : 'Ativar'}</span>
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditAd(ad)}
                            className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            <Edit3 size={13} />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAd(ad)}
                            className="px-3 py-1.5 rounded-xl border border-red-400/40 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 size={13} />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 3: PROJETO ASSOCIADO DAMAS ==================== */}
      {subTab === 'associado' && (
        <form onSubmit={handleSaveAssociado} className="glass rounded-3xl p-5 sm:p-6 border space-y-5 max-w-4xl" style={{ borderColor: theme.primaryBorder }}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: theme.primaryBorder }}>
            <div>
              <h3 className="font-serif font-bold text-xl">Projeto Associado Damas (no /site)</h3>
              <p className="text-xs opacity-80 mt-0.5">
                Descreva como funciona o projeto, como participar como <strong>Fornecedor</strong> e como ser <strong>Associado</strong>.
              </p>
            </div>
            <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer" style={{ borderColor: '#25D366' }}>
              <input
                type="checkbox"
                checked={associadoEnabled}
                onChange={(e) => setAssociadoEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#25D366]"
              />
              <span>Exibir seção no /site</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Selo / Subtítulo superior</label>
              <input
                type="text"
                value={associadoBadge}
                onChange={(e) => setAssociadoBadge(e.target.value)}
                placeholder="Ex: Clube de Benefícios & Parcerias"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Título da Seção</label>
              <input
                type="text"
                value={associadoTitle}
                onChange={(e) => setAssociadoTitle(e.target.value)}
                placeholder="Projeto Associado Damas"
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
            <label className="block text-xs font-bold mb-1">Como funciona o Projeto Associado Damas</label>
            <textarea
              rows={4}
              value={associadoIntro}
              onChange={(e) => setAssociadoIntro(e.target.value)}
              placeholder="Explique o objetivo do projeto, benefícios e como ele fortalece a comunidade..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border space-y-3" style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}>
              <label className="block text-xs font-bold">Card 1 — Título (Fornecedor)</label>
              <input
                type="text"
                value={associadoSupplierTitle}
                onChange={(e) => setAssociadoSupplierTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
              <label className="block text-xs font-bold">Como faz para ser Fornecedor</label>
              <textarea
                rows={5}
                value={associadoSupplierText}
                onChange={(e) => setAssociadoSupplierText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm leading-relaxed"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div className="p-4 rounded-2xl border space-y-3" style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}>
              <label className="block text-xs font-bold">Card 2 — Título (Associado)</label>
              <input
                type="text"
                value={associadoMemberTitle}
                onChange={(e) => setAssociadoMemberTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
              <label className="block text-xs font-bold">Como faz para ser Associado</label>
              <textarea
                rows={5}
                value={associadoMemberText}
                onChange={(e) => setAssociadoMemberText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-sm leading-relaxed"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Texto do Botão de Ação</label>
              <input
                type="text"
                value={associadoCtaLabel}
                onChange={(e) => setAssociadoCtaLabel(e.target.value)}
                placeholder="Ex: Quero participar do Associado Damas"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Link do Botão (opcional — vazio abre o Questionário)</label>
              <input
                type="text"
                value={associadoCtaUrl}
                onChange={(e) => setAssociadoCtaUrl(e.target.value)}
                placeholder="https://wa.me/... (ou deixe vazio para abrir o questionário)"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingAssociado}
              className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              {savingAssociado ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span>Salvar Projeto Associado Damas</span>
            </button>
          </div>
        </form>
      )}

      {/* ==================== SUB-TAB 3B: CATÁLOGO BENEFÍCIOS ASSOCIADO ==================== */}
      {subTab === 'benefits_catalog' && (
        <AssociadoBenefitsAdminPanel
          theme={theme}
          loading={loading}
          partners={benefitPartners}
          brands={brands}
          onChange={setBenefitPartners}
        />
      )}

      {/* ==================== SUB-TAB 4: DEPOIMENTOS ==================== */}
      {subTab === 'testimonials' && (
        <SiteTestimonialsAdminPanel
          theme={theme}
          loading={loading}
          testimonials={testimonials}
          onChange={setTestimonials}
        />
      )}

      {/* ==================== SUB-TAB 5: IDEALIZADORA + EASY BYZ + LOGOS + RODAPÉ + MÚSICA ==================== */}
      {subTab === 'founder' && (
        <SiteFounderPartnerAdminPanel
          settings={settings}
          theme={theme}
          brands={brands}
          onSaveSettingsPatch={onSaveSettingsPatch}
        />
      )}

      {/* ==================== SUB-TAB 1C: 6 PATROCINADORES DA VITRINE ==================== */}
      {subTab === 'vitrine_sponsors' && <VitrineSponsorsAdminPanel theme={theme} />}

      {/* ==================== SUB-TAB 3C: SELO DAMAS DE EXCELÊNCIA ==================== */}
      {subTab === 'excellence_seal' && (
        <ExcellenceSealAdminPanel theme={theme} members={members} />
      )}

      {/* ==================== SUB-TAB 6: PERGUNTAS FREQUENTES (FAQ) ==================== */}
      {subTab === 'faq' && (
        <SiteFaqAdminPanel
          settings={settings}
          theme={theme}
          onSaveSettingsPatch={onSaveSettingsPatch}
        />
      )}
    </div>
  );
};
