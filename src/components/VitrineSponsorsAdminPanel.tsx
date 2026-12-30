import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  ImagePlus,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { VitrineSponsorSlot } from '../types';
import { api } from '../services/apiClient';
import { compressToWebPFit } from '../utils/imageCompressor';
import { sanitizeExternalUrl } from '../utils/brDate';
import { BrazilianDatePicker } from './BrazilianDatePicker';
import { BrandTheme } from '../utils/brandTheme';

interface VitrineSponsorsAdminPanelProps {
  theme: BrandTheme;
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

function getSponsorStatus(slot: VitrineSponsorSlot): { label: string; color: string } {
  if (!slot.image) return { label: 'Vazio', color: '#6b7280' };
  if (slot.active === false) return { label: 'Pausado', color: '#6b7280' };
  const today = getTodayYmdBRT();
  const start = parseBrDateToYmd(slot.startDateBr);
  const end = parseBrDateToYmd(slot.endDateBr);
  if (start !== null && today < start) return { label: 'Agendado', color: '#f59e0b' };
  if (end !== null && today > end) return { label: 'Expirado', color: '#ef4444' };
  return { label: 'No ar agora', color: '#10b981' };
}

function buildEmptySlots(): VitrineSponsorSlot[] {
  return Array.from({ length: 6 }, (_, idx) => ({
    id: `vit_spon_${idx + 1}`,
    slotNumber: idx + 1,
    name: '',
    image: '',
    url: '',
    startDateBr: '',
    endDateBr: '',
    active: true,
  }));
}

export const VitrineSponsorsAdminPanel: React.FC<VitrineSponsorsAdminPanelProps> = ({ theme }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [sponsors, setSponsors] = useState<VitrineSponsorSlot[]>(buildEmptySlots);
  const [showEmptySlots, setShowEmptySlots] = useState(true);

  const loadSponsors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminGetVitrineSponsors();
      const normalized = Array.from({ length: 6 }, (_, idx) => {
        const s = res.sponsors?.[idx];
        return {
          id: s?.id || `vit_spon_${idx + 1}`,
          slotNumber: idx + 1,
          name: s?.name || '',
          image: s?.image || '',
          url: s?.url || '',
          startDateBr: s?.startDateBr || '',
          endDateBr: s?.endDateBr || '',
          active: s?.active !== false,
        };
      });
      setSponsors(normalized);
      setShowEmptySlots(res.showEmptySlots !== false);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar os 6 patrocinadores da Vitrine.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSponsors();
  }, [loadSponsors]);

  const updateSlot = (idx: number, patch: Partial<VitrineSponsorSlot>) => {
    setSponsors((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, ...patch, slotNumber: i + 1 } : slot))
    );
  };

  const handleUploadImage = async (idx: number, file: File) => {
    setUploadingSlot(idx);
    try {
      const res = await compressToWebPFit(file, 640, 400, 95_000);
      updateSlot(idx, { image: res.dataUrl, active: true });
      toast.success(`Imagem do Patrocinador ${idx + 1} otimizada (${res.sizeKb} KB)!`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao otimizar imagem.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const prepared = sponsors.map((s, idx) => ({
        ...s,
        id: s.id || `vit_spon_${idx + 1}`,
        slotNumber: idx + 1,
        name: (s.name || '').trim(),
        url: s.url ? sanitizeExternalUrl(s.url.trim()) : '',
      }));
      const res = await api.adminSaveVitrineSponsors(prepared, showEmptySlots);
      if (Array.isArray(res.sponsors)) {
        setSponsors(res.sponsors);
      }
      toast.success('6 Patrocinadores da Vitrine salvos com sucesso!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar patrocinadores da Vitrine.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="glass rounded-3xl p-8 border flex flex-col items-center gap-3" style={{ borderColor: theme.primaryBorder }}>
        <Loader2 size={26} className="animate-spin text-[#25D366]" />
        <p className="text-xs opacity-80">Carregando espaços de patrocinadores da Vitrine...</p>
      </div>
    );
  }

  const liveCount = sponsors.filter((s) => getSponsorStatus(s).label === 'No ar agora').length;

  return (
    <div className="space-y-5">
      <div
        className="glass rounded-3xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-[#25D366]" />
            <h3 className="font-serif font-bold text-lg">
              6 Patrocinadores da Vitrine Pública ({liveCount}/6 no ar)
            </h3>
          </div>
          <p className="text-xs opacity-80 max-w-2xl">
            Bloco exibido no rodapé da Vitrine Pública logo acima do card verde <strong>“Você é mulher empreendedora?”</strong>. Cada espaço exibe apenas a imagem do patrocinador, redireciona para o link configurado e entra/sai do ar automaticamente pelas datas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadSponsors}
            className="px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ borderColor: theme.primaryBorder }}
          >
            <RefreshCw size={13} />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Salvar 6 Patrocinadores</span>
          </button>
        </div>
      </div>

      {/* Show/hide empty slots toggle */}
      <label
        className="glass rounded-2xl px-4 py-3 border flex items-center gap-3 cursor-pointer"
        style={{ borderColor: theme.primaryBorder }}
      >
        <input
          type="checkbox"
          checked={showEmptySlots}
          onChange={(e) => setShowEmptySlots(e.target.checked)}
          className="w-4 h-4 accent-[#25D366] cursor-pointer"
        />
        <div className="text-xs">
          <strong className="block">Exibir espaços livres como “Sua marca aqui” na Vitrine</strong>
          <span className="opacity-75">
            Se desmarcado, somente os espaços com imagem ativa serão exibidos (ou o bloco fica oculto se todos estiverem vazios).
          </span>
        </div>
      </label>

      {/* 6 Sponsor Slot Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sponsors.map((slot, idx) => {
          const status = getSponsorStatus(slot);
          return (
            <div
              key={slot.id}
              className="glass rounded-3xl p-4 sm:p-5 border space-y-3.5"
              style={{ borderColor: theme.primaryBorder }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-serif font-bold">
                  Patrocinador #{idx + 1}
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white"
                    style={{ backgroundColor: status.color }}
                  >
                    {status.label}
                  </span>
                  {slot.image && (
                    <button
                      type="button"
                      title="Limpar este espaço"
                      onClick={() =>
                        updateSlot(idx, {
                          name: '',
                          image: '',
                          url: '',
                          startDateBr: '',
                          endDateBr: '',
                          active: true,
                        })
                      }
                      className="p-1.5 rounded-lg border text-red-500 hover:bg-red-500/10 cursor-pointer"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* Image Preview + Upload */}
              <div className="flex items-center gap-3.5">
                <div className="w-32 aspect-[16/10] rounded-2xl border bg-white overflow-hidden flex items-center justify-center p-1.5 shrink-0" style={{ borderColor: theme.primaryBorder }}>
                  {slot.image ? (
                    <img
                      src={slot.image}
                      alt={slot.name || `Patrocinador ${idx + 1}`}
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-center text-[10px] text-neutral-400 flex flex-col items-center gap-1">
                      <ImagePlus size={18} />
                      <span>Sem imagem</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <label
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    {uploadingSlot === idx ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Upload size={13} />
                    )}
                    <span>{slot.image ? 'Trocar Imagem' : 'Enviar Imagem'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void handleUploadImage(idx, f);
                      }}
                    />
                  </label>
                  <p className="text-[11px] opacity-75 leading-snug">
                    Ideal: logo ou arte horizontal (16:10 ou quadrada). Otimizada automaticamente em WebP.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1">
                    Identificação (uso interno)
                  </label>
                  <input
                    type="text"
                    value={slot.name || ''}
                    onChange={(e) => updateSlot(idx, { name: e.target.value })}
                    placeholder="Ex: Clínica Bella"
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1 flex items-center gap-1">
                    <ExternalLink size={11} />
                    <span>Link de Direcionamento</span>
                  </label>
                  <input
                    type="text"
                    value={slot.url || ''}
                    onChange={(e) => updateSlot(idx, { url: e.target.value })}
                    placeholder="https://instagram.com/... ou wa.me/..."
                    className="w-full px-3 py-2 rounded-xl border text-xs"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1 flex items-center gap-1">
                    <Calendar size={11} />
                    <span>Data de Início (opcional)</span>
                  </label>
                  <BrazilianDatePicker
                    value={slot.startDateBr || ''}
                    onChange={(val) => updateSlot(idx, { startDateBr: val })}
                    placeholder="DD/MM/AAAA"
                    theme={theme}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1 flex items-center gap-1">
                    <Calendar size={11} />
                    <span>Data de Término (opcional)</span>
                  </label>
                  <BrazilianDatePicker
                    value={slot.endDateBr || ''}
                    onChange={(val) => updateSlot(idx, { endDateBr: val })}
                    placeholder="DD/MM/AAAA"
                    theme={theme}
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={slot.active !== false}
                  onChange={(e) => updateSlot(idx, { active: e.target.checked })}
                  className="w-4 h-4 accent-[#25D366] cursor-pointer"
                />
                <span>Espaço ativo na Vitrine</span>
              </label>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveAll}
          className="px-6 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          <span>Salvar 6 Patrocinadores da Vitrine</span>
        </button>
      </div>
    </div>
  );
};
