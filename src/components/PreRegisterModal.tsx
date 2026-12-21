import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, UserPlus, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { BusinessCategory, CommunitySettings, PreRegistrationOrigin } from '../types';
import { getBrandTheme } from '../utils/brandTheme';
import { maskPhoneBR } from '../utils/brDate';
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

  const [name, setName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [categoryName, setCategoryName] = useState(categories[0]?.title || 'Outros');
  const [services, setServices] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [website, setWebsite] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const resetAndClose = () => {
    setSubmitted(false);
    setName('');
    setBrandName('');
    setServices('');
    setWhatsapp('');
    setInstagram('');
    setWebsite('');
    setCity('');
    setMessage('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brandName.trim() || !whatsapp.trim()) {
      toast.error('Preencha nome, nome da marca/negócio e WhatsApp com DDD.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        brandName: brandName.trim(),
        categoryName: categoryName || 'Outros',
        services: services.trim(),
        whatsapp: whatsapp.trim(),
        instagram: instagram.trim(),
        website: website.trim(),
        city: city.trim(),
        message: message.trim(),
      };

      if (isReferral) {
        await api.clubSubmitReferral(payload);
      } else {
        await api.publicPreRegister(payload);
      }

      setSubmitted(true);
      toast.success(
        isReferral
          ? 'Indicação enviada com sucesso para nossa curadoria!'
          : 'Pré-cadastro enviado! Nossa curadoria entrará em contato.'
      );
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
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.primaryTint12, color: theme.primary }}
                >
                  {isReferral ? <UserPlus size={22} /> : <Sparkles size={22} />}
                </div>
                <div>
                  <h2 className="text-xl font-serif font-bold leading-tight" style={{ color: theme.text }}>
                    {isReferral ? 'Indicar uma Empreendedora' : 'Quero fazer parte do grupo'}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                    {isReferral
                      ? `Indicação vinculada a ${referrerName || 'você'} · Passa por curadoria.`
                      : 'Comunidade feminina selecionada · Preencha seu pré-cadastro para curadoria.'}
                  </p>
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
              <div className="py-8 text-center space-y-4">
                <div
                  className="w-16 h-16 rounded-full mx-auto flex items-center justify-center"
                  style={{ backgroundColor: theme.primaryTint12, color: theme.primary }}
                >
                  <CheckCircle2 size={36} />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-serif font-bold" style={{ color: theme.text }}>
                    {isReferral ? 'Indicação recebida!' : 'Pré-cadastro enviado!'}
                  </h3>
                  <p className="text-sm max-w-sm mx-auto" style={{ color: theme.textMuted }}>
                    {isReferral
                      ? 'Obrigada por fortalecer o Damas em movimento. Nossa equipe vai analisar a indicação e entrar em contato pelo WhatsApp.'
                      : 'Recebemos seus dados com carinho. Como nossa comunidade é curada, analisaremos seu perfil e falaremos com você pelo WhatsApp.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-6 py-3 rounded-2xl text-xs font-bold uppercase tracking-widest shadow-md cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  Voltar
                </button>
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
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1" style={{ color: theme.text }}>
                    Cidade / Bairro (opcional)
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: São Paulo - SP"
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
                    {isReferral
                      ? 'Por que você indica essa empreendedora? (opcional)'
                      : 'Conte um pouco sobre você e seu trabalho (opcional)'}
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isReferral
                        ? 'Compartilhe uma breve apresentação dela para a curadoria...'
                        : 'Fale sobre sua história, diferenciais e o que busca na comunidade...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none resize-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.inputBorder,
                      color: theme.inputText,
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg transition-all active:scale-[0.99] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {submitting && <Loader2 size={15} className="animate-spin" />}
                  <span>{isReferral ? 'Enviar Indicação' : 'Enviar Pré-Cadastro'}</span>
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
