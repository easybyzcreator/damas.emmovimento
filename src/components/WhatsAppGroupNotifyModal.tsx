import React, { useEffect, useState } from 'react';
import {
  X,
  MessageCircle,
  Copy,
  ExternalLink,
  RotateCcw,
  CheckCircle2,
  Send,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { sanitizeExternalUrl } from '../utils/brDate';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WhatsAppGroupNotifyModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  defaultMessage: string;
  whatsappGroupUrl?: string;
  isAdminView?: boolean;
}

export const WhatsAppGroupNotifyModal: React.FC<WhatsAppGroupNotifyModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  defaultMessage,
  whatsappGroupUrl,
  isAdminView = false,
}) => {
  const [message, setMessage] = useState(defaultMessage);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  useEffect(() => {
    if (open) {
      setMessage(defaultMessage);
      setCopiedFeedback(false);
    }
  }, [open, defaultMessage]);

  if (!open) return null;

  const cleanGroupUrl = sanitizeExternalUrl(whatsappGroupUrl);
  const trimmedMsg = message.trim();

  const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopyOnly = async () => {
    if (!trimmedMsg) {
      toast.error('Escreva uma mensagem antes de copiar.');
      return;
    }
    const ok = await copyToClipboard(trimmedMsg);
    if (ok) {
      setCopiedFeedback(true);
      toast.success('Mensagem copiada! Agora é só colar no grupo do WhatsApp.');
      setTimeout(() => setCopiedFeedback(false), 2500);
    } else {
      toast.error('Não foi possível copiar automaticamente. Selecione o texto e copie.');
    }
  };

  const handleCopyAndOpenGroup = async () => {
    if (!trimmedMsg) {
      toast.error('Escreva uma mensagem antes de enviar.');
      return;
    }
    const ok = await copyToClipboard(trimmedMsg);
    if (ok) {
      setCopiedFeedback(true);
      toast.success('Mensagem copiada! Abrindo o grupo do WhatsApp — é só colar e enviar.', {
        duration: 5000,
      });
    }
    if (cleanGroupUrl) {
      const link = document.createElement('a');
      link.href = cleanGroupUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  };

  const shareWhatsAppUrl = trimmedMsg
    ? `https://wa.me/?text=${encodeURIComponent(trimmedMsg)}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-50 border-b border-emerald-200/80 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              <MessageCircle size={20} />
            </div>
            <div>
              <h3
                className="font-bold text-base sm:text-lg text-slate-900 leading-tight"
                style={{ fontFamily: "'Roboto', sans-serif", color: '#0f172a' }}
              >
                {title}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {subtitle || 'Você pode enviar como está ou editar o texto livremente antes de mandar.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Mensagem para o Grupo (editável)
              </label>
              <button
                type="button"
                onClick={() => setMessage(defaultMessage)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-emerald-700 cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>Restaurar sugestão</span>
              </button>
            </div>
            <textarea
              rows={7}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Escreva a mensagem que deseja enviar para o grupo do WhatsApp..."
              className="w-full px-4 py-3 rounded-2xl border-2 border-emerald-500/50 focus:border-emerald-600 bg-white text-sm text-slate-900 outline-none resize-y leading-relaxed"
              style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
            />
            <p className="text-[11px] text-slate-500">
              Dica: acrescente detalhes, promoções ou convide as colegas com suas próprias palavras.
            </p>
          </div>

          {!cleanGroupUrl && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-900">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-600" />
              <span>
                {isAdminView
                  ? 'Cadastre o Link do Grupo do WhatsApp na aba Configurações para habilitar o atalho direto para o grupo.'
                  : 'O link direto do grupo ainda não foi configurado pela gestão. Use "Enviar pelo WhatsApp" abaixo e escolha o grupo.'}
              </span>
            </div>
          )}

          {/* Action Buttons (highlighted in green!) */}
          <div className="space-y-2.5 pt-1">
            {shareWhatsAppUrl ? (
              <a
                href={shareWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-colors bg-[#25D366] hover:bg-[#1ebe5d] text-white"
              >
                <WhatsAppIcon size={18} className="text-white" />
                <span>Enviar pelo WhatsApp (escolher o grupo)</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="w-full py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 opacity-50 bg-[#25D366] text-white"
              >
                <WhatsAppIcon size={18} className="text-white" />
                <span>Enviar pelo WhatsApp (escolher o grupo)</span>
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cleanGroupUrl ? (
                <button
                  type="button"
                  onClick={handleCopyAndOpenGroup}
                  className="w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 border-2 border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 cursor-pointer transition-colors"
                >
                  <ExternalLink size={14} className="text-emerald-700" />
                  <span>Copiar Texto e Abrir Grupo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyOnly}
                  className="w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 border-2 border-emerald-500 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 cursor-pointer transition-colors sm:col-span-2"
                >
                  {copiedFeedback ? (
                    <>
                      <CheckCircle2 size={14} className="text-emerald-700" />
                      <span>Mensagem Copiada!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} className="text-emerald-700" />
                      <span>Copiar Mensagem</span>
                    </>
                  )}
                </button>
              )}

              {cleanGroupUrl && (
                <button
                  type="button"
                  onClick={handleCopyOnly}
                  className="w-full py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer transition-colors"
                >
                  {copiedFeedback ? (
                    <>
                      <CheckCircle2 size={14} className="text-emerald-600" />
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Apenas Copiar Texto</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
