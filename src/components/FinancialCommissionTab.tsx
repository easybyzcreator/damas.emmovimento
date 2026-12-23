import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Copy,
  Download,
  Save,
  Loader2,
  Search,
  Wallet,
  Receipt,
  Calendar,
  X,
  Percent,
  SlidersHorizontal,
  Megaphone,
} from 'lucide-react';
import {
  CommissionPayoutRecord,
  CommunitySettings,
  FinancialPayment,
  MemberRecord,
  PaymentMethodType,
} from '../types';
import { BrandTheme } from '../utils/brandTheme';
import {
  formatDateBR,
  formatDateTimeBR,
  getTodayBrParts,
  isValidDateBR,
  maskCurrencyBRL,
  normalizeSearchText,
} from '../utils/brDate';
import { api } from '../services/apiClient';
import { BrazilianDatePicker } from './BrazilianDatePicker';
import { SiteAdsFinanceSection } from './SiteAdsFinanceSection';

interface FinancialCommissionTabProps {
  theme: BrandTheme;
  settings: CommunitySettings;
  members: MemberRecord[];
  payments: FinancialPayment[];
  onRefresh: () => Promise<void>;
  onUpdateSettingsLocal: (patch: Partial<CommunitySettings>) => void;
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

function parseDateBrToComparable(dateBr: string): number | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((dateBr || '').trim());
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  if (!isValidDateBR(dateBr)) return null;
  return y * 10000 + mo * 100 + d;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Given a payout month (year, monthIndex 0..11) for payout on day 25:
 * Cycle runs from day 24 of the previous month through day 24 of the current month.
 */
function buildCycleWindow(year: number, monthIndex: number) {
  let prevYear = year;
  let prevMonth = monthIndex - 1;
  if (prevMonth < 0) {
    prevMonth = 11;
    prevYear -= 1;
  }
  const startDateBr = `24/${pad2(prevMonth + 1)}/${prevYear}`;
  const endDateBr = `24/${pad2(monthIndex + 1)}/${year}`;
  const payoutDateBr = `25/${pad2(monthIndex + 1)}/${year}`;
  const cycleKey = `${year}-${pad2(monthIndex + 1)}`;
  const label = `${MONTHS_PT[monthIndex]}/${year}`;
  return {
    cycleKey,
    label,
    startDateBr,
    endDateBr,
    payoutDateBr,
  };
}

export const FinancialCommissionTab: React.FC<FinancialCommissionTabProps> = ({
  theme,
  settings,
  members,
  payments,
  onRefresh,
  onUpdateSettingsLocal,
  onNotify,
}) => {
  const today = getTodayBrParts();
  // Default cycle: if today is <= 25, show current month's payout on day 25; if >= 26, show next month's cycle
  const initialCycle = useMemo(() => {
    let y = today.year;
    let m = today.month;
    if (today.day > 25) {
      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
    }
    return { year: y, month: m };
  }, [today.day, today.month, today.year]);

  const [cycleYear, setCycleYear] = useState(initialCycle.year);
  const [cycleMonth, setCycleMonth] = useState(initialCycle.month);
  const [filterMode, setFilterMode] = useState<'cycle' | 'custom' | 'all'>('cycle');
  const [customStartBr, setCustomStartBr] = useState(
    buildCycleWindow(initialCycle.year, initialCycle.month).startDateBr
  );
  const [customEndBr, setCustomEndBr] = useState(
    buildCycleWindow(initialCycle.year, initialCycle.month).endDateBr
  );
  const [searchTerm, setSearchTerm] = useState('');

  // Commission & Asaas fee settings
  const [commissionRateStr, setCommissionRateStr] = useState(
    String(settings.commissionRate ?? 10).replace('.', ',')
  );
  const [asaasFee1Str, setAsaasFee1Str] = useState(
    numberToMaskedBRL(settings.asaasFee1 ?? 1.99)
  );
  const [asaasFee2Str, setAsaasFee2Str] = useState(
    numberToMaskedBRL(settings.asaasFee2 ?? 0.99)
  );
  const [beneficiary, setBeneficiary] = useState(settings.commissionBeneficiary || '');
  const [pixKey, setPixKey] = useState(settings.commissionPixKey || '');
  const [savingConfig, setSavingConfig] = useState(false);
  const [showConfigPanel, setShowConfigPanel] = useState(false);

  // Sync local config inputs when settings change from Firestore
  useEffect(() => {
    setCommissionRateStr(String(settings.commissionRate ?? 10).replace('.', ','));
    setAsaasFee1Str(numberToMaskedBRL(settings.asaasFee1 ?? 1.99));
    setAsaasFee2Str(numberToMaskedBRL(settings.asaasFee2 ?? 0.99));
    setBeneficiary(settings.commissionBeneficiary || '');
    setPixKey(settings.commissionPixKey || '');
  }, [
    settings.commissionRate,
    settings.asaasFee1,
    settings.asaasFee2,
    settings.commissionBeneficiary,
    settings.commissionPixKey,
  ]);

  // Sub-aba do Financeiro: Assinaturas das Membras vs Anúncios do Site (90% / 10%)
  const [financeTab, setFinanceTab] = useState<'subscriptions' | 'ads'>('subscriptions');

  // Payment create/edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<FinancialPayment | null>(null);
  const [formMemberId, setFormMemberId] = useState('');
  const [formDateBr, setFormDateBr] = useState(formatDateBR(Date.now()));
  const [formGrossStr, setFormGrossStr] = useState(
    numberToMaskedBRL(settings.asaasMonthlyPrice ?? 49.9)
  );
  const [formFee1Str, setFormFee1Str] = useState(numberToMaskedBRL(settings.asaasFee1 ?? 1.99));
  const [formFee2Str, setFormFee2Str] = useState(numberToMaskedBRL(settings.asaasFee2 ?? 0.99));
  const [formMethod, setFormMethod] = useState<PaymentMethodType>('pix');
  const [formNotes, setFormNotes] = useState('');
  const [formMarkPaid, setFormMarkPaid] = useState(true);
  const [savingPayment, setSavingPayment] = useState(false);
  const [settlingCycle, setSettlingCycle] = useState(false);
  const [confirmDeletePaymentId, setConfirmDeletePaymentId] = useState<string | null>(null);
  const [confirmDeletePayoutId, setConfirmDeletePayoutId] = useState<string | null>(null);

  const parsedCommissionRate = useMemo(() => {
    const cleaned = commissionRateStr.replace(',', '.').replace(/[^0-9.]/g, '');
    const n = parseFloat(cleaned);
    if (!Number.isFinite(n)) return 0;
    return Math.min(100, Math.max(0, round2(n)));
  }, [commissionRateStr]);

  const defaultFee1 = useMemo(() => parseMaskedBRL(asaasFee1Str), [asaasFee1Str]);
  const defaultFee2 = useMemo(() => parseMaskedBRL(asaasFee2Str), [asaasFee2Str]);

  const activeCycle = useMemo(
    () => buildCycleWindow(cycleYear, cycleMonth),
    [cycleYear, cycleMonth]
  );

  const effectiveStartBr = filterMode === 'custom' ? customStartBr : activeCycle.startDateBr;
  const effectiveEndBr = filterMode === 'custom' ? customEndBr : activeCycle.endDateBr;

  const filteredPayments = useMemo(() => {
    const startCmp = parseDateBrToComparable(effectiveStartBr);
    const endCmp = parseDateBrToComparable(effectiveEndBr);
    const q = normalizeSearchText(searchTerm);

    return payments
      .filter((p) => {
        if (filterMode !== 'all') {
          const cmp = parseDateBrToComparable(p.dateBr);
          if (cmp === null) return false;
          if (startCmp !== null && cmp < startCmp) return false;
          if (endCmp !== null && cmp > endCmp) return false;
        }
        if (q) {
          const hay = normalizeSearchText(
            `${p.memberName} ${p.brandName} ${p.dateBr} ${p.notes || ''} ${p.paymentMethod}`
          );
          return hay.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        const cmpA = parseDateBrToComparable(a.dateBr) || 0;
        const cmpB = parseDateBrToComparable(b.dateBr) || 0;
        if (cmpB !== cmpA) return cmpB - cmpA;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [payments, filterMode, effectiveStartBr, effectiveEndBr, searchTerm]);

  const totals = useMemo(() => {
    let grossTotal = 0;
    let fee1Total = 0;
    let fee2Total = 0;
    let netTotal = 0;

    for (const p of filteredPayments) {
      const g = Number(p.grossAmount) || 0;
      const f1 = Number(p.asaasFee1 ?? 1.99);
      const f2 = Number(p.asaasFee2 ?? 0.99);
      const net = Math.max(0, round2(g - f1 - f2));
      grossTotal = round2(grossTotal + g);
      fee1Total = round2(fee1Total + f1);
      fee2Total = round2(fee2Total + f2);
      netTotal = round2(netTotal + net);
    }

    const feesTotal = round2(fee1Total + fee2Total);
    const commissionAmount = round2((netTotal * parsedCommissionRate) / 100);
    return {
      count: filteredPayments.length,
      grossTotal,
      fee1Total,
      fee2Total,
      feesTotal,
      netTotal,
      commissionAmount,
    };
  }, [filteredPayments, parsedCommissionRate]);

  const commissionPayouts: CommissionPayoutRecord[] = Array.isArray(settings.commissionPayouts)
    ? settings.commissionPayouts
    : [];

  const currentCyclePayout =
    filterMode === 'cycle'
      ? commissionPayouts.find((cp) => cp.cycleKey === activeCycle.cycleKey) || null
      : null;

  const shiftCycle = (delta: number) => {
    let nextM = cycleMonth + delta;
    let nextY = cycleYear;
    while (nextM < 0) {
      nextM += 12;
      nextY -= 1;
    }
    while (nextM > 11) {
      nextM -= 12;
      nextY += 1;
    }
    setCycleYear(nextY);
    setCycleMonth(nextM);
    setFilterMode('cycle');
  };

  const openNewPaymentModal = () => {
    setEditingPayment(null);
    setFormMemberId(members[0]?.id || '');
    setFormDateBr(formatDateBR(Date.now()));
    setFormGrossStr(numberToMaskedBRL(settings.asaasMonthlyPrice ?? 49.9));
    setFormFee1Str(numberToMaskedBRL(defaultFee1));
    setFormFee2Str(numberToMaskedBRL(defaultFee2));
    setFormMethod('pix');
    setFormNotes('');
    setFormMarkPaid(true);
    setModalOpen(true);
  };

  const openEditPaymentModal = (p: FinancialPayment) => {
    setEditingPayment(p);
    setFormMemberId(p.memberId);
    setFormDateBr(p.dateBr);
    setFormGrossStr(numberToMaskedBRL(p.grossAmount));
    setFormFee1Str(numberToMaskedBRL(p.asaasFee1 ?? 1.99));
    setFormFee2Str(numberToMaskedBRL(p.asaasFee2 ?? 0.99));
    setFormMethod(p.paymentMethod || 'pix');
    setFormNotes(p.notes || '');
    setFormMarkPaid(false);
    setModalOpen(true);
  };

  const formGrossVal = parseMaskedBRL(formGrossStr);
  const formFee1Val = parseMaskedBRL(formFee1Str);
  const formFee2Val = parseMaskedBRL(formFee2Str);
  const formNetVal = round2(Math.max(0, formGrossVal - formFee1Val - formFee2Val));
  const formCommissionPreview = round2((formNetVal * parsedCommissionRate) / 100);

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formMemberId) {
      onNotify('error', 'Selecione a membra que efetuou o pagamento.');
      return;
    }
    if (!isValidDateBR(formDateBr)) {
      onNotify('error', 'Informe uma data válida no formato DD/MM/AAAA.');
      return;
    }
    if (formGrossVal <= 0) {
      onNotify('error', 'Informe o valor bruto recebido maior que zero.');
      return;
    }
    setSavingPayment(true);
    try {
      if (editingPayment) {
        await api.adminUpdatePayment(editingPayment.memberId, editingPayment.id, {
          dateBr: formDateBr,
          grossAmount: formGrossVal,
          asaasFee1: formFee1Val,
          asaasFee2: formFee2Val,
          paymentMethod: formMethod,
          notes: formNotes,
        });
        onNotify('success', 'Lançamento atualizado com sucesso!');
      } else {
        await api.adminCreatePayment({
          memberId: formMemberId,
          dateBr: formDateBr,
          grossAmount: formGrossVal,
          asaasFee1: formFee1Val,
          asaasFee2: formFee2Val,
          paymentMethod: formMethod,
          notes: formNotes,
          markMemberPaid: formMarkPaid,
        });
        onNotify('success', 'Recebimento registrado com sucesso!');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao salvar recebimento.');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDeletePayment = async (p: FinancialPayment) => {
    try {
      await api.adminDeletePayment(p.memberId, p.id);
      setConfirmDeletePaymentId(null);
      onNotify('success', 'Lançamento removido.');
      await onRefresh();
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao remover lançamento.');
    }
  };

  const handleSaveFinancialConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await api.adminSaveFinancialConfig({
        commissionRate: parsedCommissionRate,
        asaasFee1: defaultFee1,
        asaasFee2: defaultFee2,
        commissionBeneficiary: beneficiary.trim(),
        commissionPixKey: pixKey.trim(),
      });
      onUpdateSettingsLocal(res.config);
      onNotify('success', 'Taxas Asaas e percentual de comissão salvos!');
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao salvar parâmetros financeiros.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRecordCyclePayout = async () => {
    if (totals.count === 0) {
      onNotify('error', 'Não há parcelas recebidas neste período para fechar comissão.');
      return;
    }
    setSettlingCycle(true);
    try {
      const res = await api.adminRecordCommissionPayout({
        cycleKey:
          filterMode === 'cycle'
            ? activeCycle.cycleKey
            : `${effectiveStartBr.replace(/\//g, '-')}_${effectiveEndBr.replace(/\//g, '-')}`,
        startDateBr: filterMode === 'all' ? 'Todos' : effectiveStartBr,
        endDateBr: filterMode === 'all' ? 'Todos' : effectiveEndBr,
        payoutDateBr:
          filterMode === 'cycle' ? activeCycle.payoutDateBr : formatDateBR(Date.now()),
        installmentsCount: totals.count,
        grossTotal: totals.grossTotal,
        feesTotal: totals.feesTotal,
        netTotal: totals.netTotal,
        commissionRate: parsedCommissionRate,
        commissionAmount: totals.commissionAmount,
        notes: beneficiary ? `Pago para ${beneficiary}` : '',
      });
      onUpdateSettingsLocal({ commissionPayouts: res.commissionPayouts });
      onNotify('success', 'Pagamento da comissão registrado no histórico!');
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao registrar fechamento da comissão.');
    } finally {
      setSettlingCycle(false);
    }
  };

  const handleDeletePayout = async (payout: CommissionPayoutRecord) => {
    try {
      const res = await api.adminDeleteCommissionPayout(payout.id);
      setConfirmDeletePayoutId(null);
      onUpdateSettingsLocal({ commissionPayouts: res.commissionPayouts });
      onNotify('success', 'Registro de pagamento estornado.');
    } catch (err: any) {
      onNotify('error', err?.message || 'Erro ao estornar pagamento.');
    }
  };

  const handleCopySummary = async () => {
    const periodLabel =
      filterMode === 'all'
        ? 'Todos os períodos'
        : `${effectiveStartBr} até ${effectiveEndBr}`;
    const payoutDayLabel =
      filterMode === 'cycle' ? activeCycle.payoutDateBr : formatDateBR(Date.now());
    const lines = [
      `*Fechamento de Comissão - ${settings.brandName || 'Damas em movimento'}*`,
      `Período apurado: ${periodLabel}`,
      `Data de pagamento: ${payoutDayLabel}`,
      '',
      `Parcelas recebidas: ${totals.count}`,
      `Total Bruto recebido: ${formatBRL(totals.grossTotal)}`,
      `Taxas Asaas descontadas (${formatBRL(defaultFee1)} + ${formatBRL(defaultFee2)}/parcela): - ${formatBRL(totals.feesTotal)}`,
      `Base Líquida: ${formatBRL(totals.netTotal)}`,
      `Comissão (${parsedCommissionRate}%): *${formatBRL(totals.commissionAmount)}*`,
    ];
    if (beneficiary) lines.push(`Beneficiário(a): ${beneficiary}`);
    if (pixKey) lines.push(`Chave Pix: ${pixKey}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      onNotify('success', 'Resumo de comissão copiado! Pronto para colar no WhatsApp.');
    } catch {
      onNotify('error', 'Não foi possível copiar automaticamente.');
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Data',
      'Membra',
      'Marca',
      'Forma',
      'Origem',
      'Valor Bruto',
      'Taxa Asaas 1',
      'Taxa Asaas 2',
      'Total Taxas',
      'Valor Liquido',
      `Comissao (${parsedCommissionRate}%)`,
      'Observacoes',
    ];
    const rows = filteredPayments.map((p) => {
      const f1 = Number(p.asaasFee1 ?? 1.99);
      const f2 = Number(p.asaasFee2 ?? 0.99);
      const net = Math.max(0, round2(p.grossAmount - f1 - f2));
      const comm = round2((net * parsedCommissionRate) / 100);
      return [
        p.dateBr,
        p.memberName,
        p.brandName,
        PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod,
        p.source === 'asaas' ? 'Asaas' : 'Manual',
        p.grossAmount.toFixed(2).replace('.', ','),
        f1.toFixed(2).replace('.', ','),
        f2.toFixed(2).replace('.', ','),
        round2(f1 + f2)
          .toFixed(2)
          .replace('.', ','),
        net.toFixed(2).replace('.', ','),
        comm.toFixed(2).replace('.', ','),
        (p.notes || '').replace(/[\r\n;]+/g, ' '),
      ];
    });
    const safeCsvCell = (raw: unknown) => {
      const str = String(raw ?? '');
      const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${neutralized.replace(/"/g, '""')}"`;
    };
    const csvContent =
      '\uFEFF' + [header, ...rows].map((r) => r.map(safeCsvCell).join(';')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comissao-${activeCycle.cycleKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Planilha CSV exportada!');
  };

  return (
    <div className="space-y-6">
      {/* Sub-abas separadas do Financeiro */}
      <div
        className="glass rounded-3xl p-2 border inline-flex flex-wrap items-center gap-2"
        style={{ borderColor: theme.primaryBorder }}
      >
        <button
          type="button"
          onClick={() => setFinanceTab('subscriptions')}
          className="px-4 py-2.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
          style={
            financeTab === 'subscriptions'
              ? { backgroundColor: theme.buttonBg, color: theme.buttonContrast }
              : { color: theme.text }
          }
        >
          <Wallet size={15} />
          <span>Assinaturas das Membras</span>
        </button>
        <button
          type="button"
          onClick={() => setFinanceTab('ads')}
          className="px-4 py-2.5 rounded-2xl text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
          style={
            financeTab === 'ads'
              ? { backgroundColor: '#25D366', color: '#0b1c12' }
              : { color: theme.text }
          }
        >
          <Megaphone size={15} />
          <span>Anúncios do Site (90% / 10%)</span>
        </button>
      </div>

      {financeTab === 'ads' ? (
        <SiteAdsFinanceSection theme={theme} onNotify={onNotify} />
      ) : (
      <>
      {/* Cycle Navigation & Filter Bar */}
      <div className="glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: theme.primary }}>
              Ciclo de Fechamento · Dia 24 a Dia 24
            </p>
            <h2 className="text-xl font-serif font-bold mt-0.5">
              Apuração para Pagamento no Dia 25
            </h2>
            <p className="text-xs opacity-75 mt-1">
              Cada parcela recebida desconta automaticamente as taxas do Asaas ({formatBRL(defaultFee1)} + {formatBRL(defaultFee2)} = {formatBRL(round2(defaultFee1 + defaultFee2))}) antes do cálculo da comissão.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowConfigPanel((v) => !v)}
              className="px-3.5 py-2.5 rounded-2xl text-xs font-bold border flex items-center gap-2 cursor-pointer transition-all"
              style={{ borderColor: theme.primaryBorderStrong }}
            >
              <SlidersHorizontal size={14} />
              <span>Taxas &amp; % Comissão ({parsedCommissionRate}%)</span>
            </button>
            <button
              type="button"
              onClick={openNewPaymentModal}
              className="px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              <Plus size={15} />
              <span>Registrar Recebimento</span>
            </button>
          </div>
        </div>

        {/* Filter Mode Pills + Cycle Arrows */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: theme.primaryBorder }}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterMode('cycle')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
              style={
                filterMode === 'cycle'
                  ? {
                      backgroundColor: theme.buttonBg,
                      color: theme.buttonContrast,
                      borderColor: theme.buttonBg,
                    }
                  : { borderColor: theme.primaryBorder }
              }
            >
              Ciclo Dia 24 → 24
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('custom')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
              style={
                filterMode === 'custom'
                  ? {
                      backgroundColor: theme.buttonBg,
                      color: theme.buttonContrast,
                      borderColor: theme.buttonBg,
                    }
                  : { borderColor: theme.primaryBorder }
              }
            >
              Período Personalizado
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-all"
              style={
                filterMode === 'all'
                  ? {
                      backgroundColor: theme.buttonBg,
                      color: theme.buttonContrast,
                      borderColor: theme.buttonBg,
                    }
                  : { borderColor: theme.primaryBorder }
              }
            >
              Todos ({payments.length})
            </button>
          </div>

          {filterMode === 'cycle' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftCycle(-1)}
                className="p-2 rounded-xl border cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
                title="Ciclo anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <div
                className="px-4 py-2 rounded-xl border text-center min-w-[235px]"
                style={{
                  backgroundColor: theme.primaryTint08,
                  borderColor: theme.primaryBorderStrong,
                }}
              >
                <p className="text-xs font-bold">
                  {activeCycle.startDateBr} até {activeCycle.endDateBr}
                </p>
                <p className="text-[11px] opacity-80">
                  Pagamento dia <strong>{activeCycle.payoutDateBr}</strong> · {activeCycle.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => shiftCycle(1)}
                className="p-2 rounded-xl border cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
                title="Próximo ciclo"
              >
                <ChevronRight size={16} />
              </button>
              {(cycleYear !== initialCycle.year || cycleMonth !== initialCycle.month) && (
                <button
                  type="button"
                  onClick={() => {
                    setCycleYear(initialCycle.year);
                    setCycleMonth(initialCycle.month);
                  }}
                  className="px-3 py-2 rounded-xl text-[11px] font-bold border cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  Ciclo Atual
                </button>
              )}
            </div>
          )}

          {filterMode === 'custom' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full md:w-auto">
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 mb-1 block">
                  De (DD/MM/AAAA)
                </label>
                <BrazilianDatePicker
                  value={customStartBr}
                  onChange={setCustomStartBr}
                  theme={theme}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 mb-1 block">
                  Até (DD/MM/AAAA)
                </label>
                <BrazilianDatePicker
                  value={customEndBr}
                  onChange={setCustomEndBr}
                  theme={theme}
                />
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Taxas & Comissão Config Panel */}
        {showConfigPanel && (
          <div
            className="rounded-2xl border p-4 sm:p-5 space-y-4 mt-2"
            style={{
              backgroundColor: theme.primaryTint08,
              borderColor: theme.primaryBorderStrong,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif font-bold text-sm flex items-center gap-2">
                <Percent size={15} style={{ color: theme.primary }} />
                <span>Parâmetros de Taxas Asaas &amp; Comissão</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowConfigPanel(false)}
                className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="text-xs font-bold mb-1 block">% de Comissão</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={commissionRateStr}
                  onChange={(e) => setCommissionRateStr(e.target.value)}
                  placeholder="Ex: 10"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm"
                  style={{ borderColor: theme.primaryBorder }}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block">Taxa Asaas 1 (fixa)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={asaasFee1Str}
                  onChange={(e) => setAsaasFee1Str(maskCurrencyBRL(e.target.value))}
                  placeholder="R$ 1,99"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm"
                  style={{ borderColor: theme.primaryBorder }}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block">Taxa Asaas 2 (notificação)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={asaasFee2Str}
                  onChange={(e) => setAsaasFee2Str(maskCurrencyBRL(e.target.value))}
                  placeholder="R$ 0,99"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm"
                  style={{ borderColor: theme.primaryBorder }}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block">Quem recebe a comissão</label>
                <input
                  type="text"
                  value={beneficiary}
                  onChange={(e) => setBeneficiary(e.target.value)}
                  placeholder="Nome do beneficiário"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm"
                  style={{ borderColor: theme.primaryBorder }}
                />
              </div>
              <div>
                <label className="text-xs font-bold mb-1 block">Chave Pix (opcional)</label>
                <input
                  type="text"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="CPF, e-mail ou celular"
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-transparent text-sm"
                  style={{ borderColor: theme.primaryBorder }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs opacity-80">
                Desconto padrão por parcela:{' '}
                <strong>
                  {formatBRL(defaultFee1)} + {formatBRL(defaultFee2)} ={' '}
                  {formatBRL(round2(defaultFee1 + defaultFee2))}
                </strong>
              </p>
              <button
                type="button"
                disabled={savingConfig}
                onClick={handleSaveFinancialConfig}
                className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
              >
                {savingConfig ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                <span>Salvar Parâmetros</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 4 High-Contrast KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass rounded-3xl p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
              Total Bruto Recebido
            </span>
            <Receipt size={16} style={{ color: theme.primary }} />
          </div>
          <p className="text-2xl font-serif font-bold">{formatBRL(totals.grossTotal)}</p>
          <p className="text-xs opacity-75">
            {totals.count} {totals.count === 1 ? 'parcela recebida' : 'parcelas recebidas'} no período
          </p>
        </div>

        <div className="glass rounded-3xl p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
              Taxas Asaas Descontadas
            </span>
            <span className="text-[11px] font-bold text-rose-400">
              {formatBRL(defaultFee1)} + {formatBRL(defaultFee2)}
            </span>
          </div>
          <p className="text-2xl font-serif font-bold text-rose-400">
            - {formatBRL(totals.feesTotal)}
          </p>
          <p className="text-xs opacity-75">
            Taxa 1: {formatBRL(totals.fee1Total)} · Taxa 2: {formatBRL(totals.fee2Total)}
          </p>
        </div>

        <div className="glass rounded-3xl p-5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
              Base Líquida (pós-taxas)
            </span>
            <Wallet size={16} style={{ color: theme.details }} />
          </div>
          <p className="text-2xl font-serif font-bold">{formatBRL(totals.netTotal)}</p>
          <p className="text-xs opacity-75">
            Bruto menos taxas de todas as parcelas
          </p>
        </div>

        <div
          className="glass rounded-3xl p-5 space-y-1.5 border-2"
          style={{ borderColor: currentCyclePayout ? '#10b981' : theme.primary }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              Comissão ({parsedCommissionRate}%)
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
              style={
                currentCyclePayout
                  ? { backgroundColor: '#10b981', color: '#ffffff' }
                  : { backgroundColor: theme.buttonBg, color: theme.buttonContrast }
              }
            >
              {currentCyclePayout ? 'PAGO' : filterMode === 'cycle' ? 'DIA 25' : 'PERÍODO'}
            </span>
          </div>
          <p className="text-2xl font-serif font-bold" style={{ color: theme.primary }}>
            {formatBRL(totals.commissionAmount)}
          </p>
          <p className="text-xs opacity-80">
            {filterMode === 'cycle'
              ? `Pagar em ${activeCycle.payoutDateBr}`
              : 'Sobre o líquido filtrado'}
          </p>
        </div>
      </div>

      {/* Quick Action Bar: Mark Cycle Paid, Copy WhatsApp, Export CSV */}
      <div className="glass rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs space-y-0.5">
          {currentCyclePayout ? (
            <p className="font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 size={15} />
              <span>
                Ciclo {activeCycle.startDateBr} a {activeCycle.endDateBr} marcado como pago em{' '}
                {formatDateTimeBR(currentCyclePayout.paidAt)} ({formatBRL(currentCyclePayout.commissionAmount)}).
              </span>
            </p>
          ) : (
            <p className="opacity-85">
              {beneficiary ? (
                <>
                  Beneficiário(a): <strong>{beneficiary}</strong>
                  {pixKey ? ` · Pix: ${pixKey}` : ''}
                </>
              ) : (
                'Confira as parcelas abaixo e clique em "Registrar Pagamento da Comissão" quando efetuar o repasse no dia 25.'
              )}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer"
            style={{ borderColor: theme.primaryBorderStrong }}
          >
            <Copy size={13} />
            <span>Copiar Resumo WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredPayments.length === 0}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{ borderColor: theme.primaryBorderStrong }}
          >
            <Download size={13} />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            disabled={settlingCycle || totals.count === 0}
            onClick={handleRecordCyclePayout}
            className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: '#10b981', color: '#ffffff' }}
          >
            {settlingCycle ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <CheckCircle2 size={13} />
            )}
            <span>
              {currentCyclePayout ? 'Atualizar Pagamento Dia 25' : 'Marcar Comissão como Paga'}
            </span>
          </button>
        </div>
      </div>

      {/* Received Installments Table / List */}
      <div className="glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif font-bold text-lg">
              Parcelas Recebidas no Período ({filteredPayments.length})
            </h3>
            <p className="text-xs opacity-70">
              {filterMode === 'all'
                ? 'Mostrando todo o histórico de recebimentos registrados.'
                : `Filtrado de ${effectiveStartBr} até ${effectiveEndBr} (inclusive).`}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar membra, marca, data..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border bg-transparent text-xs outline-none"
              style={{ borderColor: theme.primaryBorder }}
            />
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center space-y-3"
            style={{ borderColor: theme.primaryBorder }}
          >
            <Calendar size={28} className="mx-auto opacity-50" />
            <p className="text-sm font-semibold">
              Nenhuma parcela registrada neste período ({effectiveStartBr} a {effectiveEndBr}).
            </p>
            <p className="text-xs opacity-70 max-w-md mx-auto">
              Clique em <strong>Registrar Recebimento</strong> para lançar manualmente uma mensalidade recebida. Quando o webhook do Asaas estiver ativo, os pagamentos confirmados também entram aqui automaticamente.
            </p>
            <button
              type="button"
              onClick={openNewPaymentModal}
              className="px-4 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
              style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
            >
              <Plus size={14} />
              <span>Registrar Primeiro Recebimento</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredPayments.map((p) => {
              const f1 = Number(p.asaasFee1 ?? 1.99);
              const f2 = Number(p.asaasFee2 ?? 0.99);
              const totalFees = round2(f1 + f2);
              const net = Math.max(0, round2(p.grossAmount - totalFees));
              const comm = round2((net * parsedCommissionRate) / 100);
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                        style={{
                          backgroundColor: theme.primaryTint18,
                          color: theme.text,
                          border: `1px solid ${theme.primaryBorderStrong}`,
                        }}
                      >
                        {p.dateBr}
                      </span>
                      <p className="font-serif font-bold text-sm truncate">{p.memberName}</p>
                      {p.brandName && p.brandName !== p.memberName && (
                        <span className="text-xs opacity-70 truncate">· {p.brandName}</span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border opacity-80" style={{ borderColor: theme.primaryBorder }}>
                        {PAYMENT_METHOD_LABELS[p.paymentMethod] || p.paymentMethod}
                      </span>
                      {p.source === 'asaas' && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                          style={{ backgroundColor: '#10b981', color: '#ffffff' }}
                        >
                          Asaas Auto
                        </span>
                      )}
                    </div>
                    {p.notes && <p className="text-xs opacity-70">{p.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 justify-between lg:justify-end">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="block text-[10px] opacity-65">Bruto</span>
                        <strong>{formatBRL(p.grossAmount)}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] opacity-65">Taxas Asaas</span>
                        <strong className="text-rose-400">-{formatBRL(totalFees)}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] opacity-65">Líquido</span>
                        <strong>{formatBRL(net)}</strong>
                      </div>
                      <div>
                        <span className="block text-[10px] opacity-65">
                          Comissão ({parsedCommissionRate}%)
                        </span>
                        <strong style={{ color: theme.primary }}>{formatBRL(comm)}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditPaymentModal(p)}
                        className="p-2 rounded-xl border cursor-pointer"
                        style={{ borderColor: theme.primaryBorder }}
                        title="Editar lançamento"
                      >
                        <Edit3 size={14} />
                      </button>
                      {confirmDeletePaymentId === p.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeletePayment(p)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePaymentId(null)}
                            className="px-2 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer"
                            style={{ borderColor: theme.primaryBorder }}
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePaymentId(p.id)}
                          className="p-2 rounded-xl border border-rose-500/40 text-rose-400 cursor-pointer"
                          title="Excluir lançamento"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Paid Commissions History */}
      {commissionPayouts.length > 0 && (
        <div className="glass rounded-3xl p-5 sm:p-6 space-y-3">
          <h3 className="font-serif font-bold text-base">
            Histórico de Comissões Pagas ({commissionPayouts.length})
          </h3>
          <div className="space-y-2.5">
            {commissionPayouts.map((cp) => (
              <div
                key={cp.id}
                className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ borderColor: theme.primaryBorder }}
              >
                <div className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                      style={{ backgroundColor: '#10b981', color: '#ffffff' }}
                    >
                      PAGO
                    </span>
                    <strong className="text-sm">
                      Ciclo {cp.startDateBr} até {cp.endDateBr}
                    </strong>
                    <span className="opacity-70">· Repasse dia {cp.payoutDateBr}</span>
                  </div>
                  <p className="opacity-75">
                    {cp.installmentsCount} parcelas · Bruto {formatBRL(cp.grossTotal)} · Taxas -
                    {formatBRL(cp.feesTotal)} · Líquido {formatBRL(cp.netTotal)} · Registrado em{' '}
                    {formatDateTimeBR(cp.paidAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="block text-[10px] opacity-70">
                      Comissão ({cp.commissionRate}%)
                    </span>
                    <strong className="text-base text-emerald-400">
                      {formatBRL(cp.commissionAmount)}
                    </strong>
                  </div>
                  {confirmDeletePayoutId === cp.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDeletePayout(cp)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Estornar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePayoutId(null)}
                        className="px-2 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer"
                        style={{ borderColor: theme.primaryBorder }}
                      >
                        Não
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePayoutId(cp.id)}
                      className="p-2 rounded-xl border border-rose-500/40 text-rose-400 cursor-pointer"
                      title="Estornar registro de pagamento"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create / Edit Payment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: theme.cardBgSolid,
              borderColor: theme.primaryBorderStrong,
              color: theme.text,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif font-bold text-xl">
                  {editingPayment ? 'Editar Recebimento' : 'Registrar Recebimento'}
                </h3>
                <p className="text-xs opacity-75">
                  As taxas do Asaas ({formatBRL(defaultFee1)} + {formatBRL(defaultFee2)}) já vêm preenchidas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full border cursor-pointer"
                style={{ borderColor: theme.primaryBorder }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="space-y-4">
              <div>
                <label className="text-xs font-bold mb-1 block">Membra *</label>
                <select
                  value={formMemberId}
                  onChange={(e) => setFormMemberId(e.target.value)}
                  disabled={Boolean(editingPayment)}
                  required
                  className="w-full px-4 py-3 rounded-2xl border bg-transparent text-sm disabled:opacity-70"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  <option value="" style={{ backgroundColor: theme.cardBgSolid, color: theme.text }}>
                    Selecione uma membra...
                  </option>
                  {members.map((m) => (
                    <option
                      key={m.id}
                      value={m.id}
                      style={{ backgroundColor: theme.cardBgSolid, color: theme.text }}
                    >
                      {m.name} {m.brandName ? `(${m.brandName})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold mb-1 block">
                    Data do Recebimento (DD/MM/AAAA) *
                  </label>
                  <BrazilianDatePicker
                    value={formDateBr}
                    onChange={setFormDateBr}
                    theme={theme}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold mb-1 block">Forma de Pagamento</label>
                  <select
                    value={formMethod}
                    onChange={(e) => setFormMethod(e.target.value as PaymentMethodType)}
                    className="w-full px-4 py-3 rounded-2xl border bg-transparent text-sm"
                    style={{ borderColor: theme.primaryBorder }}
                  >
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                      <option
                        key={k}
                        value={k}
                        style={{ backgroundColor: theme.cardBgSolid, color: theme.text }}
                      >
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold mb-1 block">Valor Bruto *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={formGrossStr}
                    onChange={(e) => setFormGrossStr(maskCurrencyBRL(e.target.value))}
                    placeholder="R$ 49,90"
                    className="w-full px-3.5 py-3 rounded-2xl border bg-transparent text-sm font-bold"
                    style={{ borderColor: theme.primaryBorder }}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold mb-1 block">Taxa Asaas 1</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formFee1Str}
                    onChange={(e) => setFormFee1Str(maskCurrencyBRL(e.target.value))}
                    placeholder="R$ 1,99"
                    className="w-full px-3.5 py-3 rounded-2xl border bg-transparent text-sm"
                    style={{ borderColor: theme.primaryBorder }}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold mb-1 block">Taxa Asaas 2</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formFee2Str}
                    onChange={(e) => setFormFee2Str(maskCurrencyBRL(e.target.value))}
                    placeholder="R$ 0,99"
                    className="w-full px-3.5 py-3 rounded-2xl border bg-transparent text-sm"
                    style={{ borderColor: theme.primaryBorder }}
                  />
                </div>
              </div>

              {/* Live Calculation Box */}
              <div
                className="rounded-2xl border p-3.5 grid grid-cols-3 gap-2 text-center text-xs"
                style={{
                  backgroundColor: theme.primaryTint08,
                  borderColor: theme.primaryBorderStrong,
                }}
              >
                <div>
                  <span className="block text-[10px] opacity-70">Total Taxas</span>
                  <strong className="text-rose-400">
                    -{formatBRL(round2(formFee1Val + formFee2Val))}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] opacity-70">Líquido</span>
                  <strong>{formatBRL(formNetVal)}</strong>
                </div>
                <div>
                  <span className="block text-[10px] opacity-70">
                    Comissão ({parsedCommissionRate}%)
                  </span>
                  <strong style={{ color: theme.primary }}>
                    {formatBRL(formCommissionPreview)}
                  </strong>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold mb-1 block">Observação (opcional)</label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Ex: Mensalidade Abril · Pix Asaas"
                  className="w-full px-4 py-2.5 rounded-2xl border bg-transparent text-sm"
                  style={{ borderColor: theme.primaryBorder }}
                />
              </div>

              {!editingPayment && (
                <label className="flex items-center gap-2.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formMarkPaid}
                    onChange={(e) => setFormMarkPaid(e.target.checked)}
                  />
                  <span>Atualizar automaticamente a assinatura desta membra para "Em dia"</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-2xl text-xs font-bold border cursor-pointer"
                  style={{ borderColor: theme.primaryBorder }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPayment}
                  className="px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                  style={{ backgroundColor: theme.buttonBg, color: theme.buttonContrast }}
                >
                  {savingPayment ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Save size={14} />
                  )}
                  <span>{editingPayment ? 'Salvar Alterações' : 'Registrar Recebimento'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};
