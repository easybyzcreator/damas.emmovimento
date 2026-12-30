import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Lock,
  PenTool,
  AlertTriangle,
  ShieldCheck,
  FileText,
  Type,
  RotateCcw,
  ExternalLink,
  CreditCard,
} from 'lucide-react';
import { toast } from 'sonner';
import { ContractRecord } from '../types';
import { api, ApiError } from '../services/apiClient';
import { getBrandTheme } from '../utils/brandTheme';
import { isValidDateBR, sanitizeExternalUrl } from '../utils/brDate';
import { BrazilianDatePicker } from './BrazilianDatePicker';
import { ContractOfficialDocument } from './ContractOfficialDocument';

interface PublicContractPageProps {
  slug: string;
}

function maskCpfCnpj(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(
    8,
    12
  )}-${digits.slice(12)}`;
}

function maskPhoneInput(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function trimAndExportCanvas(canvas: HTMLCanvasElement): string {
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const { width, height } = canvas;
  const imgData = ctx.getImageData(0, 0, width, height);
  const { data } = imgData;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return '';

  const pad = 16;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = Math.max(1, cropW);
  out.height = Math.max(1, cropH);
  const outCtx = out.getContext('2d');
  if (!outCtx) return '';
  outCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return out.toDataURL('image/png');
}

export const PublicContractPage: React.FC<PublicContractPageProps> = ({ slug }) => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [contract, setContract] = useState<ContractRecord | null>(null);
  const [brandLogo, setBrandLogo] = useState<string>('/easybyz-contract-logo.png');
  const [brandName, setBrandName] = useState<string>('EASY BYZ CREATOR');

  // Interactive client fill & signature state
  const [clientName, setClientName] = useState('');
  const [clientTradeName, setClientTradeName] = useState('');
  const [clientCpfCnpj, setClientCpfCnpj] = useState('');
  const [clientBirthDate, setClientBirthDate] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientWhatsapp, setClientWhatsapp] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [signedName, setSignedName] = useState('');
  const [signatureMode, setSignatureMode] = useState<'draw' | 'typed'>('draw');
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);
  const [drawnSignatureDataUrl, setDrawnSignatureDataUrl] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Canvas drawing refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const lightDateTheme = useMemo(
    () =>
      getBrandTheme({
        darkMode: false,
        primaryColor: '#16a34a',
        buttonColor: '#25D366',
        glassColor: '#ffffff',
        textColor: '#0f172a',
      }),
    []
  );

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await api.publicGetContract(slug);
        if (!active) return;
        const c = res.contract as ContractRecord;
        setContract(c);
        if (res.brandLogo) setBrandLogo(res.brandLogo);
        if (res.brandName) setBrandName(res.brandName);

        setClientName(c.clientName || '');
        setClientTradeName(c.clientTradeName || '');
        setClientCpfCnpj(c.clientCpfCnpj ? maskCpfCnpj(c.clientCpfCnpj) : '');
        setClientBirthDate(c.clientBirthDate || '');
        setClientEmail(c.clientEmail || '');
        setClientWhatsapp(c.clientWhatsapp ? maskPhoneInput(c.clientWhatsapp) : '');
        setClientAddress(c.clientAddress || '');
        setSignedName(c.signedName || c.clientName || '');
      } catch (err) {
        if (!active) return;
        const msg =
          err instanceof ApiError
            ? err.message
            : 'Não foi possível localizar este contrato. Verifique o link recebido.';
        setErrorMsg(msg);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getCanvasPoint(e);
    if (!canvas || !ctx || !pt) return;

    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }

    isDrawingRef.current = true;
    lastPointRef.current = pt;

    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw initial dot so short taps/dots register
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.6, 0, Math.PI * 2);
    ctx.fill();

    if (!hasDrawnSignature) setHasDrawnSignature(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current;
    if (!canvas || !ctx || !pt || !prev) return;

    e.preventDefault();
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const finishStroke = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = trimAndExportCanvas(canvas);
      setDrawnSignatureDataUrl(dataUrl);
      setHasDrawnSignature(Boolean(dataUrl));
    }
  }, []);

  const clearDrawnSignature = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawnSignature(false);
    setDrawnSignatureDataUrl('');
  }, []);

  // Re-paint saved drawing if user switches to typed mode and back to draw mode
  useEffect(() => {
    if (signatureMode !== 'draw' || !drawnSignatureDataUrl) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(
        (canvas.width - 32) / img.width,
        (canvas.height - 32) / img.height,
        1
      );
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (canvas.width - drawW) / 2;
      const dy = (canvas.height - drawH) / 2;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    };
    img.src = drawnSignatureDataUrl;
  }, [signatureMode, drawnSignatureDataUrl]);

  const livePreviewContract: ContractRecord | null = useMemo(() => {
    if (!contract) return null;
    if (contract.status !== 'aguardando_assinatura') return contract;
    return {
      ...contract,
      clientName,
      clientTradeName,
      clientCpfCnpj,
      clientBirthDate,
      clientEmail,
      clientWhatsapp,
      clientAddress,
    };
  }, [
    contract,
    clientName,
    clientTradeName,
    clientCpfCnpj,
    clientBirthDate,
    clientEmail,
    clientWhatsapp,
    clientAddress,
  ]);

  const handleSignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract || contract.status !== 'aguardando_assinatura') return;

    const cpfDigits = clientCpfCnpj.replace(/\D/g, '');
    if (clientName.trim().length < 3) {
      toast.error('Informe seu nome completo ou razão social.');
      return;
    }
    if (cpfDigits.length !== 11 && cpfDigits.length !== 14) {
      toast.error('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.');
      return;
    }
    if (clientBirthDate.trim() && !isValidDateBR(clientBirthDate.trim())) {
      toast.error('Data de nascimento inválida. Use o formato DD/MM/AAAA.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail.trim())) {
      toast.error('Informe um e-mail válido.');
      return;
    }
    if (clientWhatsapp.replace(/\D/g, '').length < 10) {
      toast.error('Informe um WhatsApp válido com DDD.');
      return;
    }
    if (clientAddress.trim().length < 6) {
      toast.error('Informe seu endereço completo com CEP.');
      return;
    }

    let finalSignatureImage: string | undefined;
    let finalSignedName = clientName.trim();

    if (signatureMode === 'draw') {
      const exported =
        drawnSignatureDataUrl || (canvasRef.current ? trimAndExportCanvas(canvasRef.current) : '');
      if (!exported) {
        toast.error(
          'Desenhe sua assinatura no campo abaixo com o dedo ou clique em "Usar texto pronto".'
        );
        return;
      }
      finalSignatureImage = exported;
      finalSignedName = (signedName.trim().length >= 3 ? signedName.trim() : clientName.trim());
    } else {
      if (signedName.trim().length < 3) {
        toast.error('Digite seu nome completo no campo de assinatura eletrônica.');
        return;
      }
      finalSignedName = signedName.trim();
    }

    if (!acceptedTerms) {
      toast.error('Confirme que leu e concorda com todas as cláusulas do contrato.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.publicSignContract(slug, {
        clientName: clientName.trim(),
        clientTradeName: clientTradeName.trim(),
        clientCpfCnpj: clientCpfCnpj.trim(),
        clientBirthDate: clientBirthDate.trim(),
        clientEmail: clientEmail.trim(),
        clientWhatsapp: clientWhatsapp.trim(),
        clientAddress: clientAddress.trim(),
        signedName: finalSignedName,
        signatureImage: finalSignatureImage || '',
        acceptedTerms: true,
      });
      setContract(res.contract as ContractRecord);
      toast.success('Contrato assinado eletronicamente com sucesso!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao concluir assinatura.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-100 flex flex-col items-center justify-center p-6 text-slate-700 gap-3">
        <Loader2 size={28} className="animate-spin text-emerald-600" />
        <p className="text-sm font-medium">Carregando contrato oficial...</p>
      </div>
    );
  }

  if (errorMsg || !contract || !livePreviewContract) {
    return (
      <div className="min-h-screen w-full bg-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <AlertTriangle size={26} />
          </div>
          <h1
            className="text-lg font-bold text-slate-900"
            style={{ fontFamily: "'Roboto', sans-serif", color: '#0f172a' }}
          >
            Link de contrato indisponível
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {errorMsg || 'Este contrato não foi encontrado ou foi removido pela administração.'}
          </p>
        </div>
      </div>
    );
  }

  const isPending = contract.status === 'aguardando_assinatura';
  const isSigned = contract.status === 'assinado';
  const isCanceled = contract.status === 'cancelado';
  const safeCheckoutUrl = sanitizeExternalUrl(contract.checkoutUrl || '');

  return (
    <div className="min-h-screen w-full bg-slate-100 py-5 sm:py-8 px-3 sm:px-6 text-slate-900">
      <div className="max-w-[860px] mx-auto space-y-6">
        {/* Status Banner */}
        {isSigned && safeCheckoutUrl && (
          <div className="no-print rounded-2xl border-2 border-[#25D366] bg-[#0B3B24] text-white p-5 sm:p-6 shadow-lg space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#25D366] text-[#072012] flex items-center justify-center shrink-0">
                <CheckCircle2 size={22} />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#4ADE80]">
                  Etapa 1 concluída · Agora falta apenas o pagamento
                </p>
                <p className="text-base sm:text-lg font-bold text-white leading-snug">
                  Contrato assinado com sucesso! Finalize sua adesão no Asaas.
                </p>
                <p className="text-xs sm:text-[13px] text-white/85 leading-relaxed">
                  Sua assinatura eletrônica já foi registrada e enviada para a gestão. Clique no
                  botão abaixo para concluir o pagamento do plano{' '}
                  <strong className="text-white">{contract.serviceName}</strong> no ambiente seguro
                  do Asaas. Você também pode salvar a via em PDF abaixo sempre que quiser.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={safeCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-[#072012] font-extrabold text-xs sm:text-sm uppercase tracking-wide shadow-md transition-colors"
              >
                <CreditCard size={16} />
                <span>Ir para o Pagamento no Asaas</span>
                <ExternalLink size={15} />
              </a>
              <span className="text-[11px] text-emerald-200/90">
                Após a confirmação do pagamento, você receberá seu acesso oficial pelo WhatsApp.
              </span>
            </div>
          </div>
        )}

        {isSigned && !safeCheckoutUrl && (
          <div className="no-print rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 flex items-start gap-3 shadow-xs">
            <CheckCircle2 size={22} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-emerald-950">
                Contrato assinado eletronicamente com sucesso!
              </p>
              <p className="text-xs text-emerald-900/80 leading-relaxed">
                Uma cópia oficial já foi enviada automaticamente para a gestão da comunidade. Você
                pode clicar em <strong>Imprimir / Salvar como PDF</strong> abaixo sempre que
                precisar guardar sua via.
              </p>
            </div>
          </div>
        )}

        {isCanceled && (
          <div className="no-print rounded-2xl border border-red-200 bg-red-50 px-5 py-4 flex items-start gap-3">
            <AlertTriangle size={22} className="text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-red-950">Este contrato foi cancelado</p>
              <p className="text-xs text-red-900/80">
                Não é mais possível assinar este documento. Entre em contato com a gestão caso
                precise de um novo link.
              </p>
            </div>
          </div>
        )}

        {isPending && (
          <div className="no-print rounded-2xl border border-slate-200 bg-white px-5 py-4 flex items-start gap-3 shadow-xs">
            <FileText size={20} className="text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900">
                Leia atentamente o contrato abaixo e preencha seus dados ao final para assinar
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Os campos preenchidos no formulário abaixo atualizam o documento oficial em tempo
                real antes da assinatura eletrônica.
                {safeCheckoutUrl
                  ? ' Logo após assinar, o botão de pagamento seguro do Asaas aparecerá imediatamente nesta tela.'
                  : ''}
              </p>
            </div>
          </div>
        )}

        {/* Official Document */}
        <ContractOfficialDocument
          contract={livePreviewContract}
          brandLogo={brandLogo}
          brandName={brandName}
          showTopBar={true}
        />

        {/* Interactive Client Form & Electronic Signature (only while pending) */}
        {isPending && (
          <form
            onSubmit={handleSignSubmit}
            className="no-print bg-white rounded-2xl border-2 border-emerald-500/40 shadow-md p-5 sm:p-8 space-y-6"
          >
            <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <PenTool size={20} />
              </div>
              <div>
                <h2
                  className="text-base sm:text-lg font-bold text-slate-900"
                  style={{ fontFamily: "'Roboto', sans-serif", color: '#0f172a' }}
                >
                  Preencher Dados e Assinar Contrato Eletronicamente
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Confira e complete seus dados de contratante. Após assinar, o documento é lacrado
                  com hash SHA-256 e carimbo de data/hora.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Nome Completo / Razão Social *
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    if (!signedName || signedName === clientName) {
                      setSignedName(e.target.value);
                    }
                  }}
                  placeholder="Seu nome completo ou razão social"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Nome Fantasia / Nome da Marca
                </label>
                <input
                  type="text"
                  value={clientTradeName}
                  onChange={(e) => setClientTradeName(e.target.value)}
                  placeholder="Ex.: Ateliê Maria Silva"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">CPF ou CNPJ *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={clientCpfCnpj}
                  onChange={(e) => setClientCpfCnpj(maskCpfCnpj(e.target.value))}
                  placeholder="000.000.000-00 ou 00.000.000/0000-00"
                  maxLength={18}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Data de Nascimento (DD/MM/AAAA)
                </label>
                <BrazilianDatePicker
                  value={clientBirthDate}
                  onChange={setClientBirthDate}
                  theme={lightDateTheme}
                  placeholder="DD/MM/AAAA"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">E-mail *</label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  WhatsApp com DDD *
                </label>
                <input
                  type="tel"
                  required
                  value={clientWhatsapp}
                  onChange={(e) => setClientWhatsapp(maskPhoneInput(e.target.value))}
                  placeholder="(11) 99999-9999"
                  maxLength={16}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Endereço Completo com CEP *
                </label>
                <input
                  type="text"
                  required
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  placeholder="Rua, Número, Bairro, Cidade - UF, CEP 00000-000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Electronic Signature Area */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-800">
                  {signatureMode === 'draw'
                    ? 'Assinatura Eletrônica (assine com o dedo ou mouse) *'
                    : 'Assinatura Eletrônica (texto pré-pronto) *'}
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setSignatureMode((prev) => (prev === 'draw' ? 'typed' : 'draw'))
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-emerald-700 underline underline-offset-2 cursor-pointer transition-colors"
                >
                  {signatureMode === 'draw' ? (
                    <>
                      <Type size={12} />
                      <span>Usar texto pronto</span>
                    </>
                  ) : (
                    <>
                      <PenTool size={12} />
                      <span>Assinar com o dedo</span>
                    </>
                  )}
                </button>
              </div>

              {signatureMode === 'draw' ? (
                <div className="relative rounded-xl bg-white border border-dashed border-slate-300 overflow-hidden select-none">
                  <canvas
                    ref={canvasRef}
                    width={760}
                    height={220}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishStroke}
                    onPointerCancel={finishStroke}
                    onPointerLeave={finishStroke}
                    className="w-full h-40 sm:h-44 block cursor-crosshair touch-none"
                    style={{ touchAction: 'none' }}
                  />

                  {/* Subtle guide line */}
                  <div className="pointer-events-none absolute left-6 right-6 bottom-7 border-b border-slate-200" />

                  {!hasDrawnSignature && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-400">
                      <PenTool size={18} className="opacity-60" />
                      <span className="text-xs font-medium">
                        Assine aqui com o dedo ou mouse
                      </span>
                    </div>
                  )}

                  {hasDrawnSignature && (
                    <button
                      type="button"
                      onClick={clearDrawnSignature}
                      className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
                    >
                      <RotateCcw size={11} />
                      <span>Limpar</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    type="text"
                    required
                    value={signedName}
                    onChange={(e) => setSignedName(e.target.value)}
                    placeholder="Digite seu nome completo exatamente como deseja assinar"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 outline-none focus:border-emerald-500"
                  />

                  {signedName.trim().length > 0 && (
                    <div className="rounded-xl bg-white border border-dashed border-slate-300 p-4 text-center">
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                        Prévia da sua assinatura
                      </p>
                      <p className="font-serif italic text-xl sm:text-2xl tracking-wide uppercase text-slate-900">
                        {signedName}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-start gap-3 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-emerald-600 rounded cursor-pointer shrink-0"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  Declaro que li integralmente todas as cláusulas, valores e condições deste
                  contrato, confirmo a veracidade dos dados informados acima e concordo em firmá-lo
                  por meio de assinatura eletrônica com validade jurídica (MP 2.200-2/2001).
                </span>
              </label>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Registro automático de IP, data/hora de Brasília e hash SHA-256.</span>
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60 shadow-sm"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    <span>Registrando assinatura...</span>
                  </>
                ) : (
                  <>
                    <Lock size={16} />
                    <span>Assinar Contrato Eletronicamente</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
