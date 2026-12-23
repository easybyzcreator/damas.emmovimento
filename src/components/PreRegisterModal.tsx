import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  UserPlus,
  CheckCircle2,
  Loader2,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BusinessCategory,
  CommunitySettings,
  PreRegistrationOrigin,
  QuestionnaireAnswer,
} from '../types';
import { getBrandTheme } from '../utils/brandTheme';
import { buildWhatsAppUrl, maskPhoneBR } from '../utils/brDate';
import { WhatsAppIcon } from './WhatsAppIcon';
import { resolveActiveQuestionnaireQuestions } from '../utils/questionnaireDefaults';
import { api } from '../services/apiClient';

interface PreRegisterModalProps {
  open: boolean;
  onClose: () => void;
  mode: PreRegistrationOrigin; // 'externo' | 'indicacao'
  settings: CommunitySettings;
  categories: BusinessCategory[];
  referrerName?: string;
}

export const PreRegisterModal: React.FC<PreRegisterModalProps> = ({
  open,
  onClose,
  mode,
  settings,
  categories,
  referrerName,
}) => {
  const theme = getBrandTheme(settings);
  const isReferral = mode === 'indicacao';

  const activeQuestions = useMemo(
    () => (isReferral ? [] : resolveActiveQuestionnaireQuestions(settings.joinQuestionnaireQuestions)),
    [isReferral, settings.joinQuestionnaireQuestions]
  );

  const [name, setName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [categoryName, setCategoryName] = useState(categories[0]?.title || 'Outros');
  const [services, setServices] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [website, setWebsite] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [answersMap, setAnswersMap] = useState<Record<string, string | string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [finalWhatsAppUrl, setFinalWhatsAppUrl] = useState('');

  const targetAdminWhatsapp =
    (settings.joinQuestionnaireWhatsapp || settings.adminWhatsapp || '').trim();

  const resetAndClose = () => {
    setSubmitted(false);
    setFinalWhatsAppUrl('');
    setName('');
    setBrandName('');
    setServices('');
    setWhatsapp('');
    setInstagram('');
    setWebsite('');
    setCity('');
    setMessage('');
    setAnswersMap({});
    onClose();
  };

  const toggleCheckboxOption = (questionId: string, option: string) => {
    setAnswersMap((prev) => {
      const current = Array.isArray(prev[questionId]) ? (prev[questionId] as string[]) : [];
      const exists = current.includes(option);
      const next = exists ? current.filter((item) => item !== option) : [...current, option];
      return { ...prev, [questionId]: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brandName.trim() || !whatsapp.trim()) {
      toast.error('Preencha nome, nome da marca/negócio e WhatsApp com DDD.');
      return;
    }

    const compiledAnswers: QuestionnaireAnswer[] = [];
    if (!isReferral) {
      for (const q of activeQuestions) {
        const raw = answersMap[q.id];
        const formatted = Array.isArray(raw)
          ? raw.map((v) => v.trim()).filter(Boolean).join(', ')
          : String(raw || '').trim();

        if (q.required && !formatted) {
          toast.error(`Por favor, responda: "${q.label}"`);
          return;
        }
        if (formatted) {
          compiledAnswers.push({
            questionId: q.id,
            label: q.label,
            answer: formatted,
          });
        }
      }
    }

    setSubmitting(true);
    try {
      const firstTextareaAnswer = compiledAnswers.find((a) => a.answer.length > 0)?.answer || '';
      const payload = {
        name: name.trim(),
        brandName: brandName.trim(),
        categoryName: categoryName || 'Outros',
        services: isReferral ? services.trim() : services.trim() || firstTextareaAnswer.slice(0, 380),
        whatsapp: whatsapp.trim(),
        instagram: instagram.trim(),
        website: website.trim(),
        city: city.trim(),
        message: message.trim(),
        questionnaireAnswers: !isReferral && compiledAnswers.length > 0 ? compiledAnswers : undefined,
      };

      if (isReferral) {
        await api.clubSubmitReferral(payload);
        setSubmitted(true);
        toast.success('Indicação enviada com sucesso para nossa curadoria!');
        return;
      }

      await api.publicPreRegister(payload);

      // Build complete WhatsApp message with all answers for the configured Admin WhatsApp
      const lines = [
        `✨ *QUERO FAZER PARTE DO ${(settings.brandName || 'DAMAS EM MOVIMENTO').toUpperCase()}!*`,
        '',
        `*Nome:* ${name.trim()}`,
        `*Marca / Negócio:* ${brandName.trim()}`,
        `*WhatsApp:* ${whatsapp.trim()}`,
        `*Área / Categoria:* ${categoryName || 'Outros'}`,
        city.trim() ? `*Cidade:* ${city.trim()}` : '',
        instagram.trim() ? `*Instagram:* ${instagram.trim()}` : '',
      ].filter(Boolean);

      if (compiledAnswers.length > 0) {
        lines.push('', '📋 *RESPOSTAS DO QUESTIONÁRIO:*');
        for (const qa of compiledAnswers) {
          lines.push(`• *${qa.label}*\n${qa.answer}`);
        }
      }

      const fullWaMessage = lines.join('\n');
      const waUrl = targetAdminWhatsapp
        ? buildWhatsAppUrl(targetAdminWhatsapp, fullWaMessage)
        : `https://wa.me/?text=${encodeURIComponent(fullWaMessage)}`;

      setFinalWhatsAppUrl(waUrl);
      setSubmitted(true);
      toast.success('Respostas registradas! Abrindo WhatsApp para enviar sua mensagem...');

      if (waUrl) {
        const a = document.createElement('a');
        a.href = waUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível enviar. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            className="relative w-full max-w-lg rounded-3xl border shadow-2xl p-6 sm:p-7 my-auto max-h-[92vh] overflow-y-auto"
            style={{
              backgroundColor: theme.modalBg,
              borderColor: theme.primaryBorder,
              color: theme.text,
            }}
          >
            <div className="flex items-start justify-between gap-3 mb-5">
              <div className="flex items-start gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'rgba(37, 211, 102, 0.16)', color: '#25D366' }}
                >
                  {isReferral ? <UserPlus size={22} /> : <Sparkles size={22} />}
                </div>
                <div>
                  <h2 className="text-xl font-serif font-bold leading-tight" style={{ color: '#25D366' }}>
                    {isReferral
                      ? 'Indicar uma Empreendedora'
                      : settings.joinQuestionnaireTitle || 'Quero fazer parte do grupo'}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {isReferral
                      ? `Indicação vinculada a ${referrerName || 'você'} · Passa por curadoria.`
                      : settings.joinQuestionnaireIntro ||
                        'Preencha o questionário abaixo e envie suas respostas direto para o nosso WhatsApp.'}
                  </p>
                  {!isReferral && (
                    <p className="text-xs font-normal mt-1" style={{ color: '#4ADE80' }}>
                      Participação mediante assinatura mensal / curadoria
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Fechar"
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0"
                style={{ backgroundColor: theme.primaryTint08, color: theme.textMuted }}
              >
                <X size={16} />
              </button>
            </div>

            {submitted ? (
              <div className="py-6 text-center space-y-4">
                <div
                  className="w-16 h-16 rounded-full mx-auto flex items-center justify-center"
                  style={{ backgroundColor: 'rgba(37, 211, 102, 0.18)', color: '#25D366' }}
                >
                  <CheckCircle2 size={36} />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-serif font-bold" style={{ color: theme.text }}>
                    {isReferral ? 'Indicação recebida!' : 'Questionário registrado!'}
                  </h3>
                  <p className="text-sm max-w-sm mx-auto" style={{ color: theme.textMuted }}>
                    {isReferral
                      ? 'Obrigada por fortalecer o Damas em movimento. Nossa equipe vai analisar a indicação e entrar em contato pelo WhatsApp.'
                      : 'Suas respostas já foram salvas! Clique no botão verde abaixo caso o WhatsApp não tenha aberto automaticamente para concluir o envio.'}
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  {!isReferral && finalWhatsAppUrl && (
                    <a
                      href={finalWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3.5 px-5 rounded-2xl text-xs font-extrabold uppercase tracking-widest shadow-lg inline-flex items-center justify-center gap-2.5 text-center leading-snug bg-[#25D366] hover:bg-[#1ebe5d] text-white transition-colors"
                    >
                      <WhatsAppIcon size={18} className="text-white" />
                      <span>Abrir WhatsApp e Enviar Respostas</span>
                      <ExternalLink size={14} className="shrink-0" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest border cursor-pointer"
                    style={{ borderColor: theme.primaryBorder, color: theme.text }}
                  >
                    Voltar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                      {isReferral ? 'Nome da indicada *' : 'Seu nome completo *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Juliana Mendes"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.inputText,
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                      Nome da marca / negócio *
                    </label>
                    <input
                      type="text"
                      required
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="Ex: Studio Juliana Beleza"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.inputText,
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                      WhatsApp com DDD *
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      required
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(maskPhoneBR(e.target.value))}
                      placeholder="(11) 99999-9999"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.inputText,
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                      Área / Categoria
                    </label>
                    <select
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.inputText,
                      }}
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.title} style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                          {cat.title}
                        </option>
                      ))}
                      <option value="Outros" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                        Outros
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                      Instagram (opcional)
                    </label>
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="@suamarca"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.inputText,
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                      Cidade / Bairro (opcional)
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Ex: Cabreúva - SP"
                      className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.inputBorder,
                        color: theme.inputText,
                      }}
                    />
                  </div>
                </div>

                {isReferral ? (
                  <>
                    <div>
                      <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                        Produtos ou serviços oferecidos
                      </label>
                      <input
                        type="text"
                        value={services}
                        onChange={(e) => setServices(e.target.value)}
                        placeholder="Ex: Maquiagem social, penteados, design de sobrancelhas..."
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.inputText,
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                        Site / Link (opcional)
                      </label>
                      <input
                        type="text"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://seusite.com.br"
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.inputText,
                        }}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                        Por que você indica essa empreendedora? (opcional)
                      </label>
                      <textarea
                        rows={3}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Compartilhe uma breve apresentação dela para a curadoria..."
                        className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.inputBorder,
                          color: theme.inputText,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  activeQuestions.length > 0 && (
                    <div
                      className="pt-3 border-t space-y-4"
                      style={{ borderColor: theme.primaryBorder }}
                    >
                      {activeQuestions.map((q) => {
                        const val = answersMap[q.id];
                        return (
                          <div key={q.id} className="space-y-1.5">
                            <label className="block text-xs font-bold" style={{ color: theme.text }}>
                              {q.label} {q.required ? '*' : ''}
                            </label>

                            {q.type === 'text' && (
                              <input
                                type="text"
                                required={q.required}
                                value={typeof val === 'string' ? val : ''}
                                onChange={(e) =>
                                  setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                                }
                                placeholder={q.placeholder || 'Digite sua resposta...'}
                                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                                style={{
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.inputBorder,
                                  color: theme.inputText,
                                }}
                              />
                            )}

                            {q.type === 'textarea' && (
                              <textarea
                                rows={3}
                                required={q.required}
                                value={typeof val === 'string' ? val : ''}
                                onChange={(e) =>
                                  setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                                }
                                placeholder={q.placeholder || 'Digite sua resposta...'}
                                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
                                style={{
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.inputBorder,
                                  color: theme.inputText,
                                }}
                              />
                            )}

                            {q.type === 'select' && (
                              <select
                                required={q.required}
                                value={typeof val === 'string' ? val : ''}
                                onChange={(e) =>
                                  setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                                }
                                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                                style={{
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.inputBorder,
                                  color: theme.inputText,
                                }}
                              >
                                <option value="" style={{ color: '#111827', backgroundColor: '#ffffff' }}>
                                  Selecione uma opção...
                                </option>
                                {(q.options || []).map((opt) => (
                                  <option
                                    key={opt}
                                    value={opt}
                                    style={{ color: '#111827', backgroundColor: '#ffffff' }}
                                  >
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            )}

                            {q.type === 'checkbox' && (
                              <div className="space-y-2 pt-0.5">
                                {(q.options || []).map((opt) => {
                                  const selected = Array.isArray(val) && val.includes(opt);
                                  return (
                                    <label
                                      key={opt}
                                      className="flex items-start gap-2.5 px-3 py-2 rounded-xl border cursor-pointer text-xs transition-colors"
                                      style={{
                                        borderColor: selected ? '#25D366' : theme.inputBorder,
                                        backgroundColor: selected
                                          ? 'rgba(37, 211, 102, 0.14)'
                                          : theme.inputBg,
                                        color: theme.inputText,
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={selected}
                                        onChange={() => toggleCheckboxOption(q.id, opt)}
                                        className="mt-0.5 w-4 h-4 accent-emerald-500 rounded cursor-pointer shrink-0"
                                      />
                                      <span className="leading-snug">{opt}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-5 rounded-2xl font-extrabold text-xs uppercase tracking-widest shadow-lg transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2.5 text-center leading-snug disabled:opacity-60"
                  style={
                    isReferral
                      ? { backgroundColor: theme.buttonBg, color: theme.buttonContrast }
                      : { backgroundColor: '#25D366', color: '#FFFFFF' }
                  }
                >
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin shrink-0" />
                  ) : !isReferral ? (
                    <WhatsAppIcon size={18} className="text-white" />
                  ) : null}
                  <span>
                    {isReferral
                      ? 'Enviar Indicação'
                      : 'Enviar Respostas para o WhatsApp'}
                  </span>
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
