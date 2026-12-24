import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ExternalLink,
  LayoutGrid,
  Loader2,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { BioSponsorSlot, BrandProfile, CommunitySettings } from '../types';
import { BrandTheme } from '../utils/brandTheme';
import { compressToWebPFit } from '../utils/imageCompressor';
import { buildInstagramUrl, buildWhatsAppUrl, sanitizeExternalUrl } from '../utils/brDate';

interface SiteLogoAdsAdminPanelProps {
  settings: CommunitySettings;
  theme: BrandTheme;
  brands: BrandProfile[];
  onSaveSettingsPatch: (patch: Partial<CommunitySettings>) => Promise<void>;
}

const TOTAL_SLOTS = 12;

function normalizeLogoSlots(raw?: BioSponsorSlot[]): BioSponsorSlot[] {
  const list = Array.isArray(raw) ? raw : [];
  return Array.from({ length: TOTAL_SLOTS }, (_, idx) => {
    const existing = list[idx];
    return {
      id: existing?.id || `sponsor_${idx + 1}`,
      name: (existing?.name || '').trim(),
      logo: (existing?.logo || '').trim(),
      url: (existing?.url || '').trim(),
      brandId: (existing?.brandId || '').trim(),
    };
  });
}

function padSlot(indexZeroBased: number): string {
  return String(indexZeroBased + 1).padStart(2, '0');
}

export const SiteLogoAdsAdminPanel: React.FC<SiteLogoAdsAdminPanelProps> = ({
  settings,
  theme,
  brands,
  onSaveSettingsPatch,
}) => {
  const [slots, setSlots] = useState<BioSponsorSlot[]>(() =>
    normalizeLogoSlots(settings.bioSponsors)
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [moveTargetIdx, setMoveTargetIdx] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setSlots(normalizeLogoSlots(settings.bioSponsors));
    setDirty(false);
  }, [settings.bioSponsors]);

  useEffect(() => {
    if (moveTargetIdx === selectedIdx) {
      setMoveTargetIdx((selectedIdx + 1) % TOTAL_SLOTS);
    }
  }, [selectedIdx, moveTargetIdx]);

  const brandsById = useMemo(() => {
    const map = new Map<string, BrandProfile>();
    for (const b of brands) map.set(b.id, b);
    return map;
  }, [brands]);

  const sortedBrands = useMemo(
    () =>
      [...brands].sort((a, b) =>
        (a.brandName || '').localeCompare(b.brandName || '', 'pt-BR', { sensitivity: 'base' })
      ),
    [brands]
  );

  const resolveSlotVisual = (slot: BioSponsorSlot) => {
    const matchedBrand = slot.brandId ? brandsById.get(slot.brandId) : undefined;
    const logo = (slot.logo || matchedBrand?.logo || '').trim();
    const name = (slot.name || matchedBrand?.brandName || '').trim();
    const isFilled = Boolean(logo || name);
    return { matchedBrand, logo, name, isFilled };
  };

  const filledCount = useMemo(
    () => slots.filter((s) => resolveSlotVisual(s).isFilled).length,
    [slots, brandsById]
  );

  const updateSlot = (idx: number, patch: Partial<BioSponsorSlot>) => {
    setSlots((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch, id: `sponsor_${i + 1}` } : item))
    );
    setDirty(true);
  };

  const clearSlot = (idx: number) => {
    setSlots((prev) =>
      prev.map((item, i) =>
        i === idx
          ? { id: `sponsor_${i + 1}`, name: '', logo: '', url: '', brandId: '' }
          : item
      )
    );
    setDirty(true);
    toast.info(`Espaço ${padSlot(idx)} liberado. Clique em salvar para aplicar no /site e /links.`);
  };

  const handleSwapOrMove = () => {
    if (moveTargetIdx === selectedIdx) return;
    setSlots((prev) => {
      const next = [...prev];
      const source = next[selectedIdx];
      const target = next[moveTargetIdx];
      next[moveTargetIdx] = {
        ...source,
        id: `sponsor_${moveTargetIdx + 1}`,
      };
      next[selectedIdx] = {
        ...target,
        id: `sponsor_${selectedIdx + 1}`,
      };
      return next;
    });
    const prevLabel = padSlot(selectedIdx);
    const nextLabel = padSlot(moveTargetIdx);
    setSelectedIdx(moveTargetIdx);
    setDirty(true);
    toast.success(`Posições ${prevLabel} e ${nextLabel} trocadas! Clique em salvar para publicar.`);
  };

  const handleLinkBrand = (brandId: string) => {
    if (!brandId) {
      updateSlot(selectedIdx, { brandId: '' });
      return;
    }
    const found = brandsById.get(brandId);
    if (!found) return;

    const autoUrl =
      sanitizeExternalUrl(found.website || '') ||
      (found.instagram ? buildInstagramUrl(found.instagram) : '') ||
      (found.whatsapp
        ? buildWhatsAppUrl(
            found.whatsapp,
            `Olá! Vi sua marca ${found.brandName} em destaque no Damas em movimento.`
          )
        : '');

    updateSlot(selectedIdx, {
      brandId: found.id,
      name: found.brandName || '',
      logo: '', // Uses brand's live logo directly without duplicating base64 in settings
      url: autoUrl,
    });
    toast.success(`Marca "${found.brandName}" vinculada ao Espaço ${padSlot(selectedIdx)}!`);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const cleanedSlots: BioSponsorSlot[] = slots.map((slot, idx) => ({
        id: `sponsor_${idx + 1}`,
        name: (slot.name || '').trim(),
        logo: (slot.logo || '').trim(),
        url: slot.url ? sanitizeExternalUrl(slot.url.trim()) : '',
        brandId: (slot.brandId || '').trim(),
      }));
      await onSaveSettingsPatch({ bioSponsors: cleanedSlots });
      setDirty(false);
      toast.success('Os 12 espaços de Logo em Destaque foram salvos no /site e no /links!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar os 12 espaços.');
    } finally {
      setSaving(false);
    }
  };

  const currentSlot = slots[selectedIdx];
  const currentVisual = resolveSlotVisual(currentSlot);
  const rowNumber = selectedIdx < 6 ? 1 : 2;
  const colNumber = (selectedIdx % 6) + 1;

  const renderSlotRow = (rowLabel: string, startIndex: number) => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#15803D]">
          {rowLabel}
        </p>
        <span className="text-[11px] opacity-65">6 espaços lado a lado no computador</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {slots.slice(startIndex, startIndex + 6).map((slot, offset) => {
          const idx = startIndex + offset;
          const visual = resolveSlotVisual(slot);
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`group relative rounded-2xl p-2.5 text-left transition-all cursor-pointer flex flex-col gap-2 border-2 ${
                isSelected
                  ? 'border-[#15803D] ring-2 ring-[#25D366]/45 bg-[#EDF8F1] shadow-md'
                  : visual.isFilled
                    ? 'border-[#0B3B24]/20 bg-white hover:border-[#15803D]/60 shadow-xs'
                    : 'border-dashed border-[#15803D]/35 bg-white/80 hover:border-[#15803D]/70 hover:bg-[#F3FAF6]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider tabular-nums"
                  style={
                    isSelected
                      ? { backgroundColor: '#15803D', color: '#ffffff' }
                      : visual.isFilled
                        ? { backgroundColor: '#DCFCE7', color: '#14532D' }
                        : { backgroundColor: '#F3F4F6', color: '#4B5563' }
                  }
                >
                  {padSlot(idx)}
                </span>
                {visual.isFilled ? (
                  <span className="text-[9.5px] font-bold text-[#15803D] flex items-center gap-0.5">
                    <Check size={10} strokeWidth={3} />
                    Ativo
                  </span>
                ) : (
                  <span className="text-[9.5px] font-semibold opacity-60">Livre</span>
                )}
              </div>

              <div className="aspect-square w-full rounded-xl bg-white border border-black/8 overflow-hidden flex flex-col items-center justify-center p-1.5 text-center">
                {visual.logo ? (
                  <img
                    src={visual.logo}
                    alt={visual.name || `Espaço ${padSlot(idx)}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1 px-1">
                    <Sparkles size={15} className="text-[#15803D]/60" />
                    <span className="text-[10.5px] font-serif font-bold text-[#0C261A] leading-tight">
                      Sua marca aqui
                    </span>
                  </div>
                )}
              </div>

              <p className="text-[11px] font-bold truncate text-center text-[#0C261A]">
                {visual.name || `Espaço ${padSlot(idx)}`}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header bar + Save */}
      <div className="glass rounded-3xl p-5 sm:p-6 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif font-bold text-xl flex items-center gap-2">
                <LayoutGrid size={19} className="text-[#15803D]" />
                <span>12 Espaços · Logo em Destaque (/site e /links)</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#DCFCE7] text-[#14532D] tabular-nums">
                {filledCount} de {TOTAL_SLOTS} preenchidos
              </span>
              {dirty && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800">
                  Alterações não salvas
                </span>
              )}
            </div>
            <p className="text-xs opacity-80 leading-relaxed">
              Clique em qualquer uma das <strong>12 posições</strong> abaixo para preencher, editar ou trocar de lugar. Você pode <strong>intercalar os anunciantes</strong> livremente (ex: espaços 01, 03, 05, 08, 10, 12) — os espaços livres aparecem automaticamente como <em>&ldquo;Sua marca aqui&rdquo;</em> com botão para anunciar no WhatsApp.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="shrink-0 px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60 whitespace-nowrap"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>Salvar 12 Espaços</span>
          </button>
        </div>

        {/* Visual 2 x 6 Layout Map */}
        <div className="space-y-5 pt-2">
          {renderSlotRow('Linha 1 no /site (Espaços 01 a 06)', 0)}
          {renderSlotRow('Linha 2 no /site (Espaços 07 a 12)', 6)}
        </div>
      </div>

      {/* Selected Slot Editor */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border space-y-5 shadow-md"
        style={{ borderColor: '#15803D' }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b"
          style={{ borderColor: theme.primaryBorder }}
        >
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-[#15803D]">
              Editando Posição Exata · Linha {rowNumber}, Coluna {colNumber}
            </p>
            <h4 className="font-serif font-bold text-xl mt-0.5">
              Espaço {padSlot(selectedIdx)}{' '}
              {currentVisual.name ? `— ${currentVisual.name}` : '— Disponível (Sua marca aqui)'}
            </h4>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Swap / Move to any slot 01..12 */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border bg-white/90"
              style={{ borderColor: theme.primaryBorder }}
            >
              <span className="text-[11px] font-bold opacity-80 whitespace-nowrap">
                Mover/trocar com:
              </span>
              <select
                value={moveTargetIdx}
                onChange={(e) => setMoveTargetIdx(Number(e.target.value))}
                className="text-xs font-bold bg-transparent outline-none cursor-pointer"
                style={{ color: theme.inputText }}
              >
                {Array.from({ length: TOTAL_SLOTS }, (_, i) => {
                  if (i === selectedIdx) return null;
                  const targetVisual = resolveSlotVisual(slots[i]);
                  return (
                    <option key={i} value={i} className="text-black">
                      Espaço {padSlot(i)}{' '}
                      {targetVisual.name ? `(${targetVisual.name})` : '(Livre)'}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                onClick={handleSwapOrMove}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer bg-[#0B3B24] text-white hover:bg-[#115535] transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight size={12} />
                <span>Trocar</span>
              </button>
            </div>

            {currentVisual.isFilled && (
              <button
                type="button"
                onClick={() => clearSlot(selectedIdx)}
                className="px-3 py-2 rounded-xl border border-red-400/50 text-red-600 hover:bg-red-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 size={13} />
                <span>Liberar Espaço</span>
              </button>
            )}
          </div>
        </div>

        {/* Optional quick-fill from existing registered brand */}
        {sortedBrands.length > 0 && (
          <div
            className="p-3.5 rounded-2xl border space-y-2"
            style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
          >
            <label className="block text-xs font-bold">
              Atalho opcional: puxar dados de uma marca já cadastrada na comunidade
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={currentSlot.brandId || ''}
                onChange={(e) => handleLinkBrand(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl border text-xs font-medium"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              >
                <option value="" className="text-black">
                  — Anunciante avulso / escolher marca cadastrada —
                </option>
                {sortedBrands.map((b) => (
                  <option key={b.id} value={b.id} className="text-black">
                    {b.brandName} ({b.ownerName})
                  </option>
                ))}
              </select>
              {currentSlot.brandId && (
                <button
                  type="button"
                  onClick={() => updateSlot(selectedIdx, { brandId: '' })}
                  className="px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer whitespace-nowrap"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  Desvincular marca
                </button>
              )}
            </div>
          </div>
        )}

        {/* Logo Upload + Preview + Name + URL */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-4 flex flex-col items-center gap-3">
            <div
              className="relative w-40 h-40 rounded-2xl bg-white border-2 flex items-center justify-center overflow-hidden p-2 shadow-xs"
              style={{ borderColor: theme.primaryBorder }}
            >
              {currentVisual.logo ? (
                <>
                  <img
                    src={currentVisual.logo}
                    alt={currentVisual.name || `Espaço ${padSlot(selectedIdx)}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                  {currentSlot.logo && (
                    <button
                      type="button"
                      onClick={() => updateSlot(selectedIdx, { logo: '' })}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/75 text-white cursor-pointer"
                      title="Remover logo enviado"
                    >
                      <X size={12} />
                    </button>
                  )}
                </>
              ) : (
                <div className="text-center space-y-1 px-3">
                  <Sparkles size={20} className="mx-auto text-[#15803D]/60" />
                  <p className="text-xs font-serif font-bold text-[#0C261A]">Sua marca aqui</p>
                  <p className="text-[10px] opacity-65">Espaço {padSlot(selectedIdx)} livre</p>
                </div>
              )}
            </div>

            <label
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-sm"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              {uploadingSlot ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              <span>{currentVisual.logo ? 'Trocar Logo' : 'Enviar Logo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setUploadingSlot(true);
                  try {
                    const res = await compressToWebPFit(file, 360, 360, 28_000);
                    updateSlot(selectedIdx, { logo: res.dataUrl });
                    toast.success(
                      `Logo do Espaço ${padSlot(selectedIdx)} carregado (${res.sizeKb} KB)!`
                    );
                  } catch {
                    toast.error('Não foi possível processar essa imagem.');
                  } finally {
                    setUploadingSlot(false);
                  }
                }}
              />
            </label>
            <p className="text-[11px] opacity-75 text-center">
              Formato ideal: quadrado 1:1 (1080 × 1080 px). Otimizado automaticamente.
            </p>
          </div>

          <div className="md:col-span-8 space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1">
                Nome da Marca / Anunciante
              </label>
              <input
                type="text"
                value={currentSlot.name || ''}
                onChange={(e) => updateSlot(selectedIdx, { name: e.target.value })}
                placeholder="Ex: Clínica Bella Estética"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Link de Direcionamento (WhatsApp, Instagram ou Site)
              </label>
              <input
                type="text"
                value={currentSlot.url || ''}
                onChange={(e) => updateSlot(selectedIdx, { url: e.target.value })}
                placeholder="https://wa.me/5511... ou https://instagram.com/..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
              <p className="text-[11px] opacity-75 mt-1">
                Ao clicar no logo no /site ou no /links, a visitante é levada direto para esse link.
                {currentSlot.brandId
                  ? ' Se ficar vazio, o clique no /site abre o cartão completo dessa marca.'
                  : ''}
              </p>
            </div>

            {currentSlot.url && sanitizeExternalUrl(currentSlot.url) && (
              <a
                href={sanitizeExternalUrl(currentSlot.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D] hover:underline"
              >
                <ExternalLink size={13} />
                <span>Testar link configurado</span>
              </a>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSaveAll}
                disabled={saving}
                className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                <span>Salvar 12 Espaços no /site e /links</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
