import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ExcellenceConfig,
  ExcellenceLesson,
  ExcellenceQuizQuestion,
  MemberExcellenceProgress,
  MemberRecord,
} from '../types';
import { api } from '../services/apiClient';
import { compressToWebPFit } from '../utils/imageCompressor';
import { normalizeSearchText } from '../utils/brDate';
import { DEFAULT_EXCELLENCE_SEAL_IMAGE } from '../utils/siteDefaults';

interface ExcellenceSealAdminPanelProps {
  theme: {
    primaryBorder: string;
    inputBg: string;
    inputBorder: string;
    inputText: string;
    cardBg: string;
    text: string;
    textMuted: string;
  };
  members?: MemberRecord[];
}

function extractYoutubeIdClient(input: string): string {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
  const patterns = [
    /(?:youtube\.com\/watch\?[^#\s]*v=)([A-Za-z0-9_-]{11})/i,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{11})/i,
    /(?:youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/i,
    /(?:youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/i,
  ];
  for (const re of patterns) {
    const m = raw.match(re);
    if (m?.[1]) return m[1];
  }
  return '';
}

const DEFAULT_CONFIG: ExcellenceConfig = {
  enabled: true,
  sealName: 'Selo Damas de Excelência',
  sealImage: DEFAULT_EXCELLENCE_SEAL_IMAGE,
  introText:
    'Assista às aulas oficiais completas e responda ao questionário de qualidade no atendimento para conquistar o Selo Damas de Excelência na Vitrine Pública e no Clube.',
  passingScore: 85,
  lessons: [],
  questions: [],
};

export const ExcellenceSealAdminPanel: React.FC<ExcellenceSealAdminPanelProps> = ({
  theme,
  members = [],
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSeal, setUploadingSeal] = useState(false);
  const [config, setConfig] = useState<ExcellenceConfig>(DEFAULT_CONFIG);
  const [progresses, setProgresses] = useState<MemberExcellenceProgress[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [togglingMemberId, setTogglingMemberId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminGetExcellence();
      if (res.config) {
        setConfig({
          enabled: res.config.enabled !== false,
          sealName: res.config.sealName || 'Selo Damas de Excelência',
          sealImage: res.config.sealImage || DEFAULT_EXCELLENCE_SEAL_IMAGE,
          introText: res.config.introText || DEFAULT_CONFIG.introText,
          passingScore: Number(res.config.passingScore) || 85,
          lessons: Array.isArray(res.config.lessons) ? res.config.lessons : [],
          questions: Array.isArray(res.config.questions) ? res.config.questions : [],
        });
      }
      setProgresses(Array.isArray(res.memberProgresses) ? res.memberProgresses : []);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar configurações do Selo Damas de Excelência.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUploadSealImage = async (file: File) => {
    setUploadingSeal(true);
    try {
      const res = await compressToWebPFit(file, 480, 480, 80_000);
      setConfig((prev) => ({ ...prev, sealImage: res.dataUrl }));
      toast.success(`Imagem do selo otimizada (${res.sizeKb} KB)!`);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao otimizar imagem do selo.');
    } finally {
      setUploadingSeal(false);
    }
  };

  // --- LESSONS CRUD ---
  const addLesson = () => {
    const next: ExcellenceLesson = {
      id: `aula_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      title: '',
      description: '',
      youtubeUrl: '',
      youtubeVideoId: '',
      order: config.lessons.length,
      active: true,
    };
    setConfig((prev) => ({ ...prev, lessons: [...prev.lessons, next] }));
  };

  const updateLesson = (idx: number, patch: Partial<ExcellenceLesson>) => {
    setConfig((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l, i) => {
        if (i !== idx) return l;
        const merged = { ...l, ...patch };
        if (patch.youtubeUrl !== undefined) {
          merged.youtubeVideoId = extractYoutubeIdClient(patch.youtubeUrl);
        }
        return merged;
      }),
    }));
  };

  const moveLesson = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= config.lessons.length) return;
    setConfig((prev) => {
      const next = [...prev.lessons];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, lessons: next.map((l, i) => ({ ...l, order: i })) };
    });
  };

  const removeLesson = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      lessons: prev.lessons.filter((_, i) => i !== idx).map((l, i) => ({ ...l, order: i })),
    }));
  };

  // --- QUIZ QUESTIONS CRUD ---
  const addQuestion = () => {
    const next: ExcellenceQuizQuestion = {
      id: `perg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      question: '',
      options: ['', '', ''],
      correctIndex: 0,
    };
    setConfig((prev) => ({ ...prev, questions: [...prev.questions, next] }));
  };

  const updateQuestion = (idx: number, patch: Partial<ExcellenceQuizQuestion>) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    }));
  };

  const updateQuestionOption = (qIdx: number, optIdx: number, val: string) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIdx) return q;
        const nextOpts = [...q.options];
        nextOpts[optIdx] = val;
        return { ...q, options: nextOpts };
      }),
    }));
  };

  const addQuestionOption = (qIdx: number) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) =>
        i === qIdx && q.options.length < 5 ? { ...q, options: [...q.options, ''] } : q
      ),
    }));
  };

  const removeQuestionOption = (qIdx: number, optIdx: number) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIdx || q.options.length <= 2) return q;
        const nextOpts = q.options.filter((_, oi) => oi !== optIdx);
        const currCorrect = q.correctIndex ?? 0;
        let nextCorrect = currCorrect;
        if (optIdx === currCorrect) nextCorrect = 0;
        else if (optIdx < currCorrect) nextCorrect = Math.max(0, currCorrect - 1);
        return { ...q, options: nextOpts, correctIndex: nextCorrect };
      }),
    }));
  };

  const removeQuestion = (idx: number) => {
    setConfig((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== idx),
    }));
  };

  // --- SAVE ALL CONFIG ---
  const handleSaveConfig = async () => {
    // Validate lessons with filled URLs
    const invalidLesson = config.lessons.find(
      (l) => (l.title.trim() || l.youtubeUrl.trim()) && !extractYoutubeIdClient(l.youtubeUrl || l.youtubeVideoId)
    );
    if (invalidLesson) {
      toast.error(
        `A aula "${invalidLesson.title || 'Sem título'}" precisa de um link válido do YouTube (ex: https://youtu.be/...).`
      );
      return;
    }

    const incompleteQuestion = config.questions.find((q) => {
      const filledOpts = q.options.filter((o) => o.trim().length > 0);
      return q.question.trim() && filledOpts.length < 2;
    });
    if (incompleteQuestion) {
      toast.error('Cada pergunta precisa ter pelo menos 2 alternativas preenchidas.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        enabled: config.enabled,
        sealName: config.sealName.trim() || 'Selo Damas de Excelência',
        sealImage: config.sealImage,
        introText: (config.introText || '').trim(),
        passingScore: Math.min(100, Math.max(50, Math.round(Number(config.passingScore) || 85))),
        lessons: config.lessons
          .filter((l) => l.title.trim() && extractYoutubeIdClient(l.youtubeUrl || l.youtubeVideoId))
          .map((l, idx) => ({
            ...l,
            title: l.title.trim(),
            description: (l.description || '').trim(),
            youtubeVideoId: extractYoutubeIdClient(l.youtubeUrl || l.youtubeVideoId),
            order: idx,
          })),
        questions: config.questions
          .filter((q) => q.question.trim())
          .map((q) => {
            const cleanOpts = q.options.map((o) => o.trim()).filter(Boolean);
            const rawCorrect = q.correctIndex ?? 0;
            const safeCorrect =
              rawCorrect >= 0 && rawCorrect < cleanOpts.length ? rawCorrect : 0;
            return {
              id: q.id,
              question: q.question.trim(),
              options: cleanOpts,
              correctIndex: safeCorrect,
            };
          }),
      };

      const res = await api.adminSaveExcellence(payload);
      if (res.config) {
        setConfig(res.config);
      }
      toast.success('Selo Damas de Excelência salvo com sucesso!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar configurações do Selo.');
    } finally {
      setSaving(false);
    }
  };

  // --- MANUAL GRANT / REVOKE ---
  const handleToggleMemberSeal = async (member: MemberRecord, currentlyHasSeal: boolean) => {
    setTogglingMemberId(member.id);
    try {
      const res = await api.adminToggleMemberExcellenceSeal(member.id, !currentlyHasSeal);
      if (res.progress) {
        setProgresses((prev) => {
          const exists = prev.some((p) => p.memberId === member.id);
          return exists
            ? prev.map((p) => (p.memberId === member.id ? res.progress : p))
            : [...prev, res.progress];
        });
      }
      toast.success(
        !currentlyHasSeal
          ? `Selo concedido para ${member.name}! Já está ativo na Vitrine e no Clube.`
          : `Selo removido de ${member.name}.`
      );
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar selo da membra.');
    } finally {
      setTogglingMemberId(null);
    }
  };

  const progressByMember = useMemo(() => {
    const map = new Map<string, MemberExcellenceProgress>();
    for (const p of progresses) {
      if (p?.memberId) map.set(p.memberId, p);
    }
    return map;
  }, [progresses]);

  const filteredMembers = useMemo(() => {
    const q = normalizeSearchText(memberSearch);
    return members.filter((m) => {
      if (!q) return true;
      return normalizeSearchText(`${m.name} ${m.brandName || ''} ${m.whatsapp || ''}`).includes(q);
    });
  }, [members, memberSearch]);

  const earnedCount = useMemo(
    () => progresses.filter((p) => p.sealEarned).length,
    [progresses]
  );

  if (loading) {
    return (
      <div className="glass rounded-3xl p-8 border flex flex-col items-center gap-3" style={{ borderColor: theme.primaryBorder }}>
        <Loader2 size={26} className="animate-spin text-[#25D366]" />
        <p className="text-xs opacity-80">Carregando Selo Damas de Excelência...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div
        className="glass rounded-3xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[#25D366]" />
            <h3 className="font-serif font-bold text-lg">
              Selo Damas de Excelência ({earnedCount} membras certificadas)
            </h3>
          </div>
          <p className="text-xs opacity-80 max-w-2xl">
            Envie a imagem do selo, cadastre as aulas em vídeo (links <strong>Não Listados</strong> do YouTube) e crie o questionário. Quando a membra assistir aos vídeos completos e atingir a nota mínima, o selo é liberado automaticamente na Vitrine Pública e no Clube.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{ borderColor: theme.primaryBorder }}
          >
            <RefreshCw size={13} />
            <span>Atualizar</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveConfig}
            className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Salvar Configurações</span>
          </button>
        </div>
      </div>

      {/* BLOCO 1: Arte do Selo & Regras */}
      <div className="glass rounded-3xl p-5 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <h4 className="font-serif font-bold text-base flex items-center gap-2">
          <Award size={16} className="text-[#25D366]" />
          <span>1. Arte do Selo e Regras de Aprovação</span>
        </h4>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div
            className="w-28 h-28 rounded-2xl border bg-white flex items-center justify-center p-2 shrink-0 relative overflow-hidden"
            style={{ borderColor: theme.primaryBorder }}
          >
            {config.sealImage ? (
              <>
                <img
                  src={config.sealImage}
                  alt={config.sealName}
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  title="Remover imagem do selo"
                  onClick={() => setConfig((prev) => ({ ...prev, sealImage: '' }))}
                  className="absolute top-1 right-1 p-1 rounded-full bg-black/75 text-white cursor-pointer"
                >
                  <X size={11} />
                </button>
              </>
            ) : (
              <div className="text-center text-neutral-400 flex flex-col items-center gap-1">
                <ShieldCheck size={28} />
                <span className="text-[10px]">Sem arte</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider cursor-pointer shadow-xs"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              {uploadingSeal ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              <span>{config.sealImage ? 'Trocar Imagem do Selo' : 'Enviar Imagem do Selo'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) void handleUploadSealImage(f);
                }}
              />
            </label>
            <p className="text-[11px] opacity-75">
              Envie preferencialmente PNG/WebP com fundo transparente ou branco. Essa imagem aparecerá no topo do card na Vitrine e junto ao logo no Clube.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1">Nome do Selo</label>
            <input
              type="text"
              value={config.sealName}
              onChange={(e) => setConfig((prev) => ({ ...prev, sealName: e.target.value }))}
              placeholder="Selo Damas de Excelência"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Nota Mínima para Aprovação (%)</label>
            <input
              type="number"
              min={50}
              max={100}
              value={config.passingScore}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  passingScore: Math.min(100, Math.max(50, Number(e.target.value) || 85)),
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Texto de Apresentação no Clube</label>
          <textarea
            rows={2}
            value={config.introText}
            onChange={(e) => setConfig((prev) => ({ ...prev, introText: e.target.value }))}
            placeholder="Explique às membras como funciona a certificação..."
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.inputBorder,
              color: theme.inputText,
            }}
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={config.enabled}
            onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
            className="w-4 h-4 accent-[#25D366] cursor-pointer"
          />
          <span>Programa do Selo ativo para as membras no Clube</span>
        </label>
      </div>

      {/* BLOCO 2: Aulas em Vídeo (YouTube Não Listado) */}
      <div className="glass rounded-3xl p-5 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-serif font-bold text-base flex items-center gap-2">
              <Video size={16} className="text-[#25D366]" />
              <span>2. Aulas em Vídeo — YouTube Não Listado ({config.lessons.length})</span>
            </h4>
            <p className="text-xs opacity-75">
              Suba os vídeos no YouTube como <strong>Não Listado</strong> e cole o link abaixo. O sistema rastreia o tempo real assistido sem permitir pular o vídeo.
            </p>
          </div>
          <button
            type="button"
            onClick={addLesson}
            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            <Plus size={14} />
            <span>Adicionar Aula</span>
          </button>
        </div>

        {config.lessons.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-6 text-center text-xs opacity-75" style={{ borderColor: theme.primaryBorder }}>
            Nenhuma aula cadastrada ainda. Clique em <strong>“Adicionar Aula”</strong> para incluir o primeiro vídeo do YouTube.
          </div>
        ) : (
          <div className="space-y-3">
            {config.lessons.map((lesson, idx) => {
              const videoId = extractYoutubeIdClient(lesson.youtubeUrl || lesson.youtubeVideoId);
              return (
                <div
                  key={lesson.id}
                  className="rounded-2xl border p-4 space-y-3"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#25D366]">
                      Aula {idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveLesson(idx, -1)}
                        className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35"
                        style={{ borderColor: theme.primaryBorder }}
                        title="Subir aula"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === config.lessons.length - 1}
                        onClick={() => moveLesson(idx, 1)}
                        className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35"
                        style={{ borderColor: theme.primaryBorder }}
                        title="Descer aula"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLesson(idx)}
                        className="p-1.5 rounded-lg border text-red-500 hover:bg-red-500/10 cursor-pointer"
                        style={{ borderColor: theme.primaryBorder }}
                        title="Excluir aula"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3.5">
                    {videoId && (
                      <div className="w-full sm:w-40 aspect-video rounded-xl overflow-hidden border bg-black shrink-0" style={{ borderColor: theme.primaryBorder }}>
                        <img
                          src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
                          alt={lesson.title || 'Prévia YouTube'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold mb-1">Título da Aula *</label>
                        <input
                          type="text"
                          value={lesson.title}
                          onChange={(e) => updateLesson(idx, { title: e.target.value })}
                          placeholder="Ex: Aula 1 — Excelência no primeiro atendimento"
                          className="w-full px-3 py-2 rounded-xl border text-xs"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold mb-1">
                          Link do YouTube (Não Listado) *
                        </label>
                        <input
                          type="text"
                          value={lesson.youtubeUrl}
                          onChange={(e) => updateLesson(idx, { youtubeUrl: e.target.value })}
                          placeholder="https://youtu.be/... ou https://youtube.com/watch?v=..."
                          className="w-full px-3 py-2 rounded-xl border text-xs"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                        {lesson.youtubeUrl.trim() && !videoId && (
                          <span className="text-[10px] text-red-400 font-semibold block mt-1">
                            Link do YouTube não reconhecido. Cole o link completo do vídeo.
                          </span>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold mb-1">
                          Descrição curta (opcional)
                        </label>
                        <input
                          type="text"
                          value={lesson.description || ''}
                          onChange={(e) => updateLesson(idx, { description: e.target.value })}
                          placeholder="Breve resumo do que será visto nesta aula"
                          className="w-full px-3 py-2 rounded-xl border text-xs"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.inputBorder,
                            color: theme.inputText,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BLOCO 3: Perguntas do Questionário */}
      <div className="glass rounded-3xl p-5 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-serif font-bold text-base flex items-center gap-2">
              <HelpCircle size={16} className="text-[#25D366]" />
              <span>3. Perguntas do Questionário ({config.questions.length})</span>
            </h4>
            <p className="text-xs opacity-75">
              Marque a bolinha ao lado da alternativa correta de cada pergunta. A correção acontece no servidor automaticamente.
            </p>
          </div>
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

        {config.questions.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-6 text-center text-xs opacity-75" style={{ borderColor: theme.primaryBorder }}>
            Nenhuma pergunta cadastrada ainda. Clique em <strong>“Nova Pergunta”</strong> para montar a avaliação.
          </div>
        ) : (
          <div className="space-y-4">
            {config.questions.map((q, qIdx) => (
              <div
                key={q.id}
                className="rounded-2xl border p-4 space-y-3"
                style={{ borderColor: theme.primaryBorder }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#25D366]">
                    Pergunta {qIdx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeQuestion(qIdx)}
                    className="p-1.5 rounded-lg border text-red-500 hover:bg-red-500/10 cursor-pointer"
                    style={{ borderColor: theme.primaryBorder }}
                    title="Remover pergunta"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-bold mb-1">Enunciado da Pergunta *</label>
                  <input
                    type="text"
                    value={q.question}
                    onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                    placeholder="Ex: Qual é a melhor prática ao responder uma cliente pelo WhatsApp?"
                    className="w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold opacity-80">
                      Alternativas (selecione a correta)
                    </span>
                    {q.options.length < 5 && (
                      <button
                        type="button"
                        onClick={() => addQuestionOption(qIdx)}
                        className="text-[11px] font-bold text-[#25D366] hover:underline cursor-pointer"
                      >
                        + Adicionar alternativa
                      </button>
                    )}
                  </div>

                  {q.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct_${q.id}`}
                        checked={q.correctIndex === optIdx}
                        onChange={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                        title="Marcar como resposta correta"
                        className="w-4 h-4 accent-[#25D366] cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => updateQuestionOption(qIdx, optIdx, e.target.value)}
                        placeholder={`Alternativa ${optIdx + 1}`}
                        className="flex-1 px-3 py-2 rounded-xl border text-xs"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor:
                            q.correctIndex === optIdx ? '#25D366' : theme.inputBorder,
                          color: theme.inputText,
                        }}
                      />
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeQuestionOption(qIdx, optIdx)}
                          className="p-1.5 rounded-lg border opacity-70 hover:opacity-100 cursor-pointer"
                          style={{ borderColor: theme.primaryBorder }}
                          title="Remover alternativa"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveConfig}
            className="px-6 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>Salvar Selo, Aulas e Questionário</span>
          </button>
        </div>
      </div>

      {/* BLOCO 4: Acompanhamento das Membras + Concessão/Revogação Manual */}
      <div className="glass rounded-3xl p-5 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-serif font-bold text-base flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#25D366]" />
              <span>4. Acompanhamento das Membras ({members.length})</span>
            </h4>
            <p className="text-xs opacity-75">
              Veja quem já assistiu às aulas, a nota obtida no questionário e conceda ou remova o selo manualmente quando necessário.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Buscar membra ou marca..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border text-xs"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <p className="text-xs opacity-75 py-4 text-center">Nenhuma membra encontrada.</p>
        ) : (
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredMembers.map((m) => {
              const prog = progressByMember.get(m.id);
              const hasSeal = Boolean(prog?.sealEarned);
              const watchedCount = prog?.watchedLessonIds?.length || 0;
              const totalLessons = config.lessons.filter((l) => l.active !== false).length;
              return (
                <div
                  key={m.id}
                  className="rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold truncate">{m.name}</span>
                      {m.brandName && (
                        <span className="text-xs opacity-75 truncate">· {m.brandName}</span>
                      )}
                      {hasSeal && (
                        <span className="px-2 py-0.5 rounded-full bg-[#25D366]/20 border border-[#25D366]/50 text-[#25D366] text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                          <ShieldCheck size={10} />
                          <span>Com Selo</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-75 mt-0.5">
                      Aulas assistidas: <strong>{watchedCount}/{totalLessons}</strong>
                      {prog?.lastScore !== undefined ? (
                        <>
                          {' '}· Última nota: <strong>{prog.lastScore}%</strong>
                        </>
                      ) : null}
                      {prog?.manualGrant ? ' · Liberação manual' : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={togglingMemberId === m.id}
                    onClick={() => handleToggleMemberSeal(m, hasSeal)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-all disabled:opacity-50 ${
                      hasSeal
                        ? 'border border-red-400/50 text-red-400 hover:bg-red-500/10'
                        : 'bg-[#25D366] text-[#0b1c12] hover:bg-[#1ebe5d]'
                    }`}
                  >
                    {togglingMemberId === m.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : hasSeal ? (
                      <ShieldOff size={13} />
                    ) : (
                      <ShieldCheck size={13} />
                    )}
                    <span>{hasSeal ? 'Remover Selo' : 'Conceder Selo'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
