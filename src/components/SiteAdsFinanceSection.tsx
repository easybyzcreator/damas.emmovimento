import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  Copy,
  Loader2,
  Wallet,
  Receipt,
  Calendar,
  X,
  Megaphone,
  Lock,
  Percent,
} from 'lucide-react';
import {
  PaymentMethodType,
  SiteAd,
  SiteAdPaymentRecord,
  SiteAdSettlementRecord,
  SiteAdSize,
} from '../types';
import { BrandTheme } from '../utils/brandTheme';
import { formatDateTimeBR, getTodayBrParts, isValidDateBR, maskCurrencyBRL } from '../utils/brDate';
import { api } from '../services/apiClient';
import { BrazilianDatePicker } from './BrazilianDatePicker';

interface SiteAdsFinanceSectionProps {
  theme: BrandTheme;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  pix: 'Pix',
  boleto: 'Boleto',
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  outro: 'Outro',
};

const SIZE_LABELS: Record<SiteAdSize, string> = {
  pequeno: 'Pequeno (P)',
  medio: 'Médio (M)',
  grande: 'Grande (G)',
};

function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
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

function numberToMaskedBRL(value: number): string {
  const cents = Math.round(Math.max(0, Number(value) || 0) * 100);
  return maskCurrencyBRL(String(cents));
}

function parseMaskedBRL(masked: string): number {
  const digits = String(masked || '').replace(/\D/g, '');
  if (!digits) return 0;
  return round2(parseInt(digits, 10) / 100);
}

function getPaymentMonthKey(p: SiteAdPaymentRecord): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((p.dateBr || '').trim());
  if (m) return `${m[3]}-${m[2]}`;
  const d = new Date(p.receivedAt || p.createdAt || Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const SiteAdsFinanceSection: React.FC<SiteAdsFinanceSectionProps> = ({
  theme,
  onNotify,
}) => {
  const today = useMemo(() => getTodayBrParts(), []);
  const [loading, setLoading] = useState(true);
  const [ads, setAds] = useState<SiteAd[]>([]);
  const [payments, setPayments] = useState<SiteAdPaymentRecord[]>([]);
  const [settlements, setSettlements] = useState<SiteAdSettlementRecord[]>([]);

  const [selectedYear, setSelectedYear] = useState(today.year);
  const [selectedMonth, setSelectedMonth] = useState(today.month); // 0..11
  const [viewAllMonths, setViewAllMonths] = useState(false);

  // Modal de nova parcela
  const [modalOpen, setModalOpen] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [selectedAdId, setSelectedAdId] = useState('');
  const [manualAdvertiserName, setManualAdvertiserName] = useState('');
  const [manualAdSize, setManualAdSize] = useState<SiteAdSize>('medio');
  const [installmentNumber, setInstallmentNumber] = useState(1);
  const [installmentsTotal, setInstallmentsTotal] = useState(12);
  const [amountMasked, setAmountMasked] = useState('');
  const [dateBr, setDateBr] = useState(
    `${String(today.day).padStart(2, '0')}/${String(today.month + 1).padStart(2, '0')}/${today.year}`
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('pix');
  const [notes, setNotes] = useState('');

  // Modal de confirmar acerto 90/10
  const [settlementModalOpen, setSettlementModalOpen] = useState(false);
  const [settlementNotes, setSettlementNotes] = useState('');
  const [savingSettlement, setSavingSettlement] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminGetAdFinance();
      setAds(res.ads || []);
      setPayments(res.payments || []);
      setSettlements(res.settlements || []);
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao carregar financeiro de anúncios.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthLabel = `${MONTHS_PT[selectedMonth]} / ${selectedYear}`;

  const goPrevMonth = () => {
    setViewAllMonths(false);
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setViewAllMonths(false);
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const filteredPayments = useMemo(() => {
    if (viewAllMonths) return payments;
    return payments.filter((p) => getPaymentMonthKey(p) === monthKey);
  }, [payments, viewAllMonths, monthKey]);

  const summary = useMemo(() => {
    const totalAmount = round2(filteredPayments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0));
    const damasTotal = round2(
      filteredPayments.reduce((acc, p) => acc + (Number(p.damasShare) || round2((Number(p.amount) || 0) * 0.9)), 0)
    );
    const easyByzTotal = round2(totalAmount - damasTotal);
    const activeContracts = ads.filter((a) => a.active && (a.monthlyValue || 0) > 0);
    const expectedMonthlyTotal = round2(
      activeContracts.reduce((acc, a) => acc + (Number(a.monthlyValue) || 0), 0)
    );
    return {
      count: filteredPayments.length,
      totalAmount,
      damasTotal,
      easyByzTotal,
      activeContractsCount: activeContracts.length,
      expectedMonthlyTotal,
    };
  }, [filteredPayments, ads]);

  const currentMonthSettlement = useMemo(
    () => settlements.find((s) => s.monthKey === monthKey),
    [settlements, monthKey]
  );

  // Contagem de parcelas pagas por anúncio
  const paidCountByAdId = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payments) {
      if (p.adId) {
        map.set(p.adId, (map.get(p.adId) || 0) + 1);
      }
    }
    return map;
  }, [payments]);

  const openPaymentModal = (presetAd?: SiteAd) => {
    const todayStr = `${String(today.day).padStart(2, '0')}/${String(today.month + 1).padStart(2, '0')}/${today.year}`;
    setDateBr(todayStr);
    setPaymentMethod('pix');
    setNotes('');

    if (presetAd) {
      const paidSoFar = paidCountByAdId.get(presetAd.id) || 0;
      const totalInstallments = presetAd.installmentsCount || 12;
      setSelectedAdId(presetAd.id);
      setManualAdvertiserName(presetAd.advertiserName);
      setManualAdSize(presetAd.size);
      setInstallmentsTotal(totalInstallments);
      setInstallmentNumber(Math.min(totalInstallments, paidSoFar + 1));
      setAmountMasked(presetAd.monthlyValue ? numberToMaskedBRL(presetAd.monthlyValue) : '');
    } else if (ads.length > 0) {
      const first = ads[0];
      const paidSoFar = paidCountByAdId.get(first.id) || 0;
      const totalInstallments = first.installmentsCount || 12;
      setSelectedAdId(first.id);
      setManualAdvertiserName(first.advertiserName);
      setManualAdSize(first.size);
      setInstallmentsTotal(totalInstallments);
      setInstallmentNumber(Math.min(totalInstallments, paidSoFar + 1));
      setAmountMasked(first.monthlyValue ? numberToMaskedBRL(first.monthlyValue) : '');
    } else {
      setSelectedAdId('manual');
      setManualAdvertiserName('');
      setManualAdSize('medio');
      setInstallmentsTotal(12);
      setInstallmentNumber(1);
      setAmountMasked('');
    }
    setModalOpen(true);
  };

  const handleSelectAdInModal = (adId: string) => {
    setSelectedAdId(adId);
    const found = ads.find((a) => a.id === adId);
    if (found) {
      const paidSoFar = paidCountByAdId.get(found.id) || 0;
      const totalInstallments = found.installmentsCount || 12;
      setManualAdvertiserName(found.advertiserName);
      setManualAdSize(found.size);
      setInstallmentsTotal(totalInstallments);
      setInstallmentNumber(Math.min(totalInstallments, paidSoFar + 1));
      setAmountMasked(found.monthlyValue ? numberToMaskedBRL(found.monthlyValue) : '');
    }
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseMaskedBRL(amountMasked);
    const advertiserName = manualAdvertiserName.trim();
    if (!advertiserName) {
      onNotify('error', 'Informe o nome do anunciante.');
      return;
    }
    if (amount <= 0) {
      onNotify('error', 'Informe um valor de parcela maior que zero.');
      return;
    }
    if (!isValidDateBR(dateBr)) {
      onNotify('error', 'Informe uma data válida no formato DD/MM/AAAA.');
      return;
    }

    setSavingPayment(true);
    try {
      const res = await api.adminCreateAdPayment({
        adId: selectedAdId === 'manual' ? '' : selectedAdId,
        advertiserName,
        adSize: manualAdSize,
        installmentNumber,
        installmentsTotal,
        dateBr,
        amount,
        paymentMethod,
        notes: notes.trim(),
      });
      setPayments((prev) => [res.payment, ...prev]);
      setModalOpen(false);
      onNotify('success', 'Parcela de anúncio registrada com divisão 90% / 10%!');
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao registrar parcela.');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDeletePayment = async (p: SiteAdPaymentRecord) => {
    try {
      await api.adminDeleteAdPayment(p.id);
      setPayments((prev) => prev.filter((item) => item.id !== p.id));
      onNotify('success', 'Parcela removida.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao remover parcela.');
    }
  };

  const handleConfirmSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettlement(true);
    try {
      const res = await api.adminCreateAdSettlement({
        monthKey,
        monthLabel,
        paymentsCount: summary.count,
        totalAmount: summary.totalAmount,
        damasTotal: summary.damasTotal,
        easyByzTotal: summary.easyByzTotal,
        notes: settlementNotes.trim(),
      });
      setSettlements((prev) => {
        const without = prev.filter((s) => s.monthKey !== monthKey);
        return [res.settlement, ...without].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
      });
      setSettlementModalOpen(false);
      setSettlementNotes('');
      onNotify('success', `Acerto mensal (${monthLabel}) marcado como pago!`);
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao salvar acerto.');
    } finally {
      setSavingSettlement(false);
    }
  };

  const handleDeleteSettlement = async (s: SiteAdSettlementRecord) => {
    try {
      await api.adminDeleteAdSettlement(s.id);
      setSettlements((prev) => prev.filter((item) => item.id !== s.id));
      onNotify('success', 'Registro de acerto removido.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao excluir acerto.');
    }
  };

  const handleCopyWhatsAppSummary = async () => {
    const periodTitle = viewAllMonths ? 'Todos os meses' : monthLabel;
    const lines = [
      `📊 *ACERTO DE ANÚNCIOS DO SITE — ${periodTitle}*`,
      `Regra de comissão: *90% Damas em movimento / 10% Easy Byz*`,
      '',
      `• Parcelas recebidas: *${summary.count}*`,
      `• Total recebido: *${formatBRL(summary.totalAmount)}*`,
      `• 💚 Damas em movimento (90%): *${formatBRL(summary.damasTotal)}*`,
      `• ✨ Easy Byz Creator (10%): *${formatBRL(summary.easyByzTotal)}*`,
    ];
    if (filteredPayments.length > 0) {
      lines.push('', '*Detalhamento:*');
      filteredPayments.forEach((p) => {
        lines.push(
          `- ${p.dateBr} | ${p.advertiserName} (${p.installmentNumber}/${p.installmentsTotal}) — ${formatBRL(p.amount)} (Damas: ${formatBRL(p.damasShare)} · Easy Byz: ${formatBRL(p.easyByzShare)})`
        );
      });
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('success', 'Resumo de acerto copiado para colar no WhatsApp!');
    } catch {
      onNotify('error', 'Não foi possível copiar automaticamente.');
    }
  };

  const previewAmount = parseMaskedBRL(amountMasked);
  const previewDamas = round2(previewAmount * 0.9);
  const previewEasyByz = round2(previewAmount - previewDamas);

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Seletor de Mês */}
      <div
        className="glass rounded-3xl p-5 sm:p-6 border flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{ borderColor: theme.primaryBorder }}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
              style={{ backgroundColor: 'rgba(37, 211, 102, 0.16)', color: '#25D366' }}
            >
              <Megaphone size={11} />
              Financeiro Separado · Anúncios do Site
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/30">
              <Lock size={10} />
              Uso interno · Oculto no /site
            </span>
          </div>
          <h2 className="font-serif font-bold text-xl sm:text-2xl">
            Acerto Mensal de Anunciantes (90% Damas / 10% Easy Byz)
          </h2>
          <p className="text-xs opacity-80">
            Controle exclusivo das mensalidades de 12 parcelas dos banners vendidos no /site, separado das assinaturas das membras.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center rounded-2xl border overflow-hidden"
            style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
          >
            <button
              type="button"
              onClick={goPrevMonth}
              className="p-2.5 hover:bg-white/10 cursor-pointer"
              aria-label="Mês anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewAllMonths(false)}
              className="px-3.5 py-2 text-xs font-extrabold tracking-wide min-w-[140px] text-center cursor-pointer"
              style={{ color: viewAllMonths ? undefined : theme.primary }}
            >
              {viewAllMonths ? 'Todos os meses' : monthLabel}
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              className="p-2.5 hover:bg-white/10 cursor-pointer"
              aria-label="Próximo mês"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setViewAllMonths((v) => !v)}
            className="px-3.5 py-2.5 rounded-2xl border text-xs font-bold cursor-pointer"
            style={
              viewAllMonths
                ? { borderColor: '#25D366', backgroundColor: 'rgba(37, 211, 102, 0.16)', color: '#25D366' }
                : { borderColor: theme.primaryBorder }
            }
          >
            {viewAllMonths ? 'Ver por mês' : 'Ver tudo'}
          </button>

          <button
            type="button"
            onClick={() => openPaymentModal()}
            className="px-4 py-2.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
            style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
          >
            <Plus size={15} />
            <span>Lançar Parcela</span>
          </button>
        </div>
      </div>

      {/* Cards KPI 90/10 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass rounded-3xl p-5 border space-y-1.5" style={{ borderColor: theme.primaryBorder }}>
          <div className="flex items-center justify-between text-xs opacity-75">
            <span className="font-bold uppercase tracking-wider">Recebido ({viewAllMonths ? 'Geral' : MONTHS_PT[selectedMonth]})</span>
            <Wallet size={16} />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl">{formatBRL(summary.totalAmount)}</p>
          <p className="text-[11px] opacity-75">
            {summary.count} {summary.count === 1 ? 'parcela registrada' : 'parcelas registradas'}
          </p>
        </div>

        <div
          className="glass rounded-3xl p-5 border space-y-1.5"
          style={{ borderColor: 'rgba(37, 211, 102, 0.45)', backgroundColor: 'rgba(37, 211, 102, 0.08)' }}
        >
          <div className="flex items-center justify-between text-xs text-emerald-400">
            <span className="font-extrabold uppercase tracking-wider">Comissão Damas (90%)</span>
            <Percent size={16} />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-emerald-400">
            {formatBRL(summary.damasTotal)}
          </p>
          <p className="text-[11px] opacity-80">Parte Damas em movimento no período</p>
        </div>

        <div
          className="glass rounded-3xl p-5 border space-y-1.5"
          style={{ borderColor: 'rgba(245, 158, 11, 0.45)', backgroundColor: 'rgba(245, 158, 11, 0.08)' }}
        >
          <div className="flex items-center justify-between text-xs text-amber-400">
            <span className="font-extrabold uppercase tracking-wider">Comissão Easy Byz (10%)</span>
            <Receipt size={16} />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl text-amber-300">
            {formatBRL(summary.easyByzTotal)}
          </p>
          <p className="text-[11px] opacity-80">Repasse mensal Easy Byz Creator</p>
        </div>

        <div className="glass rounded-3xl p-5 border space-y-1.5" style={{ borderColor: theme.primaryBorder }}>
          <div className="flex items-center justify-between text-xs opacity-75">
            <span className="font-bold uppercase tracking-wider">Previsão Mensal (12x)</span>
            <Calendar size={16} />
          </div>
          <p className="font-serif font-bold text-2xl sm:text-3xl">
            {formatBRL(summary.expectedMonthlyTotal)}
          </p>
          <p className="text-[11px] opacity-75">
            {summary.activeContractsCount}{' '}
            {summary.activeContractsCount === 1 ? 'anúncio ativo com valor' : 'anúncios ativos com valor'}
          </p>
        </div>
      </div>

      {/* Barra de Ação de Acerto do Mês */}
      {!viewAllMonths && (
        <div
          className="glass rounded-3xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            borderColor: currentMonthSettlement ? '#25D366' : theme.primaryBorder,
            backgroundColor: currentMonthSettlement ? 'rgba(37, 211, 102, 0.09)' : undefined,
          }}
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              {currentMonthSettlement ? (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              ) : (
                <Receipt size={18} className="text-amber-400 shrink-0" />
              )}
              <p className="text-sm font-bold">
                {currentMonthSettlement
                  ? `Acerto de ${monthLabel} já confirmado como pago`
                  : `Acerto mensal de ${monthLabel} pendente de confirmação`}
              </p>
            </div>
            <p className="text-xs opacity-80">
              Damas (90%): <strong>{formatBRL(summary.damasTotal)}</strong> · Easy Byz (10%):{' '}
              <strong>{formatBRL(summary.easyByzTotal)}</strong>
              {currentMonthSettlement && ` · Pago em ${formatDateTimeBR(currentMonthSettlement.paidAt)}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyWhatsAppSummary}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: theme.primaryBorder }}
            >
              <Copy size={13} />
              <span>Copiar Resumo WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSettlementNotes(currentMonthSettlement?.notes || '');
                setSettlementModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
            >
              <CheckCircle2 size={14} />
              <span>{currentMonthSettlement ? 'Atualizar Acerto' : 'Marcar Acerto Pago'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Contratos de Anunciantes (Planos 12x) */}
      <div className="glass rounded-3xl p-5 sm:p-6 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif font-bold text-lg">Contratos de Anunciantes (Planos 12x)</h3>
            <p className="text-xs opacity-75">
              Clique em <strong>+ Lançar Parcela</strong> no anunciante para registrar o recebimento do mês já com o valor acordado preenchido.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 size={24} className="animate-spin text-emerald-400" />
          </div>
        ) : ads.length === 0 ? (
          <p className="text-xs opacity-75 py-4">
            Nenhum anúncio cadastrado ainda em <strong>Site: Blog &amp; Anúncios</strong>. Cadastre um anunciante informando o valor mensal acordado para vê-lo aqui automaticamente.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ads.map((ad) => {
              const paidCount = paidCountByAdId.get(ad.id) || 0;
              const totalInstallments = ad.installmentsCount || 12;
              const monthlyVal = ad.monthlyValue || 0;
              const damasMonth = round2(monthlyVal * 0.9);
              const easyByzMonth = round2(monthlyVal - damasMonth);
              const pct = Math.min(100, Math.round((paidCount / totalInstallments) * 100));

              return (
                <div
                  key={ad.id}
                  className="rounded-2xl p-4 border space-y-3"
                  style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-white/10">
                          {SIZE_LABELS[ad.size] || ad.size}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                          style={{ backgroundColor: ad.active ? '#10b981' : '#6b7280' }}
                        >
                          {ad.active ? 'Ativo' : 'Pausado'}
                        </span>
                      </div>
                      <h4 className="font-serif font-bold text-base truncate">{ad.advertiserName}</h4>
                      <p className="text-[11px] opacity-75">
                        Vigência: {ad.startDateBr || 'Imediato'} → {ad.endDateBr || 'Sem limite'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPaymentModal(ad)}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider shrink-0 flex items-center gap-1 cursor-pointer"
                      style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
                    >
                      <Plus size={12} />
                      <span>Lançar</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span>
                      Mensalidade:{' '}
                      <strong>{monthlyVal > 0 ? formatBRL(monthlyVal) : 'Valor não definido'}</strong>
                    </span>
                    {monthlyVal > 0 && (
                      <span className="text-[11px] opacity-85">
                        Damas 90%: <strong className="text-emerald-400">{formatBRL(damasMonth)}</strong> · Easy Byz 10%:{' '}
                        <strong className="text-amber-300">{formatBRL(easyByzMonth)}</strong>
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="opacity-75">Parcelas recebidas</span>
                      <span className="font-bold">
                        {paidCount} / {totalInstallments} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: '#25D366' }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Parcelas Recebidas no Período */}
      <div className="glass rounded-3xl p-5 sm:p-6 border space-y-4" style={{ borderColor: theme.primaryBorder }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif font-bold text-lg">
              Parcelas Recebidas ({viewAllMonths ? 'Todos os meses' : monthLabel})
            </h3>
            <p className="text-xs opacity-75">
              Cada recebimento calcula automaticamente 90% Damas e 10% Easy Byz.
            </p>
          </div>
          {viewAllMonths && (
            <button
              type="button"
              onClick={handleCopyWhatsAppSummary}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: theme.primaryBorder }}
            >
              <Copy size={13} />
              <span>Copiar Resumo WhatsApp</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 size={24} className="animate-spin text-emerald-400" />
          </div>
        ) : filteredPayments.length === 0 ? (
          <p className="text-xs opacity-75 py-4 text-center">
            Nenhuma parcela de anúncio registrada neste período.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b opacity-75" style={{ borderColor: theme.primaryBorder }}>
                  <th className="py-2.5 pr-3 font-bold">Data</th>
                  <th className="py-2.5 px-3 font-bold">Anunciante</th>
                  <th className="py-2.5 px-3 font-bold">Parcela</th>
                  <th className="py-2.5 px-3 font-bold">Forma</th>
                  <th className="py-2.5 px-3 font-bold text-right">Valor</th>
                  <th className="py-2.5 px-3 font-bold text-right text-emerald-400">Damas (90%)</th>
                  <th className="py-2.5 px-3 font-bold text-right text-amber-300">Easy Byz (10%)</th>
                  <th className="py-2.5 pl-3 font-bold text-right">Ação</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    <td className="py-3 pr-3 font-mono whitespace-nowrap">{p.dateBr}</td>
                    <td className="py-3 px-3">
                      <div className="font-bold">{p.advertiserName}</div>
                      <div className="text-[10px] opacity-70">
                        {SIZE_LABELS[p.adSize] || p.adSize}
                        {p.notes ? ` · ${p.notes}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap font-bold">
                      {p.installmentNumber}/{p.installmentsTotal}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold whitespace-nowrap">
                      {formatBRL(p.amount)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-400 whitespace-nowrap">
                      {formatBRL(p.damasShare)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-amber-300 whitespace-nowrap">
                      {formatBRL(p.easyByzShare)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeletePayment(p)}
                        className="p-1.5 rounded-lg border border-red-400/40 text-red-400 hover:bg-red-500/10 cursor-pointer"
                        title="Excluir parcela"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Histórico de Acertos Mensais 90/10 */}
      {settlements.length > 0 && (
        <div className="glass rounded-3xl p-5 sm:p-6 border space-y-3" style={{ borderColor: theme.primaryBorder }}>
          <h3 className="font-serif font-bold text-lg">Histórico de Acertos Mensais (Anúncios 90/10)</h3>
          <div className="space-y-2">
            {settlements.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs"
                style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-400" />
                    <span className="font-bold">{s.monthLabel}</span>
                    <span className="opacity-70">({s.paymentsCount} parcelas)</span>
                  </div>
                  <p className="text-[11px] opacity-80">
                    Total: <strong>{formatBRL(s.totalAmount)}</strong> · Damas (90%):{' '}
                    <strong className="text-emerald-400">{formatBRL(s.damasTotal)}</strong> · Easy Byz (10%):{' '}
                    <strong className="text-amber-300">{formatBRL(s.easyByzTotal)}</strong>
                  </p>
                  {s.notes && <p className="text-[11px] opacity-70">Obs: {s.notes}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] opacity-70">{formatDateTimeBR(s.paidAt)}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSettlement(s)}
                    className="p-1.5 rounded-lg border border-red-400/40 text-red-400 cursor-pointer"
                    title="Remover registro de acerto"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: REGISTRAR PARCELA DE ANÚNCIO */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePayment}
            className="w-full max-w-lg rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: theme.modalBg,
              borderColor: theme.primaryBorder,
              color: theme.text,
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.primaryBorder }}>
              <h3 className="font-serif font-bold text-lg">Registrar Parcela de Anúncio</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl border cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                <X size={16} />
              </button>
            </div>

            {ads.length > 0 && (
              <div>
                <label className="block text-xs font-bold mb-1">Selecionar Anunciante Cadastrado</label>
                <select
                  value={selectedAdId}
                  onChange={(e) => handleSelectAdInModal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                >
                  {ads.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.advertiserName} ({SIZE_LABELS[a.size]})
                      {a.monthlyValue ? ` — ${formatBRL(a.monthlyValue)}/mês` : ''}
                    </option>
                  ))}
                  <option value="manual">+ Outro anunciante (digitar manualmente)</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Nome do Anunciante *</label>
                <input
                  type="text"
                  required
                  value={manualAdvertiserName}
                  onChange={(e) => setManualAdvertiserName(e.target.value)}
                  placeholder="Nome da marca anunciante"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Tamanho do Banner</label>
                <select
                  value={manualAdSize}
                  onChange={(e) => setManualAdSize(e.target.value as SiteAdSize)}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                >
                  <option value="pequeno">Pequeno (P)</option>
                  <option value="medio">Médio (M)</option>
                  <option value="grande">Grande (G)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Valor da Parcela (R$) *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={amountMasked}
                  onChange={(e) => setAmountMasked(maskCurrencyBRL(e.target.value))}
                  placeholder="R$ 0,00"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Parcela Nº</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={installmentNumber}
                  onChange={(e) => setInstallmentNumber(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Total Parcelas</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={installmentsTotal}
                  onChange={(e) => setInstallmentsTotal(Math.max(1, Number(e.target.value) || 12))}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono font-bold"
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
                <label className="block text-xs font-bold mb-1">Data do Recebimento *</label>
                <BrazilianDatePicker value={dateBr} onChange={setDateBr} theme={theme} required />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Forma de Pagamento</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodType)}
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.inputBorder,
                    color: theme.inputText,
                  }}
                >
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethodType[]).map((k) => (
                    <option key={k} value={k}>
                      {PAYMENT_METHOD_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Observações (opcional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Pix recebido pela conta Damas"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            {/* Prévia automática 90% / 10% */}
            <div
              className="p-3.5 rounded-2xl border grid grid-cols-2 gap-3 text-xs"
              style={{
                borderColor: 'rgba(37, 211, 102, 0.4)',
                backgroundColor: 'rgba(37, 211, 102, 0.08)',
              }}
            >
              <div>
                <span className="block opacity-75">Damas em movimento (90%)</span>
                <strong className="text-base text-emerald-400 font-mono">{formatBRL(previewDamas)}</strong>
              </div>
              <div>
                <span className="block opacity-75">Easy Byz Creator (10%)</span>
                <strong className="text-base text-amber-300 font-mono">{formatBRL(previewEasyByz)}</strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingPayment}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {savingPayment ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                <span>Salvar Parcela</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CONFIRMAR ACERTO MENSAL 90/10 */}
      {settlementModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmSettlement}
            className="w-full max-w-md rounded-3xl border p-5 sm:p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: theme.modalBg,
              borderColor: theme.primaryBorder,
              color: theme.text,
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: theme.primaryBorder }}>
              <h3 className="font-serif font-bold text-lg">Confirmar Acerto — {monthLabel}</h3>
              <button
                type="button"
                onClick={() => setSettlementModalOpen(false)}
                className="p-2 rounded-xl border cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5 text-xs p-3.5 rounded-2xl border" style={{ borderColor: theme.primaryBorder, backgroundColor: theme.primaryTint08 }}>
              <p>
                Parcelas recebidas: <strong>{summary.count}</strong>
              </p>
              <p>
                Total do mês: <strong>{formatBRL(summary.totalAmount)}</strong>
              </p>
              <p className="text-emerald-400 font-bold">
                Damas em movimento (90%): {formatBRL(summary.damasTotal)}
              </p>
              <p className="text-amber-300 font-bold">
                Easy Byz Creator (10%): {formatBRL(summary.easyByzTotal)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Observação do Acerto (opcional)</label>
              <input
                type="text"
                value={settlementNotes}
                onChange={(e) => setSettlementNotes(e.target.value)}
                placeholder="Ex: Pix enviado dia 05"
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.inputBorder,
                  color: theme.inputText,
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettlementModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingSettlement}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: '#25D366', color: '#0b1c12' }}
              >
                {savingSettlement ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                <span>Confirmar Acerto Pago</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
