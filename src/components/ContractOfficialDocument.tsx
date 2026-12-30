import React from 'react';
import {
  Printer,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  Lock,
  Info,
  CheckSquare,
  Square,
} from 'lucide-react';
import { ContractRecord } from '../types';
import { CONTRACT_PLAN_PRESETS, STANDARD_CONTRACT_PLAN_KEYS } from '../utils/contractPlans';

interface ContractOfficialDocumentProps {
  contract: ContractRecord;
  brandLogo?: string;
  brandName?: string;
  showTopBar?: boolean;
  insideModal?: boolean;
  onCloseModal?: () => void;
}

function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatPeriodicityDisplay(contract: ContractRecord): string {
  if (contract.periodicityLabel && contract.periodicityLabel.trim()) {
    return contract.periodicityLabel.trim();
  }
  const map: Record<string, string> = {
    mensal: 'MENSAL',
    trimestral: 'TRIMESTRAL',
    semestral: 'SEMESTRAL',
    anual: 'ANUAL',
  };
  return map[contract.periodicity] || 'MENSAL';
}

export const ContractOfficialDocument: React.FC<ContractOfficialDocumentProps> = ({
  contract,
  brandLogo = '/easybyz-contract-logo.png',
  brandName = 'EASY BYZ CREATOR',
  showTopBar = true,
  insideModal = false,
  onCloseModal,
}) => {
  const handlePrintPdf = () => {
    if (typeof window === 'undefined') return;
    if (insideModal) {
      document.body.classList.add('printing-contract-modal');
      const cleanup = () => {
        document.body.classList.remove('printing-contract-modal');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-contract-modal');
      }, 1500);
    } else {
      window.print();
    }
  };

  const renderPlaceholder = (val?: string) => {
    if (val && val.trim()) {
      return <span className="text-slate-800">{val}</span>;
    }
    return <span className="text-slate-400 italic">[A preencher]</span>;
  };

  const clauseBlocks = (contract.clausesText || '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  const instructionLines = (contract.activationInstructions || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const isSigned = contract.status === 'assinado';
  const isCanceled = contract.status === 'cancelado';

  return (
    <div className="w-full max-w-[860px] mx-auto space-y-4">
      {/* Dark top bar matching official document preview */}
      {showTopBar && (
        <div className="no-print bg-[#182230] text-white rounded-2xl px-4 sm:px-6 py-3.5 shadow-lg flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-sm sm:text-base font-bold tracking-tight text-white">
              Visualização de Contrato Oficial
            </span>
            {isSigned && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <CheckCircle2 size={12} />
                Assinado
              </span>
            )}
            {!isSigned && !isCanceled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/30">
                <Clock size={12} />
                Aguardando assinatura
              </span>
            )}
            {isCanceled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-500/20 text-red-200 border border-red-400/30">
                <XCircle size={12} />
                Cancelado
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              <Printer size={15} />
              <span>Imprimir / Salvar como PDF</span>
            </button>
            {onCloseModal && (
              <button
                type="button"
                onClick={onCloseModal}
                className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                Fechar
              </button>
            )}
          </div>
        </div>
      )}

      {/* White Official Sheet */}
      <article className="contract-print-sheet bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm px-5 sm:px-10 md:px-12 py-8 sm:py-11 space-y-7">
        {/* Header Logo + Title */}
        <header className="flex flex-col items-center text-center space-y-5">
          <div className="flex flex-col items-center">
            <img
              src={brandLogo || '/easybyz-contract-logo.png'}
              alt={brandName}
              className="h-24 sm:h-28 w-auto object-contain"
            />
          </div>

          <div className="w-full border-t border-slate-200 pt-5 space-y-1.5">
            <h1
              className="max-w-[540px] mx-auto text-base sm:text-lg md:text-[19px] leading-snug font-bold tracking-wide uppercase text-slate-900 [text-wrap:balance]"
              style={{ fontFamily: "'Roboto', sans-serif", color: '#0f172a' }}
            >
              {contract.title ||
                'CONTRATO DE ADESÃO À COMUNIDADE & LICENCIAMENTO DE VITRINE DIGITAL - EASY CLUB'}
            </h1>
            <p className="text-[11px] text-slate-400 font-mono">
              Ref. do Documento: {contract.slug}
            </p>
          </div>
        </header>

        {/* Blocks 01 & 02 side by side */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 contract-print-avoid-break">
          {/* 01. CONTRATADA */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
            <h2
              className="text-xs font-bold tracking-wider uppercase text-slate-500 pb-2.5 border-b border-slate-200"
              style={{ fontFamily: "'Roboto', sans-serif", color: '#64748b' }}
            >
              01. Identificação da Contratada
            </h2>
            <dl className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
              <div>
                <dt className="inline font-bold text-slate-700">Nome (Responsável): </dt>
                <dd className="inline">{renderPlaceholder(contract.contractorName)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">Marca / Fantasia: </dt>
                <dd className="inline">{renderPlaceholder(contract.contractorBrand)}</dd>
              </div>
              {contract.contractorDocument && contract.contractorDocument.trim() && (
                <div>
                  <dt className="inline font-bold text-slate-700">CNPJ / CPF: </dt>
                  <dd className="inline text-slate-800">{contract.contractorDocument}</dd>
                </div>
              )}
              <div>
                <dt className="inline font-bold text-slate-700">Sede / Endereço: </dt>
                <dd className="inline">{renderPlaceholder(contract.contractorAddress)}</dd>
              </div>
              {contract.contractorContact && contract.contractorContact.trim() && (
                <div>
                  <dt className="inline font-bold text-slate-700">Contato Oficial: </dt>
                  <dd className="inline text-slate-800">{contract.contractorContact}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* 02. CONTRATANTE */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
            <h2
              className="text-xs font-bold tracking-wider uppercase text-slate-500 pb-2.5 border-b border-slate-200"
              style={{ fontFamily: "'Roboto', sans-serif", color: '#64748b' }}
            >
              02. Dados do Contratante
            </h2>
            <dl className="space-y-2 text-xs sm:text-[13px] leading-relaxed">
              <div>
                <dt className="inline font-bold text-slate-700">Nome / Razão Social: </dt>
                <dd className="inline">{renderPlaceholder(contract.clientName)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">Nome Fantasia: </dt>
                <dd className="inline">{renderPlaceholder(contract.clientTradeName)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">CPF / CNPJ: </dt>
                <dd className="inline">{renderPlaceholder(contract.clientCpfCnpj)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">Data de Nascimento: </dt>
                <dd className="inline">{renderPlaceholder(contract.clientBirthDate)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">E-mail: </dt>
                <dd className="inline break-all">{renderPlaceholder(contract.clientEmail)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">WhatsApp: </dt>
                <dd className="inline">{renderPlaceholder(contract.clientWhatsapp)}</dd>
              </div>
              <div>
                <dt className="inline font-bold text-slate-700">Endereço: </dt>
                <dd className="inline">{renderPlaceholder(contract.clientAddress)}</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Block 03: Plano e Valores */}
        <section className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-4 contract-print-avoid-break">
          <h2
            className="text-xs font-bold tracking-wider uppercase pb-2.5 border-b border-slate-200"
            style={{ fontFamily: "'Roboto', sans-serif", color: '#6b7c3f' }}
          >
            03. Plano e Valores Contratados
          </h2>

          {/* Selected Plan & Extra Brand Checkboxes */}
          {(contract.planKey || contract.includeExtraBrand) && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Modalidade Assinalada
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {(contract.planKey === 'comunidade'
                  ? (['comunidade', ...STANDARD_CONTRACT_PLAN_KEYS] as const)
                  : STANDARD_CONTRACT_PLAN_KEYS
                ).map((key) => {
                  const preset = CONTRACT_PLAN_PRESETS[key];
                  const isChecked = contract.planKey === key;
                  return (
                    <div
                      key={key}
                      className={`flex items-start gap-2 rounded-lg px-2.5 py-2 border ${
                        isChecked
                          ? 'border-emerald-600/40 bg-emerald-50/70 text-slate-900'
                          : 'border-slate-200/80 bg-slate-50/40 text-slate-400'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Square size={15} className="text-slate-300 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 leading-snug">
                        <span className={isChecked ? 'font-bold text-slate-900' : 'font-medium'}>
                          {preset.label}
                        </span>
                        <span className="block text-[11px] opacity-80">
                          {preset.priceLabel} ·{' '}
                          {key === 'somente_associado' ? 'Assinatura recorrente' : 'Contrato anual'}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* Option 4: Marca Adicional Cadastrada */}
                <div
                  className={`flex items-start gap-2 rounded-lg px-2.5 py-2 border ${
                    contract.includeExtraBrand
                      ? 'border-emerald-600/40 bg-emerald-50/70 text-slate-900'
                      : 'border-slate-200/80 bg-slate-50/40 text-slate-400'
                  }`}
                >
                  {contract.includeExtraBrand ? (
                    <CheckSquare size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <Square size={15} className="text-slate-300 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 leading-snug">
                    <span
                      className={
                        contract.includeExtraBrand ? 'font-bold text-slate-900' : 'font-medium'
                      }
                    >
                      Marca Adicional Cadastrada
                      {contract.includeExtraBrand
                        ? ` (+${contract.extraBrandCount || 1} ${
                            (contract.extraBrandCount || 1) === 1 ? 'marca' : 'marcas'
                          })`
                        : ''}
                    </span>
                    <span className="block text-[11px] opacity-80">
                      {contract.includeExtraBrand
                        ? (contract.extraBrandMonthlyValue || 0) > 0
                          ? `Adicional de ${formatBRL(contract.extraBrandMonthlyValue || 0)}/mês`
                          : 'Valor adicional a definir conforme acordo'
                        : 'Mais de 1 marca no mesmo acesso'}
                    </span>
                    {contract.includeExtraBrand && contract.extraBrandNotes && (
                      <span className="block text-[11px] text-emerald-900/85 mt-0.5">
                        {contract.extraBrandNotes}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-[13px]">
            <div>
              <p className="font-bold text-slate-700">Serviço / Plano:</p>
              <p className="text-slate-800 mt-0.5">{contract.serviceName || '—'}</p>
            </div>
            <div>
              <p className="font-bold text-slate-700">Periodicidade:</p>
              <p className="text-slate-800 mt-0.5">{formatPeriodicityDisplay(contract)}</p>
            </div>
            <div>
              <p className="font-bold text-slate-700">V. Parcela / Mensalidade:</p>
              <p className="text-slate-900 font-bold mt-0.5">{formatBRL(contract.monthlyValue)}</p>
            </div>
            <div>
              <p className="font-bold text-slate-700">Taxa de Adesão / Setup:</p>
              <p className="text-slate-900 font-bold mt-0.5">
                {contract.setupFee > 0 ? formatBRL(contract.setupFee) : 'Isenta (R$ 0,00)'}
              </p>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap gap-x-8 gap-y-1.5 text-xs text-slate-600">
            <span>
              <strong className="text-slate-700">Dia de Vencimento:</strong> Todo dia{' '}
              {contract.billingDay || 10}
            </span>
            {contract.firstDueDateBr && contract.firstDueDateBr.trim() && (
              <span>
                <strong className="text-slate-700">1º Vencimento:</strong> {contract.firstDueDateBr}
              </span>
            )}
            {contract.includeExtraBrand && (
              <span>
                <strong className="text-slate-700">Marcas Adicionais:</strong> +
                {contract.extraBrandCount || 1}{' '}
                {(contract.extraBrandMonthlyValue || 0) > 0
                  ? `(${formatBRL(contract.extraBrandMonthlyValue || 0)}/mês)`
                  : '(valor a definir)'}
              </span>
            )}
          </div>
        </section>

        {/* Activation Instructions */}
        {instructionLines.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 space-y-2.5 contract-print-avoid-break">
            <div className="flex items-center gap-2">
              <Info size={15} className="text-amber-700 shrink-0" />
              <h2
                className="text-xs font-bold tracking-wider uppercase text-amber-900"
                style={{ fontFamily: "'Roboto', sans-serif", color: '#78350f' }}
              >
                Instruções para Ativação do Serviço
              </h2>
            </div>
            <div className="space-y-1.5 text-xs sm:text-[13px] text-amber-950/90 leading-relaxed">
              {instructionLines.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
          </section>
        )}

        {/* Clauses */}
        <section className="space-y-4 pt-1">
          <h2
            className="text-xs font-bold tracking-wider uppercase text-slate-500 pb-2 border-b border-slate-200"
            style={{ fontFamily: "'Roboto', sans-serif", color: '#64748b' }}
          >
            Cláusulas e Condições Gerais
          </h2>
          <div className="space-y-4 text-xs sm:text-[13px] leading-relaxed text-slate-700">
            {clauseBlocks.map((block, idx) => {
              const lines = block.split('\n');
              const firstLine = lines[0] || '';
              const isHeading =
                /^CL[ÁA]USULA\b/i.test(firstLine) || /^\d+\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(firstLine);
              if (isHeading && lines.length > 1) {
                return (
                  <div key={idx} className="space-y-1.5 contract-print-avoid-break">
                    <h3
                      className="text-xs sm:text-[13px] font-bold text-slate-900 uppercase tracking-wide"
                      style={{ fontFamily: "'Roboto', sans-serif", color: '#0f172a' }}
                    >
                      {firstLine}
                    </h3>
                    {lines.slice(1).map((sub, subIdx) => (
                      <p key={subIdx} className="text-slate-700 whitespace-pre-line">
                        {sub}
                      </p>
                    ))}
                  </div>
                );
              }
              return (
                <p
                  key={idx}
                  className={
                    isHeading
                      ? 'font-bold text-slate-900 uppercase tracking-wide whitespace-pre-line'
                      : 'text-slate-700 whitespace-pre-line'
                  }
                >
                  {block}
                </p>
              );
            })}
          </div>
        </section>

        {/* Signature Block */}
        <section className="pt-6 border-t border-slate-200 contract-print-avoid-break space-y-6">
          <p className="text-xs text-slate-600 text-center">
            E por estarem assim justas e contratadas, as partes firmam o presente instrumento por
            meio eletrônico, conferindo-lhe plena validade jurídica.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-10 pt-4">
            {/* Contratada (sem logo, limpo e formal) */}
            <div className="flex flex-col items-center text-center">
              <div className="h-16 flex items-center justify-center w-full border-b border-dashed border-slate-300 pb-2">
                <span
                  className="text-sm sm:text-[15px] font-bold uppercase tracking-wide text-slate-800 select-none"
                  style={{ fontFamily: "'Roboto', sans-serif" }}
                >
                  {contract.contractorName || 'PATRICIA GUIMARÃES'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-2.5">
                Representante Legal –{' '}
                {(contract.contractorBrand || 'Easy Byz Creator').toUpperCase() ===
                'EASY BYZ CREATOR'
                  ? 'Easy Byz Creator'
                  : contract.contractorBrand}
              </p>
            </div>

            {/* Contratante (assinatura manuscrita desenhada ou texto serifado itálico) */}
            <div className="flex flex-col items-center text-center">
              <div className="h-16 flex items-center justify-center w-full border-b border-slate-300 pb-2">
                {isSigned && contract.signatureImage ? (
                  <img
                    src={contract.signatureImage}
                    alt={`Assinatura de ${contract.signedName || contract.clientName}`}
                    className="max-h-14 max-w-[260px] w-auto object-contain select-none"
                  />
                ) : isSigned && contract.signedName ? (
                  <span className="font-serif italic text-xl sm:text-2xl tracking-wide uppercase text-slate-900 select-none">
                    {contract.signedName}
                  </span>
                ) : (
                  <span className="text-xs italic text-slate-400">
                    {isCanceled ? 'Contrato cancelado' : 'Aguardando assinatura eletrônica'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-2.5">
                {isSigned && (contract.signedName || contract.clientName)
                  ? `Assinado Eletronicamente por ${contract.signedName || contract.clientName}`
                  : `Contratante${contract.clientName ? ` · ${contract.clientName}` : ''}`}
              </p>
            </div>
          </div>
        </section>

        {/* Legal Electronic Signature Receipt */}
        {isSigned && contract.signatureReceipt && (
          <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 space-y-3 contract-print-avoid-break">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-emerald-200/80">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-700 shrink-0" />
                <h2
                  className="text-xs font-bold tracking-wider uppercase text-emerald-900"
                  style={{ fontFamily: "'Roboto', sans-serif", color: '#064e3b' }}
                >
                  Recibo Legal de Assinatura Eletrônica
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                <Lock size={12} />
                Documento íntegro e travado
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-emerald-800/80 font-bold uppercase text-[10px]">
                  Hash de Autenticidade
                </p>
                <p className="font-mono font-bold text-emerald-950 mt-0.5">
                  {contract.signatureReceipt.hash}
                </p>
              </div>
              <div>
                <p className="text-emerald-800/80 font-bold uppercase text-[10px]">
                  Carimbo de Data e Hora (Brasília)
                </p>
                <p className="font-mono font-bold text-emerald-950 mt-0.5">
                  {contract.signatureReceipt.signedAtBr}
                </p>
              </div>
              <div>
                <p className="text-emerald-800/80 font-bold uppercase text-[10px]">
                  Origem de Rede (IP)
                </p>
                <p className="font-mono text-emerald-950 mt-0.5">
                  {contract.signatureReceipt.ipAddress}
                </p>
              </div>
              <div>
                <p className="text-emerald-800/80 font-bold uppercase text-[10px]">
                  Dispositivo de Validação
                </p>
                <p className="text-emerald-950 mt-0.5">
                  {contract.signatureReceipt.validationNotice}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-emerald-200/70">
              <p className="text-[10px] font-bold uppercase text-emerald-800/80">
                Assinatura Criptográfica Completa (SHA-256)
              </p>
              <p className="font-mono text-[10px] text-emerald-950/90 break-all mt-0.5">
                {contract.signatureReceipt.fullSha256}
              </p>
            </div>
          </section>
        )}
      </article>
    </div>
  );
};
