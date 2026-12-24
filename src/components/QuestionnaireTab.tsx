import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  MessageCircle,
  Edit3,
  Check,
  X,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CommunitySettings,
  PreRegistration,
  QuestionnaireQuestion,
  QuestionnaireQuestionType,
} from '../types';
import { getAdminCardTheme, getBrandTheme } from '../utils/brandTheme';
import { buildWhatsAppUrl, formatDateTimeBR, maskPhoneBR } from '../utils/brDate';
import { DEFAULT_JOIN_QUESTIONNAIRE_QUESTIONS } from '../utils/questionnaireDefaults';

interface QuestionnaireTabProps {
  settings: CommunitySettings;
  preRegistrations: PreRegistration[];
  onSaveQuestionnaireSettings: (patch: Partial<CommunitySettings>) => Promise<void>;
}

const QUESTION_TYPE_LABELS: Record<QuestionnaireQuestionType, string> = {
  text: 'Texto curto (1 linha)',
  textarea: 'Texto longo (várias linhas)',
  select: 'Lista de opções (escolher 1)',
  checkbox: 'Múltipla escolha (marcar várias)',
};

export const QuestionnaireTab: React.FC<QuestionnaireTabProps> = ({
  settings,
  preRegistrations,
  onSaveQuestionnaireSettings,
}) => {
  const theme = getAdminCardTheme(getBrandTheme(settings));

  const [targetWhatsapp, setTargetWhatsapp] = useState(
    settings.joinQuestionnaireWhatsapp
      ? maskPhoneBR(settings.joinQuestionnaireWhatsapp)
      : settings.adminWhatsapp
        ? maskPhoneBR(settings.adminWhatsapp)
        : ''
  );
  const [title, setTitle] = useState(
    settings.joinQuestionnaireTitle || 'Quero fazer parte do grupo'
  );
  const [intro, setIntro] = useState(
    settings.joinQuestionnaireIntro ||
      'Responda rapidamente às perguntas abaixo e envie direto para o nosso WhatsApp para análise da curadoria.'
  );
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>(() =>
    Array.isArray(settings.joinQuestionnaireQuestions) &&
    settings.joinQuestionnaireQuestions.length > 0
      ? settings.joinQuestionnaireQuestions
      : DEFAULT_JOIN_QUESTIONNAIRE_QUESTIONS
  );
  const [saving, setSaving] = useState(false);

  // New / Edit question form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qLabel, setQLabel] = useState('');
  const [qType, setQType] = useState<QuestionnaireQuestionType>('text');
  const [qPlaceholder, setQPlaceholder] = useState('');
  const [qOptionsText, setQOptionsText] = useState('');
  const [qRequired, setQRequired] = useState(true);

  useEffect(() => {
    setTargetWhatsapp(
      settings.joinQuestionnaireWhatsapp
        ? maskPhoneBR(settings.joinQuestionnaireWhatsapp)
        : settings.adminWhatsapp
          ? maskPhoneBR(settings.adminWhatsapp)
          : ''
    );
    setTitle(settings.joinQuestionnaireTitle || 'Quero fazer parte do grupo');
    setIntro(
      settings.joinQuestionnaireIntro ||
        'Responda rapidamente às perguntas abaixo e envie direto para o nosso WhatsApp para análise da curadoria.'
    );
    if (
      Array.isArray(settings.joinQuestionnaireQuestions) &&
      settings.joinQuestionnaireQuestions.length > 0
    ) {
      setQuestions(settings.joinQuestionnaireQuestions);
    }
  }, [
    settings.joinQuestionnaireWhatsapp,
    settings.adminWhatsapp,
    settings.joinQuestionnaireTitle,
    settings.joinQuestionnaireIntro,
    settings.joinQuestionnaireQuestions,
  ]);

  const resetQuestionEditor = () => {
    setEditingId(null);
    setQLabel('');
    setQType('text');
    setQPlaceholder('');
    setQOptionsText('');
    setQRequired(true);
  };

  const handleAddOrUpdateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = qLabel.trim();
    if (!cleanLabel) {
      toast.error('Digite o texto da pergunta.');
      return;
    }

    const parsedOptions =
      qType === 'select' || qType === 'checkbox'
        ? qOptionsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
        : undefined;

    if ((qType === 'select' || qType === 'checkbox') && (!parsedOptions || parsedOptions.length < 2)) {
      toast.error('Informe pelo menos 2 opções (uma por linha).');
      return;
    }

    if (editingId) {
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === editingId
            ? {
                ...q,
                label: cleanLabel,
                type: qType,
                placeholder: qPlaceholder.trim() || undefined,
                options: parsedOptions,
                required: qRequired,
              }
            : q
        )
      );
      toast.success('Pergunta atualizada! Clique em "Salvar Questionário" para publicar.');
    } else {
      const next: QuestionnaireQuestion = {
        id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        label: cleanLabel,
        type: qType,
        placeholder: qPlaceholder.trim() || undefined,
        options: parsedOptions,
        required: qRequired,
        active: true,
      };
      setQuestions((prev) => [...prev, next]);
      toast.success('Pergunta adicionada! Clique em "Salvar Questionário" para publicar.');
    }
    resetQuestionEditor();
  };

  const startEditQuestion = (q: QuestionnaireQuestion) => {
    setEditingId(q.id);
    setQLabel(q.label);
    setQType(q.type);
    setQPlaceholder(q.placeholder || '');
    setQOptionsText((q.options || []).join('\n'));
    setQRequired(Boolean(q.required));
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const toggleQuestionActive = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, active: q.active === false ? true : false } : q))
    );
  };

  const deleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    if (editingId === id) resetQuestionEditor();
  };

  const handleSaveAll = async () => {
    if (targetWhatsapp.replace(/\D/g, '').length < 10) {
      toast.error('Informe um WhatsApp válido com DDD para receber as respostas do questionário.');
      return;
    }
    setSaving(true);
    try {
      await onSaveQuestionnaireSettings({
        joinQuestionnaireWhatsapp: targetWhatsapp.trim(),
        joinQuestionnaireTitle: title.trim() || 'Quero fazer parte do grupo',
        joinQuestionnaireIntro: intro.trim(),
        joinQuestionnaireQuestions: questions,
      });
      toast.success('Questionário salvo e atualizado no Site, Vitrine e Clube!');
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar questionário.');
    } finally {
      setSaving(false);
    }
  };

  const recentResponses = preRegistrations.filter(
    (p) => p.origin === 'externo' && Array.isArray(p.questionnaireAnswers) && p.questionnaireAnswers.length > 0
  );

  return (
    <div className="space-y-6">
      {/* Top Card: WhatsApp destination + Header copy */}
      <div className="glass rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(37, 211, 102, 0.18)', color: '#25D366' }}
            >
              <ClipboardList size={22} />
            </div>
            <div>
              <h3 className="font-serif font-bold text-xl">
                Questionário &ldquo;Quero fazer parte do grupo&rdquo;
              </h3>
              <p className="text-xs opacity-80 mt-0.5">
                Sempre que alguém clicar em &ldquo;Quero fazer parte&rdquo; no Site, Vitrine ou Clube,
                responderá às perguntas abaixo e enviará tudo direto para o WhatsApp configurado aqui.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60 shrink-0"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>Salvar Questionário</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1">
              WhatsApp que receberá as respostas (com DDD) *
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={15}
              value={targetWhatsapp}
              onChange={(e) => setTargetWhatsapp(maskPhoneBR(e.target.value))}
              placeholder="(11) 99999-9999"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: '#25D366',
                color: theme.inputText,
              }}
            />
            <p className="text-[11px] opacity-75 mt-1">
              Ao concluir o questionário, a interessada é redirecionada para este WhatsApp com todas as respostas prontas.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Título do Questionário</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Quero fazer parte do grupo"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-bold mb-1">Texto de Apresentação (aparece no topo)</label>
            <textarea
              rows={2}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="Explique brevemente como funciona a entrada na comunidade..."
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>
        </div>
      </div>

      {/* Questions Builder: Left = Add/Edit, Right = Active List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Add/Edit Question Form */}
        <form
          onSubmit={handleAddOrUpdateQuestion}
          className="xl:col-span-5 glass rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-serif font-bold text-lg">
              {editingId ? 'Editar Pergunta' : 'Adicionar Nova Pergunta'}
            </h4>
            {editingId && (
              <button
                type="button"
                onClick={resetQuestionEditor}
                className="text-xs font-bold flex items-center gap-1 opacity-75 hover:opacity-100 cursor-pointer"
              >
                <X size={13} />
                Cancelar
              </button>
            )}
          </div>

          <p className="text-[11px] opacity-75">
            Nome completo, Nome da marca, WhatsApp, Área de atuação e Cidade já vêm automaticamente no topo. Use os campos abaixo para incluir todas as perguntas extras que desejar!
          </p>

          <div>
            <label className="block text-xs font-bold mb-1">Pergunta *</label>
            <input
              type="text"
              required
              value={qLabel}
              onChange={(e) => setQLabel(e.target.value)}
              placeholder="Ex: Qual o seu faturamento médio ou tempo de negócio?"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Tipo de Resposta</label>
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as QuestionnaireQuestionType)}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.inputBorder,
                color: theme.inputText,
              }}
            >
              {(Object.keys(QUESTION_TYPE_LABELS) as QuestionnaireQuestionType[]).map((key) => (
                <option key={key} value={key} style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                  {QUESTION_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          {(qType === 'text' || qType === 'textarea') && (
            <div>
              <label className="block text-xs font-bold mb-1">
                Texto de exemplo dentro do campo (opcional)
              </label>
              <input
                type="text"
                value={qPlaceholder}
                onChange={(e) => setQPlaceholder(e.target.value)}
                placeholder="Ex: Conte um pouco sobre o seu trabalho..."
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          )}

          {(qType === 'select' || qType === 'checkbox') && (
            <div>
              <label className="block text-xs font-bold mb-1">
                Opções de resposta (coloque 1 opção por linha) *
              </label>
              <textarea
                rows={4}
                required
                value={qOptionsText}
                onChange={(e) => setQOptionsText(e.target.value)}
                placeholder={'Opção 1\nOpção 2\nOpção 3'}
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-y"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={qRequired}
              onChange={(e) => setQRequired(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
            />
            <span>Pergunta obrigatória</span>
          </label>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            {editingId ? <Check size={15} /> : <Plus size={15} />}
            <span>{editingId ? 'Atualizar Pergunta' : 'Adicionar Pergunta na Lista'}</span>
          </button>
        </form>

        {/* Right: Configured Questions List */}
        <div className="xl:col-span-7 glass rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-serif font-bold text-lg">
                Perguntas do Questionário ({questions.length})
              </h4>
              <p className="text-xs opacity-75">
                Use as setas para mudar a ordem e clique em &ldquo;Salvar Questionário&rdquo; ao finalizar.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuestions(DEFAULT_JOIN_QUESTIONNAIRE_QUESTIONS);
                toast.info('Perguntas padrão restauradas. Clique em "Salvar Questionário" para aplicar.');
              }}
              className="px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer opacity-80 hover:opacity-100"
              style={{ borderColor: theme.primaryBorder }}
            >
              <RotateCcw size={12} />
              <span>Restaurar padrão</span>
            </button>
          </div>

          {questions.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed text-center text-xs opacity-75">
              Nenhuma pergunta extra configurada. Adicione perguntas ao lado ou salve para usar apenas os campos básicos.
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className={`rounded-2xl border p-4 space-y-2 transition-opacity ${
                    q.active === false ? 'opacity-50' : ''
                  }`}
                  style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          #{idx + 1}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border opacity-80">
                          {QUESTION_TYPE_LABELS[q.type]}
                        </span>
                        {q.required && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300">
                            Obrigatória
                          </span>
                        )}
                        {q.active === false && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-500/20 text-red-300">
                            Oculta
                          </span>
                        )}
                      </div>
                      <p className="font-bold text-sm">{q.label}</p>
                      {q.options && q.options.length > 0 && (
                        <p className="text-[11px] opacity-75">
                          Opções: {q.options.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveQuestion(idx, -1)}
                        title="Subir"
                        className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-30"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === questions.length - 1}
                        onClick={() => moveQuestion(idx, 1)}
                        title="Descer"
                        className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-30"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditQuestion(q)}
                        title="Editar"
                        className="p-1.5 rounded-lg border cursor-pointer"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleQuestionActive(q.id)}
                        className="px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        {q.active === false ? 'Ativar' : 'Ocultar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuestion(q.id)}
                        title="Excluir"
                        className="p-1.5 rounded-lg border border-red-400/40 text-red-400 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAll}
              className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              <span>Salvar Alterações do Questionário</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Questionnaire Responses Log */}
      <div className="glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h4 className="font-serif font-bold text-lg">
            Últimas Respostas Recebidas ({recentResponses.length})
          </h4>
          <p className="text-xs opacity-75">
            Todas as respostas também ficam salvas automaticamente na aba Pré-cadastros & Indicações para você aprovar com 1 clique.
          </p>
        </div>

        {recentResponses.length === 0 ? (
          <p className="text-xs opacity-70 py-4 text-center">
            Assim que interessadas responderem ao questionário, os envios aparecerão aqui e no seu WhatsApp.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {recentResponses.slice(0, 10).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border p-4 space-y-2.5"
                style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint05 }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-serif font-bold text-base">{item.name}</p>
                    <p className="text-xs font-semibold" style={{ color: theme.primary }}>
                      {item.brandName} · {item.whatsapp}
                    </p>
                    <p className="text-[11px] opacity-65">{formatDateTimeBR(item.createdAt)}</p>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      item.whatsapp,
                      `Olá ${item.name}! Recebemos suas respostas no questionário do Damas em movimento e adoramos conhecer a ${item.brandName}!`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shrink-0"
                    style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                  >
                    <MessageCircle size={13} />
                    <span>WhatsApp</span>
                  </a>
                </div>
                <div className="space-y-1.5 pt-2 border-t text-xs" style={{ borderColor: theme.primaryBorder }}>
                  {(item.questionnaireAnswers || []).map((qa, i) => (
                    <div key={`${item.id}_${i}`}>
                      <span className="font-bold opacity-80">{qa.label}: </span>
                      <span className="opacity-95 whitespace-pre-line">{qa.answer}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
