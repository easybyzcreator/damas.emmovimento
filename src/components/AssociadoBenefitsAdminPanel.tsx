import React, { useState } from 'react';
import {
  Award,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AssociadoBenefitPartner, BrandProfile } from '../types';
import { BrandTheme } from '../utils/brandTheme';
import { api, ApiError } from '../services/apiClient';
import { compressToWebPFit } from '../utils/imageCompressor';
import { maskPhoneBR, sanitizeExternalUrl } from '../utils/brDate';

interface AssociadoBenefitsAdminPanelProps {
  theme: BrandTheme;
  loading: boolean;
  partners: AssociadoBenefitPartner[];
  brands: BrandProfile[];
  onChange: (next: AssociadoBenefitPartner[]) => void;
}

interface PartnerFormState {
  id?: string;
  businessName: string;
  professionalName: string;
  category: string;
  benefitHeadline: string;
  benefitDetails: string;
  howToUse: string;
  city: string;
  serviceMode: 'presencial' | 'online' | 'ambos';
  whatsapp: string;
  instagram: string;
  website: string;
  logo: string;
  active: boolean;
  featured: boolean;
}

const EMPTY_FORM: PartnerFormState = {
  businessName: '',
  professionalName: '',
  category: '',
  benefitHeadline: '',
  benefitDetails: '',
  howToUse: 'Apresente-se como Associada Damas em movimento no agendamento ou atendimento.',
  city: 'Cabreúva - SP',
  serviceMode: 'ambos',
  whatsapp: '',
  instagram: '',
  website: '',
  logo: '',
  active: true,
  featured: false,
};

export const AssociadoBenefitsAdminPanel: React.FC<AssociadoBenefitsAdminPanelProps> = ({
  theme,
  loading,
  partners,
  brands,
  onChange,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PartnerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (p: AssociadoBenefitPartner) => {
    setForm({
      id: p.id,
      businessName: p.businessName || '',
      professionalName: p.professionalName || '',
      category: p.category || '',
      benefitHeadline: p.benefitHeadline || '',
      benefitDetails: p.benefitDetails || '',
      howToUse: p.howToUse || '',
      city: p.city || '',
      serviceMode: p.serviceMode || 'ambos',
      whatsapp: p.whatsapp ? maskPhoneBR(p.whatsapp) : '',
      instagram: p.instagram || '',
      website: p.website || '',
      logo: p.logo || '',
      active: p.active !== false,
      featured: Boolean(p.featured),
    });
    setFormOpen(true);
  };

  const handleImportFromBrand = (brandId: string) => {
    if (!brandId) return;
    const found = brands.find((b) => b.id === brandId);
    if (!found) return;
    setForm((prev) => ({
      ...prev,
      businessName: found.brandName || prev.businessName,
      professionalName: found.ownerName || prev.professionalName,
      category: found.categoryName || prev.category,
      city: found.city || prev.city,
      serviceMode: found.serviceMode || prev.serviceMode,
      whatsapp: found.whatsapp ? maskPhoneBR(found.whatsapp) : prev.whatsapp,
      instagram: found.instagram || prev.instagram,
      website: found.website || prev.website,
      logo: found.logo || prev.logo,
    }));
    toast.success(`Dados de "${found.brandName}" preenchidos! Agora descreva o benefício exclusivo.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.businessName.trim().length < 2) {
      toast.error('Informe o nome da empresa ou profissional.');
      return;
    }
    if (form.benefitHeadline.trim().length < 3) {
      toast.error('Informe o destaque do benefício ou desconto oferecido.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        businessName: form.businessName.trim(),
        professionalName: form.professionalName.trim(),
        category: form.category.trim() || 'Serviços & Comércio',
        benefitHeadline: form.benefitHeadline.trim(),
        benefitDetails: form.benefitDetails.trim(),
        howToUse: form.howToUse.trim(),
        city: form.city.trim(),
        serviceMode: form.serviceMode,
        whatsapp: form.whatsapp.trim(),
        instagram: form.instagram.trim(),
        website: sanitizeExternalUrl(form.website.trim()),
        logo: form.logo,
        active: form.active,
        featured: form.featured,
      };

      if (form.id) {
        const res = await api.adminUpdateAssociadoBenefit(form.id, payload);
        const updated = res.benefit as AssociadoBenefitPartner;
        onChange(partners.map((item) => (item.id === updated.id ? updated : item)));
        toast.success('Parceiro de benefício atualizado!');
      } else {
        const res = await api.adminCreateAssociadoBenefit(payload);
        const created = res.benefit as AssociadoBenefitPartner;
        onChange([created, ...partners]);
        toast.success('Parceiro adicionado ao catálogo /beneficiosassociadosdamas!');
      }
      setFormOpen(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar parceiro.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: AssociadoBenefitPartner) => {
    setTogglingId(p.id);
    try {
      const res = await api.adminUpdateAssociadoBenefit(p.id, { active: !p.active });
      const updated = res.benefit as AssociadoBenefitPartner;
      onChange(partners.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(updated.active ? 'Parceiro ativado no catálogo!' : 'Parceiro pausado.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao atualizar status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await api.adminDeleteAssociadoBenefit(id);
      onChange(partners.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      toast.success('Parceiro removido do catálogo.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao remover parceiro.');
    } finally {
      setDeletingId(null);
    }
  };

  const catalogUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/beneficiosassociadosdamas`
      : '/beneficiosassociadosdamas';

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 max-w-2xl">
          <p className="text-xs opacity-85">
            Gerencie os profissionais e empresas parceiras que aparecem na página{' '}
            <strong>/beneficiosassociadosdamas</strong> (acessível por link direto para clientes do
            plano Associado e também pelo botão dentro do Clube das Membras).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={catalogUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5"
            style={{ borderColor: theme.primaryBorder }}
          >
            <ExternalLink size={14} />
            <span>Abrir /beneficiosassociadosdamas</span>
          </a>
          <button
            type="button"
            onClick={openCreate}
            className="px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            <Plus size={15} />
            <span>Novo Parceiro de Benefício</span>
          </button>
        </div>
      </div>

      {/* Create / Edit Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="glass rounded-3xl p-5 sm:p-6 border space-y-5 shadow-xl"
          style={{ borderColor: '#25D366' }}
        >
          <div
            className="flex items-center justify-between gap-2 pb-3 border-b"
            style={{ borderColor: theme.primaryBorder }}
          >
            <h3 className="font-serif font-bold text-lg flex items-center gap-2">
              <Award size={19} style={{ color: '#25D366' }} />
              <span>
                {form.id ? 'Editar Parceiro de Benefício' : 'Cadastrar Parceiro de Benefício'}
              </span>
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

          {/* Optional 1-click import from existing Damas Brand */}
          {!form.id && brands.length > 0 && (
            <div
              className="rounded-2xl p-3.5 border space-y-1.5"
              style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
            >
              <label className="block text-[11px] font-bold">
                Atalho opcional: puxar dados de uma marca já cadastrada na comunidade
              </label>
              <select
                defaultValue=""
                onChange={(e) => handleImportFromBrand(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border text-xs"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              >
                <option value="" className="text-black">
                  — Cadastrar parceiro externo ou escolher marca da comunidade —
                </option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id} className="text-black">
                    {b.brandName} {b.ownerName ? `(${b.ownerName})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Logo upload */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {form.logo ? (
              <div
                className="relative w-24 h-24 rounded-2xl overflow-hidden border bg-white p-1.5 shrink-0"
                style={{ borderColor: theme.primaryBorder }}
              >
                <img src={form.logo} alt="Logo" className="w-full h-full object-contain rounded-xl" />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, logo: '' }))}
                  className="absolute top-1 right-1 p-1 rounded-full bg-black/75 text-white cursor-pointer"
                  title="Remover logo"
                >
                  <X size={11} />
                </button>
              </div>
            ) : (
              <div
                className="w-24 h-24 rounded-2xl border border-dashed flex items-center justify-center text-[11px] opacity-65 shrink-0 text-center px-2"
                style={{ borderColor: theme.primaryBorder }}
              >
                Sem logo
              </div>
            )}

            <div className="space-y-1.5">
              <label
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {uploadingLogo ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                <span>Enviar Logo ou Foto</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    setUploadingLogo(true);
                    try {
                      const res = await compressToWebPFit(f, 480, 480, 60_000);
                      setForm((prev) => ({ ...prev, logo: res.dataUrl }));
                      toast.success(`Logo otimizado (${res.sizeKb} KB)!`);
                    } catch (err: any) {
                      toast.error(err?.message || 'Erro ao otimizar imagem.');
                    } finally {
                      setUploadingLogo(false);
                    }
                  }}
                />
              </label>
              <p className="text-[11px] opacity-75">
                Formato quadrado (1:1). Otimizado automaticamente em WebP leve.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">Nome da Empresa / Marca *</label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm((prev) => ({ ...prev, businessName: e.target.value }))}
                placeholder="Ex.: Clínica Vida Plena"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Nome do Profissional (opcional)</label>
              <input
                type="text"
                value={form.professionalName}
                onChange={(e) => setForm((prev) => ({ ...prev, professionalName: e.target.value }))}
                placeholder="Ex.: Dra. Ana Paula"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Área / Categoria *</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="Ex.: Saúde & Bem-Estar, Advocacia, Estética..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                Destaque do Benefício / Desconto *
              </label>
              <input
                type="text"
                required
                value={form.benefitHeadline}
                onChange={(e) => setForm((prev) => ({ ...prev, benefitHeadline: e.target.value }))}
                placeholder="Ex.: 20% OFF na 1ª consulta + atendimento prioritário"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Descrição Completa do Benefício (o que está incluso)
              </label>
              <textarea
                rows={3}
                value={form.benefitDetails}
                onChange={(e) => setForm((prev) => ({ ...prev, benefitDetails: e.target.value }))}
                placeholder="Explique quais produtos, consultas ou serviços possuem valores diferenciados..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Como utilizar / Regras (opcional)
              </label>
              <input
                type="text"
                value={form.howToUse}
                onChange={(e) => setForm((prev) => ({ ...prev, howToUse: e.target.value }))}
                placeholder="Ex.: Informe que é Associada Damas no momento do agendamento"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold mb-1">WhatsApp com DDD</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={15}
                value={form.whatsapp}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, whatsapp: maskPhoneBR(e.target.value) }))
                }
                placeholder="(11) 99999-9999"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Instagram (@ ou link)</label>
              <input
                type="text"
                value={form.instagram}
                onChange={(e) => setForm((prev) => ({ ...prev, instagram: e.target.value }))}
                placeholder="@empresa"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Site (opcional)</label>
              <input
                type="url"
                value={form.website}
                onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Cidade / Região</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="Cabreúva - SP"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Formato de Atendimento</label>
              <select
                value={form.serviceMode}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    serviceMode: e.target.value as 'presencial' | 'online' | 'ambos',
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              >
                <option value="ambos" className="text-black">
                  Presencial e Online
                </option>
                <option value="presencial" className="text-black">
                  Somente Presencial
                </option>
                <option value="online" className="text-black">
                  Somente Online
                </option>
              </select>
            </div>

            <div className="flex items-end gap-4 pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                  className="w-4 h-4 accent-[#25D366]"
                />
                <span>Ativo no catálogo</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#25D366]"
                />
                <span>Destacar no topo</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              className="px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{form.id ? 'Salvar Alterações' : 'Cadastrar Parceiro'}</span>
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {loading ? (
        <div className="glass rounded-3xl p-10 flex items-center justify-center gap-2 text-xs opacity-75">
          <Loader2 size={16} className="animate-spin" />
          <span>Carregando catálogo de benefícios...</span>
        </div>
      ) : partners.length === 0 ? (
        <div className="glass rounded-3xl p-10 text-center space-y-3">
          <Award size={32} className="mx-auto opacity-45" />
          <p className="font-serif font-bold text-lg">Nenhum parceiro de benefício cadastrado ainda</p>
          <p className="text-xs opacity-75 max-w-md mx-auto">
            Clique em <strong>Novo Parceiro de Benefício</strong> para cadastrar os profissionais e
            empresas que oferecem atendimento ou descontos exclusivos no{' '}
            <strong>/beneficiosassociadosdamas</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {partners.map((p) => (
            <div
              key={p.id}
              className="glass rounded-3xl p-4 sm:p-5 border flex flex-col justify-between gap-4"
              style={{
                borderColor: p.active ? theme.primaryBorder : 'rgba(148,163,184,0.35)',
                opacity: p.active ? 1 : 0.72,
              }}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-white border border-black/10 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {p.logo ? (
                    <img src={p.logo} alt={p.businessName} className="w-full h-full object-contain rounded-xl" />
                  ) : (
                    <span className="font-serif font-bold text-base text-[#0B3B24]">
                      {p.businessName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                      {p.category || 'Parceiro'}
                    </span>
                    {p.featured && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#25D366]/20 text-emerald-800">
                        <Sparkles size={10} />
                        Destaque
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.active
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.active ? 'No ar' : 'Pausado'}
                    </span>
                  </div>

                  <h4 className="font-serif font-bold text-base leading-tight">
                    {p.businessName}
                  </h4>
                  {p.professionalName && (
                    <p className="text-xs opacity-75">{p.professionalName}</p>
                  )}

                  <p className="text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 mt-1">
                    {p.benefitHeadline}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: theme.primaryBorder }}>
                <span className="text-[11px] opacity-70 truncate">
                  {p.city || 'Cabreúva'} {p.whatsapp ? `· ${p.whatsapp}` : ''}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={togglingId === p.id}
                    onClick={() => handleToggleActive(p)}
                    className="p-2 rounded-xl border text-xs cursor-pointer"
                    style={{ borderColor: theme.primaryBorder }}
                    title={p.active ? 'Pausar do catálogo' : 'Ativar no catálogo'}
                  >
                    {p.active ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    <Edit3 size={13} />
                    <span>Editar</span>
                  </button>
                  {confirmDeleteId === p.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => handleDelete(p.id)}
                        className="px-2.5 py-2 rounded-xl bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {deletingId === p.id ? '...' : 'Confirmar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-2 rounded-xl border text-[11px] cursor-pointer"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(p.id)}
                      className="p-2 rounded-xl border text-red-500 hover:bg-red-50 cursor-pointer"
                      style={{ borderColor: theme.primaryBorder }}
                      title="Remover"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
